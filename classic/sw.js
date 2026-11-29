/* Aquí hi havia el service worker de l'app vella (la «clàssica») del Field
   Service Log, retirada el 2026-11-29: aquesta carpeta ja només redirigeix a
   l'app, que és a l'arrel. Un aparell que tingués la clàssica oberta o
   instal·lada encara té aquell worker, i mentre visqui li serviria l'app
   vella de la seva memòria cau quan no hi ha cobertura — treballant sobre les
   mateixes dades. Per això aquest fitxer no es pot esborrar sense més: si el
   navegador no el troba, el worker vell es queda. Aquest el substitueix per
   un que no fa res més que treure's: esborra de la memòria compartida
   ("fsl-v2") NOMÉS les entrades d'aquesta carpeta —les de l'arrel són d'un
   altre worker—, es dona de baixa i torna a carregar les pàgines que tingués
   obertes, que ja reben la redirecció de la xarxa.
   Quan ja no quedi cap aparell amb la clàssica (uns mesos), la carpeta sencera
   es pot esborrar. */
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", e => {
  e.waitUntil((async () => {
    try{
      const here = new URL("./", self.location.href).href;
      const cache = await caches.open("fsl-v2");
      const keys = await cache.keys();
      await Promise.all(keys.filter(r => r.url.indexOf(here) === 0).map(r => cache.delete(r)));
    }catch(err){}
    try{ await self.registration.unregister(); }catch(err){}
    try{
      const cs = await self.clients.matchAll({type:"window"});
      cs.forEach(c => { try{ c.navigate(c.url); }catch(err){} });
    }catch(err){}
  })());
});
/* cap "fetch": tot va a la xarxa */
