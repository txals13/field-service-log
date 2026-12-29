# -*- coding: utf-8 -*-
"""Les captures del manual d'us.

    python tools/captures.py                    # totes, en els tres idiomes
    python tools/captures.py full-hores         # nomes aquesta (tres idiomes)
    python tools/captures.py --lang es          # totes, nomes en castella
    python tools/captures.py --lang en usuaris  # una, en un idioma

Que fa: construeix un _shot.html (l'index.html amb un guio a dins), l'obre amb
el Chrome fent veure que es un telefon, hi deixa unes dades d'exemple, obre la
pantalla o la finestra que toca i en desa un retall a manual-img/, en clar i en
fosc. El _shot.html s'esborra en acabar i no es publica mai.

EL MANUAL ES EN TRES IDIOMES (2026-12-08), els de l'app, i cada manual porta
les captures en el seu: les del catala son a manual-img/ com sempre, les del
castella a manual-img/es/ i les de l'angles a manual-img/en/. L'app es posa en
l'idioma que toca (el mateix ajust de Menu > Idioma de l'app) i les dades
d'exemple es tradueixen aqui, a TX, dins del guio: una captura en angles amb
les entrades en catala no explicaria res a qui la mira. Quan canvia una
finestra que surt al manual, les captures es refan en els tres idiomes, i
despres `python tools/manual_check.py --fix` posa a manual-es.html i a
manual-en.html les mides de les imatges noves.

Per que les dades son inventades i no una visita de debo: el repositori es
public, i a les visites de debo hi ha el nom del client, el numero de serie de
la seva maquina i el nom de qui hi ha anat. Les captures han de ser repetibles
i no han d'ensenyar res de ningu.

Per que el DevTools Protocol i no "chrome --screenshot": el Chrome sense
finestra no baixa de ~500 px d'ample (el minim d'una finestra de Windows) i les
captures sortien amb el disseny d'una tauleta estreta. Pel protocol si que es
pot dir que es un telefon de 390 px, i de passada es pot retallar la captura a
un element concret i esperar que la pagina avisi que ja esta.

Cal: el servidor estatic del projecte al port 8420 i el Chrome o l'Edge.
"""
import base64, io, json, math, os, socket, struct, subprocess, sys, time, urllib.request

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
SRC  = os.path.join(ROOT, "index.html")
GEN  = os.path.join(ROOT, "_shot.html")
OUT  = os.path.join(ROOT, "manual-img")
PORT = 8420
W, H, DSF = 390, 844, 2          # un telefon corrent
LANGS = ["ca", "es", "en"]       # els idiomes de l'app, que son els del manual
CHROME_LANG = {"ca": "ca", "es": "es", "en": "en-GB"}


def out_dir(lang):
    """On van les captures d'un idioma: les del catala, on han estat sempre."""
    return OUT if lang == "ca" else os.path.join(OUT, lang)

CHROME = next((p for p in [
    r"C:\Program Files\Google\Chrome\Application\chrome.exe",
    r"C:\Program Files (x86)\Google\Chrome\Application\chrome.exe",
    r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe",
    "/usr/bin/google-chrome", "/usr/bin/chromium",
] if os.path.exists(p)), None)


# ─────────────────────────── el que es captura ───────────────────────────
# nom del fitxer, guio (veure DRIVER), i qui es retalla (buit = la pantalla).
# Captures que acaben amb un pam de fons buit: es talla, que al manual nomes
# hi fa nosa.
TRIM = set()

# nom del fitxer, guio (veure DRIVER), que es retalla (buit = la pantalla
# sencera) i, si cal, una pantalla mes alta que la d'un telefon: n'hi ha que no
# hi caben i el que importa no es que surtin tallades sino que es vegin senceres.
# Des del dia del canvi (2026-11-23) son les pantalles del disseny nou.
SHOTS = [
    ("inici",          "inici",      "",                    990),
    ("menu",           "menu",       "",                    1530),
    ("visita-nova",    "visitanova", "#newBack .modal",     1450),
    ("visita",         "fitxa",      "",                    0),
    ("menu-visita",    "mes",        "#m2MoreBack .modal",  1500),
    ("registre",       "registre",   "",                    1110),
    ("entrada-nova",   "compose",    ".input-bar",          0),
    ("entrada-editar", "editar",     "#editBack .modal",    900),
    ("menu-informe",   "informe",    "#expMenu",            900),
    ("full-hores",     "hores",      "#tsBack .modal|#tsRows", 1700),
    ("usuaris",        "usuaris",    "#usrBack .modal",     640),
    ("configuracio",   "cfg",        "#cfgBack .modal",     3400),
]


