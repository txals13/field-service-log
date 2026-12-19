# -*- coding: utf-8 -*-
"""El pas de publicacio: fa la carpeta _site/ amb el que es serveix, i res mes.

    python tools/publica.py            # fa _site/
    python tools/publica.py --check    # nomes ho comprova, no escriu res

Per que: el repositori passa a ser privat, i el que es publica ja no pot ser
"tot el que hi ha al repositori", com feia GitHub Pages. CONTEXT.md, tools/,
worker/ i la resta de papers de treball es queden a dins; a fora nomes hi va
l'app. Cloudflare passa aquest guio a cada push (el "build command") i serveix
_site/ (vegeu wrangler.toml, a l'arrel). Nomes fa servir el Python de sempre,
sense cap paquet: el mateix guio corre aqui i alla.

DUES LLISTES, I TOT HA DE SER EN UNA. PUBLICA es el que surt; PRIVAT es el que
es queda. Un fitxer o una carpeta de l'arrel que no sigui a cap de les dues
ATURA la publicacio: aixi una cosa nova no surt mai a fora per descuit, ni
tampoc es queda sense publicar sense que ningu ho hagi decidit. Quan passi,
afegeix el nom a la llista que toqui, aqui sota.

Abans de copiar res comprova el que deixaria l'app sense arrencar o a mitges:
  - les empremtes de la politica de contingut i version.json (tools/csp.py);
  - que cada fitxer que sw.js desa per treballar sense cobertura hi sigui;
  - que cada icona del manifest hi sigui;
  - que cap fitxer passi de la mida que Cloudflare accepta.
Si res falla surt amb 1, Cloudflare no publica, i la versio que hi havia
segueix servint-se: un commit amb les empremtes velles ja no arriba als aparells.

Els fitxers es copien byte per byte. No es minifica ni es toca res: el que es
publica es exactament el que s'ha provat.
"""
import io, json, os, re, shutil, subprocess, sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
OUT  = os.path.join(ROOT, "_site")

sys.path.insert(0, HERE)
import csp  # noqa: E402  (les empremtes i la versio: el mateix codi que el commit)

# El que es serveix. Fitxers i carpetes de l'arrel; una carpeta hi va sencera.
PUBLICA = [
    "index.html", "sw.js", "manifest.webmanifest", "version.json",
    "icon-192.png", "icon-512.png", "icon-maskable-512.png",
    "icon-foto-96.png", "icon-foto-192.png",
    "manual.html", "manual-es.html", "manual-en.html", "manual-img",
    "privacy.html", "terms.html",
    "lib",
]

# El que es queda al repositori i no surt mai.
PRIVAT = [
    "CONTEXT.md", "INTEGRATION.md", "guia-actualitzacio-field-service-log.pdf",
    "tools", "worker", "wrangler.toml",
    ".gitattributes", ".gitignore",
    # classic/ i nou/ nomes redirigien cap a l'arrel els aparells que tenien
    # l'app vella a l'adreca de GitHub. A l'adreca nova no hi ha estat mai
    # ningu: no hi fan falta.
    "classic", "nou",
]

MAX_FILE = 25 * 1024 * 1024      # el limit de Cloudflare per fitxer (25 MiB)
OLD_ADDR = "txals13.github.io"   # l'adreca d'abans: si encara surt al que es publica, s'avisa


def tracked():
    """Els fitxers del repositori (camins amb /), tal com els te git.

    Es la llista de git i no la del disc: el que no es al repositori (proves,
    visites de debo, .claude/) no s'ha de publicar ni ha d'aturar res. Sense
    git (una copia sense historial) es mira el disc."""
    try:
        r = subprocess.run(["git", "ls-files", "-z"], cwd=ROOT, capture_output=True)
        if r.returncode == 0 and r.stdout:
            fs = [f for f in r.stdout.decode("utf-8").split("\0") if f]
            # un fitxer esborrat del disc i encara no del commit no es pot copiar
            return [f for f in fs if os.path.isfile(os.path.join(ROOT, f))]
    except OSError:
        pass
    out = []
    for base, dirs, files in os.walk(ROOT):
        dirs[:] = [d for d in dirs if not (base == ROOT and d in (".git", "_site", ".claude", "_visites"))]
        for f in files:
            out.append(os.path.relpath(os.path.join(base, f), ROOT).replace(os.sep, "/"))
    return out


