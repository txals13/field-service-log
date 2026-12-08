# -*- coding: utf-8 -*-
"""Comprova que els tres manuals diuen el mateix.

    python -X utf8 tools/manual_check.py            # estructura i imatges
    python -X utf8 tools/manual_check.py --fix      # i posa les mides de les imatges
    python -X utf8 tools/manual_check.py --labels   # i els noms dels botons, contra l'app

El manual d'us es en tres idiomes, els de l'app: manual.html (catala, el que
s'escriu primer), manual-es.html i manual-en.html. Els dos ultims son
traduccions LINIA PER LINIA del primer: la linia k de cadascun es la traduccio
de la linia k del catala, amb les mateixes etiquetes HTML i en el mateix ordre.
No es cap caprici: es el que deixa comprovar, sense llegir-los, que a cap dels
tres li falta un paragraf, i trobar a l'instant on va un canvi.

Quan es toca el manual catala, el mateix canvi es fa als altres dos, a la
mateixa linia, i es passa aixo. Que mira:

  - que tots tres tenen les mateixes linies, i cada linia les mateixes
    etiquetes (ids, enllacos, classes), tret de l'idioma de la pagina, la
    ratlla dels idiomes de dalt, i les imatges, que cada manual te les seves
    (manual-img/ per al catala, manual-img/es/ i manual-img/en/);
  - que cada imatge hi es i que el width i el height escrits son els del
    fitxer (una finestra no fa la mateixa alcada en cada idioma); amb --fix
    els corregeix;
  - que cap linia amb text ha quedat igual que la catalana (un paragraf nou
    que no s'ha traduit);
  - amb --labels: que cada boto (<span class="btn">) porta el nom que l'app li
    dona en aquell idioma. L'hi pregunta a l'app mateixa, i per aixo cal el
    servidor estatic al port 8420 i el Chrome, com per a tools/captures.py.

Surt amb 1 si hi ha cap ERROR. Els AVIS s'han de mirar un per un.
"""
import html, io, json, os, re, struct, sys, time

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
FILES = {"ca": "manual.html", "es": "manual-es.html", "en": "manual-en.html"}
TAG = re.compile(r"<[^>]+>")
BTN = re.compile(r'<span class="btn">(.*?)</span>')


def read(name):
    return io.open(os.path.join(ROOT, name), encoding="utf-8", newline="").read()


def text(s):
    return html.unescape(TAG.sub("", s)).strip()


def skel(line, lang, is_src):
    """Les etiquetes d'una linia, sense el que es de cada idioma."""
    out = []
    for t in TAG.findall(line):
        t = re.sub(r'\salt="[^"]*"', ' alt=""', t)
        t = re.sub(r'\s(width|height)="\d+"', "", t)
        if t.startswith("<html"):
            t = "<html>"
        if is_src:
            t = t.replace("manual-img/", "manual-img/%s/" % lang)
        out.append(t)
    return out


def webp_size(path):
    """L'amplada i l'alcada d'un .webp, llegides de la capcalera."""
    with open(path, "rb") as f:
        b = f.read(40)
    if b[:4] != b"RIFF" or b[8:12] != b"WEBP":
        return None
    kind = b[12:16]
    if kind == b"VP8 ":
        w, h = struct.unpack("<HH", b[26:30])
        return w & 0x3FFF, h & 0x3FFF
    if kind == b"VP8L":
        n = struct.unpack("<I", b[21:25])[0]
        return (n & 0x3FFF) + 1, ((n >> 14) & 0x3FFF) + 1
    if kind == b"VP8X":
        return (b[24] | b[25] << 8 | b[26] << 16) + 1, (b[27] | b[28] << 8 | b[29] << 16) + 1
    return None


def app_words(labels):
    """El nom que l'app dona a cada etiqueta, en castella i en angles.

    Torna {catala: {"es": [..], "en": [..]}}: una etiqueta pot tenir dos noms
    bons, el de la taula de sempre i el de les pantalles noves.
    """
    sys.path.insert(0, HERE)
    import csp, captures
    s = read("index.html")
    a = "// ── CLOSE DROPDOWNS "
    if s.count(a) != 1:
        sys.exit("no trobo on obrir la porta a index.html (el comentari CLOSE DROPDOWNS)")
    s = s.replace(a, "window.__fsl=function(c){return eval(c)};\n" + a, 1)
    s = s.replace('if("serviceWorker" in navigator){', 'if(false){')
    tmp = os.path.join(ROOT, "_shot.html")       # el mateix nom que les captures: git ja no el mira
    io.open(tmp, "w", encoding="utf-8", newline="").write(csp.fix(s, extra=["'unsafe-eval'"]))
    c = captures.Chrome(captures.CHROME)
    try:
        c.call("Page.enable")
        c.call("Page.navigate", url="http://localhost:%d/_shot.html?perfil=manual&n=%d" % (captures.PORT, int(time.time())))
        for _ in range(200):
            try:
                if c.eval("typeof window.__fsl==='function'&&document.readyState==='complete'"):
                    break
            except RuntimeError:
                pass
            time.sleep(0.1)
        else:
            sys.exit("l'app no ha arrencat a la copia de prova")
        js = ("(function(L){var F=window.__fsl('uiFind'),N=window.__fsl('NV_T'),o={};L.forEach(function(s){"
              "o[s]={};['es','en'].forEach(function(l){var a=[],u=F(l,s),n=N[l]&&N[l][s];"
              "if(u!=null)a.push(u);if(n&&a.indexOf(n)<0)a.push(n);o[s][l]=a})});return JSON.stringify(o)})(%s)"
              % json.dumps(labels))
        return json.loads(c.eval(js))
    finally:
        c.close()
        if os.path.exists(tmp):
            os.remove(tmp)


