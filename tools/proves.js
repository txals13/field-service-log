/* THE TESTS OF THE MERGE BETWEEN DEVICES (2026-11-26).

   Run by tools/proves.py, which loads a copy of index.html with a hook into
   the app's own scope (window.__fsl) and this file after it. Nothing here is
   part of the app and the copy is never published.

   What is tested is what loses somebody's work if it breaks, and what nobody
   can check by looking at a screen: two copies of one visit made one
   (mergeSessionLists > visitMerge), how a change is noted down in the first
   place (stampChanged), the expenses, the deletion notes, the history file
   and the list of users. Every test builds its own made-up visits: no client,
   no machine, no person is real.

   The app's clock is replaced while this runs (`now`), so every stamp is a
   known minute: at(10) is ten minutes after the start. The app never edits a
   visit in place — it replaces the object — and the tests do the same, since
   that is exactly what stampChanged looks at. */
(function(){
  "use strict";
  var R=[],group="";
  function done(extra){window.__proves=Object.assign({done:true,results:R},extra||{})}
  if(typeof window.__fsl!=="function"){done({fatal:"the hook into the app is missing"});return}
  var app=window.__fsl;

  // ── a tiny test bench ──
  function grup(n){group=n}
  function prova(name,fn){
    try{fn();R.push({g:group,n:name,ok:true})}
    catch(e){R.push({g:group,n:name,ok:false,m:String((e&&e.message)||e)})}
  }
  function canon(x){   // the same content gives the same text, whatever order the keys came in
    if(Array.isArray(x))return x.map(canon);
    if(x&&typeof x==="object"){var o={};Object.keys(x).sort().forEach(function(k){o[k]=canon(x[k])});return o}
    return x;
  }
  function txt(x){return JSON.stringify(canon(x))}
  function igual(got,want,what){if(txt(got)!==txt(want))throw new Error((what?what+": ":"")+"esperat "+txt(want)+", ha sortit "+txt(got))}
  function cert(v,what){if(!v)throw new Error(what||"havia de ser cert")}
  function clone(x){return JSON.parse(JSON.stringify(x))}   // what a trip through Drive does to a visit

  // ── the app's functions, and its clock ──
  var F={};
  ["mergeSessionLists","visitMerge","exMergeVisit","goneBlocks","histMerge","usrMerge","markSeen","stampChanged","sStamp","zeroHist"]
    .forEach(function(n){F[n]=app(n)});
  var T0=Date.UTC(2026,0,10,8,0,0),minute=0;
  function at(m){return new Date(T0+m*60000).toISOString()}
  window.__clock=function(){return at(minute)};
  var realNow=app("now");
  app("now=function(){return window.__clock()}");
  function setS(l){window.__s=l;app("sessions=window.__s")}
  function getS(){return app("sessions")}

  // ── made-up data ──
  function ent(id,m,text,extra){return Object.assign({id:id,ts:at(m),text:text||id,severity:"info"},extra||{})}
  function visit(extra){
    return Object.assign({id:"v1",client:"Client de prova",machine:"Màquina de prova",status:"open",
      createdAt:at(0),updatedAt:at(0),notes:"",entries:[ent("e1",0,"primera")]},extra||{});
  }
  // What one device does to a visit at minute `m`: it holds its own copy, puts
  // a NEW object in its place, and saves — which is when the change is stamped.
  function change(v,m,fn){
    var mine=clone(v);
    setS([mine]);F.markSeen();
    var next=fn(mine);
    minute=m;setS([next]);F.stampChanged();
    return getS()[0];
  }
  function withEntry(e,m){return function(v){return Object.assign({},v,{entries:v.entries.concat([e]),updatedAt:at(m)})}}
  function withField(k,val,m,quiet){return function(v){var o=Object.assign({},v);o[k]=val;if(!quiet)o.updatedAt=at(m);return o}}
  // Two copies meet at minute 1000, well after everything else.
  function merge(a,b){minute=1000;return F.mergeSessionLists([clone(a)],[clone(b)])[0]}
  function ids(v){return (v.entries||[]).map(function(e){return e.id})}
  function content(v){var o=clone(v);delete o.modAt;delete o.updatedAt;return o}

  try{
    // ─────────────────────────────────────────────────────────────────────
    grup("Com s'apunta un canvi");
    prova("una entrada nova queda marcada amb l'hora, i les que ja hi eren no",function(){
      var a=change(visit(),10,withEntry(ent("e2",5),10));
      igual(a.entries.filter(function(e){return e.id==="e2"})[0].mAt,at(10),"mAt de la nova");
      cert(!a.entries.filter(function(e){return e.id==="e1"})[0].mAt,"l'entrada vella no ha de rebre marca");
      igual(a.modAt,at(10),"modAt de la visita");
    });
    prova("treure una entrada deixa una marca d'esborrat",function(){
      var v=visit({entries:[ent("e1",0),ent("e2",1)]});
      var a=change(v,10,function(x){return Object.assign({},x,{entries:x.entries.filter(function(e){return e.id!=="e2"}),updatedAt:at(10)})});
      igual(a.entGone,[{id:"e2",at:at(10)}]);
    });
    prova("un camp canviat queda apuntat amb l'hora, i els altres no",function(){
      var a=change(visit(),10,withField("notes","hola",10));
      igual(a.fAt,{notes:at(10)});
    });
    prova("el que arriba de Drive no compta com un canvi d'aquest aparell",function(){
      var v=clone(visit());
      setS([v]);F.markSeen();minute=10;F.stampChanged();
      cert(!getS()[0].modAt,"no ha de quedar marcada com a canviada");
    });

    // ─────────────────────────────────────────────────────────────────────
    grup("Dues còpies d'una visita");
    prova("una visita que només té un aparell es conserva",function(){
      var l=F.mergeSessionLists([visit({id:"v1"})],[visit({id:"v2"})]);
      igual(l.map(function(x){return x.id}).sort(),["v1","v2"]);
    });
    prova("dues persones afegeixen una entrada cadascuna: es conserven totes dues",function(){
      var base=visit(),a=change(base,10,withEntry(ent("eA",5),10)),b=change(base,20,withEntry(ent("eB",7),20));
      igual(ids(merge(a,b)),["e1","eA","eB"],"A amb B");
      igual(ids(merge(b,a)),["e1","eA","eB"],"B amb A");
    });
    prova("les entrades queden per ordre d'hora després de fusionar",function(){
      var base=visit(),a=change(base,10,withEntry(ent("tard",50),10)),b=change(base,20,withEntry(ent("aviat",3),20));
      igual(ids(merge(a,b)),["e1","aviat","tard"]);
    });
    prova("una entrada esborrada en un aparell no torna, encara que l'altre sigui més nou",function(){
      var base=visit({entries:[ent("e1",0),ent("e2",1)]});
      var a=change(base,10,function(x){return Object.assign({},x,{entries:x.entries.filter(function(e){return e.id!=="e2"}),updatedAt:at(10)})});
      var b=change(base,20,withField("notes","mentrestant",20));
      igual(ids(merge(a,b)),["e1"],"A amb B");
      igual(ids(merge(b,a)),["e1"],"B amb A");
    });
    prova("una entrada vella que falta a la còpia nova no ressuscita",function(){
      var w=visit({entries:[ent("e1",0)],modAt:at(20)});
      var o=visit({entries:[ent("e1",0),ent("vella",1)],modAt:at(10)});
      igual(ids(merge(o,w)),["e1"]);
    });
    prova("la mateixa entrada editada als dos aparells: guanya l'última edició",function(){
      var base=visit();
      function edit(text,m){return function(v){return Object.assign({},v,{entries:[Object.assign({},v.entries[0],{text:text})],updatedAt:at(m)})}}
      var a=change(base,10,edit("la d'A",10)),b=change(base,20,edit("la de B",20));
      igual(merge(a,b).entries[0].text,"la de B","A amb B");
      igual(merge(b,a).entries[0].text,"la de B","B amb A");
    });
    prova("l'última edició d'una entrada guanya encara que la seva visita sigui la còpia més vella",function(){
      var base=visit();
      function edit(text,m){return function(v){return Object.assign({},v,{entries:[Object.assign({},v.entries[0],{text:text})],updatedAt:at(m)})}}
      var a=change(base,10,edit("la d'A",10)),b=change(base,20,edit("la de B",20));
      a=change(a,30,withField("notes","nota d'A",30));          // A's copy is now the later visit
      var m=merge(a,b);
      igual(m.entries[0].text,"la de B","el text de l'entrada");
      igual(m.notes,"nota d'A","la nota");
    });
    prova("camps diferents canviats a cada aparell: es conserven tots dos",function(){
      var base=visit(),a=change(base,10,withField("notes","nota d'A",10)),b=change(base,20,withField("status","closed",20));
      var m=merge(a,b);
      igual([m.notes,m.status],["nota d'A","closed"],"A amb B");
      m=merge(b,a);
      igual([m.notes,m.status],["nota d'A","closed"],"B amb A");
    });
    prova("el mateix camp canviat als dos: guanya l'últim canvi, no l'última còpia",function(){
      var base=visit(),a=change(base,10,withField("notes","nota d'A",10)),b=change(base,20,withField("notes","nota de B",20));
      a=change(a,30,withField("status","closed",30));          // A's copy is the later visit, B's note the later note
      var m=merge(a,b);
      igual([m.notes,m.status],["nota de B","closed"]);
    });
    prova("fusionar en un ordre o en l'altre dona el mateix contingut",function(){
      var base=visit({entries:[ent("e1",0),ent("e2",1)]});
      var a=change(base,10,withEntry(ent("eA",5),10));
      a=change(a,12,withField("notes","nota d'A",12));
      var b=change(base,20,function(x){return Object.assign({},x,{entries:x.entries.filter(function(e){return e.id!=="e2"}),status:"closed",updatedAt:at(20)})});
      igual(content(merge(a,b)),content(merge(b,a)));
    });
    prova("la fusió s'assenta: tornar a fusionar amb qualsevol de les dues no canvia res",function(){
      var base=visit(),a=change(base,10,withEntry(ent("eA",5),10)),b=change(base,20,withField("notes","nota de B",20));
      var m=merge(a,b);
      minute=1100;
      cert(F.mergeSessionLists([clone(a)],[m])[0]===m,"amb la còpia d'A hauria de tornar el mateix objecte");
      cert(F.mergeSessionLists([clone(b)],[m])[0]===m,"amb la còpia de B hauria de tornar el mateix objecte");
    });
    prova("amb el mateix segell guanya la còpia d'aquest aparell (la segona llista)",function(){
      var a=visit({notes:"de Drive",modAt:at(10)}),b=visit({notes:"d'aquest aparell",modAt:at(10)});
      igual(merge(a,b).notes,"d'aquest aparell");
    });
    prova("dues còpies d'abans de les marques: guanya sencera la més nova",function(){
      var a=visit({notes:"vella",updatedAt:at(10),entries:[ent("e1",0),ent("eVella",1)]});
      var b=visit({notes:"nova",updatedAt:at(20),entries:[ent("e1",0)]});
      var m=merge(a,b);
      igual([m.notes,ids(m)],["nova",["e1"]]);
    });

    // ─────────────────────────────────────────────────────────────────────
    grup("La revisió de l'informe després d'una fusió");
    prova("contingut agafat de l'altra còpia: la visita consta com a canviada ara",function(){
      var base=visit(),a=change(base,10,withEntry(ent("eA",5),10)),b=change(base,20,withField("notes","nota de B",20));
      igual(merge(a,b).updatedAt,at(1000));
    });
    prova("només s'agafa l'idioma de l'informe: no consta com a canvi de contingut",function(){
      var base=visit(),a=change(base,10,withField("reportLang","de",10,true)),b=change(base,20,withField("notes","nota de B",20));
      var m=merge(a,b);
      igual(m.reportLang,"de","l'idioma");
      igual(m.updatedAt,at(20),"updatedAt");
    });

    // ─────────────────────────────────────────────────────────────────────
    grup("Despeses");
    function exp(id,no,m,extra){return Object.assign({id:id,no:no,noAt:at(m),xAt:at(m),amount:10,imgs:[]},extra||{})}
    prova("una despesa afegida a cada aparell: es conserven totes dues",function(){
      var a=visit({expenses:[exp("x1",1,5)],exSeq:1,modAt:at(10)}),b=visit({expenses:[exp("x2",2,6)],exSeq:2,modAt:at(20)});
      igual(merge(a,b).expenses.map(function(x){return x.id}).sort(),["x1","x2"]);
    });
    prova("una despesa esborrada en un aparell no torna",function(){
      var a=visit({expenses:[],exGone:[{id:"x1",at:at(10)}],exSeq:1,modAt:at(10)});
      var b=visit({expenses:[exp("x1",1,5)],exSeq:1,modAt:at(20)});
      igual(merge(a,b).expenses.length,0,"A amb B");
      igual(merge(b,a).expenses.length,0,"B amb A");
    });
    prova("la mateixa despesa canviada als dos: guanya l'últim canvi",function(){
      var a=visit({expenses:[exp("x1",1,5,{amount:11,xAt:at(30)})],exSeq:1,modAt:at(10)});
      var b=visit({expenses:[exp("x1",1,5,{amount:22,xAt:at(15)})],exSeq:1,modAt:at(40)});
      igual(merge(a,b).expenses[0].amount,11);
    });
    prova("el mateix número donat a dues despeses: cap número repetit, i es queda el de la primera",function(){
      var a=visit({expenses:[exp("xa",3,5)],exSeq:3,modAt:at(10)}),b=visit({expenses:[exp("xb",3,8)],exSeq:3,modAt:at(20)});
      var l=merge(a,b).expenses,by={};
      l.forEach(function(x){by[x.id]=x.no});
      igual(by.xa,3,"la que el va rebre primer");
      cert(by.xb&&by.xb!==3,"l'altra ha de passar a un número lliure, i té el "+by.xb);
    });

    // ─────────────────────────────────────────────────────────────────────
    grup("Visites esborrades");
    prova("la nota d'esborrat atura la còpia amb la mateixa carpeta i la que no en té",function(){
      var m={v1:{f:"F1",done:false,at:at(10)}};
      cert(F.goneBlocks(m,visit({folderId:"F1",updatedAt:at(5)})),"mateixa carpeta");
      cert(F.goneBlocks(m,visit({updatedAt:at(5)})),"sense carpeta");
    });
    prova("no atura una visita tornada a importar (carpeta nova) ni una altra visita",function(){
      var m={v1:{f:"F1",done:false,at:at(10)}};
      cert(!F.goneBlocks(m,visit({folderId:"F2",updatedAt:at(5)})),"carpeta nova");
      cert(!F.goneBlocks(m,visit({id:"v2",folderId:"F1",updatedAt:at(5)})),"una altra visita");
    });
    prova("una visita canviada després d'esborrar-la torna",function(){
      var m={v1:{f:"F1",done:false,at:at(10)}};
      cert(!F.goneBlocks(m,visit({folderId:"F1",updatedAt:at(20)})));
    });

    // ─────────────────────────────────────────────────────────────────────
    grup("Fitxer d'historial");
    function rec(id,m,extra){return Object.assign({id:id,at:at(m),client:"Client de prova"},extra||{})}
    function H(visits,extra){return Object.assign({v:1,visits:visits,seen:{},office:{}},extra||{})}
    prova("es conserven les visites de tots dos, i de cada una la fitxa més nova",function(){
      var m=F.histMerge(H({v1:rec("v1",10,{n:"vella"}),v2:rec("v2",5)}),H({v1:rec("v1",20,{n:"nova"}),v3:rec("v3",5)}));
      igual(Object.keys(m.visits).sort(),["v1","v2","v3"]);
      igual(m.visits.v1.n,"nova");
    });
    prova("un esborrat posterior a la fitxa guanya, i una fitxa posterior a l'esborrat torna",function(){
      var del=function(m){return {id:"v1",del:true,at:at(m)}};
      cert(F.histMerge(H({v1:rec("v1",10)}),H({v1:del(20)})).visits.v1.del===true,"l'esborrat és posterior");
      cert(!F.histMerge(H({v1:rec("v1",30)}),H({v1:del(20)})).visits.v1.del,"la fitxa és posterior");
    });
    prova("l'esborrat d'una visita arxivada no es perd en fusionar, si no és que la fitxa és més nova",function(){
      var m=F.histMerge(H({v1:rec("v1",5,{gone:at(10)})}),H({v1:rec("v1",8)}));
      igual(m.visits.v1.gone,at(10),"la fitxa és anterior a l'esborrat");
      m=F.histMerge(H({v1:rec("v1",5,{gone:at(10)})}),H({v1:rec("v1",20)}));
      cert(!m.visits.v1.gone,"la fitxa és posterior a l'esborrat");
    });
    prova("de cada nota d'oficina es queda l'última, també si és per desfer-la",function(){
      var k="v1|e1";
      function off(m,extra){var o={};o[k]=Object.assign({s:"v1",e:"e1",mod:at(m),text:"nota "+m},extra||{});return o}
      igual(F.histMerge(H({},{office:off(10)}),H({},{office:off(20)})).office[k].text,"nota 20");
      cert(F.histMerge(H({},{office:off(30,{del:true})}),H({},{office:off(20)})).office[k].del===true,"la retirada és posterior");
    });
    prova("fusionar l'historial en un ordre o en l'altre dona el mateix, i repetir-ho no canvia res",function(){
      var a=H({v1:rec("v1",10),v2:{id:"v2",del:true,at:at(30)},v4:rec("v4",5,{gone:at(9)})},{seen:{F1:1}});
      var b=H({v1:rec("v1",20),v2:rec("v2",15),v3:rec("v3",5),v4:rec("v4",7)},{seen:{F2:1}});
      var m=F.histMerge(a,b);
      igual(m,F.histMerge(b,a),"l'ordre");
      igual(F.histMerge(m,a),m,"repetir amb A");
      igual(F.histMerge(b,m),m,"repetir amb B");
      igual(Object.keys(m.seen).sort(),["F1","F2"],"les carpetes vistes");
    });

    // ─────────────────────────────────────────────────────────────────────
    grup("Començar de zero");
    function offNote(m,extra){return Object.assign({s:"v1",e:"e1",at:at(m),by:"Oficina",text:"nota",mod:at(m)},extra||{})}
    prova("totes les fitxes de l'historial passen a ser esborrats, i les notes d'oficina es retiren",function(){
      var h=F.zeroHist(H({v1:rec("v1",10),v2:rec("v2",20,{arch:{at:at(20)}}),v3:{id:"v3",del:true,at:at(5)}},{office:{"v1|e1":offNote(15)}}),at(100),"Qui ho fa");
      igual(Object.keys(h.visits).sort().map(function(k){return k+":"+(h.visits[k].del===true)}),["v1:true","v2:true","v3:true"],"les fitxes");
      igual([h.visits.v1.at,h.visits.v3.at],[at(100),at(5)],"l'hora: la d'ara, i la que ja era un esborrat no es toca");
      igual([h.office["v1|e1"].del,h.office["v1|e1"].text,h.office["v1|e1"].mod],[true,"",at(100)],"la nota");
    });
    prova("un altre aparell amb l'historial d'abans no torna res en fusionar",function(){
      var old=H({v1:rec("v1",10),v2:rec("v2",20)},{office:{"v1|e1":offNote(15)}});
      var zero=F.zeroHist(clone(old),at(100),"Qui ho fa");
      var m=F.histMerge(old,zero);
      cert(m.visits.v1.del===true&&m.visits.v2.del===true,"les fitxes velles no han de guanyar");
      cert(m.office["v1|e1"].del===true,"la nota vella no ha de guanyar");
      igual(F.histMerge(zero,old),m,"en l'altre ordre, el mateix");
    });
    prova("una visita escrita després de començar de zero es conserva",function(){
      var zero=F.zeroHist(H({v1:rec("v1",10)}),at(100),"Qui ho fa");
      var m=F.histMerge(zero,H({v1:rec("v1",150,{n:"de debò"}),v5:rec("v5",120)}));
      cert(!m.visits.v1.del&&m.visits.v1.n==="de debò","la fitxa posterior ha de guanyar");
      cert(!!m.visits.v5&&!m.visits.v5.del,"una visita nova no s'ha de perdre");
    });

    // ─────────────────────────────────────────────────────────────────────
    grup("Llista d'usuaris");
    function U(dev,man,gone){return {v:1,dev:dev||{},man:man||{},gone:gone||{}}}
    prova("de cada aparell es queda la fila més nova",function(){
      var m=F.usrMerge(U({d1:{name:"Nom vell",at:at(10)},d2:{name:"Dos",at:at(5)}}),U({d1:{name:"Nom nou",at:at(20)}}));
      igual([m.dev.d1.name,m.dev.d2.name],["Nom nou","Dos"]);
    });
    prova("una fila treta no torna, si no és que s'ha tornat a escriure després",function(){
      cert(!F.usrMerge(U({d1:{name:"Fora",at:at(10)}}),U({},{},{d1:at(20)})).dev.d1,"treta després d'escriure-la");
      cert(!!F.usrMerge(U({d1:{name:"Torna",at:at(30)}}),U({},{},{d1:at(20)})).dev.d1,"escrita després de treure-la");
    });
    prova("fusionar la llista en un ordre o en l'altre dona el mateix",function(){
      var a=U({d1:{name:"A",at:at(10)}},{m1:{name:"Manual",at:at(3)}},{d3:at(8)});
      var b=U({d1:{name:"B",at:at(20)},d3:{name:"Tres",at:at(5)}},{},{m1:at(9)});
      igual(F.usrMerge(a,b),F.usrMerge(b,a));
    });

    // ─────────────────────────────────────────────────────────────────────
    // The trial's day is the DEVICE's, not the profile's (2026-12-01 · 5):
    // these run under ?perfil=proves, which is exactly the case — a profile
    // that must not get thirty days of its own.
    grup("Prova de 30 dies");
    (function(){
      var B=app("LS_BASE"),K=B+"lic0",kept={};
      function days(){return Object.keys(localStorage).filter(function(k){return k.indexOf(B)===0&&/lic0$/.test(k)})}
      function clear(){days().forEach(function(k){localStorage.removeItem(k)})}
      days().forEach(function(k){kept[k]=localStorage.getItem(k)});
      try{
        prova("un perfil nou no torna a començar la prova",function(){
          clear();localStorage.setItem(K,"2026-01-01");
          igual(app("licTrial0()"),"2026-01-01");
          cert(app("licTrialLeft()")<=0,"la prova ja s'havia acabat");
          igual(days(),[K],"el perfil no s'ha de quedar un dia propi");
        });
        prova("el dia més antic d'un perfil d'abans compta, i queda com el de l'aparell",function(){
          clear();localStorage.setItem(K,"2026-11-25");localStorage.setItem(B+"p_vell_lic0","2026-10-15");
          igual(app("licTrial0()"),"2026-10-15");
          igual(localStorage.getItem(K),"2026-10-15","s'ha d'apuntar com el dia de l'aparell");
        });
        prova("un dia mal escrit no compta, i un aparell sense dia comença avui",function(){
          clear();localStorage.setItem(B+"p_x_lic0","demà");
          var d=app("licTrial0()");
          cert(/^\d{4}-\d\d-\d\d$/.test(d),"ha de ser una data: "+d);
          igual(localStorage.getItem(K),d);
          cert(app("licTrialLeft()")>=app("LIC_TRIAL")-1,"la prova ha de començar sencera");
        });
      }finally{
        clear();Object.keys(kept).forEach(function(k){localStorage.setItem(k,kept[k])});
      }
    })();

    // ─────────────────────────────────────────────────────────────────────
    // An app left open is told about a NEWER version only (2026-12-01 · 9):
    // a version.json left behind must not make every device ask to update.
    grup("Etiquetes de l'empresa");
    (function(){
      var net=app("tagClean");
      prova("diverses etiquetes en una línia, amb parèntesis o sense, se separen",function(){
        igual(net(["(MEC, ELEC, PLC)"]),["MEC","ELEC","PLC"]);
        igual(net(["MEC,ELEC; PLC","mec","Cinta d'entrada"]),["MEC","ELEC","PLC","Cinta d'entrada"]);
      });
      prova("una coma dins d'uns parèntesis o d'una xifra no parteix l'etiqueta",function(){
        igual(net(["Sensor (PNP, NPN)","Cargol 1,5 mm","Grup de buit (GB)","Automatització / PLC"]),
          ["Sensor (PNP, NPN)","Cargol 1,5 mm","Grup de buit (GB)","Automatització / PLC"]);
      });
      var rows=app("tagRows"),pack=app("tagPack"),sis=app("tagOffer");
      prova("les sis de l'app, sense tocar, no es desen: cada aparell les llegeix en el seu idioma",function(){
        igual(pack(sis()),null);igual(pack([]),null);
        igual(pack([{v:"MEC",d:"Mecánica"},{v:"ELEC",d:"Eléctrica"},{v:"PLC",d:"Automatización / PLC"},{v:"HID",d:"Hidráulica"},{v:"NEU",d:"Neumática"},{v:"SEG",d:"Seguridad"}]),null,"en castellà");
      });
      prova("una llista d'abans feta només amb les de l'app són les sis; una de pròpia es conserva",function(){
        igual(rows({tags:["(MEC, ELEC, PLC)"]}),null);
        igual(rows({tags:["MEC","GB"]}).map(function(r){return r.v}),["MEC","GB"]);
        igual(rows({tags:["MEC","ELEC"],tagDesc:{}}).length,2,"desada ja amb descripcions: no en tornen quatre més");
      });
      prova("etiqueta i descripció: es desen i tornen igual, i desar-ho un altre cop no canvia res",function(){
        var p1=pack([{v:"MEC",d:"Mecànica"},{v:"GB",d:"  Grup de   buit "},{v:"gb",d:"repetida"},{v:"CINTA",d:""},{v:"",d:""},{v:"SEG",d:"Resguards"}]);
        igual(p1,{tags:["MEC","GB","CINTA","SEG"],tagDesc:{GB:"Grup de buit",SEG:"Resguards"}});
        igual(pack(rows(p1)),p1);
        igual(rows(p1)[1],{v:"GB",d:"Grup de buit"});igual(rows(p1)[2],{v:"CINTA",d:""});
      });
    })();

    grup("El nom d'un conjunt");
    (function(){
      var w=app("conjuntWord");
      prova("el nom surt sense el codi, que ja va davant",function(){
        igual(w("ZÓCALO (ZO) - (BASTIDOR)","ZO"),"ZÓCALO - (BASTIDOR)");
        igual(w("GRUPO TRAMPILLAS L=600","125"),"GRUPO TRAMPILLAS L=600");
        igual(w("125","125"),"");igual(w("","125"),"");
        igual(w("CINTA (A.1+)","A.1+"),"CINTA");
      });
    })();

    grup("Suggeriments de l'etiqueta");
    (function(){
      var f=app("tagFind"),emp=[{v:"GB",d:"Grup de buit"},{v:"MEC",d:"Mecànica"},{v:"CINTA",d:""}],man=[{v:"125",n:"GRUPO TRAMPILLAS L=600"},{v:"1250",n:"BASTIDOR"},{v:"mec",n:"REPETIT"}];
      function codis(q,m){return f(q,emp,m||man).map(function(t){return t.v})}
      prova("troba pel codi i pel nom, sense accents ni majúscules",function(){
        igual(codis("125"),["125","1250"]);igual(codis("tramp"),["125"]);igual(codis("mecan"),["MEC"]);igual(codis("buit gr"),["GB"]);
      });
      prova("sense manual, hi ha les de l'empresa i prou; res escrit, res suggerit",function(){
        igual(codis("g",[]),["GB"]);igual(codis("cin",[]),["CINTA"]);igual(codis("125",[]),[]);igual(codis("  "),[]);
      });
      prova("una etiqueta que és a tots dos llocs surt un sol cop, la de l'empresa",function(){igual(f("mec",emp,man),[{v:"MEC",n:"Mecànica",r:0,i:0}])});
    })();

    grup("Traduccions desades");
    (function(){
      var miss=app("trMissing"),keep=app("trKeep"),copy=app("trCopy"),stamp=app("stampChanged"),seen=app("markSeen");
      var wl=app("writeLang")({}),altre=wl==="en"?"es":"en",abans=app("sessions");
      function posa(){window.__tr=[{id:"tr1",client:"C",machine:"",reportLang:altre,updatedAt:"2026-01-01T00:00:00Z",notes:"",entries:[
        {id:"a",ts:"2026-01-01T08:00:00Z",text:"Primer text",severity:"info",mAt:"2026-01-01T08:00:00Z"},
        {id:"b",ts:"2026-01-01T09:00:00Z",text:"Segon text",severity:"info",mAt:"2026-01-01T09:00:00Z"}]}];app("sessions=window.__tr");seen()}
      function ara(){return app("sessions")[0]}
      prova("amb un text per traduir, els que ja ho estan surten traduïts",function(){
        posa();var M=miss(ara(),altre);igual([M.jobs.length,M.all],[2,2]);
        keep(ara(),altre,M.jobs.slice(0,1),["T1"]);
        igual(copy(ara(),altre).entries.map(function(e){return e.text}),["T1","Segon text"]);
        igual(miss(ara(),altre).jobs.length,1);igual(ara().entries[0].text,"Primer text","l'original no es toca");
      });
      prova("traduir no compta com editar: no guanya a una correcció feta en un altre aparell",function(){
        posa();var M=miss(ara(),altre);keep(ara(),altre,M.jobs,["T1","T2"]);stamp();
        igual(ara().entries.map(function(e){return e.mAt}),["2026-01-01T08:00:00Z","2026-01-01T09:00:00Z"]);
        var o=JSON.parse(JSON.stringify(ara()));o.modAt="2026-01-01T10:00:00Z";o.entries[0].text="Corregit";o.entries[0].mAt="2026-01-01T10:00:00Z";
        igual(app("mergeSessionLists")([o],[ara()])[0].entries[0].text,"Corregit");
      });
      window.__tr=abans;app("sessions=window.__tr");seen();
    })();

    grup("El ZIP del projecte i la importació");
    prova("un tècnic no importa ni fa el ZIP del projecte; un administrador sí",function(){
      var real=app("licRole"),al=window.alert,n=0,obert=0,pick=app("openZipPick"),rol="tec";
      window.alert=function(){n++};window.__rol=function(){return rol};window.__pick=function(){obert++};
      app("licRole=window.__rol");app("openZipPick=window.__pick");
      try{
        app("importFiles")([{name:"x.json"}]);igual(n,1,"la importació avisa");
        app("exportRep")({id:"z1",entries:[]},"zip");igual([n,obert],[2,0],"el ZIP avisa i no s'obre");
        rol="adm";app("exportRep")({id:"z1",entries:[]},"zip");igual([n,obert],[2,1],"l'administrador l'obre");
      }finally{window.alert=al;window.__rol=real;window.__pick=pick;app("licRole=window.__rol");app("openZipPick=window.__pick")}
    });

    prova("una visita arxivada no obre el seu ZIP a un tècnic, ni amb la sessió de Google oberta",function(){
      var real=app("licRole"),tok=app("ensureToken"),log=app("isLoggedIn"),al=window.alert,n=0,demana=0;
      window.alert=function(){n++};window.__rol=function(){return "tec"};window.__tok=function(){demana++;return Promise.resolve(null)};
      app("licRole=window.__rol");app("ensureToken=window.__tok");app("isLoggedIn=true");
      try{
        app("histOpenArchive")("no-hi-es");igual([n,demana],[1,0],"el tècnic");
        window.__rol=function(){return "adm"};app("licRole=window.__rol");
        app("histOpenArchive")("no-hi-es");igual(demana,1,"l'administrador va a Drive");
      }finally{window.alert=al;window.__rol=real;window.__tok=tok;window.__log=log;app("licRole=window.__rol");app("ensureToken=window.__tok");app("isLoggedIn=window.__log")}
    });

    grup("Avís de versió nova");
    (function(){
      var newer=app("verNewer");
      prova("un número més alt del mateix dia, o un dia posterior, és més nova",function(){
        cert(newer("2026-12-01 · 9","2026-12-01 · 8"),"mateix dia, número més alt");
        cert(newer("2026-12-01 · 10","2026-12-01 · 9"),"el 10 va després del 9, no abans");
        cert(newer("2026-12-02 · 1","2026-12-01 · 9"),"l'endemà");
        cert(newer("2027-01-01 · 1","2026-12-31 · 7"),"l'any següent");
      });
      prova("la mateixa versió o una d'anterior no avisen",function(){
        cert(!newer("2026-12-01 · 9","2026-12-01 · 9"),"la mateixa");
        cert(!newer("2026-12-01 · 8","2026-12-01 · 9"),"una d'anterior");
        cert(!newer("2026-11-30 · 12","2026-12-01 · 1"),"el dia abans, encara que el número sigui més alt");
      });
      prova("un text que no és una versió no avisa mai",function(){
        cert(!newer("","2026-12-01 · 9")&&!newer(null,"2026-12-01 · 9")&&!newer("nou · 2026-12-02 · 1","2026-12-01 · 9")&&!newer("2026-12-02","2026-12-01 · 9"));
        cert(!newer("2026-12-02 · 1",""),"ni si la que corre no es pot llegir");
      });
    })();

    // ─────────────────────────────────────────────────────────────────────
    // The format of the data has a number (2026-12-02 · 3): every visit
    // carries the one of the app that last changed it, a merge keeps the
    // higher of the two, and an app that meets a number above its own takes
    // nothing in. The app under test is format 1, so "newer" here is 2 and 3.
    grup("Format de les dades");
    (function(){
      var FMT=app("DATA_FMT"),fmtOf=app("fmtOf"),fmtMax=app("fmtMax"),fmtMeet=app("fmtMeet");
      var histMerge=app("histMerge"),usrMerge=app("usrMerge"),imp=app("mergeImportedSessions");
      function ahead(){return app("fmtAhead")}
      function reset(){app("fmtAhead=0");app("fmtPaint()")}
      prova("una visita canviada en aquest aparell porta el format d'aquesta app",function(){
        var v=change(visit(),5,withField("notes","una nota",5));
        igual(v.fmt,FMT);
        cert(!(v.fAt&&v.fAt.fmt),"el format no és un camp que es fusioni per hores");
      });
      prova("una visita sense número és del format 1, i el d'una llista és el més alt",function(){
        igual(fmtOf(visit()),1);
        igual(fmtOf(visit({fmt:3})),3);
        igual(fmtMax([visit(),visit({id:"v2",fmt:2}),visit({id:"v3"})]),2);
        igual(fmtMax([]),1);
      });
      prova("canviar una visita d'un format més nou no li abaixa el número",function(){
        var v=change(visit({fmt:3}),5,withField("notes","tocada per una app més vella",5));
        igual(v.fmt,3);
      });
      prova("la fusió de dues còpies porta el format més alt, en un ordre i en l'altre",function(){
        var old=visit({fmt:3,updatedAt:at(1),entries:[ent("e1",0,"primera"),ent("e2",1,"de l'app nova")]});
        var late=visit({updatedAt:at(9),notes:"canvi posterior d'una app vella"});
        igual(merge(old,late).fmt,3,"guanya la còpia posterior, que no en portava");
        igual(merge(late,old).fmt,3,"en l'altre ordre");
        igual(merge(visit(),visit({updatedAt:at(9)})).fmt,undefined,"dues còpies sense número no en guanyen cap");
      });
      prova("només un número més alt que el de l'app atura l'aparell",function(){
        reset();
        try{
          cert(!fmtMeet(1,"prova")&&!fmtMeet(FMT,"prova"),"el mateix format no atura res");
          igual(ahead(),0);
          cert(fmtMeet(FMT+1,"prova"),"un de més nou, sí");
          igual(ahead(),FMT+1);
          fmtMeet(FMT+3,"prova");fmtMeet(FMT+2,"prova");
          igual(ahead(),FMT+3,"es recorda el més alt que s'ha trobat");
        }finally{reset();try{window.fslErr.clear()}catch(e){}}
      });
      prova("una visita d'un format més nou no s'importa; les altres, sí",function(){
        window.alert=function(){};             // the import says so with an alert, a moment later
        setS([]);
        try{
          var r=imp([visit({id:"nova",fmt:FMT+1}),visit({id:"bona"}),visit({id:"bona2",fmt:FMT})]);
          igual(r.added.map(function(x){return x.id}).sort(),["bona","bona2"]);
          igual(getS().map(function(x){return x.id}).sort(),["bona","bona2"]);
        }finally{setS([]);app("aid=null")}
      });
      prova("l'historial i la llista d'usuaris porten el format, i el més alt dels que es fusionen",function(){
        igual(histMerge({v:1,visits:{},seen:{}},{v:1,visits:{},seen:{}}).v,FMT);
        igual(histMerge({v:4,visits:{},seen:{}},{v:1,visits:{},seen:{}}).v,4);
        igual(histMerge({visits:{},seen:{}},{v:4,visits:{},seen:{}}).v,4,"en l'altre ordre, i amb un fitxer sense número");
        igual(usrMerge({v:1,dev:{},man:{},gone:{}},null).v,FMT);
        igual(usrMerge(null,{v:5,dev:{},man:{},gone:{}}).v,5);
      });
    })();

    // ─────────────────────────────────────────────────────────────────────
    // Drawing on a photo (2026-12-06 · 1). The marks live inside the entry's
    // picture, so they travel by the entry's own rule -- provided the entry is
    // replaced by a new object when they change (mkWrap), which is what these
    // check; the drawing itself is checked on a screen.
    grup("Les marques d'una foto");
    (function(){
      var mkWrap=app("mkWrap"),mkIdsOf=app("mkIdsOf"),mkName=app("mkName");
      function photo(){return visit({entries:[ent("e1",0,"amb foto",{images:[{type:"image",name:"IMG_1.jpg",data:"data:original",driveId:"d1"}]})]})}
      // what saving a drawing does to a saved photo: the picture changed in place, its entry replaced
      function marked(m){return function(v){
        var im=v.entries[0].images[0];
        im.orig=im.data;im.data="data:marcada";im.marks=[{t:"a",c:"r",p:[.1,.1,.5,.5]}];im.mkAt=at(m);
        return Object.assign({},v,{updatedAt:at(m),entries:v.entries.map(function(e){return mkWrap(e,at(m))})});
      }}
      prova("dibuixar sobre una foto és un canvi de l'entrada: queda apuntat i diu que s'ha editat",function(){
        var a=change(photo(),10,marked(10));
        igual(a.entries[0].mAt,at(10),"mAt");igual(a.entries[0].editedAt,at(10),"editedAt");
      });
      prova("les marques arriben a l'altre aparell, encara que la seva còpia de la visita sigui més nova",function(){
        var base=photo(),a=change(base,10,marked(10)),b=change(base,20,withField("notes","mentrestant",20));
        [merge(a,b),merge(b,a)].forEach(function(r,i){
          var im=r.entries[0].images[0],w=i?"B amb A":"A amb B";
          igual((im.marks||[]).length,1,w);igual(im.orig,"data:original",w);igual(im.data,"data:marcada",w);
          igual(r.notes,"mentrestant",w);
        });
      });
      prova("apuntar la còpia marcada de Drive no toca la data d'edició ni la de la visita, i també arriba",function(){
        var a=change(photo(),10,marked(10));
        var b=change(a,30,function(v){
          v.entries[0].images[0].mkId="m1";v.entries[0].images[0].mkUp=at(10);
          return Object.assign({},v,{entries:v.entries.map(function(e){return mkWrap(e)})});
        });
        igual(b.entries[0].editedAt,at(10),"editedAt");igual(b.updatedAt,at(10),"updatedAt");igual(b.entries[0].mAt,at(30),"mAt");
        igual(merge(a,b).entries[0].images[0].mkId,"m1","A amb B");
        igual(merge(b,a).entries[0].images[0].mkId,"m1","B amb A");
      });
      prova("la foto i la seva còpia marcada surten juntes de Drive, i la còpia porta el nom de la foto",function(){
        igual(mkIdsOf([{driveId:"d1",mkId:"m1"},{driveId:"d2"},{mkId:"m3"},null]),["d1","m1","d2","m3"]);
        igual(mkName("Fuita racord 1.jpg"),"Fuita racord 1_marcada.jpg");
        igual(mkName("IMG_2.PNG"),"IMG_2_marcada.jpg");
        igual(mkName(""),"foto_marcada.jpg");
      });
    })();

    // ── THE LOGO ON THE DOCUMENTS (2026-12-06 · 2) ──
    // No merge here (the company's settings are last-wins). What is tested is
    // the gate: the logo's data is written into HTML as it is and can come from
    // a file on Drive, so nothing but a plain picture may pass; and the sum
    // that decides its size on the page.
    grup("El logo dels documents");
    (function(){
      var logoOk=app("logoOk"),logoFit=app("logoFit");
      prova("només passa una imatge PNG o JPEG neta, amb mides",function(){
        var ok={name:"l.png",data:"data:image/png;base64,iVBORw0KGgo=",w:300,h:80};
        cert(logoOk(ok),"un PNG net");
        cert(logoOk(Object.assign({},ok,{data:"data:image/jpeg;base64,/9j/4AAQ"})),"un JPEG net");
        cert(!logoOk(Object.assign({},ok,{data:"data:image/png;base64,AAAA\" onerror=\"alert(1)"})),"cometes dins de la imatge");
        cert(!logoOk(Object.assign({},ok,{data:"data:image/svg+xml;base64,PHN2Zz4="})),"un SVG sense passar per l'app");
        cert(!logoOk(Object.assign({},ok,{data:"https://example.com/logo.png"})),"una adreça");
        cert(!logoOk(Object.assign({},ok,{w:0})),"sense amplada");
        cert(!logoOk(null)&&!logoOk("data:image/png;base64,AAAA")&&!logoOk({}),"res que no sigui un logo");
      });
      prova("al document cap sencer dins del seu requadre, amb les seves proporcions",function(){
        igual(logoFit(300,300,50,16),{w:16,h:16},"quadrat");
        igual(logoFit(900,90,50,16),{w:50,h:5},"allargat");
        igual(logoFit(100,400,50,16),{w:4,h:16},"dret");
        igual(logoFit(0,10,50,16),{w:0,h:0},"sense mida");
      });
    })();

    // ─────────────────────────────────────────────────────────────────────
    // The licence's seats (2026-12-06 · 3). Nothing is merged here either;
    // what is tested is the count the administrator is shown: whose seats
    // they are, and who holds one — the administrator too (· 4).
    grup("Places de tècnic");
    (function(){
      var seats=app("licSeatsOf"),count=app("usrSeatCount"),people=app("usrPeople");
      function U(dev,man){return {v:1,dev:dev||{},man:man||{},gone:{}}}
      prova("les places són les de la llicència dels tècnics, i si no n'hi ha, les de l'administrador",function(){
        igual(seats({n:"E",s:1,r:"adm"},{n:"E",s:4,r:"tec"}),4,"mana la dels tècnics");
        igual(seats({n:"E",s:3,r:"adm"},null),3,"només la d'administrador");
        igual(seats({n:"E",s:3},null),3,"una llicència d'abans dels rols compta com a administrador");
        igual(seats({n:"Jo",s:1,r:"own"},null),0,"la del propietari no ven places");
        igual(seats({n:"Jo",s:1,r:"own"},{n:"E",s:2,r:"tec"}),2,"el propietari amb la dels tècnics guardada");
        igual(seats(null,null),0,"sense llicència");
        igual(seats({n:"E",s:3,r:"adm"},{n:"E",s:9,r:"adm"}),3,"una que no és de tècnic no compta com la dels tècnics");
      });
      prova("es compten persones amb un aparell de tècnic o d'administrador, no aparells ni noms sense aparell",function(){
        setS([visit({id:"vx",tech:"Algú Sense Aparell"})]);
        var P=people(U({
          a1:{name:"Oficina Prova",role:"adm",at:at(1)},
          t1:{name:"Tècnic U",role:"tec",at:at(1)},
          t2:{name:"tecnic u",role:"tec",at:at(2)},      // el mateix nom en un segon aparell
          t3:{name:"Tècnic Dos",role:"tec",at:at(1)},
          t4:{name:"",role:"tec",at:at(1)},t5:{name:"",role:"tec",at:at(1)},   // dos aparells sense nom
          p1:{name:"En Prova",role:"",at:at(1)}          // un aparell en període de prova
        },{m_x:{name:"Afegit A Mà",at:at(1)}}));
        igual(count(P),5,"l'administrador, dos tècnics amb nom i dos aparells sense");
        igual(count(people(U({a1:{name:"Oficina Prova",role:"adm",at:at(1)}}))),1,"una persona sola: l'administrador ocupa la seva");
        igual(count(people(U({a1:{name:"Fa De Tot",role:"adm",at:at(1)},t1:{name:"fa de tot",role:"tec",at:at(1)}}))),1,"el mateix nom amb els dos rols és una plaça");
        igual(count(people(U({o1:{name:"Autor",role:"own",at:at(1)},p1:{name:"En Prova",role:"",at:at(1)}}))),0,"ni el propietari ni un aparell en prova");
        setS([]);
      });
    })();

    // ─────────────────────────────────────────────────────────────────────
    // The days of the log fold (2026-12-16 · 1). What is tested is that folding
    // hides nothing that matters: an open problem is said in the heading, and
    // an entry just written is never behind a folded day.
    grup("Els dies del registre es pleguen");
    (function(){
      var state=app("logDayState"),open=app("logDayOpen"),show=app("logDayShow"),map=app("logFoldMap"),key=app("logDayKey");
      var DAY=1440,k=function(n){return key(at(n*DAY))};
      prova("la capçalera diu què queda obert, amb la mateixa regla que Incidències",function(){
        var l=[ent("a",0,"",{severity:"issue"}),ent("b",1,"",{severity:"warning"}),
          ent("c",2,"",{severity:"issue",fix:{severity:"ok",text:"fet"}}),
          ent("d",3,"",{severity:"issue",fix:{severity:"warning",text:"a mitges"}}),
          ent("e",4,"",{severity:"issue"}),ent("f",5),ent("g",6,"",{severity:"ok"})];
        igual(state(l,{"v1|e":{}},"v1"),{issue:2,warning:1,done:2},"un de resolt i un de tancat per una visita posterior");
        igual(state(l,{"v2|e":{}},"v1"),{issue:3,warning:1,done:1},"el tancament d'una altra visita no compta");
        igual(state([],null,"v1"),{issue:0,warning:0,done:0},"un dia sense res");
      });
      prova("només s'obre l'últim dia; el que s'obre a mà es queda, i cercar no ho desfà",function(){
        app("aid='v1'");app("filterTxt=''");app("logFoldN.k=''");
        cert(!open(k(0),k(1))&&open(k(1),k(1)),"d'entrada, només l'últim");
        cert(!open(k(1),k(2)),"l'endemà, el dia abans es plega sol");
        map()[k(0)]=true;map()[k(2)]=false;
        cert(open(k(0),k(2))&&!open(k(2),k(2)),"mana el que s'ha tocat");
        app("filterTxt='motor'");
        cert(open(k(1),k(2))&&open(k(2),k(2)),"cercant, tots els dies amb resultats");
        map()[k(1)]=false;cert(!open(k(1),k(2)),"i també es poden plegar");
        app("filterTxt='cinta'");cert(open(k(1),k(2)),"una altra cerca torna a començar");
        app("filterTxt=''");
        cert(open(k(0),k(2))&&!open(k(1),k(2))&&!open(k(2),k(2)),"sense cerca, com estava");
        app("aid='v2'");cert(!open(k(0),k(2))&&open(k(2),k(2)),"una altra visita no hereta res");
        app("aid=null");
      });
      prova("una entrada acabada d'escriure no queda mai darrere d'un dia plegat",function(){
        app("aid='v1'");app("logFoldN.k=''");
        show(at(0));cert(open(k(0),k(2)),"la d'un dia anterior, per l'hora de la foto");
        map()[k(2)]=false;show(at(2*DAY));cert(open(k(2),k(2)),"la d'avui, encara que l'hagis plegat");
        app("aid=null");app("logFoldN.k=''");
      });
      prova("els dies plegats no porten entrades a la pantalla, i una visita d'un sol dia no es plega",function(){
        function look(){var d=document;return {dies:d.querySelectorAll("#logArea .log-card").length,oberts:d.querySelectorAll("#logArea .log-card:not(.shut)").length,
          entrades:d.querySelectorAll("#logArea .log-entry").length,sols:d.querySelectorAll("#logArea .log-day").length}}
        setS([visit({entries:[ent("a",0),ent("b",1),ent("c",DAY),ent("d",2*DAY)]})]);
        app("nvOpen")("v1","log");
        igual(look(),{dies:3,oberts:1,entrades:1,sols:0},"tres dies");
        app("logFoldAll")([k(0),k(1),k(2)],true);
        igual(look(),{dies:3,oberts:3,entrades:4,sols:0},"tots oberts");
        app("logFold")(k(0),false);
        igual(look(),{dies:3,oberts:2,entrades:2,sols:0},"un de plegat");
        setS([visit({entries:[ent("a",0),ent("b",1)]})]);app("nvOpen")("v1","log");
        igual(look(),{dies:0,oberts:0,entrades:2,sols:1},"un sol dia, com sempre");
        app("nvGo")("home");setS([]);
      });
    })();
    // ─────────────────────────────────────────────────────────────────────
    // The timesheet's starting columns (2026-12-22 · 1). A sheet saved once kept
    // its columns for ever, so changing them in the company's settings looked
    // like it did nothing. What is tested: who follows the change and who must not.
    grup("Columnes de partida del full d'hores");
    (function(){
      var of=app("tsColsOf"),start=app("tsColStart"),def=app("tsColDef"),write=app("tsColWrite"),K=app("LS_TSCOLS");
      var ALL=app("TSCOL_ALL").slice(),FEW=ALL.filter(function(k){return k!=="vi"&&k!=="vf"&&k!=="travel"});
      function zero(){localStorage.removeItem(K);localStorage.removeItem(K+"v");localStorage.removeItem(K+"at");localStorage.removeItem(app("LS_CFG"))}
      function sheet(m,extra){return Object.assign({cols:ALL.slice(),colsV:2,rows:[{date:"2026-01-10"}],generatedAt:at(m)},extra||{})}
      prova("un full desat i sense signar agafa les columnes que l'empresa canvia després",function(){
        zero();
        igual(of(sheet(0)),ALL,"sense cap canvi, les seves");
        minute=10;start(FEW);
        igual(def(),FEW,"les de partida");
        igual(of(sheet(0)),FEW,"desat abans del canvi");
        igual(of(sheet(0,{cols:["date","work"]})),FEW,"encara que en tingués unes de triades");
        igual(of(sheet(20,{cols:["date","work"]})),["date","work"],"desat després del canvi, les seves");
        igual(of(null),null,"una visita sense full");
        minute=0;zero();
      });
      prova("un full signat no es mou mai",function(){
        zero();minute=10;start(FEW);
        igual(of(sheet(0,{techSig:"data:image/png;base64,AAAA"})),ALL,"signat pel tècnic");
        igual(of(sheet(0,{cliSig:"data:image/png;base64,AAAA"})),ALL,"signat pel client");
        minute=0;zero();
      });
      prova("només compta un canvi de debò de l'empresa, no les caselles d'un full",function(){
        zero();minute=10;start(FEW);
        minute=30;start(FEW.slice().reverse());
        igual(of(sheet(20,{cols:ALL.slice()})),ALL,"desar la configuració sense tocar les columnes no mou res");
        minute=40;write(["date","work"]);          // el que fan les caselles del full en un aparell d'administrador
        igual(of(sheet(20,{cols:ALL.slice()})),ALL,"les caselles d'un altre full tampoc");
        minute=50;start(ALL);
        igual(of(sheet(20,{cols:["date","work"]})),ALL,"i un canvi de debò, sí");
        minute=0;zero();
      });
      prova("un aparell que ja tenia les columnes de l'empresa comença de la data del seu fitxer",function(){
        zero();
        localStorage.setItem(app("LS_CFG"),JSON.stringify({at:at(10),tsCols:FEW}));write(FEW);
        igual(of(sheet(0)),FEW,"desat abans d'aquell fitxer");
        igual(of(sheet(20)),ALL,"desat després");
        localStorage.setItem(app("LS_CFG"),JSON.stringify({at:at(60),tsCols:FEW}));
        igual(of(sheet(20)),ALL,"un fitxer nou amb les mateixes columnes no mou res");
        zero();
        igual(of(sheet(0)),ALL,"sense columnes d'empresa, cada full les seves");
        zero();
      });
    })();

    // ─────────────────────────────────────────────────────────────────────
    // The Informe screen stays under its own windows (2026-12-24 · 1). It is
    // part of the visit's page, which is redrawn at every save: what is tested
    // is that a redraw does not take it away, and that leaving the visit does.
    grup("La pantalla Informe no es tanca pel mig");
    (function(){
      var shown=app("expShown"),over=app("expOver");
      function stack(l){window.__st=l;app("navStack=window.__st")}
      function away(){app("nvGo")("home");setS([]);stack([]);app("expBusy")("")}
      prova("es queda oberta quan la visita es torna a dibuixar a sota, i al mateix lloc",function(){
        setS([visit({entries:[ent("a",0)]})]);app("nvOpen")("v1","log");
        cert(!shown(),"d'entrada, tancada");
        app("expOpen()");cert(shown(),"oberta");
        app("renderAll()");cert(shown(),"després d'un desat");
        app("renderContent()");app("renderContent()");cert(shown(),"i de dos més");
        document.getElementById("expMenu").style.display="none";
        app("renderAll()");cert(!shown(),"tancada per qui la mira, tancada es queda");
        away();
      });
      prova("en sortir de la visita o entrar en una altra, es tanca",function(){
        setS([visit({entries:[ent("a",0)]}),visit({id:"v2",entries:[ent("b",0)]})]);app("nvOpen")("v1","log");
        app("expOpen()");app("nvOpen")("v2","log");cert(!shown(),"una altra visita");
        app("expOpen()");cert(shown(),"oberta en aquesta");
        app("nvGo")("home");cert(!shown(),"fora de la visita");
        away();
      });
      prova("una finestra a sobre no compta com un toc a fora, i mentre es fa un document ho diu",function(){
        setS([visit({entries:[ent("a",0)]})]);app("nvOpen")("v1","log");app("expOpen()");
        stack(["visit","expMenu"]);igual(over(),0,"sola");
        stack(["visit","expMenu","pvPickBack"]);igual(over(),1,"amb una finestra a sobre");
        document.body.click();cert(shown(),"un toc mentre hi ha la finestra no la tanca");
        stack(["visit","expMenu"]);
        app("expBusy")("Traduint…");
        var m=document.getElementById("expMenu");
        cert(m.classList.contains("busy")&&document.getElementById("expBusyRow").textContent!=="","treballant: ho diu");
        app("renderAll()");
        cert(document.getElementById("expMenu").classList.contains("busy")&&document.getElementById("expBusyRow").textContent!=="","i després de redibuixar, també");
        app("expBusy")("Desat",true);cert(!document.getElementById("expMenu").classList.contains("busy"),"un avís final no fa esperar");
        app("expBusy")("");igual(document.getElementById("expBusyRow").textContent,"","acabat");
        document.body.click();cert(!shown(),"i un toc a fora, sola, la tanca");
        away();
      });
    })();

    // With no key and no Worker, what needs the model is not there (2026-12-24 · 2).
    grup("Sense clau, el que demana la IA no hi és");
    (function(){
      var can=app("aiCan"),K=app("LS_GEM"),wk=app("wkCan"),had=null;
      try{had=localStorage.getItem(K)}catch(e){}
      function key(v){try{if(v)localStorage.setItem(K,v);else localStorage.removeItem(K)}catch(e){}app("aiPaint()")}
      function back(){window.__wk=wk;app("wkCan=window.__wk");key(had);app("nvGo")("home");setS([])}
      function row(v){var d=document.createElement("div");d.innerHTML=app("expLangRow")(v);
        return [].map.call(d.querySelectorAll("button"),function(b){return b.dataset.lang+(b.classList.contains("on")?"*":"")}).join(" ")+(d.querySelector("select")?" +":"")}
      prova("la regla compta la clau i també el servei de la llicència",function(){
        key("");cert(!can(),"sense res");
        cert(document.body.classList.contains("noai"),"i la pàgina ho sap");
        key("AQ.prova");cert(can(),"amb clau");
        cert(!document.body.classList.contains("noai"),"i la pàgina també");
        key("");app("wkCan=function(){return true}");app("aiPaint()");
        cert(can(),"sense clau però amb el servei");
        cert(!document.body.classList.contains("noai"),"no s'amaga res");
        back();
      });
      prova("l'idioma de l'informe: sense res no hi és; una visita ja en un altre idioma el conserva amb la tornada",function(){
        var w=app("writeLang")(),other=w==="es"?"en":"es";
        key("");
        igual(row(visit({})),"","escrita i exportada en el mateix idioma");
        igual(row(visit({reportLang:other})),other+"* "+w,"ja en un altre: aquell i el propi, sense llista");
        igual(row(visit({reportLang:"de"})),"de* "+w,"un dels altres vint-i-sis, igual");
        key("AQ.prova");
        igual(row(visit({})),"ca"+(w==="ca"?"*":"")+" es"+(w==="es"?"*":"")+" en"+(w==="en"?"*":"")+" +","amb clau, sencera");
        back();
      });
      prova("a la visita: els correctors i el resum per dies s'amaguen i tornen sense recarregar",function(){
        setS([visit({entries:[ent("a",0)]})]);key("");app("nvOpen")("v1","log");
        function shown(id){var e=document.getElementById(id);return !!e&&getComputedStyle(e).display!=="none"}
        ["entCorr","notesCorr","notesDays","eCorr","fCorr","lblRedo"].forEach(function(id){cert(!shown(id),id+" amagat")});
        cert(getComputedStyle(document.getElementById("tsCorr").parentElement).display==="none","tsCorr amagat amb la seva fila");
        key("AQ.prova");
        ["entCorr","notesCorr","notesDays","eCorr","fCorr"].forEach(function(id){cert(shown(id),id+" a la vista")});
        cert(/^Clau escrita:/.test(document.getElementById("nmGemVal").textContent)||document.getElementById("nmGemVal").textContent!=="","la fila de la clau diu què hi ha");
        key("");
        cert(!shown("entCorr")&&!shown("notesDays"),"treta la clau, amagats");
        cert(document.getElementById("nmGemVal").textContent!=="","i la fila diu què falta");
        back();
      });
      prova("el full d'hores: el camp d'idioma, només si hi ha amb què traduir o el full ja en porta un altre",function(){
        var sel=document.getElementById("tsLang"),f=sel.closest(".field"),w=app("writeLang")(),other=w==="es"?"en":"es";
        key("");
        app("tsLangFill")(w);igual(f.style.display,"none","el propi: sense camp");igual(sel.options.length,1,"i una sola opció");
        app("tsLangFill")(other);igual(f.style.display,"","un altre: amb camp");igual(sel.options.length,2,"aquell i el propi");igual(sel.value,other,"i no el canvia");
        key("AQ.prova");
        app("tsLangFill")(w);igual(f.style.display,"","amb clau: amb camp");cert(sel.options.length>20,"i tots els idiomes");
        back();
      });
    })();

    // How long a problem took is the company's, not the client's (2026-12-25 · 1).
    grup("El temps de resolució no surt als documents del client");
    (function(){
      var K=app("LSP")+"rest",CK=app("LS_CFG"),had=null,hadC=null;
      try{had=localStorage.getItem(K);hadC=localStorage.getItem(CK)}catch(e){}
      function sw(on){app("resTimeSet")(on)}
      function back(){
        try{if(had===null)localStorage.removeItem(K);else localStorage.setItem(K,had);
          if(hadC===null)localStorage.removeItem(CK);else localStorage.setItem(CK,hadC)}catch(e){}
        setS([]);
      }
      // same day (2 h 28 min), two days later, an outcome that does not resolve,
      // one with no tag, and one whose outcome is dated before its entry
      function made(){
        return visit({entries:[
          ent("a",0,"motor",{severity:"issue",tag:"Mecànica",fix:{severity:"ok",text:"canviat",ts:at(148)}}),
          ent("b",10,"sensor",{severity:"warning",tag:"Mecànica",fix:{severity:"ok",text:"ajustat",ts:at(10+2880+30)}}),
          ent("c",20,"porta",{severity:"issue",tag:"Mecànica",fix:{severity:"warning",text:"a mitges",ts:at(60)}}),
          ent("d",30,"neteja",{fix:{severity:"info",text:"feta",ts:at(50)}}),
          ent("e",40,"hora mal posada",{tag:"Elèctric",fix:{severity:"ok",text:"fet",ts:at(35)}})]});
      }
      prova("de fàbrica, ni l'hora ni la durada; un altre dia, només el dia",function(){
        var v=made(),R=app("RPT").ca,es=v.entries;setS([v]);sw(false);
        cert(!app("resTimeOn")(),"apagat");
        igual(app("fixWhenDoc")(es[0]),"","resolt el mateix dia: res");
        cert(/^\d\d\/\d\d\/\d\d$/.test(app("fixWhenDoc")(es[1])),"resolt un altre dia: el dia, sense hora");
        igual(app("resolvedIn")(es[0],R),"","cap durada");
        var st=app("incidentRows")(v,"ca").map(function(r){return app("incCells")(r,R).st});
        igual(st[0],R.stRes,"al resum d'incidències, resolt i prou");
        cert(st[1].indexOf(R.stRes+" ")===0&&/\d\d\/\d\d$/.test(st[1])&&st[1].indexOf(":")<0,"un altre dia: el dia, sense hora ("+st[1]+")");
        var h=app("buildReportHTML")(v,false,"ca");
        cert(h.indexOf(R.resIn)<0,"l'informe no diu «"+R.resIn+"»");
        cert(!/\d\d:\d\d/.test(app("fixReportHTML")(es[0],R).split("</div>")[0]),"ni l'hora a la capçalera de la resolució");
        cert(/\d\d:\d\d/.test(app("fixWhen")(es[0])),"l'hora no s'ha perdut: a l'app hi és");
        cert(/2 h 28 min/.test(app("nvFixLine")(es[0],es[0].fix)),"i el Registre la diu amb la durada");
        back();
      });
      prova("amb l'interruptor de l'empresa, com abans",function(){
        var v=made(),R=app("RPT").ca,es=v.entries;setS([v]);sw(true);
        igual(app("fixWhenDoc")(es[0]),app("fixWhen")(es[0]),"l'hora");
        igual(app("resolvedIn")(es[0],R),R.resIn+" 2 h 28 min","la durada");
        igual(app("resolvedIn")(es[2],R),"","el que no resol, tampoc ara");
        var st=app("incidentRows")(v,"ca").map(function(r){return app("incCells")(r,R).st});
        cert(/\d\d\/\d\d \d\d:\d\d$/.test(st[0]),"al resum, dia i hora ("+st[0]+")");
        cert(app("buildReportHTML")(v,false,"ca").indexOf(R.resIn+" 2 h 28 min")>=0,"i a l'informe");
        back();
      });
      prova("Temps per feina: les feines resoltes amb hora, per etiqueta, i el que no en té al final",function(){
        var v=made();sw(false);
        var g=app("tmpGroups")(v);
        igual(g.map(function(x){return x.tag}),["Mecànica",""],"els grups");
        igual(g[0].rows.map(function(r){return r.e.id}),["a","b"],"ni el que no resol ni el de l'hora girada");
        igual(g[0].m,148+2910,"el total del grup");
        igual(g[1].m,20,"el que no té etiqueta");
        igual([app("tmpFmt")(45),app("tmpFmt")(120),app("tmpFmt")(148),app("tmpFmt")(3058)],["45 min","2 h","2 h 28 min","50 h 58 min"],"com s'escriu");
        igual(app("tmpGroups")(visit({})),[],"una visita sense res");
        back();
      });
      prova("la configuració de l'empresa: l'interruptor es desa, es recorda i es diu",function(){
        sw(true);cert(app("resTimeOn")(),"encès");
        sw(false);cert(!app("resTimeOn")(),"apagat");
        app("cfgRemember")({at:at(0),by:"prova",resT:true});
        cert(app("cfgLocal")().resT===true,"el fitxer que ho diu, recordat");
        cert(app("cfgList")(app("cfgLocal")()).indexOf(app("uiT")("Temps de resolució als informes")+": "+app("uiT")("sí"))>=0,"i a la llista del que es publica");
        app("cfgRemember")({at:at(1),by:"prova"});
        cert(app("cfgLocal")().resT===false,"un fitxer que no ho diu vol dir que no");
        cert(!!document.getElementById("cfgResT"),"la casella és a la finestra");
        back();
      });
    })();

    grup("Una lectura de Drive que la xarxa talla es repeteix");
    (function(){
      var K=app("LSP")+"drvr",had=null;try{had=localStorage.getItem(K)}catch(e){}
      function back(){try{if(had===null)localStorage.removeItem(K);else localStorage.setItem(K,had)}catch(e){}app("drvStep=null")}
      prova("què és un tall de la xarxa i què és una resposta de Drive",function(){
        var c=app("netCut");
        cert(c(new TypeError("Failed to fetch"))&&c(new TypeError("Load failed"))&&c(new TypeError("NetworkError when attempting to fetch resource."))&&c(new TypeError("network error")),"el que diu cada navegador");
        cert(!c(new Error("Drive ha respost 403"))&&!c(new Error("Unexpected token"))&&!c(null),"una resposta, o un fitxer mal escrit, no és un tall");
      });
      prova("el registre diu quin pas era, quant pesa el fitxer, quant ha durat i si era el segon intent",function(){
        window.__st={what:"el fitxer de dades",size:2500000,t0:Date.now()-3400,n:2};app("drvStep=window.__st");
        var t=app("driveWhy")(new TypeError("Failed to fetch"));
        cert(/^el fitxer de dades \(2,4 MB\) · tallat al cap de 3,[3-9] s · segon intent$/.test(t),t);
        igual(app("driveWhy")(),"","es diu una sola vegada");
        window.__st={what:"la llista de fitxers",size:0,t0:Date.now(),n:1};app("drvStep=window.__st");
        t=app("driveWhy")(new Error("Drive ha respost 500"));
        cert(/^la llista de fitxers · al cap de 0(,\d)? s$/.test(t),"una resposta de Drive no és un tall: "+t);
        igual([app("drvSizeTxt")(300),app("drvSizeTxt")(52000),app("drvSizeTxt")(1048576),app("drvSizeTxt")(12345678)],["1 kB","51 kB","1,0 MB","11,8 MB"],"com s'escriu el pes");
        back();
      });
      prova("les lectures repetides es compten a l'aparell i surten al Diagnòstic",function(){
        try{localStorage.removeItem(K)}catch(e){}
        igual(app("drvAgainGet")(),null,"cap encara");
        var f=function(){return app("diagFacts")().filter(function(x){return x[0]==="Lectures de Drive repetides"})[0][1]};
        igual(f(),"0","al Diagnòstic, zero");
        app("drvAgainAdd")();app("drvAgainAdd")();
        igual(app("drvAgainGet")().n,2,"dues");
        cert(/^2 · /.test(f()),"i el Diagnòstic ho diu, amb la data de l'última: "+f());
        cert(app("diagFacts")().some(function(x){return x[0]==="Fitxer de dades a Drive"}),"i el pes del fitxer de dades hi té la seva línia");
        back();
      });
    })();

    grup("L'administrador llegeix l'estat i els errors de cada aparell");
    (function(){
      var KE="fsl_errlog",KU=app("LSP")+"diagup",hadE=null,hadU=null;
      try{hadE=localStorage.getItem(KE);hadU=localStorage.getItem(KU)}catch(e){}
      function put(k,v){try{if(v===null)localStorage.removeItem(k);else localStorage.setItem(k,v)}catch(e){}}
      function back(){put(KE,hadE);put(KU,hadU);try{app("diagClose")()}catch(e){}}
      prova("la fila que l'aparell escriu de si mateix porta els errors i la cua",function(){
        put(KE,null);
        var m=app("usrMe")();
        igual([m.err,m.errAt,typeof m.q],[0,undefined,"number"],"sense errors: zero, i cap data");
        window.fslErr.log("prova",new Error("una cosa ha fallat"));
        m=app("usrMe")();
        igual(m.err,1,"un error apuntat, un a la fila");
        cert(/^\d{4}-\d\d-\d\dT/.test(m.errAt||""),"amb el moment de l'últim: "+m.errAt);
        back();
      });
      prova("a Usuaris, cada aparell diu el seu estat; el d'una versió anterior no diu res",function(){
        var H=app("usrStateHtml");
        igual(H({id:"d9",role:"tec"}),"","una fila sense aquestes dades no ensenya res");
        var h=H({id:"d9",err:0,q:0});
        cert(h.indexOf("Cap error registrat")>=0&&h.indexOf("data-g=\"d9\"")>0&&h.indexOf("usr-s on")<0,"sense errors, en gris i amb el botó: "+h);
        h=H({id:"d9",err:3,errAt:new Date(2026,11,25,13,11).toISOString(),q:2});
        cert(h.indexOf("3 errors registrats")>=0&&h.indexOf("25/12/2026 13:11")>0&&h.indexOf("2 fitxers per pujar")>0&&h.indexOf("usr-s on")>0,"amb errors i cua, ho diu: "+h);
      });
      prova("fusionar la llista i agrupar-la per persones no perd aquestes dades",function(){
        var a={v:1,dev:{d1:{name:"Laia",role:"tec",at:"2026-12-26T10:00:00.000Z",ver:"x",plat:"Android",err:2,errAt:"2026-12-26T09:00:00.000Z",q:4}},man:{},gone:{}};
        var b={v:1,dev:{d1:{name:"Laia",role:"tec",at:"2026-12-25T10:00:00.000Z",ver:"x",plat:"Android"}},man:{},gone:{}};
        var u=app("usrMerge")(a,b);
        igual([u.dev.d1.err,u.dev.d1.q],[2,4],"guanya la fila més nova, sencera");
        var d=app("usrPeople")(u).filter(function(p){return p.name==="Laia"})[0].devs[0];
        igual([d.err,d.errAt,d.q],[2,"2026-12-26T09:00:00.000Z",4],"i arriba a la pantalla");
      });
      prova("el que es puja: els fets com a dades, sense «connexió ara» ni «sessió»",function(){
        put(KE,null);window.fslErr.log("prova",new Error("una cosa ha fallat"));
        var p=app("diagPack")(),k=p.facts.map(function(f){return f[0]});
        cert(k.indexOf("Connexió ara")<0&&k.indexOf("Sessió de Google")<0,"no hi són: "+k.join(", "));
        cert(k.indexOf("Fitxers a la cua per pujar")>=0&&k.indexOf("Informes pendents de pujar")>=0&&k.indexOf("Versió")>=0,"la cua i la versió, sí");
        var inst=p.facts.filter(function(f){return f[0]==="Instal·lada com a app"})[0][1];
        igual(typeof inst,"boolean","sí/no viatja com a cert/fals");
        igual(app("diagFactsShow")([["A",true],["B",false],["C","x"],["D",null],"mal"]),[["A","sí"],["B","no"],["C","x"],["D","—"]],"i es diu en l'idioma de qui ho llegeix");
        igual([p.errs.length,p.errs[0].m,p.dev,typeof p.at],[1,"una cosa ha fallat",app("usrDev")(),"string"],"amb el registre i de quin aparell és");
        back();
      });
      prova("es torna a pujar quan canvia alguna cosa, o quan ha passat un dia",function(){
        put(KE,null);put(KU,null);
        cert(app("diagDue")(),"mai pujat: toca");
        put(KU,JSON.stringify({s:app("diagSig")(),t:new Date().toISOString()}));
        cert(!app("diagDue")(),"acabat de pujar i res de nou: no toca");
        window.fslErr.log("prova",new Error("una altra"));
        cert(app("diagDue")(),"un error nou: toca");
        put(KU,JSON.stringify({s:app("diagSig")(),t:new Date(Date.now()-2*86400000).toISOString()}));
        cert(app("diagDue")(),"res de nou, però fa dos dies: toca");
        back();
      });
      prova("el d'un altre aparell es llegeix a la mateixa finestra, i no s'hi pot buidar res",function(){
        var C=app("diagClean");
        igual([C(null),C({}),C({facts:[],errs:"x"})],[null,null,null],"un fitxer que no és un diagnòstic no s'obre");
        var o=C({name:"Laia Puig",plat:"Android",at:new Date(2026,11,26,9,30).toISOString(),facts:[["Versió","2026-12-26 · 3"],["Instal·lada com a app",true]],
          errs:[{t:new Date(2026,11,25,13,11).toISOString(),v:"2026-12-26 · 3",w:"llegir Drive",m:"<img src=x> Failed to fetch",n:2,t2:new Date(2026,11,25,13,12).toISOString()},"mal",null]});
        igual(o.errs.length,1,"només les línies ben fetes");
        app("diagOpen")(o);
        var note=document.getElementById("diagNote").textContent,list=document.getElementById("diagList").innerHTML;
        cert(note.indexOf("Laia Puig · Android")===0&&note.indexOf("26/12/2026 09:30")>0,"la nota diu de qui és i de quan: "+note);
        cert(list.indexOf("<img")<0&&list.indexOf("&lt;img")>0,"el que ha escrit l'altre aparell surt com a text");
        igual(document.getElementById("diagClear").style.display,"none","el registre d'un altre no es buida des d'aquí");
        var t=app("diagText")();
        cert(t.indexOf("Laia Puig · Android")>0&&t.indexOf("Pujat per l'aparell:")>0&&t.indexOf("Instal·lada com a app: sí")>0&&t.indexOf("×2")>0,"i el text per copiar és el seu: "+t.slice(0,200));
        app("diagClose")();
        igual(app("diagOther"),null,"en tancar, la finestra torna a ser la d'aquest aparell");
        app("diagOpen")();
        cert(document.getElementById("diagNote").textContent.indexOf("l'administrador la pot llegir")>0,"i la d'aquest aparell diu que l'administrador la pot llegir");
        back();
      });
    })();

    grup("Demana ajuda: un missatge a punt per a WhatsApp, Teams o correu");
    (function(){
      var KH=app("LSP")+"help",KE="fsl_errlog",hadH=null,hadE=null,nav0=app("askNav");
      try{hadH=localStorage.getItem(KH);hadE=localStorage.getItem(KE)}catch(e){}
      function put(k,v){try{if(v===null)localStorage.removeItem(k);else localStorage.setItem(k,v)}catch(e){}}
      function back(){put(KH,hadH);put(KE,hadE);window.__nav=nav0;app("askNav=window.__nav");app("askLastV=null");try{app("askClose")()}catch(e){}}
      prova("els contactes: un telèfon amb prefix i adreces senceres, o res",function(){
        var T=app("helpTel"),M=app("helpMail"),C=app("helpClean");
        igual([T("+34 600 000 000"),T("0034 600-000-000"),T("34600000000"),T("600"),T("abc"),T("")],["34600000000","34600000000","34600000000","","",""],"el telèfon queda en xifres, amb el prefix");
        igual([M(" suport@exemple.com "),M("suport@exemple"),M("a b@exemple.com"),M("x@y.z, w@y.z"),M("")],["suport@exemple.com","","","",""],"una adreça sencera, i una de sola");
        igual(C({wa:"600",tm:"no",ml:""}),null,"res que valgui: cap contacte");
        igual(C({wa:"+34 600 000 000",tm:"mal",ml:"suport@exemple.com"}),{wa:"34600000000",tm:"",ml:"suport@exemple.com"},"el que val es queda, la resta no");
        app("helpSet")({wa:"+34 600 000 000"});
        igual([app("helpGet")(),app("helpWords")(app("helpGet")())],[{wa:"34600000000",tm:"",ml:""},"WhatsApp"],"es desa a l'aparell i es diu amb paraules");
        app("helpSet")(null);igual(app("helpGet")(),null,"i es treu");
        back();
      });
      prova("el missatge: què ha passat, qui, amb quin aparell i versió, la visita i l'últim error recent",function(){
        put(KE,null);app("askLastV=null");
        app("askOpen")();
        document.getElementById("askTxt").value="  No puja la foto  ";
        var t=app("askText")().split("\n");
        igual([t[0],t[1],t[2]],["Field Service Log — ajuda","No puja la foto",""],"capçalera, el que escriu el tècnic i una línia en blanc");
        cert(t[3].indexOf("v "+app("APP_VERSION"))>0&&t.length===4,"després, qui i amb què; sense visita ni error, res més: "+t.slice(3).join(" | "));
        window.fslErr.log("llegir Drive",new TypeError("Failed to fetch"),"el fitxer de dades · tallat al cap de 3 s");
        var f=app("askFacts")();
        cert(/^Últim error \(\d\d:\d\d\): llegir Drive · Failed to fetch · el fitxer de dades/.test(f[f.length-1]),"un error de fa un moment hi surt: "+f[f.length-1]);
        var old=JSON.parse(localStorage.getItem(KE));old[0].t=new Date(Date.now()-3*3600000).toISOString();put(KE,JSON.stringify(old));
        cert(!app("askFacts")().some(function(x){return x.indexOf("Últim error")===0}),"un de fa tres hores, no");
        document.getElementById("askTxt").value="";
        igual(app("askText")().split("\n").slice(0,2),["Field Service Log — ajuda",""],"sense text del tècnic, el missatge no deixa un forat");
        back();
      });
      prova("la visita del missatge és l'oberta, o l'última que s'ha obert fa poc",function(){
        var s0=app("sessions"),v={id:"vAsk",client:"Client de prova",machine:"Màquina 7",status:"open",entries:[]};
        window.__ss=s0.concat([v]);app("sessions=window.__ss");
        try{
          app("askLastV={id:'vAsk',t:Date.now()-60000}");
          cert(app("askFacts")().indexOf("Visita: Client de prova · Màquina 7")>=0,"oberta fa un minut: hi surt");
          app("askLastV={id:'vAsk',t:Date.now()-2*3600000}");
          cert(!app("askFacts")().some(function(x){return x.indexOf("Visita")===0}),"fa dues hores: ja no");
          app("askLastV={id:'noHiEs',t:Date.now()}");
          cert(!app("askFacts")().some(function(x){return x.indexOf("Visita")===0}),"una visita que ja no hi és, tampoc");
        }finally{window.__ss=s0;app("sessions=window.__ss");back()}
      });
      prova("els enllaços: WhatsApp, Teams i correu amb el text a dins",function(){
        var U=app("askUrl"),c={wa:"34600000000",tm:"suport@exemple.com",ml:"suport@exemple.com"},tx="Hola\nNo puja & falla?";
        igual(U("wa",c,tx),"https://wa.me/34600000000?text=Hola%0ANo%20puja%20%26%20falla%3F","WhatsApp");
        igual(U("tm",c,tx),"https://teams.microsoft.com/l/chat/0/0?users=suport%40exemple.com&message=Hola%0ANo%20puja%20%26%20falla%3F","Teams");
        var m=U("ml",c,tx);
        cert(m.indexOf("mailto:suport@exemple.com?subject=Field%20Service%20Log")===0&&/&body=Hola%0D%0ANo%20puja%20%26%20falla%3F$/.test(m),"correu, amb l'assumpte i els salts de línia del correu: "+m);
        igual([U("wa",{wa:"",tm:"",ml:"a@b.c"},tx),U("wa",null,tx),U("xx",c,tx)],["","",""],"sense aquell contacte, cap enllaç");
      });
      prova("la finestra: un botó per contacte, i el de Teams deixa el missatge copiat",function(){
        var went=[];window.__nav=function(u){went.push(u)};app("askNav=window.__nav");
        app("helpSet")(null);app("askOpen")();
        igual([document.getElementById("askGo").style.display,document.querySelectorAll("#askGo button").length],["none",0],"sense contactes, cap botó directe");
        app("helpSet")({wa:"34600000000",ml:"suport@exemple.com"});app("askOpen")();
        igual([].map.call(document.querySelectorAll("#askGo button"),function(b){return b.dataset.a}),["wa","ml"],"amb WhatsApp i correu, aquests dos");
        document.getElementById("askTxt").value="No puja la foto";
        document.querySelector("#askGo [data-a=wa]").click();
        cert(went.length===1&&went[0].indexOf("https://wa.me/34600000000?text=Field%20Service%20Log")===0&&went[0].indexOf("No%20puja%20la%20foto")>0,"el de WhatsApp obre la conversa amb el text: "+went[0]);
        document.querySelector("#askGo [data-a=ml]").click();
        cert(went.length===2&&went[1].indexOf("mailto:suport@exemple.com?")===0,"i el de correu, el correu");
        igual(document.getElementById("askBack").style.display,"flex","la finestra es queda oberta per si cal tornar-hi");
        back();
      });
      prova("la configuració de l'empresa porta els contactes, i una sense contactes els treu",function(){
        var L=app("cfgList");
        cert(L({help:{wa:"34600000000",tm:"suport@exemple.com"}}).indexOf("Contactes d'ajuda: WhatsApp, Teams")>0,"es diu què s'ha desat");
        cert(L({}).indexOf("Contactes d'ajuda: no n'hi ha")>0,"i quan no n'hi ha");
        back();
      });
    })();

    grup("Temps dedicat: les hores de feina, o el que s'escriu a mà");
    (function(){
      // local instants, so the test does not depend on the machine's time zone
      function L(d,h,m){return new Date(2026,0,d,h,m||0).toISOString()}
      function day(d){return "2026-01-"+(d<10?"0":"")+d}
      function hours(){var H={};H[day(10)]={i:"08:00",f:"17:00",p:1};H[day(11)]={i:"08:00",f:"17:00"};H[day(13)]={i:"08:00",f:"17:00"};return H}
      function job(id,t0,t1,extra){return Object.assign({id:id,ts:t0,text:id,severity:"issue",fix:t1?{severity:"ok",text:"fet",ts:t1}:undefined},extra||{})}
      function span(v,a,b){var D=app("dedSpan")(v,a,b);return D?D.m+" "+D.kind:"res"}
      prova("com s'escriu un temps: 1 h 30, 1:30, 90, 1,5 h",function(){
        var p=app("dedParse");
        igual(["1 h 30","1h30","1:30","90","90 min","1,5 h","1.5h","1 h 30 min","2 hores","45m","2 H"].map(p),[90,90,90,90,90,90,90,90,120,45,120],"el que s'entén");
        igual(p(""),0,"buit vol dir cap");igual(p("  "),0,"i els espais sols, també");
        cert(isNaN(p("una estona")),"el que no és un temps");
        cert(isNaN(p("1:75")),"75 minuts dins d'una hora");
        cert(isNaN(p("1,5 h 20")),"hores amb decimals i minuts alhora");
      });
      prova("només hi compten les hores de feina del dia",function(){
        var v=visit({hours:hours()});
        igual(span(v,L(10,9,0),L(10,9,15)),"15 feina","una feina curta, tal qual");
        igual(span(v,L(10,7,30),L(10,8,20)),"20 feina","abans d'arribar no compta");
        igual(span(v,L(10,16,30),L(10,20,0)),"30 feina","ni després de sortir");
        igual(span(v,L(10,16,0),L(11,10,0)),"180 feina","la nit no hi és: 1 h d'un dia i 2 h de l'altre");
        igual(span(v,L(10,16,0),L(13,10,0)),"720 feina","un dia pel mig sense hores no compta res, un amb hores hi és sencer (1 h + 9 h + 2 h)");
      });
      prova("la pausa es resta quan la feina passa pel mig de la jornada",function(){
        var v=visit({hours:hours()});
        igual(span(v,L(10,11,0),L(10,15,0)),"180 feina","de les 11 a les 15, amb una hora de pausa: 3 h");
        igual(span(v,L(10,8,0),L(10,17,0)),"480 feina","el dia sencer: 8 h");
        igual(span(v,L(10,12,20),L(10,12,40)),"20 feina","més curta que la pausa: no es toca");
        igual(span(v,L(10,13,0),L(10,15,0)),"120 feina","a la tarda: no passa pel mig");
      });
      prova("sense les hores d'aquell dia, temps de rellotge, i ho diu",function(){
        var v=visit({hours:hours()});
        igual(span(v,L(11,16,0),L(12,10,0)),"1080 rellotge","el dia que s'acaba no té hores");
        igual(span(v,L(12,9,0),L(13,9,30)),"1470 rellotge","ni el dia que comença");
        igual(span(v,L(10,19,0),L(10,19,30)),"30 rellotge","tot fora de l'horari");
        igual(span(visit({}),L(10,9,0),L(10,11,28)),"148 rellotge","una visita sense full d'hores");
        igual(span(v,L(10,9,0),L(10,8,0)),"res","l'hora girada");
      });
      prova("un torn de nit que passa de mitjanit",function(){
        var H={};H[day(10)]={i:"22:00",f:"06:00"};
        igual(span(visit({hours:H}),L(10,23,0),L(11,1,0)),"120 feina","de les 23 a la 1");
        igual(span(visit({hours:H}),L(11,5,0),L(11,7,0)),"60 feina","fins a les 6");
      });
      prova("el que s'escriu a mà mana, i una entrada sense resolució també pot tenir temps",function(){
        var v=visit({hours:hours(),entries:[
          job("a",L(10,16,0),L(11,10,0),{tag:"Mecànica"}),
          job("b",L(10,9,0),L(10,10,0),{tag:"Mecànica",ded:25}),
          job("c",L(10,10,0),null,{severity:"info",tag:"Format",ded:95}),
          job("d",L(10,11,0),null,{severity:"info"}),
          job("e",L(12,9,0),L(12,9,40))]});
        var of=function(i){var D=app("dedOf")(v,v.entries[i]);return D?D.m+" "+D.kind:"res"};
        igual([of(0),of(1),of(2),of(3),of(4)],["180 feina","25 ma","95 ma","res","40 rellotge"],"cada entrada");
        var g=app("tmpGroups")(v);
        igual(g.map(function(x){return x.tag+" "+x.m}),["Format 95","Mecànica 205"," 40"],"Temps per feina suma el temps dedicat");
        igual(g[1].rows.map(function(r){return r.kind}),["ma","feina"],"i cada fila sap d'on ve");
        cert(/ 3 h$/.test(app("nvFixLine")(v.entries[0],v.entries[0].fix,v)),"el Registre diu 3 h, no 18");
        cert(/ 18 h$/.test(app("nvFixLine")(v.entries[0],v.entries[0].fix)),"sense la visita, el rellotge de sempre");
        cert(/ 25 min$/.test(app("nvFixLine")(v.entries[1],v.entries[1].fix,v)),"i el temps escrit a mà");
        var R=app("RPT").ca,K=app("LSP")+"rest",had=null;try{had=localStorage.getItem(K)}catch(e){}
        app("resTimeSet")(true);
        igual(app("resolvedIn")(v.entries[1],R),R.resIn+" 1 h","l'informe no canvia: el temps que el problema ha estat obert");
        try{if(had===null)localStorage.removeItem(K);else localStorage.setItem(K,had)}catch(e){}
      });
      prova("la finestra d'edició: proposa el calculat, desa el que s'hi escriu i el treu en buidar-lo",function(){
        var v=visit({hours:hours(),entries:[job("a",L(10,16,0),L(11,10,0),{tag:"Mecànica"}),job("c",L(10,10,0),null,{severity:"info"})]});
        var el=document.getElementById("eDed"),note=document.getElementById("eDedNote"),al=window.alert,said="";
        window.alert=function(t){said=String(t)};
        try{
          setS([v]);app("aid='v1'");
          app("openEdit")("a");
          igual(el.value,"","sense res escrit, el camp és buit");
          igual(el.placeholder,"3 h","i proposa el calculat");
          cert(note.textContent.indexOf(app("nvT")("Calculat amb les hores de feina del full d'hores."))===0,"dient d'on surt");
          el.value="això no";app("saveEdit")();
          cert(said.indexOf(app("nvT")("El temps dedicat no s'entén. Escriu-lo com 1 h 30, 1:30 o 90 (minuts)."))===0,"el que no s'entén no es desa");
          cert(getS()[0].entries[1].ded===undefined&&getS()[0].entries[0].ded===undefined,"i no ha tocat res");
          el.value="1 h 30";app("dedShow")();
          cert(note.textContent.indexOf("1 h 30 min")>0&&note.textContent.indexOf("3 h")>0,"escrit a mà, amb el calculat al costat");
          app("saveEdit")();
          var e=getS()[0].entries.filter(function(x){return x.id==="a"})[0];
          igual(e.ded,90,"desat en minuts");
          igual(app("dedOf")(getS()[0],e).kind,"ma","i ara mana");
          app("openEdit")("a");igual(el.value,"1 h 30 min","en tornar-hi, hi és");
          el.value="";app("saveEdit")();
          e=getS()[0].entries.filter(function(x){return x.id==="a"})[0];
          cert(!("ded" in e),"buidat, torna al calculat");
          app("openEdit")("c");
          igual(el.placeholder,app("nvT")("p. ex. 1 h 30"),"una entrada sense resolució no té res calculat");
          el.value="45";app("saveEdit")();
          igual(getS()[0].entries.filter(function(x){return x.id==="c"})[0].ded,45,"però s'hi pot escriure");
        }finally{window.alert=al;document.getElementById("editBack").style.display="none";app("editingId=null");setS([]);app("aid=null")}
      });
    })();

    grup("Dos dissenys d'informe: compacte i amb fotos");
    (function(){
      var K=app("LSP")+"rdes",CK=app("LS_CFG"),had=null,hadC=null;
      try{had=localStorage.getItem(K);hadC=localStorage.getItem(CK)}catch(e){}
      function back(){
        try{if(had===null)localStorage.removeItem(K);else localStorage.setItem(K,had);
          if(hadC===null)localStorage.removeItem(CK);else localStorage.setItem(CK,hadC)}catch(e){}
        setS([]);
      }
      var PX="data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==";
      function ph(n){return {type:"image",name:n,data:PX}}
      // two photos and a video on a problem whose outcome has a photo of its
      // own, three photos on another entry, and one with nothing
      function made(){
        return visit({entries:[
          ent("a",0,"ventoses",{severity:"issue",tag:"Magatzem",images:[ph("a1.jpg"),ph("a2.jpg"),{type:"video",name:"a3.mp4",driveId:"V1"}],
            fix:{severity:"ok",text:"canviades",ts:at(60),images:[ph("a_resolt.jpg")]}}),
          ent("b",10,"bornes",{images:[ph("b1.jpg"),ph("b2.jpg"),ph("b3.jpg")]}),
          ent("c",20,"res a ensenyar",{})]});
      }
      function n(h,re){return (h.match(re)||[]).length}
      prova("de fàbrica, el compacte; la visita que tria es queda la seva, i les altres agafen el de l'empresa",function(){
        app("repDesSet")("compacte");
        igual(app("reportDesign")({}),"compacte","sense res triat");
        igual(app("reportDesign")({reportDesign:"fotos"}),"fotos","la visita ha triat");
        igual(app("reportDesign")({reportDesign:"un altre"}),"compacte","un valor que no existeix no compta");
        app("repDesSet")("fotos");
        igual(app("reportDesign")({}),"fotos","la partida de l'empresa");
        igual(app("reportDesign")({reportDesign:"compacte"}),"compacte","la de la visita passa al davant");
        back();
      });
      prova("triar el disseny és una preferència: queda a la visita i no en mou la data",function(){
        var v=made();setS([v]);var u=app("sessions")[0].updatedAt;
        app("setReportDesign")(v.id,"fotos");
        igual(app("sessions")[0].reportDesign,"fotos","desat a la visita");
        igual(app("sessions")[0].updatedAt,u,"updatedAt no es mou");
        app("setReportDesign")(v.id,"qualsevol");
        igual(app("sessions")[0].reportDesign,"fotos","un disseny que no existeix no es desa");
        back();
      });
      prova("compacte: columna Adjunts amb codis i les fotos a l'annex",function(){
        var v=made(),R=app("RPT").ca;app("repDesSet")("compacte");
        var h=app("buildReportHTML")(v,false,"ca");
        cert(h.indexOf("<th>"+R.att+"</th>")>=0,"hi ha la columna");
        igual(n(h,/<figure id="fsl-ph-/g),6,"sis fotos a l'annex");
        cert(h.indexOf(R.annex)>=0,"l'annex hi és");
        back();
      });
      prova("amb fotos: ni columna ni annex; cada foto a la seva entrada, la de la resolució dins de «Com ha quedat», el vídeo com a línia",function(){
        var v=made(),R=app("RPT").ca;v.reportDesign="fotos";
        var h=app("buildReportHTML")(v,false,"ca");
        cert(h.indexOf("<th>"+R.att+"</th>")<0,"no hi ha la columna Adjunts");
        cert(h.indexOf("fsl-ph-")<0&&h.indexOf(">"+R.annex+" ")<0,"no hi ha annex");
        igual(n(h,/<figure /g),6,"les sis fotos hi són, un sol cop cadascuna");
        // the log's own table (the summary of incidents names the problem too)
        var rows=h.slice(h.indexOf("<th>"+R.time+"</th>")).split("<tr>").filter(function(r){return r.indexOf("ventoses")>=0||r.indexOf("bornes")>=0||r.indexOf("res a ensenyar")>=0});
        igual(rows.length,3,"tres files");
        igual(n(rows[0],/<figure /g),3,"l'entrada del problema: dues seves i la de la resolució");
        var fx=rows[0].slice(rows[0].indexOf(R.fix.toUpperCase()));
        cert(fx.indexOf("a_resolt.jpg")>=0&&fx.indexOf("a1.jpg")<0,"la foto de la resolució és dins del seu bloc, i les altres abans");
        cert(/V1<\/b> <a [^>]*drive\.google\.com\/file\/d\/V1[^>]*>a3\.mp4<\/a>/.test(rows[0]),"el vídeo: el codi i el nom, que obre el fitxer");
        igual(n(rows[1],/<figure /g),3,"tres fotos a la segona");
        igual(n(rows[2],/<figure /g),0,"cap a la que no en té");
        back();
      });
      prova("el contingut és el mateix: els mateixos codis per als mateixos fitxers als dos dissenys",function(){
        var v=made(),h1=app("buildReportHTML")(v,false,"ca",null,{design:"compacte"}),h2=app("buildReportHTML")(v,false,"ca",null,{design:"fotos"});
        ["F1","F2","F3","F4","F5","F6","V1"].forEach(function(c){
          cert(h1.indexOf(">"+c+"<")>=0&&h2.indexOf(">"+c+"<")>=0,c+" és als dos");
        });
        var S=app("attSplit")(v.entries[0],app("attCodes")(v.entries));
        igual(S.ph.map(function(a){return a.code}).join(" "),"F1 F2","les fotos de l'entrada");
        igual(S.fx.map(function(a){return a.code}).join(" "),"F3","la de la resolució");
        igual(S.ln.map(function(a){return a.code}).join(" "),"V1","el que no es pot ensenyar");
        back();
      });
      prova("la configuració de l'empresa: el disseny de partida es desa, es recorda i es diu",function(){
        app("cfgRemember")({at:at(0),by:"prova",rDes:"fotos"});
        igual(app("cfgLocal")().rDes,"fotos","el fitxer que ho diu, recordat");
        cert(app("cfgList")(app("cfgLocal")()).indexOf(app("uiT")("Disseny dels informes")+": "+app("uiT")("Amb fotos"))>=0,"i a la llista del que es publica");
        app("cfgRemember")({at:at(1),by:"prova"});
        igual(app("cfgLocal")().rDes,"","un fitxer que no ho diu vol dir el compacte");
        cert(app("cfgList")(app("cfgLocal")()).indexOf(app("uiT")("Disseny dels informes")+": "+app("uiT")("Compacte"))>=0,"i la llista ho diu");
        cert(!!document.getElementById("cfgRDes"),"el desplegable és a la finestra");
        back();
      });
    })();

    grup("La carpeta: els fitxers sense vincular es veuen i es vinculen des de la foto");
    (function(){
      var PX="data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==";
      var keep={},a0=app("aid"),saves=0;
      ["scheduleSave","renderContent"].forEach(function(k){keep[k]=app(k)});
      function el(id){return document.getElementById(id)}
      function ids(l){return l.map(function(f){return f.id})}
      function files(){
        return [
          {id:"R1",path:"photos/IMG_0847.jpg",name:"IMG_0847.jpg",mimeType:"image/jpeg",media:true},
          {id:"R2",path:"photos/IMG_0851.jpg",name:"IMG_0851.jpg",mimeType:"image/jpeg",media:true},
          {id:"L0",path:"photos/IMG_0847_02.jpg",name:"IMG_0847_02.jpg",mimeType:"image/jpeg",media:true},
          {id:"F1",path:"photos/a.jpg",name:"a.jpg",mimeType:"image/jpeg",media:true,size:"2516582",shot:"2026:12:14 10:18:44"},
          {id:"F2",path:"photos/b.jpg",name:"b.jpg",mimeType:"image/jpeg",media:true,created:"2026-12-14T11:00:00.000Z"},
          {id:"V1",path:"videos/c.mp4",name:"c.mp4",mimeType:"video/mp4",media:true,dur:42000},
          {id:"D1",path:"informe.pdf",name:"informe.pdf",mimeType:"application/pdf",media:false}];
      }
      function made(){
        return visit({driveLinks:{L0:{to:"R1"}},entries:[
          ent("a",0,"pantalla sense comunicació",{images:[{type:"photo",name:"IMG_0847.jpg",driveId:"R1",data:PX}]}),
          ent("b",10,"connector afluixat",{images:[{type:"photo",name:"IMG_0851.jpg",driveId:"R2"},{type:"video",name:"v.mp4",driveId:"RV",poster:PX},
            {type:"audio",name:"n.m4a",driveId:"RA"},{type:"photo",name:"sense pujar.jpg",data:PX}]})]});
      }
      function put(v){
        window.__nop=function(){saves++};app("scheduleSave=window.__nop");window.__nop2=function(){};app("renderContent=window.__nop2");
        setS([v]);window.__a=v.id;app("aid=window.__a");app("folFor=window.__a");
        window.__f=files();app("folFiles=window.__f");app("folLast=null");
        window.__t={};app("folTh=window.__t");window.__q={};app("folThSt=window.__q");window.__lo={};app("folLoc=window.__lo");
      }
      function back(){
        try{if(app("fvOn")())app("fvClose")()}catch(e){}
        app("folLast=null");window.__f=[];app("folFiles=window.__f");window.__t={};app("folTh=window.__t");window.__q={};app("folThSt=window.__q");
        Object.keys(keep).forEach(function(k){window.__k=keep[k];app(k+"=window.__k")});
        window.__a=a0;app("aid=window.__a");app("folFor=null");setS([]);
        el("folList").innerHTML="";el("folBack").style.display="none";app("folDonePaint")();
      }
      prova("què és a l'informe, què hi està lligat i què queda solt, en un sol lloc",function(){
        put(made());
        var P=app("folParts")(app("sessions")[0]);
        igual([ids(P.inReport),ids(P.byTarget.R1),ids(P.free),ids(P.others)],[["R1","R2"],["L0"],["F1","F2","V1"],["D1"]],"cada fitxer al seu lloc, en l'ordre de la carpeta");
        var v=made();v.driveLinks.F1={to:"JA NO HI ES"};put(v);
        igual(ids(app("folParts")(app("sessions")[0]).free),["F1","F2","V1"],"lligat a una foto que ja no és a l'informe: torna a estar solt");
        back();
      });
      prova("la llista: files per al que surt a l'informe i una graella de miniatures per als solts",function(){
        put(made());app("folTh").F1=PX;app("renderFolder")();
        var box=el("folList"),t=box.querySelectorAll(".fol-tile");
        igual([box.querySelectorAll(".fol-item").length,box.querySelectorAll(".fol-row").length],[3,1],"les dues de l'informe i la lligada són files que s'obren; l'altre fitxer, una fila amb els seus botons");
        igual([].map.call(t,function(x){return x.dataset.id}),["F1","F2","V1"],"els solts són rajoles");
        igual(box.querySelectorAll(".fol-head-free b")[1].textContent,"3","i es diu quants n'hi ha");
        cert(t[0].querySelector("img")&&t[0].querySelector("img").getAttribute("src")===PX,"la que ja té miniatura l'ensenya");
        cert(!t[1].querySelector("img")&&!!t[1].querySelector(".fol-gl"),"la que encara no, un signe");
        igual([!!t[2].querySelector(".fol-play"),t[2].querySelector(".fol-dur").textContent],[true,"0:42"],"el vídeo, amb la marca de reproduir i la durada");
        igual([].map.call(t,function(x){return x.querySelector(".fol-tname").textContent}),["a.jpg","b.jpg","c.mp4"],"cadascuna amb el seu nom");
        cert(!box.querySelector("[data-fol=link]"),"ja no hi ha el botó de la llista de noms");
        back();
      });
      prova("de quina mena és cada fitxer: pel tipus, per la carpeta o pel nom",function(){
        var K=app("folKind");
        igual([K({mimeType:"image/jpeg"}),K({mimeType:"video/mp4"}),K({mimeType:"audio/mp4"}),K({path:"videos/x.bin"}),K({path:"audio/x.ogg"}),K({name:"x.MOV"}),K({name:"x.m4a"}),K({name:"x.heic"}),K({})],
          ["photo","video","audio","video","audio","video","audio","photo","photo"]);
      });
      prova("dos fitxers amb el mateix nom a la mateixa carpeta, no",function(){
        put(made());
        var T=app("folNameTaken"),f=app("folById")("F1");
        igual([T(f,"B.JPG"),T(f,"a.jpg"),T(f,"c.mp4"),T(f,"nou.jpg")],[true,false,false,false],"el d'un altre sí (majúscules o no); el seu, el d'una altra carpeta i un de nou, no");
        back();
      });
      prova("quan es va fer i quant pesa",function(){
        var W=app("folWhen"),S=app("folSize");
        var w=W({shot:"2026:12:14 10:18:44",created:"2026-12-14T11:00:00.000Z"});
        igual([w.taken,w.d.getFullYear(),w.d.getMonth(),w.d.getDate(),w.d.getHours(),w.d.getMinutes()],[true,2026,11,14,10,18],"l'hora de la foto, si Drive la sap");
        igual([W({created:"2026-12-14T11:00:00.000Z"}).taken,W({}),W({created:"no és una data"})],[false,null,null],"si no, quan es va pujar; i si tampoc, res");
        igual([S("2516582"),S(900),S(0),S(undefined)],["2,4 MB","1 KB","",""],"el pes");
        igual(app("folMeta")({shot:"2026:12:14 10:18:44",size:"2516582"}),"Feta el 14/12/26 10:18 \u00b7 2,4 MB","i com es diu");
      });
      prova("les fotos de l'informe per triar: amb la imatge que la visita ja té, el text i quants fitxers hi pengen",function(){
        put(made());
        var L=app("folTargets")(app("sessions")[0]);
        igual(L.map(function(a){return a.driveId}),["R1","R2","RV","RA"],"les que són a Drive, i cap més");
        igual(L.map(function(a){return !!a.pic}),[true,false,true,false],"la foto, la que no té còpia a l'aparell, el vídeo amb el seu fotograma, l'àudio");
        igual([L[0].kids,L[1].kids,L[0].text],[1,0,"pantalla sense comunicació"],"quants hi pengen, i el començament del text");
        var v=made();v.entries[0].text=new Array(101).join("x ")+"\n fi";put(v);
        var x=app("folTargets")(app("sessions")[0])[0].text;
        cert(x.length===90&&x.charAt(89)==="\u2026"&&x.indexOf("\n")<0,"un text llarg es talla: "+x.length);
        back();
      });
      prova("la foto en gran: quina és de quantes, el nom per escriure i les fletxes",function(){
        put(made());app("renderFolder")();
        app("fvOpen")("F2");
        igual([el("fvBack").style.display,el("fvTitle").textContent,el("fvName").value,el("fvExt").textContent,el("fvPrev").style.visibility,el("fvNext").style.visibility,el("fvSave").disabled],
          ["flex","2 de 3 \u00b7 sense vincular","b",".jpg","visible","visible",true],"la segona de tres");
        app("fvGo")(1);
        igual([el("fvTitle").textContent,el("fvPlay").style.display,el("fvNext").style.visibility],["3 de 3 \u00b7 sense vincular","","hidden"],"la tercera és el vídeo: es pot reproduir, i no n'hi ha cap més");
        app("fvGo")(1);igual(el("fvTitle").textContent,"3 de 3 \u00b7 sense vincular","més enllà de l'última no es va");
        app("fvGo")(-1);app("fvGo")(-1);
        igual([el("fvTitle").textContent,el("fvMeta").textContent,el("fvPlay").style.display,el("fvPrev").style.visibility],["1 de 3 \u00b7 sense vincular","Feta el 14/12/26 10:18 \u00b7 2,4 MB","none","hidden"],"la primera");
        el("fvName").value="armari";el("fvName").dispatchEvent(new Event("input"));
        igual(el("fvSave").disabled,false,"un nom diferent es pot desar");
        app("fvClose")();app("fvOpen")("NO HI ES");
        igual(el("fvBack").style.display,"none","un fitxer que no és a la carpeta no obre res");
        back();
      });
      prova("vincular des de la foto: enrere torna a la foto, i en vincular passa a la següent i ho diu",function(){
        put(made());app("renderFolder")();saves=0;
        app("fvOpen")("F1");app("fvLinkOn")();
        igual([app("fv").mode,el("fvTargets").querySelectorAll(".fv-t").length,el("fvView").style.display,el("fvPick").style.display],["link",4,"none",""],"la tria: les fotos de l'informe");
        cert(el("fvTargets").querySelector("[data-to=R1] .fv-tpic img")&&!el("fvTargets").querySelector("[data-to=R2] .fv-tpic img"),"amb la seva imatge quan l'aparell la té");
        cert(el("fvTargets").querySelector("[data-to=R1] .fv-t3").textContent.indexOf("1 fitxer lligat")>0,"i quants fitxers hi té lligats");
        app("navClose")("fvBack");
        igual([app("fv").mode,el("fvBack").style.display,el("fvView").style.display],["view","flex",""],"enrere: la foto altra vegada, sense tancar-la");
        // what folDoLink does once Drive has taken the new name
        var f=app("folById")("F1");f.name="IMG_0851_02.jpg";f.path="photos/IMG_0851_02.jpg";
        window.__l={id:"F1",old:"a.jpg",now:"IMG_0851_02.jpg",to:"R2",toName:"IMG_0851.jpg"};app("folLast=window.__l");
        app("folSetLink")("F1","R2");
        igual([el("fvTitle").textContent,el("fvName").value,saves>0,app("sessions")[0].driveLinks],["1 de 2 \u00b7 sense vincular","b",true,{L0:{to:"R1"},F1:{to:"R2"}}],"lligada: es desa, i es veu la que venia darrere");
        igual([el("fvDone").style.display,el("fvDone").querySelector(".fol-done-tx").textContent,!!el("fvDone").querySelector("[data-undo]"),el("folDone").style.display],
          ["flex","Vinculat a IMG_0851.jpg. Ara es diu IMG_0851_02.jpg.",true,"flex"],"es diu què s'ha fet, amb el «Desfés», a la foto i a la llista");
        app("folSetLink")("F2","R1");app("folSetLink")("V1","R1");
        igual([el("fvBack").style.display,el("folList").querySelectorAll(".fol-tile").length],["none",0],"sense cap més de solta, la foto en gran es tanca");
        app("folSetLink")("F1",null);
        igual([app("folLast"),el("folDone").style.display,ids(app("folParts")(app("sessions")[0]).free)],[null,"none",["F1"]],"deslligar-la a mà treu l'avís");
        back();
      });
      prova("un nom amb signes no trenca ni l'avís ni la rajola",function(){
        put(made());
        window.__l={id:"F1",old:"a.jpg",now:"x$&<b>.jpg",to:"R1",toName:"$1 & co.jpg"};app("folLast=window.__l");app("folDonePaint")();
        igual(el("folDone").querySelector(".fol-done-tx").textContent,"Vinculat a $1 & co.jpg. Ara es diu x$&<b>.jpg.","l'avís diu els noms tal com són");
        var d=document.createElement("div");d.innerHTML=app("folTile")({id:"Q",name:'a" onx="1.jpg',path:"photos/x"});
        igual([d.querySelectorAll("button").length,d.querySelector("button").getAttribute("title"),d.querySelector("button").hasAttribute("onx")],[1,'a" onx="1.jpg',false],"unes cometes al nom es queden dins del seu lloc");
        back();
      });
      prova("la miniatura de Drive només es demana a Google, i la foto sencera no es baixa sola si pesa massa",function(){
        var H=app("folThHost"),Au=app("folThAuto");
        igual([H("https://lh3.googleusercontent.com/drive-storage/abc=s220"),H("http://lh3.googleusercontent.com/x"),H("https://googleusercontent.com.exemple.com/x"),
          H("https://exemple.com/.googleusercontent.com/x"),H("")],[true,false,false,false,false],"només una adreça segura de googleusercontent.com");
        igual([Au({size:"3000000"}),Au({size:String(13*1048576)}),Au({})],[true,false,true],"fins a 12 MB, sí; més, només en obrir-la");
      });
      prova("la carpeta d'una altra visita no ensenya els fitxers de l'anterior",function(){
        put(made());window.__x="una altra visita";app("folFor=window.__x");app("renderFolder")();
        cert(el("folList").querySelectorAll(".fol-tile").length===3,"hi havia la llista de l'altra");
        app("openFolder")();
        igual([app("folFiles").length,el("folList").querySelectorAll(".fol-tile").length,app("folFor")],[0,0,"v1"],"en obrir la d'aquesta, es buida abans de llegir-la");
        app("folShut")();
        back();
      });

      grup("La carpeta: el que surt a l'informe, amb miniatura i en gran");
      var GIF="data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7";
      function quan(m){return app("fts")(at(m)).slice(0,14)}
      prova("les files de l'informe: la miniatura, el nom, i l'hora i el text de la seva entrada; la lligada, a sota, diu de qui penja",function(){
        put(made());app("renderFolder")();
        var box=el("folList"),it=box.querySelectorAll(".fol-item");
        igual([].map.call(it,function(x){return x.dataset.id}),["R1","L0","R2"],"en l'ordre de la llista");
        igual([box.querySelector(".fol-head-free span").textContent,box.querySelector(".fol-head-free b").textContent],["A l'informe","2"],"la capçalera diu quantes n'hi ha");
        igual([it[0].querySelector(".fol-name").textContent,!!it[0].querySelector(".fol-badge"),it[0].querySelector(".fol-i2").textContent,!!it[0].querySelector(".fol-pic")],
          ["IMG_0847.jpg",true,quan(0).slice(0,5)+" "+quan(0).slice(9)+" \u00b7 pantalla sense comunicació",true],"la de l'informe: el dia i l'hora, sense l'any");
        igual([it[1].parentNode.className,!!it[1].querySelector(".fol-badge"),it[1].querySelector(".fol-i2").textContent],["fol-sub",false,"lligada a IMG_0847.jpg"],"la lligada");
        igual([box.querySelectorAll(".fol-item [data-fol]").length,box.querySelectorAll("[data-fol=unlink]").length,box.querySelectorAll(".fol-row [data-fol]").length],[0,0,3],
          "aquestes files ja no porten botons; l'altre fitxer conserva els seus tres");
        back();
      });
      prova("la miniatura d'una foto de l'informe surt de la còpia que la visita ja té, i es refà si la còpia canvia",function(){
        put(made());app("renderFolder")();
        igual([app("folLocSrc")("R1")===PX,app("folLocSrc")("R2"),app("folLocSrc")("RV")===PX,app("folLocSrc")("RA"),app("folLocSrc")("F1")],[true,"",true,"",""],
          "la foto, la que no té còpia a l'aparell, el vídeo amb el seu fotograma, l'àudio, una de solta");
        window.__lo={R1:{src:PX,th:GIF}};app("folLoc=window.__lo");
        igual(app("folThOf")("R1"),GIF,"la petita feta de la còpia");
        var v=made();v.entries[0].images[0].data=GIF;setS([v]);app("renderFolder")();
        igual(app("folThOf")("R1"),"","la còpia és una altra (unes marques dibuixades): la petita d'abans ja no val");
        app("folTh").R2=GIF;
        igual(app("folThOf")("R2"),GIF,"la que no té còpia fa servir la que ha vingut de Drive");
        back();
      });
      prova("tota la fila obre el fitxer en gran: de quina entrada és, que el nom també canvia a l'informe, i els fitxers que hi té lligats",function(){
        put(made());app("renderFolder")();
        app("folAct")({target:el("folList").querySelector(".fol-item .fol-name")});
        igual([el("fvBack").style.display,app("fv").set,el("fvTitle").textContent,el("fvName").value+el("fvExt").textContent],["flex","rep","1 de 2 \u00b7 a l'informe","IMG_0847.jpg"],"la primera de l'informe");
        igual([el("fvCtx").style.display,!!el("fvCtx").querySelector(".fol-badge"),el("fvCtx").querySelector(".fv-ctx-tx").textContent],["flex",true,quan(0)+" \u00b7 pantalla sense comunicació"],"la seva entrada");
        igual([el("fvNote").style.display,el("fvNote").textContent],["","El nom també canvia a l'informe i als fitxers que hi té lligats."],"l'avís del nom");
        igual([el("fvLink").style.display,el("fvUnlink").style.display,el("fvKids").style.display,el("fvKids").querySelectorAll(".fv-kid").length,el("fvKids").querySelector(".fv-lab").textContent],
          ["none","none","",1,"Fitxers lligats (1)"],"no es vincula a res: és ella la que té fitxers lligats");
        igual([el("fvImg").getAttribute("src")===PX,el("fvImg").style.display,el("fvSt").textContent],[true,"block","Pessiga o toca dues vegades per ampliar"],"la foto és la còpia de la visita: no es baixa res");
        app("fvGo")(1);
        igual([el("fvTitle").textContent,el("fvUnlink").style.display,el("fvLink").style.display,el("fvNote").style.display,!!el("fvCtx").querySelector(".fol-badge"),el("fvKids").style.display],
          ["Lligada a IMG_0847.jpg","","none","none",false,"none"],"la fletxa porta a la lligada, que es pot deslligar");
        app("fvGo")(1);
        igual([el("fvTitle").textContent,el("fvNote").textContent,el("fvKids").style.display,el("fvNext").style.visibility,el("fvCtx").querySelector(".fv-ctx-tx").textContent],
          ["2 de 2 \u00b7 a l'informe","El nom també canvia a l'informe.","none","hidden",quan(10)+" \u00b7 connector afluixat"],"i després a la segona de l'informe, l'última");
        app("fvClose")();app("fvOpen")("D1");
        igual(el("fvBack").style.display,"none","un fitxer que no és multimèdia no s'obre en gran");
        back();
      });
      prova("deslligar: des de la foto lligada passa a ser una de solta; des de la de l'informe, s'hi queda",function(){
        put(made());app("renderFolder")();saves=0;
        app("fvOpen")("L0");
        igual([app("fv").set,el("fvTitle").textContent],["rep","Lligada a IMG_0847.jpg"],"oberta des de la seva fila");
        el("fvUnlink").click();
        igual([app("fv").set,app("fv").id,el("fvTitle").textContent,el("fvLink").style.display,el("fvUnlink").style.display,app("sessions")[0].driveLinks,saves>0],
          ["free","L0","1 de 4 \u00b7 sense vincular","","none",{},true],"deslligada: és la mateixa, ara entre les soltes, i es pot tornar a vincular");
        app("fvClose")();app("folSetLink")("L0","R1");
        app("fvOpen")("R1");
        el("fvKids").querySelector("[data-kid]").click();
        igual([app("fv").id,el("fvTitle").textContent],["L0","Lligada a IMG_0847.jpg"],"tocar un fitxer lligat hi porta");
        app("fvGo")(-1);
        el("fvKids").querySelector("[data-unkid]").click();
        igual([app("fv").id,el("fvTitle").textContent,el("fvKids").style.display,el("fvNote").textContent,app("sessions")[0].driveLinks,ids(app("folParts")(app("sessions")[0]).free)],
          ["R1","1 de 2 \u00b7 a l'informe","none","El nom també canvia a l'informe.",{},["L0","F1","F2","V1"]],"deslligat des de la foto de l'informe: s'hi queda, i el fitxer torna a estar solt");
        back();
      });
    })();

    // ── THE OWNER'S OWN FIGURES (2026-12-29 · 1) ──
    // The time at the app is counted for the owner's licence only, kept by
    // device and folded into the visit IN PLACE: a visit that was only looked
    // at must not come out "changed" (no modAt, no fAt, and above all no
    // updatedAt, which is what asks for a new revision of the report).
    (function(){
      grup("El temps a l'app, només per al propietari");
      var keep={lic:app("lic"),ready:app("licReady"),aid:app("aid"),dirty:app("isDirty"),save:app("saveLocal")},saved=0;
      function $(id){return document.getElementById(id)}
      function owner(r){window.__lic=r?{r:r}:null;app("lic=window.__lic");app("licReady=true")}
      function open(id){window.__aid=id||null;app("aid=window.__aid")}
      function clean(){
        try{localStorage.removeItem(app("LS_USE"));localStorage.removeItem(app("LS_USEBY"))}catch(e){}
        app("useLoc=null");app("useDirty=false");app("usePend=false");app("useAid=''");app("useSent=Date.now()");
        saved=0;app("isDirty=false");
      }
      // one tick, `sec` seconds after the one before, the last touch `idle` seconds ago
      function tick(sec,idle){
        window.__t=Date.now();
        app("useLast=window.__t-"+(sec*1000));app("useAct=window.__t-"+((idle||0)*1000));
        app("useTick")();
      }
      function show(id,on){$(id).style.display=on?"flex":"none"}
      function back(){
        ["pvBack","mediaModal","tsBack","exBack","folBack","useBack"].forEach(function(k){show(k,false)});
        window.__lic=keep.lic;app("lic=window.__lic");window.__rd=keep.ready;app("licReady=window.__rd");
        window.__aid=keep.aid;app("aid=window.__aid");
        window.__sl=keep.save;app("saveLocal=window.__sl");
        clean();window.__d=keep.dirty;app("isDirty=window.__d");
        setS([]);
      }
      function start(role,list){
        window.__sl=function(){saved++;return Promise.resolve(true)};app("saveLocal=window.__sl");
        owner(role);clean();setS(list);F.markSeen();
      }
      prova("sense la llicència de propietari no es compta, no es desa i no s'ensenya res",function(){
        ["","adm","tec"].forEach(function(role){
          start(role,[visit()]);open("v1");
          tick(5);app("useHit")("fix");app("useHit")("qo","v1");app("useAdd")("v1","reg",30);
          app("useLabel")();app("useOpen")();
          igual([app("useGet")(),app("useFold")(),"use" in getS()[0],$("btnUse").style.display,$("useBack").style.display,localStorage.getItem(app("LS_USE"))],
            [{},false,false,"none","none",null],"amb la llicència «"+role+"»");
        });
        back();
      });
      prova("es compta amb una visita oberta i les mans a sobre, i es reparteix per pantalla",function(){
        start("own",[visit()]);open("v1");
        tick(5);
        show("pvBack",true);tick(5);
        show("mediaModal",true);tick(5);                       // a photo opened over the report is still the report
        show("pvBack",false);show("mediaModal",false);
        show("tsBack",true);tick(4);show("tsBack",false);
        show("exBack",true);tick(3);show("exBack",false);
        show("folBack",true);tick(2);show("folBack",false);
        var r=app("useGet")().v1,day=app("useDayOf")(Date.now());
        igual([r.t,Object.keys(r.d),r.d[day],!!r.a,!!r.z,"off" in r],[{reg:5,inf:10,hor:4,des:3,alt:2},[day],24,true,true,false],"cada pantalla el seu temps, i el dia");
        tick(5,61);igual(app("useGet")().v1.d[day],24,"un minut sense tocar res: el compte s'atura");
        tick(5,59);igual(app("useGet")().v1.d[day],29,"i torna en tocar");
        tick(20);igual(app("useGet")().v1.d[day],29,"l'aparell ha dormit entremig: aquell tros no és temps a l'app");
        open("");tick(5);igual(app("useGet")().v1.d[day],29,"sense cap visita oberta no es compta");
        igual(JSON.parse(localStorage.getItem(app("LS_USE"))).v1.t.reg,10,"queda escrit a l'aparell a cada pas");
        back();
      });
      prova("el compte entra a la visita sense fer-la «canviada»: ni revisió nova, ni data, ni un altre objecte",function(){
        var v=visit({modAt:at(0),revisions:[{n:1,date:at(10),issuedAt:at(10)}]});
        start("own",[v]);open("v1");
        var dev=app("usrDev")();
        minute=50;tick(5);app("useHit")("fix");app("useHit")("qo","v1");app("useHit")("tr");app("useHit")("sum","v1");app("useHit")("tiq","v1");
        var ch=app("useFold")();F.stampChanged();
        var x=getS()[0],u=x.use[dev];
        igual([ch,x===v,x.updatedAt,x.modAt,"fAt" in x,app("changedSinceRev")(x),u.t,[u.fix,u.qo,u.tr,u.sum,u.tiq]],
          [true,true,at(0),at(0),false,false,{reg:5},[1,1,1,1,1]],"és el mateix objecte, amb les mateixes dates, i l'informe no demana revisió");
        igual(app("useFold")(),false,"un segon cop no hi ha res de nou");
        igual([saved,app("isDirty")],[0,false],"plegar-ho no desa res per si sol");
        app("useSend")();
        igual([saved,app("isDirty")],[1,true],"en enviar-ho queda desat a l'aparell i pendent de pujar");
        app("useSend")();
        igual(saved,1,"sense res de nou no es torna a desar");
        tick(5);open("");tick(5);
        igual([saved,getS()[0].use[dev].t.reg],[2,10],"en sortir de la visita, el que s'hi ha comptat hi entra");
        minute=0;back();
      });
      prova("dos aparells: cada un porta el seu compte i, quan les còpies es troben, no se'n perd cap",function(){
        start("own",[]);
        var A=visit({use:{dA:{t:{reg:100,inf:20},d:{"2027-01-12":120},fix:2,a:at(1),z:at(5)}}});
        var B=visit({use:{dB:{t:{reg:30,des:40},d:{"2027-01-12":50,"2027-01-13":20},off:15,qo:3,a:at(2),z:at(9)},
                          dA:{t:{reg:60},d:{"2027-01-12":60},fix:1,a:at(1),z:at(3)}}});
        var want={dA:{t:{reg:100,inf:20},d:{"2027-01-12":120},fix:2,a:at(1),z:at(5)},dB:B.use.dB};
        var m=F.visitMerge(A,clone(B)),m2=F.visitMerge(B,clone(A));
        igual([m.use,m2.use],[want,want],"de cada aparell, el compte més gran; tant se val quina còpia guanya");
        igual([m.updatedAt,"fAt" in m,"modAt" in m],[at(0),false,false],"i la visita no surt «canviada»");
        cert(F.visitMerge(m,clone(B))===m,"sense res de nou torna el mateix objecte");
        igual(F.mergeSessionLists([A],[clone(B)])[0].use,want,"també quan es fusionen les llistes senceres");
        var u=app("useOf")(m);
        igual([u.tot,u.t,u.d,u.days,u.devs,u.off,u.qo,u.fix,u.a,u.z],[190,{reg:130,inf:20,des:40},{"2027-01-12":170,"2027-01-13":20},2,2,15,3,2,at(1),at(9)],"la suma dels dos");
        igual(F.visitMerge(visit(),clone(B)).use,B.use,"una còpia que no en tenia cap agafa el de l'altra");
        igual("use" in F.visitMerge(visit(),visit()),false,"i sense cap compte no se n'inventa cap");
        back();
      });
      prova("un aparell que perd el seu compte el recupera de la visita, i el d'una visita que ja no hi és s'esborra al cap de sis setmanes",function(){
        start("own",[]);
        var dev=app("usrDev")(),u={};
        u[dev]={t:{reg:300},d:{"2027-01-12":300},a:at(1),z:at(5)};
        window.__u={fora1:{t:{reg:9},d:{},z:at(0)},fora2:{t:{reg:7},d:{},z:new Date().toISOString()}};app("useLoc=window.__u");
        setS([visit({use:u})]);F.markSeen();
        igual([app("useFold")(),app("useGet")().v1.t,Object.keys(app("useGet")()).sort()],[false,{reg:300},["fora2","v1"]],"recuperat; el vell d'una visita que ja no hi és, fora");
        open("v1");tick(5);app("useFold")();
        igual(getS()[0].use[dev].t,{reg:305},"i continua sumant sobre el que hi havia");
        back();
      });
      prova("les xifres: la finestra les ensenya amb el nom de la visita, i el text per copiar no en porta cap",function(){
        start("own",[]);
        var v=visit({project:"Projecte X",
          use:{d1:{t:{reg:3600,inf:720},d:{"2027-01-12":4320},fix:4,off:600,qo:2,a:"2027-01-12T08:00:00.000Z",z:"2027-01-12T17:00:00.000Z"}},
          entries:[ent("e1",0,"primera",{images:[{id:"i1",type:"photo"},{id:"i2",type:"video"},{id:"i3",type:"audio"}]}),ent("e2",5,"segona",{severity:"issue"})],
          revisions:[{n:1,date:at(10),issuedAt:at(10),sign:{cliSig:"x"}}]});
        setS([v]);F.markSeen();
        var f=app("useFacts")(v);
        igual([f.ent,f.inc,f.ph,f.vid,f.aud,f.rev,f.sig],[2,1,1,1,1,1,1],"el que la visita té i es pot comptar sempre");
        igual([59,600,3600,4320,90000].map(app("useDur")),["59 s","10 min","1 h","1 h 12 min","25 h"],"les durades");
        var tx=app("useText")();
        cert(tx.indexOf("Client de prova")<0&&tx.indexOf("Màquina de prova")<0&&tx.indexOf("Projecte X")<0,"cap nom al text per copiar: "+tx);
        cert(tx.indexOf("Visita 1")>=0&&tx.indexOf("1 h 12 min")>=0&&tx.indexOf("Registre 1 h")>=0&&tx.indexOf("Informe 12 min")>=0
          &&tx.indexOf("Sense connexió: 10 min")>=0&&tx.indexOf("Corrector: 4")>=0&&tx.indexOf("2 entrades")>=0&&tx.indexOf("1 informe emès (1 signat)")>=0,"hi són les xifres: "+tx);
        app("useLabel")();app("useOpen")();
        var b=$("useBody");
        igual([$("btnUse").style.display,$("nmUseVal").textContent,$("useBack").style.display,b.querySelectorAll(".use-v").length,b.querySelectorAll(".use-tot").length,
          b.querySelector(".use-vh b").textContent,b.querySelector(".use-vh span").textContent,b.querySelectorAll(".use-bar i").length],
          ["","1 h 12 min","flex",1,0,"Client de prova \u00b7 Màquina de prova","1 h 12 min",2],"la finestra: una visita, amb el seu nom i el seu temps");
        setS([v,visit({id:"v2",use:{d1:{t:{des:60},d:{"2027-01-13":60},a:"2027-01-13T08:00:00.000Z",z:"2027-01-13T08:01:00.000Z"}}})]);
        app("usePaint")();
        igual([b.querySelectorAll(".use-v").length,b.querySelector(".use-big").textContent],[2,"1 h 13 min"],"amb dues visites, el total a dalt");
        $("useClose").click();
        igual($("useBack").style.display,"none","es tanca");
        back();
      });
      prova("per projecte: les visites del mateix projecte se sumen, la que no en té va sola, i el text no en diu el nom",function(){
        start("own",[]);
        function u(dev,s,day,extra){var d={};d[day]=s;var o={};o[dev]=Object.assign({t:{reg:s},d:d,a:day+"T08:00:00.000Z",z:day+"T09:00:00.000Z"},extra||{});return o}
        var list=[visit({id:"v1",project:"P-2701",use:u("d1",3600,"2027-01-12",{fix:2})}),
          visit({id:"v2",project:" p 2701 ",client:"Client de prova",machine:"Una altra màquina",use:Object.assign(u("d1",1800,"2027-01-13"),u("d2",600,"2027-01-14",{fix:1}))}),
          visit({id:"v3",project:"P-2688",client:"Un altre client",use:u("d1",900,"2027-01-14")}),
          visit({id:"v4",project:"",client:"Sense projecte SA",machine:"",use:u("d2",300,"2027-01-15")}),
          visit({id:"v5",project:"",client:"Tampoc SL",machine:"",use:u("d2",120,"2027-01-15")})];
        setS(list);F.markSeen();
        var g=app("useGroups")(app("useRows")()),by={};
        g.forEach(function(x){by[x.name||x.rows[0].x.id]=x});
        igual([g.length,by["P-2701"].rows.length,by["P-2701"].u.tot,by["P-2701"].u.days,by["P-2701"].u.devs,by["P-2701"].u.fix,by["P-2688"].u.tot,by.v4.u.tot,by.v5.u.tot],
          [4,2,6000,3,2,3,900,300,120],"dues visites del mateix projecte, encara que estigui escrit diferent (val com l'escriu la primera); les que no en tenen, cada una pel seu compte");
        igual(app("useBy")(),"vis","de partida, per visita");
        app("useOpen")();
        var seg=$("useSeg"),b=$("useBody");
        igual([seg.style.display,[].map.call(seg.querySelectorAll("button"),function(x){return x.textContent+(x.className?"*":"")}),b.querySelectorAll(".use-v").length],
          ["",["Per visita*","Per projecte"],5],"les dues vistes, i cinc visites");
        seg.querySelector("[data-by=prj]").click();
        var c=b.querySelectorAll(".use-v"),first=b.querySelector("[data-p='p:p2701']");
        igual([app("useBy")(),c.length,first.querySelector(".use-vh").textContent,first.querySelector(".use-sub").textContent.indexOf("2 visites \u00b7 ")===0,
          [].map.call(first.querySelectorAll(".use-vl"),function(x){return x.textContent}),
          b.querySelector("[data-p='v:v4']").querySelector(".use-vh b").textContent,b.querySelector("[data-p='v:v4']").querySelector(".use-sub").textContent.indexOf("sense projecte")===0,
          b.querySelector("[data-p='v:v4']").querySelectorAll(".use-vl").length,b.querySelector(".use-big").textContent],
          ["prj",4,"P-27011 h 40 min",true,["Client de prova \u00b7 Una altra màquina40 min","Client de prova \u00b7 Màquina de prova1 h"],"Sense projecte SA",true,0,"2 h 2 min"],
          "per projecte: el nom i la suma, les seves visites a sota (la més recent primer), i la que no té projecte amb el seu nom");
        var tx=app("useText")();
        cert(tx.indexOf("P-2701")<0&&tx.indexOf("P-2688")<0&&tx.indexOf("Client")<0&&tx.indexOf("Sense projecte SA")<0,"cap nom al text: "+tx);
        cert(/Projecte \d \u00b7 2 visites \u00b7 1 h 40 min a l'app/.test(tx)&&tx.indexOf("Projecte 2 \u00b7 1 visita")>=0&&tx.indexOf("Projecte 3")<0&&tx.split("Visita sense projecte \u00b7 ").length===3&&tx.indexOf("Visita 1")<0,"el text va per projectes, numerats, i les visites sense projecte ho diuen: "+tx);
        app("useClose")();app("useOpen")();
        igual($("useSeg").querySelector(".on").dataset.by,"prj","la vista triada es recorda");
        $("useSeg").querySelector("[data-by=vis]").click();
        igual([app("useBy")(),b.querySelectorAll(".use-v").length,app("useText")().indexOf("Visita 1")>=0],["vis",5,true],"i es torna a la de visites");
        back();
      });
      prova("a «Resum de la visita» el propietari hi té la seva línia, i ningú més",function(){
        start("own",[visit({use:{d1:{t:{reg:900},d:{"2027-01-12":900}}}})]);open("v1");
        var rows=app("nvSumState")(getS()[0]).rows,r=rows[rows.length-1];
        igual([r.k,r.st,r.note],["use","lock","15 min"],"la seva línia, marcada com a interna");
        owner("adm");
        igual(app("nvSumState")(getS()[0]).rows.filter(function(x){return x.k==="use"}).length,0,"l'administrador no la té");
        back();
      });
    })();

    // ── THE COMPANY'S OWN REPORT, FILLED IN (2026-12-29 · 3) ─────────────────
    // A Word template with marks in braces. What is tested here is the part
    // that can go wrong without anybody noticing: a mark Word has split, a row
    // that repeats, data that looks like a mark, and what the visit gives.
    (function(){
      grup("La plantilla d'informes de l'empresa");
      var keep={lic:app("lic"),ready:app("licReady"),aid:app("aid"),mem:app("rpTplMem"),ls:null,cfg:null};
      try{keep.ls=localStorage.getItem(app("LS_RT"));keep.cfg=localStorage.getItem(app("LS_CFG"))}catch(e){}
      function run(t,b){return "<w:r>"+(b?"<w:rPr><w:b/></w:rPr>":"")+"<w:t>"+t+"</w:t></w:r>"}
      function par(){return "<w:p w14:paraId=\"0A0B0C0D\"><w:pPr><w:jc w:val=\"left\"/></w:pPr>"+[].join.call(arguments,"")+"</w:p>"}
      function cell(x){return "<w:tc><w:tcPr><w:tcW w:w=\"2000\" w:type=\"dxa\"/></w:tcPr>"+x+"</w:tc>"}
      function row(){return "<w:tr><w:trPr><w:cantSplit/></w:trPr>"+[].join.call(arguments,"")+"</w:tr>"}
      function text(x){return x.replace(/<w:br\/>/g,"\n").replace(/<w:drawing>[\s\S]*?<\/w:drawing>/g,"[img]").replace(/<\/w:p>/g,"|").replace(/<[^>]+>/g,"")}
      function count(x,what){return x.split(what).length-1}
      function D(v,rows){return {v:v||{},rows:rows||{},img:{},sig:{}}}
      function iso(d,h,m){return new Date(2027,0,d,h,m||0).toISOString()}
      function back(){
        window.__lic=keep.lic;app("lic=window.__lic");window.__rd=keep.ready;app("licReady=window.__rd");
        window.__aid=keep.aid;app("aid=window.__aid");window.__mem=keep.mem;app("rpTplMem=window.__mem");
        try{
          if(keep.ls)localStorage.setItem(app("LS_RT"),keep.ls);else localStorage.removeItem(app("LS_RT"));
          if(keep.cfg)localStorage.setItem(app("LS_CFG"),keep.cfg);else localStorage.removeItem(app("LS_CFG"));
        }catch(e){}
        setS([]);
      }
      prova("cada marca té un sol nom, i es llegeix sense accents ni majúscules i en tres idiomes",function(){
        var ix={},dup=[],M=app("RT_M"),N=app("rtNorm"),K=app("rtMark");
        M.forEach(function(m){[1,2,3].forEach(function(i){m[i].split("|").forEach(function(a){var k=N(a);if(ix[k]&&ix[k]!==m[0])dup.push(a);ix[k]=m[0]})})});
        igual(dup,[],"cap nom fa servir dues marques");
        igual(M.filter(function(m){return m.length!==6||!m[4]||["","b","i","d","p","q","e"].indexOf(m[5])<0}).length,0,"totes amb la seva explicació i el seu tipus");
        igual([K("Tècnic")[0],K("TECNICO")[0],K("technician")[0],K("AÑO")[0],K("Núm màquina")[0],K("machine-no")[0],K("repuestos")[0],K("desde")[0],K("qty")[0]],
          ["tecnic","tecnic","tecnic","any","num_maquina","num_maquina","recanvis","de","quantitat"]);
        igual([K("altres"),K(""),K("client 2")],[null,null,null],"el que no és cap marca");
        back();
      });
      prova("una marca que el Word ha partit en trossos s'omple igualment, i res més no es toca",function(){
        var F=app("rtFillXml");
        var p=par(run("Client: {cli"),run("en",true),run("t} / {Tècnic} / {altres} / {"),run("notes}"));
        var out=F(p,D({client:"Ribera & Fills <SL>",tecnic:"Pau",notes:"una\ndues\ntres"}),true);
        igual(text(out),"Client: Ribera &amp; Fills &lt;SL&gt; / Pau / {altres} / una\ndues\ntres|","el valor, escapat, i el que no és cap marca tal com estava");
        igual([count(out,"<w:r>"),count(out,"<w:rPr><w:b/></w:rPr>"),count(out,"<w:pPr><w:jc w:val=\"left\"/></w:pPr>"),count(out,"w14:paraId=\"0A0B0C0D\""),count(out,"<w:br/>")],
          [4,1,1,1,2],"els mateixos trossos, amb el seu format, i les línies com a salts dins del paràgraf");
        igual(F(par(run("sense marques")),D({})),par(run("sense marques")),"un paràgraf sense marques surt idèntic");
        igual(text(F(par(run("{client}{client} {buit}{fi}")),D({client:"A",fi:""}))),"AA {buit}|","dues de seguides, i una marca coneguda sense valor queda en blanc");
        back();
      });
      prova("una fila amb marques de llista es repeteix, una per element; sense cap, en queda una en blanc",function(){
        var F=app("rtFillXml");
        var tbl="<w:tbl>"+row(cell(par(run("Dia",true))),cell(par(run("De",true))),cell(par(run("Tipus",true))))
          +row(cell(par(run("{d"),run("ia}"))),cell(par(run("{desde}–{hasta}"))),cell(par(run("{tipus}{recanvi}"))))+"</w:tbl>"+par(run("Dies: {dia}"));
        var rows={d:[{dia:"11/01/2027",de:"08:00",a:"17:00"},{dia:"12/01/2027",de:"08:00",a:"16:30"},{dia:"13/01/2027",de:"",a:""}],p:[{recanvi:"Corretja"}]};
        var out=F(tbl,D({tipus:"Manteniment"},rows),true);
        igual([count(out,"<w:tr>"),count(out,"<w:trPr><w:cantSplit/></w:trPr>"),count(out,"w14:paraId")],[4,4,7],"la capçalera i tres files; el número de cada paràgraf, una sola vegada (les files repetides no el repeteixen)");
        igual(text(out),"Dia|De|Tipus|11/01/2027|08:00–17:00|Manteniment|12/01/2027|08:00–16:30|Manteniment|13/01/2027|–|Manteniment|Dies: 11/01/2027\n12/01/2027\n13/01/2027|",
          "cada fila amb el seu dia; la marca de la visita, a totes; la d'una altra llista, en blanc; i fora de la taula, una línia per element");
        var none=F(tbl,D({tipus:"Manteniment"},{d:[]}),true);
        igual([count(none,"<w:tr>"),text(none)],[2,"Dia|De|Tipus||–|Manteniment|Dies: |"],"sense dies, la fila queda una vegada, en blanc");
        var sdt="<w:tbl>"+row("<w:sdt><w:sdtPr><w:id w:val=\"-12345\"/><w:date/></w:sdtPr><w:sdtContent>"+cell(par(run("{dia}")))+"</w:sdtContent></w:sdt>")+"</w:tbl>";
        igual(count(F(sdt,D({},rows),true),"<w:id w:val"),1,"un control de contingut repetit no repeteix el seu número");
        back();
      });
      prova("el que ve de les dades no es torna a llegir com a marca",function(){
        var F=app("rtFillXml");
        var x="<w:tbl>"+row(cell(par(run("{text}"))))+"</w:tbl>"+par(run("{notes} · {client}"));
        var out=F(x,D({client:"Ribera",notes:"posa {client} a la plantilla"},{e:[{text:"{tecnic} i {client}"}]}),true);
        igual(text(out),"{tecnic} i {client}|posa {client} a la plantilla · Ribera|");
        back();
      });
      prova("les signatures hi van com a imatge, i només on n'hi cap una",function(){
        var F=app("rtFillXml"),d=D({});d.img={signatura_client:{rid:"rIdFsl1",cx:1620000,cy:500000,id:9001}};
        var p=par(run("Signat: {firma_cliente} {firma_tecnico}."));
        var out=F(p,d,true);
        igual([text(out),count(out,"r:embed=\"rIdFsl1\""),count(out,"<w:t xml:space=\"preserve\">"),count(out,"</w:t>")],["Signat: [img] .|",1,2,2],"la del client, dibuixada; la que no hi és, en blanc");
        igual(text(F(p,d,false)),"Signat:  .|","a la capçalera i al peu no hi va cap imatge");
        back();
      });
      prova("el que dona una visita: dies i hores, recanvis, pendents, i mai les entrades internes",function(){
        var s={id:"v1",client:"Client de prova",contact:"Marta",contactRole:"Manteniment",machine:"Màquina",machineNo:"M-1",project:"P-1",tech:"Pau",type:"maintenance",
          status:"closed",createdAt:iso(11,8),updatedAt:iso(12,17),notes:"11/01/2027: Resum del primer dia.\nUna nota.",
          hours:{"2027-01-11":{vi:"07:00",i:"08:00",f:"17:00",vf:"18:00",p:1},"2027-01-13":{i:"08:00",f:"12:00",p:0}},
          entries:[
            {id:"e1",ts:iso(11,10,40),text:"Corretja esquerdada",severity:"issue",images:[],fix:{ts:iso(11,12),severity:"ok",text:"Canviada"},
              parts:[{ref:"CR-1",denominacio:"Corretja",cant:"2",pos:"14",st:"fit"},{ref:"RD-7",denominacio:"Rodament",cant:"4",st:"urg"}]},
            {id:"e2",ts:iso(12,9,5),text:"Sensor que falla",severity:"warning",images:[]},
            {id:"e3",ts:iso(12,11),text:"Només per a nosaltres",severity:"issue",intern:true,images:[]},
            {id:"e4",ts:iso(12,12),text:"Proves bé",severity:"ok",images:[]}],
          revisions:[{n:2,date:"2027-01-14",issuedAt:iso(14,9),sign:{techName:"Pau Vidal",cliName:"Marta Soler",techSig:"data:image/png;base64,AAAA",cliSig:""}}]};
        setS([s]);
        var d=app("rtData")(s,"ca",s.revisions[0]);
        igual([d.v.client,d.v.contacte,d.v.num_maquina,d.v.tipus,d.v.inici,d.v.fi,d.v.data,d.v.revisio,d.v.signa_tecnic,d.v.signa_client],
          ["Client de prova","Marta \u00b7 Manteniment","M-1","Manteniment","11/01/2027","13/01/2027","14/01/2027","02","Pau Vidal","Marta Soler"]);
        igual([d.v.hores_feina,d.v.hores_viatge,d.v.hores_total],["12","2","14"],"les hores, sumades");
        igual(d.rows.d,[
          {dia:"11/01/2027",de:"08:00",a:"17:00",sortida:"07:00",tornada:"18:00",hores:"10",h_feina:"8",h_viatge:"2",feina_dia:"Resum del primer dia."},
          {dia:"12/01/2027",de:"",a:"",sortida:"",tornada:"",hores:"",h_feina:"",h_viatge:"",feina_dia:"09:05 Sensor que falla\n12:00 Proves bé"},
          {dia:"13/01/2027",de:"08:00",a:"12:00",sortida:"",tornada:"",hores:"4",h_feina:"4",h_viatge:"",feina_dia:""}],
          "un dia per fila: els que tenen entrades i els que tenen hores; el resum del dia, si les notes en porten");
        igual([d.rows.p,d.rows.q],[[{recanvi:"Corretja",referencia:"CR-1",quantitat:"2",posicio:"14"}],[{recomanat:"Rodament",ref_recomanat:"RD-7",qt_recomanat:"4",prioritat:"Recomanat \u00b7 urgent"}]]);
        igual(d.rows.e.map(function(e){return e.hora+" "+e.gravetat+" "+e.text+" / "+e.resultat}),
          ["10:40 PROBLEMA Corretja esquerdada / Com ha quedat: Canviada","09:05 AVÍS Sensor que falla / ","12:00 OK Proves bé / "],"les entrades per ordre, sense la interna");
        igual(d.v.pendent,"12/01/2027 09:05 [AVÍS] Sensor que falla","queda obert el que no s'ha resolt");
        igual(d.v.recanvis,"2 \u00d7 Corretja \u00b7 CR-1");
        cert(JSON.stringify(d).indexOf("nosaltres")<0,"l'entrada interna no surt enlloc");
        igual([d.sig.signatura_tecnic.length>10,d.sig.signatura_client],[true,""],"les signatures, de la revisió que s'emet");
        igual(app("rtData")(s,"en",s.revisions[0]).v.tipus,"Maintenance","les etiquetes, en l'idioma de l'informe");
        back();
      });
      prova("amb plantilla, la pantalla Informe l'ofereix; es reparteix amb la configuració i l'empresa la pot retirar",function(){
        window.__lic={r:"adm"};app("lic=window.__lic");app("licReady=true");
        setS([{id:"v1",client:"Client de prova",machine:"Màquina",status:"open",createdAt:iso(11,8),updatedAt:iso(11,9),entries:[]}]);
        try{localStorage.removeItem(app("LS_RT"))}catch(e){}
        app("rpTplMem=null");
        app("nvOpen")("v1","fitxa");
        igual([app("rpTplHas")(),!!document.querySelector("[data-fmt=tpldocx]"),!!document.querySelector("[data-fmt=docx]")],[false,false,true],"sense plantilla, només el Word de l'app");
        app("rpTplSet")({name:"Informe EXEMPLE.docx",buf:new ArrayBuffer(16)});
        app("nvOpen")("v1","fitxa");
        var b=document.querySelector("[data-fmt=tpldocx]");
        igual([app("rpTplHas")(),app("rpTplName")(),!!b&&b.querySelector("small").textContent],[true,"Informe EXEMPLE.docx","Informe EXEMPLE.docx"],"amb plantilla, un botó més, amb el seu nom");
        cert(app("cfgList")({rtpl:{name:"Informe EXEMPLE.docx"}}).indexOf("Plantilla dels informes: Informe EXEMPLE.docx")>0,"surt a la llista del que es publica");
        cert(app("cfgList")({}).indexOf("Plantilla dels informes: no n'hi ha")>0,"i quan no n'hi ha, també es diu");
        app("cfgRemember")({at:"2027-01-11",rtpl:{name:"Informe EXEMPLE.docx",b64:"AAAA"}});
        igual([app("cfgHas")("rtpl"),app("cfgLocal")().rtpl],[true,"Informe EXEMPLE.docx"],"l'aparell recorda que li ve de l'empresa, sense desar-ne el contingut aquí");
        app("rpTplSet")(null);
        app("cfgRtApply")({at:"2027-01-12",rtpl:{name:"Informe EXEMPLE.docx",b64:"AAAAAAAA"}});
        igual([app("rpTplHas")(),app("rpTplMem").buf.byteLength],[true,6],"un aparell que rep el fitxer de l'empresa es queda la plantilla");
        app("cfgRtApply")({at:"2027-01-13"});
        igual([app("rpTplHas")(),app("rpTplMem")],[false,null],"l'empresa ja no la publica: l'aparell la deixa");
        app("nvOpen")("v1","fitxa");
        cert(!document.querySelector("[data-fmt=tpldocx]"),"i el botó desapareix");
        back();
      });
      // ── the template read as it is (2026-12-29 · 4)
      function emp(){return "<w:p w14:paraId=\"0A0B0C0D\"><w:pPr><w:jc w:val=\"left\"/><w:rPr><w:sz w:val=\"24\"/></w:rPr></w:pPr></w:p>"}
      function tbl(){return "<w:tbl><w:tblPr/>"+[].join.call(arguments,"")+"</w:tbl>"+par()}
      function form(){
        return par(run("INFORME",true))
          +tbl(row(cell(par(run("Cliente/Cus"),run("tomer",true))),cell(emp())),row(cell(par(run("Codi intern",true))),cell(emp())),row(cell(par(run("Técnico/Technician",true))),cell(emp())))
          +tbl(row(cell(par(run("Dia"))),cell(par(run("Tipo de trabajo"))),cell(par(run("Desde"))),cell(par(run("Trabajo")))),
               row("<w:sdt><w:sdtPr><w:id w:val=\"-77\"/><w:showingPlcHdr/><w:date/></w:sdtPr><w:sdtContent>"+cell(par("<w:r><w:rPr><w:rStyle w:val=\"Gris\"/></w:rPr><w:t>Feu clic per escriure una data.</w:t></w:r>"))+"</w:sdtContent></w:sdt>",cell(emp()),cell(emp()),cell(emp())),
               row(cell(emp()),cell(emp()),cell(emp()),cell(emp())),row(cell(emp()),cell(emp()),cell(emp()),cell(emp())))
          +tbl(row(cell(par(run("Descripción de la intervención",true)))),row(cell(emp()+par(run("Escriba aquí un resumen de la intervención."))+emp())))
          +tbl(row(cell(par(run("Estado final/Final situation",true)))),row(cell(emp())))
          +tbl(row(cell(par(run("Condicions generals",true)))),row(cell(par(run("El client accepta les condicions del servei.")))))
          +par(run("Firma técnico",true))+par(run("Data:",true))+par(run("Un paràgraf qualsevol que parla del client i de la màquina."));
      }
      prova("l'etiqueta d'una casella diu què hi va, en català, castellà o anglès",function(){
        var G=app("rtGuessV");
        igual(["Cliente/Customer","Contacto de cliente/Customer contact","Tipo de máquina/Machine type","Número máquina/Machine number","Nº de serie","Número de parte de trabajo","Ordre de treball","Técnico/Technician","Ubicació","Fecha"].map(G),
          ["client","contacte","maquina","num_maquina","num_maquina","projecte","projecte","tecnic","ubicacio","data"],"les dades de la visita; la més concreta guanya (el contacte del client és el contacte)");
        igual(["Descripción de la intervención/Description of intervention","Estado inicial /Initial situation","Trabajos realizados/Performed work","Feina feta","Piezas utilizadas/Spare parts used","Trabajos futuros o recomendaciones","Recanvis recomanats"].map(G),
          ["notes","incidencies","feina","feina","recanvis","pendent","recanvis_recomanats"],"els apartats de text");
        igual(["Firma técnico","Signatura del client","Customer signature","Firma","Conforme"].map(G),["signatura_tecnic","signatura_client","signatura_client","",""],"una signatura que no diu de qui és queda per triar");
        igual(["Estado final/Final situation","Codi intern","",null].map(G),["","","",""],"el que l'app no té, en blanc");
        back();
      });
      prova("les columnes d'una fila es llegeixen juntes: dies, recanvis o entrades",function(){
        var C=app("rtColKeys");
        igual(C(["Dia","Tipo de trabajo","Desde","Hasta","Trabajo"]),["dia","tipus","de","a","feina_dia"],"una fila per dia; el tipus de feina és de la visita");
        igual(C(["Data","De","A","Hores","Hores de viatge","Descripció"]),["dia","de","a","hores","h_viatge","feina_dia"]);
        igual(C(["Qt.","Referència","Descripció","Pos."]),["quantitat","referencia","recanvi","posicio"],"la mateixa «Descripció», aquí, és el nom del recanvi");
        igual(C(["Hora","Descripción","Resultado"]),["hora","text","resultat"],"i aquí, el text de l'entrada");
        igual(C(["Descripción de la tarea","Fecha","Horas"]),["feina_dia","dia","hores"],"«de» dins d'una frase no és la columna «De»");
        igual(C(["Cliente","Máquina","Color"]),["client","maquina",""],"columnes que no són cap llista: cada una pel seu compte");
        igual(C(["Firma técnico","Firma cliente"]),["signatura_tecnic","signatura_client"]);
        back();
      });
      prova("l'app troba les caselles d'un formulari sense que ningú hi hagi escrit res",function(){
        var S=app("rtSlots")(form());
        igual(S.map(function(s){return s.kind+":"+s.label+">"+s.k+(s.sample?"*":"")}),
          ["side:Cliente/Customer>client","side:Codi intern>","side:Técnico/Technician>tecnic",
           "col:Dia>dia","col:Tipo de trabajo>tipus","col:Desde>de","col:Trabajo>feina_dia",
           "under:Descripción de la intervención>notes*","under:Estado final/Final situation>",
           "line:Firma técnico>signatura_tecnic","line:Data:>data"],
          "al costat, per columnes, a sota del títol i en una línia; l'etiqueta partida en trossos es llegeix sencera");
        cert(!S.some(function(s){return s.label==="Condicions generals"}),"un títol que l'app no entén amb un text a sota no és cap casella: aquell text es queda");
        igual(app("rtSlots")(par(run("Text lliure, sense cap casella."))+par(run("{client}"))),[],"un Word de text lliure no en té cap");
        igual(app("rtSlots")(tbl(row(cell(par(run("Client"))),cell(par(run("{client}")))))),[],"una casella amb una marca escrita a mà ja no és buida");
        back();
      });
      prova("el Word s'omple segons la llista, i el que no hi surt es queda com estava",function(){
        var A=app("rtApplyMap"),F=app("rtFillXml"),x=form(),L=app("rtSlotList")(x),M=app("rtMapOf");
        igual(A(x,[]),x,"sense llista, el document no es toca");
        L[8].k="registre";L[1].k="";
        var rows={d:[{dia:"11/01/2027",de:"08:00",feina_dia:"Corretges"},{dia:"12/01/2027",de:"08:30",feina_dia:"Format"}]};
        var d=D({client:"Ribera",tecnic:"Pau",tipus:"Manteniment",notes:"El resum",registre:"Tot el dia",data:"14/01/2027"},rows);d.img={signatura_tecnic:{rid:"rIdFsl1",cx:1620000,cy:500000,id:9001}};
        var out=F(A(x,M(L)),d,true);
        igual(text(out),"INFORME|Cliente/Customer|Ribera|Codi intern||Técnico/Technician|Pau||"
          +"Dia|Tipo de trabajo|Desde|Trabajo|11/01/2027|Manteniment|08:00|Corretges|12/01/2027|Manteniment|08:30|Format||"
          +"Descripción de la intervención||El resum|||Estado final/Final situation|Tot el dia||"
          +"Condicions generals|El client accepta les condicions del servei.||Firma técnico\n[img]|Data: 14/01/2027|Un paràgraf qualsevol que parla del client i de la màquina.|",
          "cada dada a la seva casella; una fila per dia i les files buides de més, fora; la frase d'exemple, substituïda; la casella en blanc, en blanc");
        igual([count(out,"<w:showingPlcHdr/>"),count(out,"Gris"),count(out,"<w:sz w:val=\"24\"/>")>3],[0,0,true],"la data ja no es veu com un text d'ajuda, i el que s'hi escriu porta la lletra de la casella");
        var bad=M(L);bad[0]={l:"una altra etiqueta",k:"tecnic"};
        cert(text(F(A(x,bad),d,true)).indexOf("Cliente/Customer||Codi intern")===0||text(F(A(x,bad),d,true)).indexOf("INFORME|Cliente/Customer||")===0,"una línia de la llista que no és d'aquesta casella no s'aplica");
        var one=tbl(row(cell(par(run("Qt."))),cell(par(run("Recanvi")))),row(cell(emp()),cell(emp())),row(cell(emp()),cell(emp())));
        igual(text(F(A(one,[{l:"qt",k:""},{l:"recanvi",k:"client"}]),D({client:"Ribera"}),true)),"Qt.|Recanvi||Ribera||||","una columna amb una dada de la visita no repeteix res ni treu files");
        back();
      });
      prova("la llista es desa amb la plantilla, i en tornar-la a obrir mana el que es va triar",function(){
        var x=form(),L=app("rtSlotList"),M=app("rtMapOf"),U=app("rtAnyUse");
        var first=L(x);
        igual(M(first).slice(0,3),[{l:"cliente customer",k:"client"},{l:"codi intern",k:""},{l:"tecnico technician",k:"tecnic"}],"de cada casella, l'etiqueta i la dada");
        var saved=M(first);saved[0].k="";saved[1].k="projecte";saved[2].k="una_que_ja_no_existeix";
        igual(L(x,saved).slice(0,3).map(function(s){return s.k}),["","projecte",""],"el que es va deixar en blanc continua en blanc, encara que l'app ho proposaria");
        igual(L(x,[{l:"una altra",k:"tecnic"}])[0].k,"client","una llista d'un altre document no val: es torna a proposar");
        igual([U({slots:first,info:{marks:[]}}),U({slots:first.map(function(s){return {k:""}}),info:{marks:[]}}),U({slots:[],info:{marks:["client"]}}),U(null)],[true,false,true,false],
          "una plantilla amb totes les caselles en blanc i sense marques no ompliria res");
        app("rpTplSet")({name:"Informe EXEMPLE.docx",buf:new ArrayBuffer(16),map:saved});
        igual(app("rpTplMem").map.length,saved.length,"la llista viu amb la plantilla");
        app("cfgRtApply")({at:"2027-01-12",rtpl:{name:"Informe EXEMPLE.docx",b64:"AAAAAAAA",map:[{l:"client",k:"client"}]}});
        igual(app("rpTplMem").map,[{l:"client",k:"client"}],"i arriba als altres aparells amb el fitxer de l'empresa");
        app("cfgRtApply")({at:"2027-01-12",rtpl:{name:"Informe EXEMPLE.docx",b64:"AAAAAAAA"}});
        igual(app("rpTplMem").map,[],"una plantilla d'abans, amb marques i sense llista, continua valent");
        app("rpTplSet")(null);
        back();
      });
    })();

  }catch(e){
    R.push({g:"(banc de proves)",n:"les proves no han pogut acabar",ok:false,m:String((e&&e.stack)||e)});
  }

  // leave the app as it was found
  window.__realNow=realNow;app("now=window.__realNow");
  setS([]);
  done();
})();
