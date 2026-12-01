# -*- coding: utf-8 -*-
"""Les empremtes de la politica de contingut d'index.html.

    python tools/csp.py            # les recalcula i desa index.html si han canviat
    python tools/csp.py --check    # nomes ho comprova: surt amb 1 si no quadren

S'HA DE PASSAR DESPRES DE QUALSEVOL CANVI A index.html, abans del commit.
(tools/pre-commit.sh, si esta instal·lat com a avis de git, atura el commit
d'un index.html que no quadri: fa servir --check-stdin.)

Per que: la politica de contingut de la pagina (l'etiqueta meta del principi
d'index.html) ja no deixa executar "qualsevol codi escrit dins de la pagina".
Nomes deixa executar els blocs <script> que porten una empremta (SHA-256) a la
llista, i els de l'app son dos: el registre d'errors i l'app mateixa. Aixi un
text que s'escapes com a HTML amb codi a dins no s'executa. El preu es aquest
fitxer: l'empremta depen de cada lletra del bloc, de manera que a cada canvi
s'ha de tornar a calcular. Amb una empremta vella el navegador no executa
l'app: surt la barra vermella "L'aplicacio no ha pogut arrencar" (la posa el
primer bloc, si la seva empremta encara es bona) i no funciona res fins que es
publica la versio corregida.

Que fa: llegeix index.html, calcula l'empremta de cada bloc <script> sense
adreca, i reescriu la part script-src de la politica: 'self', les empremtes i
els dos servidors de Google. Treu 'unsafe-inline' si hi fos. No toca res mes.

L'empremta es calcula sobre el text del bloc tal com el veu el navegador, que
converteix els salts de linia de Windows (CRLF) en LF abans de res: per aixo no
depen de com git deixi el fitxer al disc.

tools/proves.py ho comprova abans de passar les proves, i ell i
tools/captures.py fan servir fix() per a les seves copies temporals, que
canvien el codi de l'app i necessiten les seves propies empremtes.

I, DES DEL 2026-12-01, version.json. Es un fitxer de trenta lletres al costat
d'index.html, {"v":"<la versio>"}, que una app que s'ha quedat oberta demana de
tant en tant per saber si n'hi ha una de mes nova publicada (vegeu updCheck a
index.html). Com que aquest es el pas amb que acaba cada canvi, es aqui on
s'escriu: copia APP_VERSION d'index.html. --check tambe el mira. Si es queda
enrere no es trenca res, pero les apps obertes no s'assabenten de la versio
nova: HA D'ENTRAR AL MATEIX COMMIT que index.html (tools/pre-commit.sh ho
comprova amb --check-staged).
"""
import base64, hashlib, io, json, os, re, subprocess, sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
SRC  = os.path.join(ROOT, "index.html")
VERF = os.path.join(ROOT, "version.json")
VERSION = re.compile(r'var APP_VERSION="([^"]+)"')

SCRIPT = re.compile(r"<script>(.*?)</script>", re.S)      # un bloc de codi escrit a la pagina
META   = re.compile(r'(<meta http-equiv="Content-Security-Policy" content=")([^"]*)(">)')


def hashes(html):
    """Les empremtes dels blocs <script> de la pagina, en l'ordre en que hi surten."""
    html = html.replace("\r\n", "\n").replace("\r", "\n")
    return ["'sha256-%s'" % base64.b64encode(hashlib.sha256(m.group(1).encode("utf-8")).digest()).decode("ascii")
            for m in SCRIPT.finditer(html)]