def plan():
    """(els fitxers que es publiquen, els errors)."""
    files, errors = tracked(), []
    tops = sorted(set(f.split("/", 1)[0] for f in files))
    for t in tops:
        if t in PUBLICA and t in PRIVAT:
            errors.append("«%s» es a les dues llistes de tools/publica.py" % t)
        elif t not in PUBLICA and t not in PRIVAT:
            errors.append("«%s» no es a cap llista de tools/publica.py: digues si es publica (PUBLICA) "
                          "o es queda al repositori (PRIVAT)" % t)
    for t in PUBLICA:
        if t not in tops:
            errors.append("«%s» es a PUBLICA i no es al repositori" % t)
    out = sorted(f for f in files if f.split("/", 1)[0] in PUBLICA)
    have = set(out)

    # 1. L'app arrenca: empremtes i versio.
    try:
        html = io.open(csp.SRC, encoding="utf-8", newline="").read()
        if len(csp.hashes(html)) != 2 or csp.fix(html) != html:
            errors.append("les empremtes de la politica de contingut no quadren amb index.html: "
                          "passa  python -X utf8 tools/csp.py")
        v = csp.version(html)
        if not v or csp.ver_on_disk() != v:
            errors.append("version.json no diu la versio d'index.html (%s): passa  python -X utf8 tools/csp.py" % v)
    except (OSError, ValueError) as e:
        errors.append("index.html: %s" % e)
        v = None

    # 2. Tot el que sw.js desa per treballar sense cobertura hi es.
    try:
        sw = io.open(os.path.join(ROOT, "sw.js"), encoding="utf-8").read()
        for p in sorted(set(re.findall(r'"\./([\w./-]+\.\w+)"', sw))):
            if p not in have:
                errors.append("sw.js desa «%s» i no es publica" % p)
        m = re.search(r'FONTS\s*=\s*\[([^\]]*)\]\s*\.map\(n\s*=>\s*"\./([^"]+)"\s*\+\s*n\s*\+\s*"([^"]+)"\)', sw)
        if m:
            for n in re.findall(r'"([^"]+)"', m.group(1)):
                p = m.group(2) + n + m.group(3)
                if p not in have:
                    errors.append("sw.js desa «%s» i no es publica" % p)
        else:
            errors.append("no trobo la llista FONTS a sw.js: mira que les lletres de lib/ segueixin publicant-se")
    except OSError as e:
        errors.append("sw.js: %s" % e)

    # 3. Les icones del manifest hi son.
    try:
        man = json.load(io.open(os.path.join(ROOT, "manifest.webmanifest"), encoding="utf-8"))
        icons = list(man.get("icons", []))
        for s in man.get("shortcuts", []):
            icons += s.get("icons", [])
        for i in icons:
            if i.get("src") not in have:
                errors.append("el manifest demana «%s» i no es publica" % i.get("src"))
    except (OSError, ValueError) as e:
        errors.append("manifest.webmanifest: %s" % e)

    # 4. Cap fitxer massa gros per a Cloudflare.
    for f in out:
        if os.path.getsize(os.path.join(ROOT, f)) > MAX_FILE:
            errors.append("«%s» passa de 25 MiB: Cloudflare no l'accepta" % f)

    return out, errors, v


def old_addr(files):
    """Els fitxers publicats on encara surt l'adreca d'abans (per avisar)."""
    hits = []
    for f in files:
        if not f.endswith((".html", ".js", ".json", ".webmanifest")) or f.startswith("lib/"):
            continue
        try:
            if OLD_ADDR in io.open(os.path.join(ROOT, f), encoding="utf-8", errors="replace").read():
                hits.append(f)
        except OSError:
            pass
    return hits


def main():
    only_check = "--check" in sys.argv[1:]
    files, errors, v = plan()
    if errors:
        print("NO ES PUBLICA RES:")
        for e in errors:
            print("  - " + e)
        sys.exit(1)

    if not only_check:
        # _site/ es fa de nou cada vegada: el que s'hagi tret de la llista no hi queda.
        if os.path.basename(OUT) != "_site" or os.path.dirname(OUT) != ROOT:
            sys.exit("la carpeta de sortida no es _site/ dins del projecte: no la toco")
        if os.path.isdir(OUT):
            shutil.rmtree(OUT)
        for f in files:
            dst = os.path.join(OUT, f.replace("/", os.sep))
            os.makedirs(os.path.dirname(dst), exist_ok=True)
            shutil.copyfile(os.path.join(ROOT, f.replace("/", os.sep)), dst)

    size = sum(os.path.getsize(os.path.join(ROOT, f)) for f in files)
    print("%s: versio %s, %d fitxers, %.1f MB" % (
        "tot a punt (no s'ha escrit res)" if only_check else "_site/ feta", v, len(files), size / 1048576.0))
    hits = old_addr(files)
    if hits:
        print("AVIS: l'adreca d'abans (%s) encara surt a: %s" % (OLD_ADDR, ", ".join(hits)))


if __name__ == "__main__":
    main()
