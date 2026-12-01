#!/bin/sh
# Field Service Log: l'avis que atura un commit que deixaria l'app sense arrencar.
#
# La politica de contingut d'index.html nomes deixa executar els dos blocs de
# codi de l'app, cadascun per la seva empremta. Si index.html entra en un
# commit amb les empremtes velles, l'app publicada no arrenca a cap aparell.
# Aixo mira l'index.html TAL COM ENTRARA AL COMMIT (no el del disc) i, si les
# empremtes no son les del seu codi, atura el commit i diu que cal fer.
#
# Com s'instal·la (un cop per ordinador; git no copia mai aquests avisos):
#     cp tools/pre-commit.sh .git/hooks/pre-commit
# Com es treu:  esborra .git/hooks/pre-commit
# Un commit que no toca index.html passa sense mirar res.

git diff --cached --name-only --diff-filter=ACMR | grep -qx "index.html" || exit 0

PY=""
for c in python python3 py; do
  if command -v "$c" >/dev/null 2>&1; then PY="$c"; break; fi
done
if [ -z "$PY" ]; then
  echo ""
  echo "COMMIT ATURAT: no trobo el Python per comprovar les empremtes d'index.html."
  echo "Obre un terminal a la carpeta del projecte i passa:"
  echo "    python tools/csp.py --check"
  echo "Si diu que quadren, repeteix el commit des d'aquell terminal."
  exit 1
fi

if git show :index.html | "$PY" -X utf8 tools/csp.py --check-stdin; then
  # I version.json, que diu a les apps obertes que hi ha una versio nova: ha
  # d'entrar al mateix commit i dir la versio d'aquest index.html.
  if "$PY" -X utf8 tools/csp.py --check-staged; then
    exit 0
  fi
  echo ""
  echo "COMMIT ATURAT: version.json no entra en aquest commit, o no diu la versio"
  echo "d'index.html. Sense ell, les apps que s'han quedat obertes no sabrien que"
  echo "hi ha una versio nova."
  echo ""
  echo "Que cal fer:"
  echo "    python tools/csp.py"
  echo "    git add version.json index.html"
  echo "i repeteix el commit."
  exit 1
fi

echo ""
echo "COMMIT ATURAT: les empremtes de la politica de contingut no quadren amb"
echo "el codi d'index.html. Amb aquest fitxer l'app no arrencaria a cap aparell."
echo ""
echo "Que cal fer:"
echo "    python tools/csp.py"
echo "i despres torna a afegir index.html al commit i repeteix-lo."
exit 1
