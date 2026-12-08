/* Service worker del Field Service Log.
   Fins al 2026-11-23 era el de la còpia nova (carpeta nou/); des del dia del
   canvi és el de l'app, a l'arrel. L'app vella (classic/) es va retirar el
   2026-11-29: aquella carpeta i nou/ ja només redirigeixen cap aqui, amb un
   worker cadascuna que no fa res mes que treure's. Aquest es, doncs, l'unic
   worker de l'app; les memories cau van per domini i no per carpeta, i en
   activar-se esborra les que no porten el seu nom.
   Ha de ser un fitxer servit per http(s): registrar-lo des d'una URL blob: el
   navegador ho rebutja («The URL protocol of the script is not supported»).

   Estratègia: xarxa primer amb 3 s de paciència, còpia local si no arriba.
   Així sempre tens l'última versió quan hi ha cobertura, i l'app obre igual
   en un avió o en un client sense senyal. */
const CACHE = "fsl-v2";
/* El manual es en tres idiomes des del 2026-12-08, els de l'app, un fitxer per
   idioma (manual.html es el catala). Es desen tots tres: l'idioma de l'app es
   tria a cada aparell i aquest worker no el sap. Les captures no es desen
   aqui; cadascuna queda desada el primer cop que es mira, com sempre. */
const SHELL = ["./", "./index.html", "./manual.html", "./manual-es.html", "./manual-en.html", "./privacy.html", "./terms.html"];

/* DES DEL 2026-11-26 les llibreries i les fonts del PDF son a la carpeta lib/
   del mateix repositori (vegeu lib/README.md) i ja no es baixen de cap CDN: un
   servidor de tercers no pot canviar el codi que corre dins de l'app. LIBS son
   ara aquestes adreces locals, i es guarden igual que abans, per sempre: el
   numero de versio va al nom de la carpeta, o sigui que una versio nova es una
   adreca nova. Des del 2026-11-27 els carregadors d'index.html ja no tenen cap
   adreca de CDN de reserva (la politica de contingut de la pagina no les
   deixaria passar); el tros de CDN de mes avall es queda per a la tipografia
   de les pantalles, que encara ve de Google Fonts.
   El que segueix explica el perque de la memoria a part, i val igual:
   Les llibreries que fan els informes (PDF, Word, Excel, ZIP), el visor de
   dibuixos i les fonts del PDF es baixen d'un CDN quan cal. Abans aquest worker
   no les tocava, i només eren a la memòria cau HTTP del navegador: sense
   cobertura, l'informe podia no sortir. Ara es guarden en una memòria a part,
   que no es buida en publicar una versió nova de l'app perquè les URL porten
   la versió fixada (si es canvia una versió, es canvia la URL i prou).
   LIBS són les primeres URL que prova cada carregador d'index.html; les de
   reserva (jsdelivr, cdnjs) també es guarden si mai s'arriben a fer servir.
   Cada una porta el nom del que serveix, perquè la pàgina pugui dir què falta
   (2026-11-11: al telèfon, en mode avió, el Word no sortia i res no ho deia). */
const LIBS_CACHE = "fsl-libs-1";
const LIBS = [
  ["./lib/jspdf-2.5.1/jspdf.umd.min.js", "PDF"],
  ["./lib/jspdf-autotable-3.8.2/jspdf.plugin.autotable.min.js", "PDF"],
  ["./lib/docx-8.5.0/index.umd.js", "Word"],
  ["./lib/xlsx-0.18.5/xlsx.full.min.js", "Excel"],
  ["./lib/jszip-3.10.1/jszip.min.js", "ZIP"],
  ["./lib/pdfjs-3.11.174/pdf.min.js", "dibuixos"],
  ["./lib/pdfjs-3.11.174/pdf.worker.min.js", "dibuixos"],
  ["./lib/noto-sans-0.2.3/NotoSans_400Regular.ttf", "tipografies del PDF"],
  ["./lib/noto-sans-0.2.3/NotoSans_700Bold.ttf", "tipografies del PDF"],
  ["./lib/amiri-0.2.3/Amiri_400Regular.ttf", "tipografies del PDF"]
];
/* La lletra de les pantalles (Inter), que des del 2026-12-02 tambe es a lib/ i
   ja no ve de Google Fonts. Es baixa amb les llibreries, perque sense cobertura
   l'app no canvii de lletra en cap alfabet, pero no surt a la llista del que
   "falta per fer informes": no es per als informes. */
const FONTS = ["latin", "latin-ext", "cyrillic", "cyrillic-ext", "greek", "greek-ext", "vietnamese"]
  .map(n => "./lib/inter-v20/inter-" + n + ".woff2");
/* La carpeta de les llibreries, tal com la veu aquest worker (l'app pot viure
   en una subcarpeta del domini, com a GitHub Pages). */
const LIB_DIR = new URL("./lib/", self.location.href).href;
/* Fins al 2026-12-02 aqui hi havia tambe Google Fonts, d'on venia la lletra de
   les pantalles; ara es a lib/ (FONTS, mes amunt). Les adreces de CDN que
   queden ja no les demana ningu: la politica de contingut de la pagina no les
   deixaria passar. */