DRIVER = r"""
/* ---- captures del manual: nomes al _shot.html, que no es publica ---- */
window.__SHOT=(function(){
  var q={};(location.hash||"").replace(/^#/,"").split("&").forEach(function(p){
    var i=p.indexOf("=");if(i<0){q[p]=1}else{q[p.slice(0,i)]=decodeURIComponent(p.slice(i+1))}});
  /* L'idioma de l'app es llegeix en arrencar i la pagina es tradueix abans
     que aquest guio corri: per aixo es desa en una passada a part, abans de les
     captures d'aquell idioma (vegeu main), i cada captura ja arrenca amb ell. */
  if(q.setlang){
    try{localStorage.setItem(LS_UILANG,q.setlang)}catch(e){}
    document.documentElement.setAttribute("data-shot","1");
    return null;
  }
  if(!q.shot)return null;
  /* Les dades d'exemple, en l'idioma de la captura. La clau es el text en
     catala, que es el que hi ha escrit mes avall; el que no hi surt (noms de
     persones i d'empreses, ciutats, numeros) es queda igual en tots tres. */
  var LG=(q.lang==="es"||q.lang==="en")?q.lang:"ca";
  var TX={es:{
    "Envasadora LE-400":"Envasadora LE-400","Cap de manteniment":"Jefe de mantenimiento",
    "Arribada":"Llegada",
    "Arribada a planta. Revisió de l'estat de la línia amb el cap de manteniment. La màquina està aturada des de divendres.":
      "Llegada a planta. Revisión del estado de la línea con el jefe de mantenimiento. La máquina está parada desde el viernes.",
    "Cinta d'entrada":"Cinta de entrada",
    "La cinta d'entrada patina en arrencar en fred. El rodet tensor té joc axial i el coixinet fa soroll.":
      "La cinta de entrada patina al arrancar en frío. El rodillo tensor tiene juego axial y el rodamiento hace ruido.",
    "Canviat el coixinet del rodet tensor i tornada a tensar la cinta. Tres arrencades en fred sense patinar.":
      "Cambiado el rodamiento del rodillo tensor y vuelta a tensar la cinta. Tres arranques en frío sin patinar.",
    "Grup de segellat":"Grupo de sellado",
    "La resistència del grup de segellat arriba a temperatura 40 s més tard del que toca. Encara segella bé, però caldrà canviar-la a la propera revisió.":
      "La resistencia del grupo de sellado llega a temperatura 40 s más tarde de lo debido. Todavía sella bien, pero habrá que cambiarla en la próxima revisión.",
    "Recanvis":"Recambios",
    "Portar dos coixinets de recanvi la propera vegada: aqui no en tenen i el magatzem queda lluny.":
      "Llevar dos rodamientos de recambio la próxima vez: aquí no tienen y el almacén queda lejos.",
    "Proves":"Pruebas",
    "Proves amb producte després del canvi del coixinet.":"Pruebas con producto después del cambio del rodamiento.",
    "Dues hores de producció sense aturades. La línia queda en marxa.":"Dos horas de producción sin paradas. La línea queda en marcha.",
    "Tancadora TC-12":"Cerradora TC-12","Producció":"Producción",
    "Posada en marxa de la tancadora nova.":"Puesta en marcha de la cerradora nueva.",
    "Indústries d'Exemple, S.L.":"Industrias de Ejemplo, S.L.",
    "Drive connectat":"Drive conectado",
    "Field Service Log \u203a Arxiu":"Field Service Log \u203a Archivo",
    "Full de despeses.xlsx":"Hoja de gastos.xlsx","Informe de servei.docx":"Informe de servicio.docx",
    "Client":"Cliente","M\u00e0quina":"M\u00e1quina","T\u00e8cnic":"T\u00e9cnico","Dia":"D\u00eda","Des de":"Desde","Feina":"Trabajo",
    "Descripci\u00f3 de la intervenci\u00f3":"Descripci\u00f3n de la intervenci\u00f3n","Estat final":"Estado final","Signatura del client":"Firma del cliente",
    "Omplidora":"Llenadora","Etiquetadora":"Etiquetadora","Fi de l\u00ednia":"Fin de l\u00ednea","Climatitzaci\u00f3":"Climatizaci\u00f3n",
    "EXEMPLE":"EJEMPLO","logo-exemple.png":"logo-ejemplo.png"
  },en:{
    "Envasadora LE-400":"Packing machine LE-400","Cap de manteniment":"Maintenance manager",
    "Arribada":"Arrival",
    "Arribada a planta. Revisió de l'estat de la línia amb el cap de manteniment. La màquina està aturada des de divendres.":
      "Arrival at the plant. Review of the line's condition with the maintenance manager. The machine has been stopped since Friday.",
    "Cinta d'entrada":"Infeed belt",
    "La cinta d'entrada patina en arrencar en fred. El rodet tensor té joc axial i el coixinet fa soroll.":
      "The infeed belt slips on a cold start. The tension roller has axial play and the bearing is noisy.",
    "Canviat el coixinet del rodet tensor i tornada a tensar la cinta. Tres arrencades en fred sense patinar.":
      "Replaced the tension roller bearing and re-tensioned the belt. Three cold starts without slipping.",
    "Grup de segellat":"Sealing unit",
    "La resistència del grup de segellat arriba a temperatura 40 s més tard del que toca. Encara segella bé, però caldrà canviar-la a la propera revisió.":
      "The sealing unit's heater reaches temperature 40 s later than it should. It still seals well, but it will need replacing at the next service.",
    "Recanvis":"Spare parts",
    "Portar dos coixinets de recanvi la propera vegada: aqui no en tenen i el magatzem queda lluny.":
      "Bring two spare bearings next time: they have none here and the warehouse is far away.",
    "Proves":"Tests",
    "Proves amb producte després del canvi del coixinet.":"Tests with product after the bearing change.",
    "Dues hores de producció sense aturades. La línia queda en marxa.":"Two hours of production without stops. The line is left running.",
    "Tancadora TC-12":"Seamer TC-12","Producció":"Production",
    "Posada en marxa de la tancadora nova.":"Commissioning of the new seamer.",
    "Indústries d'Exemple, S.L.":"Example Industries Ltd",
    "Drive connectat":"Drive connected",
    "Field Service Log \u203a Arxiu":"Field Service Log \u203a Archive",
    "Full de despeses.xlsx":"Expense sheet.xlsx","Informe de servei.docx":"Service report.docx",
    "Client":"Customer","M\u00e0quina":"Machine","T\u00e8cnic":"Technician","Dia":"Day","Des de":"From","Feina":"Work",
    "Descripci\u00f3 de la intervenci\u00f3":"Description of intervention","Estat final":"Final situation","Signatura del client":"Customer signature",
    "Omplidora":"Filler","Etiquetadora":"Labeller","Fi de l\u00ednia":"End of line","Climatitzaci\u00f3":"Air conditioning",
    "EXEMPLE":"EXAMPLE","logo-exemple.png":"logo-example.png"
  }};
  function tx(s){var t=TX[LG];return (t&&Object.prototype.hasOwnProperty.call(t,s))?t[s]:s}
  /* El tema clar es una classe a <html>; el fosc, que no hi sigui. */
  document.documentElement.classList.toggle("light",!!q.light);

  /* Sense aixo una finestra surt a mitja entrada: s'obren amb una transicio i
     la captura les enxampava pel cami. I la barra d'instal.lar l'app no te res
     a dir en un manual. */
  var st=document.createElement("style");
  st.textContent="*,*::before,*::after{transition:none!important;animation:none!important}"
    +"#instBar{display:none!important}";
  document.head.appendChild(st);

  function iso(d,h,m){return new Date(2026,2,d,h,m,0).toISOString()}
  function demo(){
    return [{
      id:"demo1",client:"Indústries Vallès, S.A.",project:"P-2614",
      machine:tx("Envasadora LE-400"),machineNo:"LE400-1182",year:"2019",
      location:"Sabadell",tech:"Marc Soler",type:"maintenance",
      contact:"Jordi Pla",contactRole:tx("Cap de manteniment"),
      contactPhone:"937 001 122",contactEmail:"jpla@valles.cat",
      status:"open",createdAt:iso(10,7,40),startAt:"",notes:"",
      entries:[
        {id:"e1",ts:iso(10,8,15),severity:"info",tag:tx("Arribada"),
         text:tx("Arribada a planta. Revisió de l'estat de la línia amb el cap de manteniment. La màquina està aturada des de divendres."),images:[]},
        {id:"e2",ts:iso(10,9,30),severity:"issue",tag:tx("Cinta d'entrada"),
         text:tx("La cinta d'entrada patina en arrencar en fred. El rodet tensor té joc axial i el coixinet fa soroll."),images:[]},
        {id:"e3",ts:iso(10,11,5),severity:"ok",tag:tx("Cinta d'entrada"),
         text:tx("Canviat el coixinet del rodet tensor i tornada a tensar la cinta. Tres arrencades en fred sense patinar."),images:[]},
        {id:"e4",ts:iso(10,12,20),severity:"warning",tag:tx("Grup de segellat"),
         text:tx("La resistència del grup de segellat arriba a temperatura 40 s més tard del que toca. Encara segella bé, però caldrà canviar-la a la propera revisió."),images:[]},
        /* Una d'interna: al manual hi surt dues vegades, al registre (que es on
           s'explica que no van a l'informe) i al menu de l'informe, que nomes
           ofereix l'informe intern si la visita en te cap. */
        {id:"e5",ts:iso(10,12,45),severity:"info",tag:tx("Recanvis"),
         text:tx("Portar dos coixinets de recanvi la propera vegada: aqui no en tenen i el magatzem queda lluny."),images:[],intern:true},
        /* Un segon dia, perque el full d'hores tingui mes d'una fila proposada. */
        {id:"e6",ts:iso(11,8,5),severity:"info",tag:tx("Proves"),
         text:tx("Proves amb producte després del canvi del coixinet."),images:[]},
        {id:"e7",ts:iso(11,13,10),severity:"ok",tag:tx("Proves"),
         text:tx("Dues hores de producció sense aturades. La línia queda en marxa."),images:[]}
      ]
    },{
      /* Una de preparada i una d'un altre tecnic: la llista d'Inici i la
         d'usuaris ensenyen aixi el que te de nou la vista d'administrador. */
      id:"demo2",client:"Conserves del Nord, S.L.",project:"P-2630",
      machine:tx("Tancadora TC-12"),machineNo:"TC12-0457",year:"2021",
      location:"Girona",tech:"Laia Puig",type:"commissioning",
      contact:"Anna Roca",contactRole:tx("Producció"),contactPhone:"",contactEmail:"",
      status:"open",createdAt:iso(12,9,0),startAt:"",notes:"",entries:[],
      order:{by:"Marc Soler",dev:"dshot",at:iso(12,9,0),from:"2026-03-23",to:"2026-03-26",
             note:tx("Posada en marxa de la tancadora nova.")}
    }];
  }

  /* Una llicencia d'exemple amb els tres moduls que es venen (despeses,
     full d'hores i manuals de recanvis) i el rol
     d'administrador: sense ella no hi hauria ni full d'hores ni llista
     d'usuaris per ensenyar. No porta el modul privat del calendari, que no es
     part del producte i no ha de sortir en un manual. */
  function base(){
    isLoggedIn=true;driveEmail="empresa@example.com";
    lic={n:tx("Indústries d'Exemple, S.L."),x:"2027-12-31",s:5,i:"2026-01-01",f:["exp","ts","man"],r:"adm"};licReady=true;
    try{localStorage.setItem(LSP+"me","Marc Soler");localStorage.setItem(LSP+"devid","dshot");
      localStorage.setItem(LSP+"exon","1");
      /* El perfil del Chrome es conserva d'una passada a l'altra, i la captura
         "cfg" (l'ultima) hi deixa les etiquetes d'exemple de l'empresa: sense
         treure-les, a la passada seguent el camp Etiqueta de les altres
         captures sortiria amb la llista de l'empresa i no amb les de l'app. */
      try{var c0=JSON.parse(localStorage.getItem(LSP+"cfg")||"null");
        if(c0&&c0.tags){delete c0.tags;localStorage.setItem(LSP+"cfg",JSON.stringify(c0))}}catch(e0){}
      localStorage.setItem(LSP+"usr",JSON.stringify({v:1,dev:{
        dshot:{name:"Marc Soler",role:"adm",at:new Date().toISOString(),ver:APP_VERSION,plat:"Windows",err:0,q:0},
        d2:{name:"Laia Puig",role:"tec",at:new Date().toISOString(),ver:APP_VERSION,plat:"Android",err:1,errAt:new Date(Date.now()-3600000).toISOString(),q:2},
        d3:{name:"Pau Ferrer",role:"tec",at:new Date(Date.now()-2*86400000).toISOString(),ver:APP_VERSION,plat:"Android",err:0,q:0}
      },man:{},gone:{}}))}catch(e){}
    sessions=demo();aid=null;
    try{licApply()}catch(e){}
    renderAll();updateAuthUI();
    try{setSyncSt("ok",tx("Drive connectat"))}catch(e){}
    var ib=$$("instBar");if(ib)ib.style.display="none";
  }
  function top(){var la=$$("logArea");if(la)la.scrollTop=0;if(la&&la.parentNode)la.parentNode.scrollTop=0}

  var S={
    inici:function(){base();nvGo("home")},
    menu:function(){base();nvGo("menu")},
    visitanova:function(){base();nvGo("home");openNewModal()},
    fitxa:function(){base();nvOpen("demo1","fitxa")},
    /* El registre s'obre per baix, a l'ultima entrada; per al manual interessa
       veure'l pel principi, que es per on es llegeix. */
    registre:function(){
      base();
      /* Nomes per a aquesta: els dies es pleguen i l'ultim es l'obert. El dia
         que ensenya mes coses es el 10, aixi que les dues entrades de l'11
         passen a ser d'un dia abans, plegat, amb una cosa resolta. */
      sessions[0].entries.forEach(function(e){
        if(e.id!=="e6"&&e.id!=="e7")return;
        e.ts=iso(9,e.id==="e6"?8:13,e.id==="e6"?5:10);
        if(e.id==="e6"){e.severity="warning";e.fix={severity:"ok",text:"",images:[],ts:iso(9,9,0)}}
      });
      sessions[0].entries.sort(function(a,b){return a.ts<b.ts?-1:1});
      nvOpen("demo1","log");top()},
    compose:function(){base();nvOpen("demo1","log");top();m2Show("compose")},
    editar:function(){base();nvOpen("demo1","log");openEdit("e2")},
    mes:function(){base();nvOpen("demo1","fitxa");openM2More()},
    informe:function(){base();nvOpen("demo1","fitxa");var b=$$("nvRep");if(!b)throw new Error("no hi ha el boto de l'informe");b.click()},
    hores:function(){base();nvOpen("demo1","fitxa");openTimesheet()},
    usuaris:function(){base();nvGo("menu");usrOpen()},
    /* La finestra de la configuracio de l'empresa, amb valors d'exemple: una
       clau inventada, una carpeta, uns criteris i una llicencia de tecnics que
       nomes es un text amb la forma d'una llicencia (no l'ha signada ningu). */
    cfg:function(){
      base();
      function b64(o){return btoa(unescape(encodeURIComponent(JSON.stringify(o)))).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"")}
      try{
        localStorage.setItem(LSP+"gem","AQ.clau-d-exemple-0000");
        localStorage.setItem(LSP+"arxdrive",JSON.stringify({id:"exemple",name:tx("Field Service Log \u203a Arxiu")}));
        localStorage.setItem(LSP+"lictec","FSL1."+b64({n:tx("Indústries d'Exemple, S.L."),x:"2027-12-31",s:5,i:"2026-01-01",f:["exp","ts","man"],r:"tec"})+".AAAA");
        localStorage.setItem(LSP+"cfg",JSON.stringify({at:"2026-11-30T09:15:00.000Z",by:"Marc Soler",gem:true,
          tsCols:["wk","date","day","vi","i","f","vf","travel","work","total"],tpl:tx("Full de despeses.xlsx"),lic:true,
          arx:tx("Field Service Log \u203a Arxiu"),ptCrit:{oee:"85",avail:"90",perf:"",rej:"1"},exOn:true}));      /* sense etiquetes propies: s'hi veuen les sis de l'app */
      }catch(e){}
      exTplMem={name:tx("Full de despeses.xlsx"),at:"2026-11-30T09:15:00.000Z",buf:new ArrayBuffer(8)};
      /* la plantilla dels informes: nomes el nom i les caselles que hi hauria trobat */
      rpTplMem={name:tx("Informe de servei.docx"),at:"2026-11-30T09:15:00.000Z",buf:new ArrayBuffer(8)};
      /* el logo dels documents: un d'inventat, dibuixat aqui mateix */
      try{
        var lc=document.createElement("canvas");lc.width=330;lc.height=90;
        var lx=lc.getContext("2d");lx.fillStyle="#fff";lx.fillRect(0,0,330,90);
        lx.fillStyle="#0B6E4F";lx.beginPath();lx.arc(45,45,43,0,7);lx.fill();
        lx.fillStyle="#F2A900";lx.fillRect(29,29,32,32);
        lx.fillStyle="#12324A";lx.font="bold 46px Arial";lx.fillText(tx("EXEMPLE"),104,62);
        coLogoMem={name:tx("logo-exemple.png"),data:lc.toDataURL("image/png"),w:330,h:90};
      }catch(e){}
      nvGo("menu");
      cfgWinOpen().then(function(){
        if(!cfgW||!cfgW.rt)return;
        cfgW.rt.info={marks:[],unknown:[]};
        cfgW.rt.slots=[["Client","side","client"],["M\u00e0quina","side","maquina"],["T\u00e8cnic","side","tecnic"],["Dia","col","dia"],["Des de","col","de"],["Feina","col","feina_dia"],
          ["Descripci\u00f3 de la intervenci\u00f3","under","notes"],["Estat final","under",""],["Signatura del client","line","signatura_client"]]
          .map(function(x){return {label:tx(x[0]),l:x[0],kind:x[1],k:x[2],sample:false}});
        cfgWinPaint();
      });
    }
  };

  /* El boot de debo s'ha tret d'aquest fitxer (veure build()): llegeix les
     sessions de l'IndexedDB i aqui no hi ha res a llegir. Ho pintem tot de cop
     i avisem amb data-shot, que es el que espera el guio de fora — un moment
     mes tard, que hi ha finestres que acaben d'omplir-se soles. */
  try{S[q.shot]()}catch(e){document.documentElement.setAttribute("data-shot-error",e.message)}
  setTimeout(function(){document.documentElement.setAttribute("data-shot","1")},700);
  return S;
})();
"""