def fix(html, extra=()):
    """La pagina amb la part script-src de la politica al dia.

    `extra` son permisos de mes per a una copia de prova (per exemple
    "'unsafe-eval'" per a la porta de les proves). Mai per a index.html."""
    m = META.search(html)
    if not m:
        raise ValueError("no trobo la politica de contingut (l'etiqueta meta) a la pagina")
    hs = hashes(html)
    if not hs:
        raise ValueError("no trobo cap bloc <script> a la pagina")
    parts = [d.strip() for d in m.group(2).split(";") if d.strip()]
    out, done = [], False
    for d in parts:
        toks = d.split()
        if toks[0] != "script-src":
            out.append(d)
            continue
        keep = [t for t in toks[1:] if t not in ("'self'", "'unsafe-inline'", "'unsafe-eval'") and not t.startswith("'sha256-")]
        out.append(" ".join(["script-src", "'self'"] + hs + list(extra) + keep))
        done = True
    if not done:
        raise ValueError("la politica no te cap part script-src")
    return html[:m.start(2)] + "; ".join(out) + html[m.end(2):]


def version(html):
    """La versio que diu la pagina (APP_VERSION), o None."""
    m = VERSION.search(html)
    return m.group(1) if m else None


def ver_text(v):
    return json.dumps({"v": v}, ensure_ascii=False) + "\n"


def ver_of(text):
    """La versio que diu un version.json, o None si no es pot llegir."""
    try:
        return json.loads(text).get("v")
    except Exception:
        return None


def ver_on_disk():
    try:
        return ver_of(io.open(VERF, encoding="utf-8").read())
    except Exception:
        return None


def check(path=SRC):
    """Cert si les empremtes d'index.html son les del seu codi."""
    html = io.open(path, encoding="utf-8", newline="").read()
    return fix(html) == html


def main():
    if "--check-stdin" in sys.argv[1:]:
        # Per a l'avis de git (tools/pre-commit.sh): el fitxer tal com entrara
        # al commit arriba per l'entrada, no es llegeix el del disc.
        html = sys.stdin.buffer.read().decode("utf-8")
        try:
            ok = len(hashes(html)) == 2 and fix(html) == html
        except ValueError:
            ok = False
        sys.exit(0 if ok else 1)
    if "--check-staged" in sys.argv[1:]:
        # Per a l'avis de git: el version.json que entrara al commit ha de dir
        # la versio de l'index.html que hi entrara.
        def staged(name):
            r = subprocess.run(["git", "show", ":" + name], cwd=ROOT, capture_output=True)
            return r.stdout.decode("utf-8", "replace") if r.returncode == 0 else None
        page, vf = staged("index.html"), staged("version.json")
        ok = page is not None and vf is not None and version(page) is not None and ver_of(vf) == version(page)
        sys.exit(0 if ok else 1)
    html = io.open(SRC, encoding="utf-8", newline="").read()
    v = version(html)
    if not v:
        sys.exit("no trobo APP_VERSION a index.html: mira-ho abans de continuar")
    n = len(hashes(html))
    if n != 2:
        sys.exit("esperava 2 blocs <script> a index.html (el registre d'errors i l'app) i n'hi ha %d: "
                 "mira-ho abans de continuar" % n)
    new = fix(html)
    if "--check" in sys.argv[1:]:
        if new != html:
            sys.exit("LES EMPREMTES NO QUADREN amb el codi d'index.html: amb aquest fitxer l'app no arrencaria.\n"
                     "Passa:  python tools/csp.py")
        if ver_on_disk() != v:
            sys.exit("version.json NO DIU LA VERSIO d'index.html (%s): les apps obertes no sabrien que n'hi ha una de nova.\n"
                     "Passa:  python tools/csp.py" % v)
        print("les empremtes quadren (%d blocs) i version.json diu %s" % (n, v))
        return
    if ver_on_disk() != v:
        io.open(VERF, "w", encoding="utf-8", newline="\n").write(ver_text(v))
        print("version.json: " + v)
    if new == html:
        print("les empremtes ja eren al dia (%d blocs)" % n)
        return
    io.open(SRC, "w", encoding="utf-8", newline="").write(new)
    print("empremtes recalculades i desades a index.html:")
    for h in hashes(new):
        print("  " + h)


if __name__ == "__main__":
    main()
