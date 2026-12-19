/* El servidor de l'app a Cloudflare (vegeu wrangler.toml, a l'arrel).

   Els fitxers de _site/ els serveix Cloudflare tot sol, sense passar per aqui
   i sense comptar com a peticio del Worker. Aquest codi nomes rep el que NO es
   cap fitxer, i hi fa una sola cosa: l'arrel de l'adreca ("/") es index.html.

   Per que cal: la configuracio demana a Cloudflare que serveixi cada fitxer a
   la seva adreca tal com es (html_handling = "none"). Sense aixo, Cloudflare
   redirigeix /manual.html cap a /manual, i el service worker de l'app, que te
   el manual desat com a manual.html per obrir-lo sense cobertura, es trobaria
   amb una redireccio desada al lloc de la pagina. El preu d'aquell "tal com
   es" es que l'arrel deixa de voler dir index.html, i aixo ho torna a posar.

   El que hi hagi darrere de l'adreca (?perfil=…, ?accio=foto) es conserva: no
   es cap redireccio, l'adreca que veu el navegador no canvia. */
export default {
  async fetch(req, env){
    const u = new URL(req.url);
    if(u.pathname === "/" && (req.method === "GET" || req.method === "HEAD")){
      u.pathname = "/index.html";
      return env.ASSETS.fetch(new Request(u.toString(), req));
    }
    return new Response("No trobat", {status: 404, headers: {"Content-Type": "text/plain;charset=utf-8"}});
  }
};