const CDN = /^https:\/\/(unpkg\.com|cdn\.jsdelivr\.net|cdnjs\.cloudflare\.com)\//;

self.addEventListener("install", e => {
  e.waitUntil(
    caches.open(CACHE)
      /* Un per un i no amb addAll, que es tot o res: si un sol fitxer de la
         llista falla (un manual que encara no s'ha publicat), els altres es
         desen igualment. */
      .then(c => Promise.all(SHELL.map(u => c.add(new Request(u, {cache:"no-store"})).catch(() => {}))))
      .catch(() => {})            /* si un recurs falla, no bloquegem la instal·lació */
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", e => {
  e.waitUntil(
    caches.keys()
      .then(ks => Promise.all(ks.filter(k => k !== CACHE && k !== LIBS_CACHE && k !== SHARE_CACHE).map(k => caches.delete(k))))
      .then(netejaVelles)
      .then(() => self.clients.claim())
  );
});

/* A classic/ i a nou/ hi havia hagut una altra copia de l'app, cadascuna amb el
   seu worker, i totes desaven a la mateixa memoria ("fsl-v2"). Un cop aquells
   workers es treuen, aquelles carpetes passen a ser d'aquest —el seu abast es
   tot el que penja de l'arrel—, i sense cobertura `respon` hauria servit l'app
   vella que hi quedava desada. Aqui s'esborra, a cada aparell, el primer cop
   que aquest worker s'activa. El que s'hi torni a desar es la pagina que
   redirigeix. */
async function netejaVelles(){
  try{
    const cache = await caches.open(CACHE);
    const velles = ["./classic/", "./nou/"].map(p => new URL(p, self.location.href).href);
    const keys = await cache.keys();
    await Promise.all(keys.filter(r => velles.some(v => r.url.indexOf(v) === 0)).map(r => cache.delete(r)));
    /* i les copies de l'app desades amb alguna cosa al final de l'adreca
       (?perfil=…), d'abans que totes anessin a una sola clau (vegeu `clau`) */
    const arrel = new URL("./", self.location.href);
    await Promise.all(keys.filter(r => { const u = new URL(r.url);
      return u.search && u.origin === arrel.origin && (u.pathname === arrel.pathname || u.pathname === arrel.pathname + "index.html"); })
      .map(r => cache.delete(r)));
  }catch(err){}
}

/* L'APP ES UNA SOLA PAGINA (2026-11-29). "./", "./index.html", "./?perfil=x"
   i "./?accio=foto" (la drecera Foto) son el mateix fitxer, pero fins ara es
   desaven per separat, cadascun amb la seva adreca. Una adreca que s'obre poc
   quedava amb una copia vella de l'app, i era la que sortia sense cobertura o
   amb la xarxa lenta: la drecera hauria obert una versio antiga. Ara totes les
   obertures de l'app es desen i es busquen amb una sola clau, la de l'arrel. */
const ARREL = new URL("./", self.location.href);
function clau(req){
  if(req.mode !== "navigate") return req;
  const u = new URL(req.url);
  if(u.origin === ARREL.origin && (u.pathname === ARREL.pathname || u.pathname === ARREL.pathname + "index.html")) return ARREL.href;
  return req;
}

async function respon(req){
  const cache = await caches.open(CACHE);
  const k = clau(req);
  const copia = await cache.match(k);
  /* `no-store` és imprescindible: sense això el fetch passa per la memòria cau
     HTTP del navegador i, com que GitHub Pages envia max-age=600, la "xarxa"
     ens tornaria la còpia vella durant 10 minuts després de cada publicació
     —i encara la desaríem. Amb no-store, xarxa primer vol dir xarxa de debò. */
  const xarxa = fetch(req, {cache:"no-store"}).then(res => {
    if(res && res.ok && res.type === "basic") cache.put(k, res.clone());
    return res;
  });
  xarxa.catch(() => {});          /* evitem el rebuig no gestionat de la cursa */

  if(!copia){
    try{ return await xarxa; }
    catch(e){
      /* Sense còpia i sense xarxa. Si no és una navegació —una captura del
         manual que encara no s'havia mirat mai, posem per cas— val més un
         error net: servir-li l'app sencera li dóna un full d'HTML al lloc
         d'una imatge, que el navegador dibuixa trencada igualment i que a
         sobre desaríem com si fos bona. */
      if(req.mode !== "navigate")
        return new Response("Sense connexió", {status:503, headers:{"Content-Type":"text/plain;charset=utf-8"}});
      /* Provem les dues formes perquè segons com hi arribis la clau és una o
         l'altra ("/" en obrir l'app, "/index.html" si t'hi apunten directament). */
      const home = (await cache.match("./index.html")) || (await cache.match("./"));
      return home || new Response("Sense connexió", {status:503, headers:{"Content-Type":"text/plain;charset=utf-8"}});
    }
  }
  try{
    return await Promise.race([
      xarxa,
      new Promise((_, rej) => setTimeout(() => rej(new Error("lent")), 3000))
    ]);
  }catch(e){ return copia; }      /* lenta o caiguda: tira de còpia */
}

/* Baixa una llibreria en mode CORS, per poder llegir-ne l'estat i no desar mai
   un error. Un <script> sense crossorigin demana en mode no-cors, i aquella
   resposta és opaca: si fos un 404 o un 500, el desaríem igual per sempre. Els
   tres CDN responen amb CORS, i un script s'executa igual amb aquesta resposta. */
async function baixaLib(url){
  const res = await fetch(url, {mode:"cors", credentials:"omit"});
  if(!res.ok) throw new Error("CDN " + res.status);
  const cache = await caches.open(LIBS_CACHE);
  await cache.put(url, res.clone());
  return res;
}

/* Primer la còpia: les URL porten la versió, així que el contingut no canvia. */
async function responLib(req){
  const cache = await caches.open(LIBS_CACHE);
  const copia = await cache.match(req.url, {ignoreVary:true});
  if(copia) return copia;
  try{ return await baixaLib(req.url); }
  catch(e){ return fetch(req); }   /* com abans: que el carregador provi la següent URL */
}

/* La pàgina ho demana un cop el worker és actiu (vegeu index.html): baixa el que
   encara no hi és. No es fa a install ni a activate perquè, mentre durin, el
   worker no atén la pàgina, i són uns quants MB que amb mala cobertura trigarien.
   Les que ja hi són no es tornen a baixar, així que cada obertura costa poc. */
async function precarregaLibs(){
  const cache = await caches.open(LIBS_CACHE);
  await Promise.all(LIBS.map(l => l[0]).concat(FONTS).map(async url => {
    if(await cache.match(url, {ignoreVary:true})) return;
    try{ await baixaLib(url); }catch(e){}
  }));
}
/* Què hi ha i què falta, pel nom: la barra lateral ho ensenya. */
async function estatLibs(){
  const cache = await caches.open(LIBS_CACHE);
  const missing = [];
  for(const [url, what] of LIBS){
    if(!(await cache.match(url, {ignoreVary:true})) && missing.indexOf(what) < 0) missing.push(what);
  }
  return {missing, total: LIBS.length};
}
/* "libs": baixa el que falta i després contesta; "libs?": només contesta. La
   resposta va a la pàgina que ho ha demanat, com {fslLibs:{missing:[…]}}. */
self.addEventListener("message", e => {
  const src = e.source;
  const contesta = () => estatLibs().then(st => { if(src) src.postMessage({fslLibs: st}); }).catch(() => {});
  if(e.data === "libs") e.waitUntil(precarregaLibs().then(contesta, contesta));
  else if(e.data === "libs?") e.waitUntil(contesta());
});

/* COMPARTIR CAP A L'APP (2026-11-29). El manifest diu a Android que l'app rep
   fotos i videos (share_target): des de la camera o la galeria del telefon,
   "Comparteix" > Field Service Log. Android obre l'app amb un POST a
   ./compartir que porta els fitxers, i un servidor de pagines com GitHub no en
   sap fer res: l'aten aquest worker. Desa cada fitxer en una memoria a part
   (SHARE_CACHE, amb el nom i la data a les capcaleres) i contesta amb un salt
   a l'app, que en arrencar els troba i pregunta a quina visita van. Funciona
   igual sense cobertura. Els fitxers s'hi queden fins que l'app els desa o
   l'usuari els descarta: si l'app es tanca a mig cami, no es perden. */
const SHARE_CACHE = "fsl-share-1";
const SHARE_PATH = new URL("./compartir", self.location.href).pathname;
async function rebCompartit(req){
  try{
    const fd = await req.formData();
    const files = fd.getAll("fitxers").filter(f => f && typeof f === "object" && "size" in f && f.size);
    const cache = await caches.open(SHARE_CACHE);
    const t = Date.now();
    await Promise.all(files.map((f, i) => cache.put(
      new URL("./__compartit/" + t + "-" + ("00" + i).slice(-3), self.location.href).href,
      new Response(f, {headers: {"Content-Type": f.type || "application/octet-stream",
        "X-Nom": encodeURIComponent(f.name || ""), "X-Data": String(f.lastModified || t)}}))));
  }catch(err){}
  return Response.redirect(new URL("./?accio=compartit", self.location.href).href, 303);
}

self.addEventListener("fetch", e => {
  const req = e.request;
  if(req.method === "POST" && new URL(req.url).pathname === SHARE_PATH){ e.respondWith(rebCompartit(req)); return; }
  if(req.method !== "GET") return;
  /* Les llibreries dels CDN: de la memòria pròpia, perquè l'informe surti
     sense cobertura. */
  if(CDN.test(req.url)){ e.respondWith(responLib(req)); return; }
  /* Les de lib/, igual: primer la copia, que el fitxer d'una adreca no canvia.
     Sense aixo passarien per `respon`, que va a la xarxa cada vegada. */
  if(req.url.indexOf(LIB_DIR) === 0){ e.respondWith(responLib(req)); return; }
  /* Google (autenticació, Drive, Gemini) no es toca mai: ha d'anar sempre a la
     xarxa i les seves respostes no s'han de guardar. */
  if(new URL(req.url).origin !== self.location.origin) return;
  e.respondWith(respon(req));
});