def build():
    """L'index.html amb el guio a dins i sense res que no acabi mai."""
    s = io.open(SRC, encoding="utf-8", newline="").read()
    # El service worker no pinta res en una captura i es queda viu entre proves.
    s = s.replace('if("serviceWorker" in navigator){', 'if(false){')
    # Fora el boot asincron sencer (IndexedDB, Drive, la cua de pujades).
    a = s.index('$$("content").innerHTML="<div class=\\"empty\\"><span class=\\"spinner\\"></span>')
    b = s.index("\n})();", s.index("(async function(){", a))
    s = s[:a] + "/* el boot s'ha retirat per a les captures */\n" + s[b + len("\n})();"):]
    lines = s.split("\n")
    i = max(k for k, l in enumerate(lines) if l.rstrip() == "})();")
    lines.insert(i, DRIVER)
    # El guio canvia el codi de l'app, i la politica de contingut de la pagina
    # nomes deixa executar els blocs dels quals porta l'empremta: la copia
    # necessita les seves (vegeu tools/csp.py).
    import csp
    io.open(GEN, "w", encoding="utf-8", newline="").write(csp.fix("\n".join(lines)))


# ───────────────────── el minim del DevTools Protocol ─────────────────────
class WS(object):
    """Un WebSocket de joguina: text cap enfora, text cap endins, prou."""

    def __init__(self, url, timeout=60):
        host_port, _, path = url[5:].partition("/")
        host, _, port = host_port.partition(":")
        self.sock = socket.create_connection((host, int(port or 80)), timeout)
        self.sock.settimeout(timeout)
        key = base64.b64encode(os.urandom(16)).decode()
        self.sock.sendall(("GET /%s HTTP/1.1\r\nHost: %s\r\nUpgrade: websocket\r\n"
                           "Connection: Upgrade\r\nSec-WebSocket-Key: %s\r\n"
                           "Sec-WebSocket-Version: 13\r\n\r\n"
                           % (path, host_port, key)).encode())
        buf = b""
        while b"\r\n\r\n" not in buf:
            buf += self._raw(1)
        assert b"101" in buf.split(b"\r\n")[0], buf[:200]
        self.rest = buf.split(b"\r\n\r\n", 1)[1]

    def _raw(self, n):
        out = b""
        while len(out) < n:
            c = self.sock.recv(max(1, min(65536, n - len(out))))
            if not c:
                raise IOError("websocket tancat")
            out += c
        return out

    def _read(self, n):
        if not self.rest:
            return self._raw(n)
        take, self.rest = self.rest[:n], self.rest[n:]
        return take if len(take) == n else take + self._raw(n - len(take))

    def send(self, text):
        data = text.encode("utf-8")
        head, n = bytearray([0x81]), len(data)
        if n < 126:
            head.append(0x80 | n)
        elif n < 65536:
            head.append(0x80 | 126); head += struct.pack(">H", n)
        else:
            head.append(0x80 | 127); head += struct.pack(">Q", n)
        mask = os.urandom(4)
        head += mask
        self.sock.sendall(bytes(head) + bytes(b ^ mask[i % 4] for i, b in enumerate(data)))

    def recv(self):
        parts = []
        while True:
            b0, b1 = self._read(2)
            fin, op, n = b0 & 0x80, b0 & 0x0F, b1 & 0x7F
            if n == 126:
                n = struct.unpack(">H", self._read(2))[0]
            elif n == 127:
                n = struct.unpack(">Q", self._read(8))[0]
            if b1 & 0x80:
                self._read(4)
            payload = self._read(n) if n else b""
            if op == 0x8:
                raise IOError("el Chrome ha tancat la connexio")
            if op in (0x9, 0xA):
                continue
            parts.append(payload)
            if fin:
                return b"".join(parts).decode("utf-8", "replace")

    def close(self):
        try:
            self.sock.close()
        except Exception:
            pass