def main(argv):
    fix, labels = "--fix" in argv, "--labels" in argv
    err = warn = 0
    src = read(FILES["ca"]).split("\n")
    body = next((k for k, l in enumerate(src) if l.startswith("<body")), 0)   # abans, l'estil de la pagina
    words = None
    if labels:
        L = []
        for line in src:
            for m in BTN.findall(line):
                t = text(m)
                if t and t not in L:
                    L.append(t)
        words = app_words(L)
    for lang in ("ca", "es", "en"):
        name = FILES[lang]
        path = os.path.join(ROOT, name)
        if not os.path.exists(path):
            print("ERROR %s: no hi es" % name); err += 1
            continue
        raw = read(name)
        dst = raw.split("\n")
        changed = False
        if lang != "ca" and len(dst) != len(src):
            print("ERROR %s: te %d linies i el catala en te %d" % (name, len(dst), len(src))); err += 1
        want_lang = '<html lang="%s">' % lang
        if want_lang not in raw[:200]:
            print("ERROR %s: la pagina no diu %s" % (name, want_lang)); err += 1
        for i in range(min(len(src), len(dst))):
            a, b = src[i], dst[i]
            where = "%s:%d" % (name, i + 1)
            # les imatges: que hi siguin i que les mides escrites siguin les seves
            for m in re.finditer(r'<img\s[^>]*>', b):
                tag = m.group(0)
                sm = re.search(r'\ssrc="([^"]+)"', tag)
                if not sm:
                    continue
                f = os.path.join(ROOT, sm.group(1).replace("/", os.sep))
                dark = f.replace("-clar.webp", "-fosc.webp")
                for g in (f, dark):
                    if not os.path.exists(g):
                        print("ERROR %s: falta la imatge %s" % (where, os.path.relpath(g, ROOT))); err += 1
                if not os.path.exists(f):
                    continue
                size = webp_size(f)
                wm, hm = re.search(r'\swidth="(\d+)"', tag), re.search(r'\sheight="(\d+)"', tag)
                if size and wm and hm and (int(wm.group(1)), int(hm.group(1))) != size:
                    if fix:
                        new = re.sub(r'\swidth="\d+"', ' width="%d"' % size[0], tag)
                        new = re.sub(r'\sheight="\d+"', ' height="%d"' % size[1], new)
                        b = b.replace(tag, new)
                        dst[i] = b
                        changed = True
                        print("fet   %s: %s ara diu %dx%d" % (where, sm.group(1), size[0], size[1]))
                    else:
                        print("ERROR %s: %s fa %dx%d i la pagina diu %sx%s (passa-ho amb --fix)" % (
                            where, sm.group(1), size[0], size[1], wm.group(1), hm.group(1))); err += 1
            if lang == "ca":
                continue
            if a.lstrip().startswith("<!--"):
                continue
            if 'class="langs"' in a:
                if 'class="langs"' not in b:
                    print("ERROR %s: aqui hi va la ratlla dels idiomes" % where); err += 1
                continue
            sa, sb = skel(a, lang, True), skel(b, lang, False)
            if sa != sb:
                k = next((j for j in range(min(len(sa), len(sb))) if sa[j] != sb[j]), min(len(sa), len(sb)))
                print("ERROR %s: les etiquetes no son les del catala, a partir de la %d: %s | %s" % (
                    where, k + 1, sa[k] if k < len(sa) else "(cap)", sb[k] if k < len(sb) else "(cap)")); err += 1
                continue
            ta, tb = text(a), text(b)
            # quatre paraules iguals son una frase per traduir; un nom de fitxer,
            # una adreca o una linia de l'estil de la pagina, no
            plain = [t for t in ta.split() if re.match(r"^[A-Za-zÀ-ÿ'·]{3,}[.,;:]?$", t)]
            if ta == tb and len(plain) >= 4 and i >= body:
                print("AVIS  %s: el text es igual que el catala: %s" % (where, ta[:60])); warn += 1
            if words:
                for x, y in zip([text(m) for m in BTN.findall(a)], [text(m) for m in BTN.findall(b)]):
                    ok = words.get(x, {}).get(lang) or []
                    if ok and y not in ok:
                        print("ERROR %s: el boto «%s» a l'app es «%s» i aqui diu «%s»" % (
                            where, x, "» o «".join(ok), y)); err += 1
                    # en castella moltes paraules son les mateixes (Final, Elimina,
                    # Excel): nomes es estrany que passi en angles
                    elif lang == "en" and not ok and x == y and re.search(r"[A-Za-zÀ-ÿ]{4,}", x):
                        print("AVIS  %s: el boto «%s» es igual que en catala i l'app no en te traduccio amb aquest text" % (where, x)); warn += 1
        if changed:
            io.open(path, "w", encoding="utf-8", newline="").write("\n".join(dst))
    print("%d errors, %d avisos%s" % (err, warn, "" if labels else " (sense mirar els noms dels botons: --labels)"))
    return 1 if err else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