class Chrome(object):
    def __init__(self, exe, port=9333, lang="ca"):
        prof = os.path.join(os.environ.get("TEMP", "/tmp"), "fsl-captures-profile")
        self.proc = subprocess.Popen(
            [exe, "--headless", "--disable-gpu", "--hide-scrollbars", "--no-first-run",
             "--no-default-browser-check", "--disable-extensions", "--lang=" + CHROME_LANG.get(lang, lang),
             "--remote-debugging-port=%d" % port, "--user-data-dir=" + prof, "about:blank"],
            stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        self.ws, self._id, err = None, 0, None
        for _ in range(150):
            try:
                # /json/new vol un PUT a les versions noves; la pestanya en blanc
                # amb que s'obre el Chrome ja ens serveix i surt a /json/list.
                lst = json.loads(urllib.request.urlopen(
                    "http://127.0.0.1:%d/json/list" % port, timeout=2).read().decode())
                tgt = next(t for t in lst if t.get("type") == "page" and t.get("webSocketDebuggerUrl"))
                self.ws = WS(tgt["webSocketDebuggerUrl"])
                return
            except Exception as e:
                err = e
                time.sleep(0.2)
        raise RuntimeError("el Chrome no ha obert el port de depuracio: %r" % (err,))

    def call(self, method, **params):
        self._id += 1
        mine = self._id
        self.ws.send(json.dumps({"id": mine, "method": method, "params": params}))
        while True:
            msg = json.loads(self.ws.recv())
            if msg.get("id") == mine:
                if "error" in msg:
                    raise RuntimeError("%s: %s" % (method, msg["error"]))
                return msg.get("result", {})

    def eval(self, expr):
        r = self.call("Runtime.evaluate", expression=expr, returnByValue=True, awaitPromise=True)
        if r.get("exceptionDetails"):
            raise RuntimeError(json.dumps(r["exceptionDetails"])[:300])
        return r["result"].get("value")

    def close(self):
        try:
            self.call("Browser.close")
        except Exception:
            pass
        if self.ws:
            self.ws.close()
        try:
            self.proc.wait(timeout=10)
        except Exception:
            self.proc.kill()


# ──────────────────────────────── captura ────────────────────────────────
def wait_ready(c, what):
    for _ in range(200):
        # Mentre la pagina es canvia no hi ha ni document ni context on avaluar:
        # els errors d'aquests instants no volen dir res.
        try:
            if c.eval("(document.documentElement&&document.documentElement.dataset.shot)||''"):
                return
        except RuntimeError:
            pass
        time.sleep(0.05)
    raise RuntimeError("la pagina no ha arribat a punt: " + what)


def set_lang(c, lang):
    """Deixa l'app en aquest idioma per a les captures que venen (vegeu DRIVER)."""
    c.call("Page.navigate", url="http://localhost:%d/_shot.html?n=0%s#setlang=%s" % (PORT, lang, lang))
    wait_ready(c, "idioma " + lang)


def capture(c, shot, sel, light, n, height=0, lang="ca"):
    c.call("Emulation.setDeviceMetricsOverride", width=W, height=height or H,
           deviceScaleFactor=DSF, mobile=True)
    # Sense aixo, handheld() es fals i la barra de l'entrada surt amb el boto de
    # la carpeta en comptes del de la camera: el contrari del que veu qui llegeix.
    c.call("Emulation.setTouchEmulationEnabled", enabled=True, maxTouchPoints=5)
    url = "http://localhost:%d/_shot.html?n=%d#shot=%s&lang=%s%s" % (PORT, n, shot, lang, "&light" if light else "")
    c.call("Page.navigate", url=url)
    wait_ready(c, shot)
    got = c.eval("document.documentElement.lang||''")
    if got != lang:
        raise RuntimeError("la captura %s havia de sortir en '%s' i l'app es en '%s'" % (shot, lang, got))
    bad = c.eval("document.documentElement.dataset.shotError||''")
    if bad:
        raise RuntimeError("el guio %s ha petat: %s" % (shot, bad))
    c.eval("document.activeElement&&document.activeElement.blur()")  # res de cursors parpellejant

    clip = None
    if sel:
        # "A" es l'element A sencer; "A|B" va de dalt de l'A fins a baix del B,
        # per retallar el tros d'una finestra que explica el pas que toca.
        top, _, bot = sel.partition("|")
        r = c.eval("(function(){var a=document.querySelector(%s),b=document.querySelector(%s);"
                   "if(!a||!b)return null;var p=a.getBoundingClientRect(),q=b.getBoundingClientRect();"
                   "return {x:p.left,y:p.top,width:p.width,height:q.bottom-p.top}})()"
                   % (json.dumps(top), json.dumps(bot or top)))
        if not r:
            raise RuntimeError("no hi ha cap %s a %s" % (sel, shot))
        # Cap endins: un rectangle que acaba en 283,6 px agafa, arrodonit cap
        # enfora, una tira del que hi ha al darrere.
        x0, y0 = math.ceil(r["x"]), math.ceil(r["y"])
        x1, y1 = math.floor(r["x"] + r["width"]), math.floor(r["y"] + r["height"])
        clip = {"x": x0, "y": y0, "width": x1 - x0, "height": y1 - y0, "scale": 1}
    args = {"format": "png", "captureBeyondViewport": False}
    if clip:
        args["clip"] = clip
    return base64.b64decode(c.call("Page.captureScreenshot", **args)["data"])


def trim_bottom(im, pad=24):
    """Treu el fons llis del final, deixant-hi un marge."""
    last = im.crop((0, im.height - 1, im.width, im.height)).tobytes()
    y = im.height - 1
    while y > 1 and im.crop((0, y - 1, im.width, y)).tobytes() == last:
        y -= 1
    return im if y >= im.height - pad else im.crop((0, 0, im.width, min(im.height, y + pad)))


def main(argv=None):
    argv = list(argv or [])
    langs = LANGS
    if "--lang" in argv:
        i = argv.index("--lang")
        if i + 1 >= len(argv) or argv[i + 1] not in LANGS + ["all"]:
            sys.exit("--lang vol un d'aquests: " + ", ".join(LANGS + ["all"]))
        if argv[i + 1] != "all":
            langs = [argv[i + 1]]
        del argv[i:i + 2]
    only = argv or None
    if not CHROME:
        sys.exit("no trobo el Chrome ni l'Edge")
    try:
        socket.create_connection(("localhost", PORT), 2).close()
    except Exception:
        sys.exit("el servidor estatic del port %d no respon (preview_start 'static')" % PORT)
    from PIL import Image

    jobs = [s for s in SHOTS if not only or s[0] in only]
    if not jobs:
        sys.exit("cap captura amb aquest nom: " + ", ".join(s[0] for s in SHOTS))
    build()
    n = 0
    try:
        for lang in langs:
            out = out_dir(lang)
            if not os.path.isdir(out):
                os.makedirs(out)
            # Un Chrome per idioma: el del navegador tambe compta (dates i hores
            # que l'app escriu amb el format del sistema).
            c = Chrome(CHROME, lang=lang)
            try:
                c.call("Page.enable")
                set_lang(c, lang)
                for name, shot, sel, height in jobs:
                    for light in (True, False):
                        n += 1
                        png = capture(c, shot, sel, light, n, height, lang)
                        im = Image.open(io.BytesIO(png)).convert("RGB")
                        if name in TRIM:
                            im = trim_bottom(im)
                        path = os.path.join(out, "%s-%s.webp" % (name, "clar" if light else "fosc"))
                        im.save(path, "WEBP", quality=82, method=6)
                        print("%s %-22s %-5s %4dx%-5d %6.1f kB" % (
                            lang, name, "clar" if light else "fosc", im.width, im.height,
                            os.path.getsize(path) / 1024.0))
            finally:
                c.close()
    finally:
        if os.path.exists(GEN):
            os.remove(GEN)


if __name__ == "__main__":
    main(sys.argv[1:])
