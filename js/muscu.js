"use strict";
if(window.HMG_PRIVE) throw new Error("HMG : accès privé (test avant la sortie de l'appli)");
/* ================= MUSCU : le PNJ, les séances, les profils (coach) =================
   Remplace l'onglet Aventure (le jeu est retiré). « Je suis à la salle » reste : même bouton, même serveur (js/seance.js).
   Chargé en dernier, après js/accueil.js : s'appuie sur cqTab, cqPage, cqFeuille, cqI, cqVib (js/onglets.js), store, esc, toast.
   Données : sur l'appareil (clé hmg-mu) ; envoyées au serveur par muSync quand les tables muscu existent
   (supabase/08-muscu.sql). Le coach (admin) voit tous les profils. */
const MU = { k:"dos", anim:0, alt:{} };
const MU_IMG = window.HMG_MU_IMG || (location.hostname==="127.0.0.1"&&localStorage.getItem("hmg-mu-img-test")) || "https://zjuabjlhktmptbgdgzke.supabase.co/storage/v1/object/public/muscu/pnj/";

/* ---------- les séances : muscles nommés sur le PNJ (x, y en % de l'image) et 3 machines avec leurs alternatives */
const MU_S = {
  dos:{ t:"Dos", img:"dos", zoom:[50,48],
    m:[["Trapèze sup.",36,26],["Deltoïde arrière",91,40],["Infra-épineux",25,44],["Trapèze inf.",59,49],["Grand rond",77,51],["Grand dorsal",29,63],["Lombaires",49,76]],
    ex:[
      {n:"Tirage vertical",v:"tirage-vertical",c:["Cale bien les cuisses sous les boudins, prise un peu plus large que les épaules.", "Bombe la poitrine et tire la barre vers le haut des pecs en descendant les coudes.", "Remonte lentement, bras presque tendus, sans lâcher la tension dans le dos."],mu:"Grand dorsal · Grand rond · Biceps",s:4,r:"10",rep:90,alt:["Tractions (ou machine assistée)","Tirage vertical prise serrée","Pull-over haltère"]},
      {n:"Rowing assis à la poulie",v:"rowing-poulie",c:["Pieds calés, genoux légèrement fléchis, dos droit.", "Tire la poignée vers le nombril en serrant les omoplates.", "Reviens doucement en gardant le dos droit, sans arrondir."],mu:"Trapèze moyen · Rhomboïdes · Grand dorsal",s:4,r:"12",rep:90,alt:["Rowing machine","Rowing haltère un bras","Rowing barre penché"]},
      {n:"Banc à lombaires",v:"banc-lombaires",c:["Hanches juste au-dessus du coussin, bras croisés sur la poitrine.", "Descends le buste dos droit jusqu'à sentir l'étirement.", "Remonte jusqu'à l'alignement du corps, sans te cambrer au-dessus."],mu:"Érecteurs du rachis (lombaires)",s:3,r:"15",rep:60,alt:["Soulevé de terre roumain","Good morning","Superman au sol"]}]},
  pecs:{ t:"Pecs", img:"pecs", zoom:[50,48],
    m:[["Haut des pecs",33,40],["Grand pectoral",70,50],["Deltoïde avant",6,41],["Dentelé antérieur",80,68]],
    ex:[
      {n:"Développé couché",v:"developpe-couche",c:["Omoplates serrées, pieds au sol, prise un peu plus large que les épaules.", "Descends la barre au milieu des pecs, coudes à 45° du corps.", "Pousse fort vers le haut sans décoller les fesses du banc."],mu:"Grand pectoral · Triceps · Deltoïde avant",s:4,r:"8 à 10",rep:120,alt:["Développé couché haltères","Chest press (machine)","Pompes lestées"]},
      {n:"Développé incliné",v:"developpe-incline",c:["Banc à 30°, omoplates serrées, poitrine sortie.", "Descends la barre ou les haltères vers le haut des pecs.", "Pousse vers le haut et légèrement vers l'arrière."],mu:"Haut des pecs · Deltoïde avant",s:4,r:"10",rep:90,alt:["Développé incliné haltères","Incliné à la Smith","Écarté incliné haltères"]},
      {n:"Pec deck (butterfly)",v:"pec-deck",c:["Règle le siège pour avoir les poignées à hauteur de poitrine.", "Ferme les bras en arc de cercle en serrant les pecs.", "Ouvre lentement jusqu'à sentir l'étirement, sans aller trop loin."],mu:"Grand pectoral (intérieur)",s:3,r:"12 à 15",rep:60,alt:["Écarté à la poulie vis-à-vis","Écarté haltères","Dips buste penché"]}]},
  epaules:{ t:"Épaules", img:"epaules", zoom:[35,48],
    m:[["Trapèze sup.",47,33],["Deltoïde avant",42,49],["Deltoïde latéral",17,53]],
    ex:[
      {n:"Développé épaules machine",v:"developpe-epaules",c:["Dos bien collé au dossier, poignées à hauteur des épaules.", "Pousse vers le haut sans verrouiller les coudes.", "Redescends lentement jusqu'au niveau des oreilles."],mu:"Deltoïde avant · Deltoïde latéral · Triceps",s:4,r:"10",rep:90,alt:["Développé militaire haltères","Développé militaire barre","Développé à la Smith"]},
      {n:"Élévations latérales",v:"elevations-laterales",c:["Debout, haltères le long du corps, coudes légèrement fléchis.", "Monte les bras sur les côtés jusqu'à hauteur des épaules.", "Redescends en 2 secondes, sans balancer le buste."],mu:"Deltoïde latéral",s:4,r:"12 à 15",rep:60,alt:["Élévations latérales machine","Élévations latérales à la poulie","Tirage menton prise large"]},
      {n:"Pec deck inversé",v:"pec-deck-inverse",c:["Face à la machine, poignées à hauteur des épaules.", "Ouvre les bras vers l'arrière en serrant le haut du dos.", "Reviens lentement, sans relâcher la tension."],mu:"Deltoïde arrière · Trapèze moyen",s:3,r:"15",rep:60,alt:["Face pull à la corde","Oiseau haltères","Oiseau à la poulie"]}]},
  jambes:{ t:"Jambes", img:"jambes", zoom:[50,35],
    m:[["Droit fémoral",33,22],["Vaste latéral",23,30],["Vaste médial",43,39],["Adducteurs",57,19],["Mollets",27,57],["Jambier antérieur",62,67]],
    ex:[
      {n:"Presse à cuisses",v:"presse-cuisses",c:["Pieds à largeur d'épaules au milieu de la plateforme, dos collé.", "Descends jusqu'à environ 90° aux genoux, genoux dans l'axe des pieds.", "Pousse avec les talons sans verrouiller les genoux en haut."],mu:"Quadriceps · Fessiers · Adducteurs",s:4,r:"10 à 12",rep:120,alt:["Squat barre","Hack squat","Squat à la Smith"]},
      {n:"Leg extension",v:"leg-extension",c:["Genoux alignés avec l'axe de la machine, boudin sur le bas des tibias.", "Tends les jambes et serre les cuisses une seconde en haut.", "Redescends lentement sans laisser tomber la charge."],mu:"Quadriceps (droit fémoral, vastes)",s:3,r:"12 à 15",rep:60,alt:["Fentes marchées","Split squat bulgare","Sissy squat"]},
      {n:"Mollets debout machine",v:"mollets-debout",c:["Pointe des pieds sur la marche, talons dans le vide.", "Monte le plus haut possible sur la pointe des pieds.", "Descends lentement jusqu'à sentir l'étirement du mollet."],mu:"Mollets (gastrocnémien)",s:4,r:"15",rep:45,alt:["Mollets à la presse","Mollets assis machine","Mollets sur une marche"]}]},
  bras:{ t:"Bras", img:"bras", zoom:[55,50],
    m:[["Deltoïde",28,42],["Biceps",50,46],["Triceps",42,60],["Brachial",62,58],["Avant-bras",83,46]],
    ex:[
      {n:"Curl biceps au pupitre",v:"curl-pupitre",c:["Le dos des bras bien à plat sur le pupitre.", "Monte la charge en contractant les biceps, sans décoller les coudes.", "Redescends lentement presque jusqu'en bas."],mu:"Biceps · Brachial",s:4,r:"10",rep:60,alt:["Curl barre EZ","Curl haltères alterné","Curl à la poulie basse"]},
      {n:"Extension triceps poulie haute",v:"extension-triceps",c:["Coudes collés au corps, buste légèrement penché.", "Pousse la barre ou la corde vers le bas jusqu'à tendre les bras.", "Remonte lentement jusqu'à 90°, coudes immobiles."],mu:"Triceps",s:4,r:"12",rep:60,alt:["Barre au front","Extension triceps machine","Extension à la corde au-dessus de la tête"]},
      {n:"Curl marteau",v:"curl-marteau",c:["Haltères en prise neutre, pouces vers le haut.", "Monte en gardant les coudes près du corps.", "Redescends lentement, sans balancer."],mu:"Brachial · Avant-bras",s:3,r:"12",rep:60,alt:["Curl marteau à la corde","Curl inversé barre","Curl concentré"]}]}
};

/* ---------- données : profils, séances notées, mesures */
const muD = () => { const d=store.get("hmg-mu",null)||{}; d.p=d.p||[]; d.l=d.l||[]; d.m=d.m||[]; return d; };
const muSave = d => { store.set("hmg-mu",d); try{ muSync(d); }catch(e){} };
const muId = () => Math.random().toString(36).slice(2,10)+Date.now().toString(36);
function muMoi(){ const d=muD(); if(!d.p.length){ let nm="Moi"; try{ nm=myName()||nm; }catch(e){} d.p.push({id:muId(),nom:nm,moi:true,cree:today()}); d.a=d.p[0].id; store.set("hmg-mu",d); } return d; }
const muActif = d => d.p.find(p=>p.id===d.a)||d.p[0];
const muDer = (d,pid,ex) => d.l.filter(l=>l.pid===pid&&l.ex===ex).sort((a,b)=>a.at<b.at?1:-1)[0];
const muDate = s => { try{ return new Date(s+"T12:00:00").toLocaleDateString("fr-FR",{day:"numeric",month:"short"}); }catch(e){ return s; } };
const muNum = v => { const n=parseFloat(String(v||"").replace(",",".")); return isFinite(n)?n:null; };

/* ---------- liens muscles <-> exercices : m = exercices de la séance qui travaillent chaque muscle, t = muscle montré en vignette de chaque exercice */
const MU_LIEN = {
  dos:{m:[[1],[1],[1],[1],[0,1],[0,1],[2]],t:[5,3,6]},
  pecs:{m:[[1],[0,2],[0,1],[0]],t:[1,0,1]},
  epaules:{m:[[2],[0],[0,1]],t:[1,2,0]},
  jambes:{m:[[0,1],[0,1],[0,1],[0],[2],[]],t:[1,0,4]},
  bras:{m:[[],[0,2],[1],[0,2],[2]],t:[1,2,3]}
};
const MU_ROLE = {
  "Trapèze sup.":"Hausse les épaules et tient la nuque. Il donne l'épaisseur entre le cou et les épaules.",
  "Deltoïde arrière":"L'arrière de l'épaule : tire le bras vers l'arrière. Il rend l'épaule ronde vue de dos.",
  "Infra-épineux":"Sur l'omoplate : tourne le bras vers l'extérieur et protège l'articulation de l'épaule.",
  "Trapèze inf.":"Descend et serre les omoplates. C'est lui qui garde tes épaules en place pendant les tirages.",
  "Grand rond":"Sous l'aisselle : aide le grand dorsal à ramener le bras vers le bas.",
  "Grand dorsal":"Le plus grand muscle du dos. Il tire les bras vers le bas et l'arrière et donne la forme en V.",
  "Lombaires":"Le bas du dos : garde la colonne droite quand tu soulèves une charge.",
  "Haut des pecs":"La partie haute du grand pectoral, sous la clavicule. Travaillée surtout en incliné.",
  "Grand pectoral":"Le muscle de la poitrine : pousse et ramène les bras devant toi.",
  "Deltoïde avant":"L'avant de l'épaule : monte le bras devant toi. Il travaille sur tous les développés.",
  "Dentelé antérieur":"Sur les côtes : avance l'omoplate quand tu pousses. Il dessine les côtes sous les pecs.",
  "Deltoïde latéral":"Le côté de l'épaule : monte le bras sur le côté. C'est lui qui élargit les épaules.",
  "Droit fémoral":"Le muscle du milieu de la cuisse : tend le genou et monte la jambe.",
  "Vaste latéral":"L'extérieur de la cuisse : tend le genou. Il donne la largeur des quadriceps.",
  "Vaste médial":"La goutte au-dessus du genou, côté intérieur : finit l'extension et protège le genou.",
  "Adducteurs":"L'intérieur de la cuisse : ramène les jambes l'une vers l'autre et stabilise le bassin.",
  "Mollets":"L'arrière de la jambe : te met sur la pointe des pieds. Il travaille à chaque pas.",
  "Jambier antérieur":"Devant le tibia : relève la pointe du pied. Pas dans cette séance, il bosse en marchant.",
  "Deltoïde":"L'épaule : monte le bras dans toutes les directions. Travaillé dans la séance Épaules.",
  "Biceps":"Devant le bras : plie le coude et tourne la paume vers le haut.",
  "Triceps":"Derrière le bras : tend le coude. Il fait les deux tiers du volume du bras.",
  "Brachial":"Sous le biceps : plie le coude quelle que soit la prise. Il pousse le biceps vers le haut.",
  "Avant-bras":"Serre la main et tient le poignet. Travaillé à chaque tirage et au curl marteau."
};
const MU_ET = ["Position de départ","Le mouvement","Le retour"];
/* vignette : un gros plan du PNJ centré sur le muscle (x, y en %) */
function muVign(k,j,cl,taille){
  const s=MU_S[k], m=s.m[j]||[0,50,50], S=taille||3.2, W=S*100, H=W*2720/1536;
  const bx=Math.max(0,Math.min(100,(m[1]/100*W-50)/(W-100)*100)), by=Math.max(0,Math.min(100,(m[2]/100*H-50)/(H-100)*100));
  return `<span class="${cl}" aria-hidden="true" style="background-image:url('${MU_IMG+s.img}.webp');background-size:${S*100}% auto;background-position:${bx.toFixed(1)}% ${by.toFixed(1)}%"></span>`;
}
const muRep = r => r>=60?(r%60?Math.floor(r/60)+" min "+(r%60):r/60+" min"):r+" s";

/* ---------- l'onglet */
/* ---------- bibliothèque : dessins, cartes du corps, groupes */
const MU_GR = { pecs:["Pecs","av",["chest"]], dos:["Dos","ar",["upper_back","lower_back","trapezius"]], epaules:["Épaules","av",["front_deltoids"]], bras:["Bras","av",["biceps","triceps","forearm"]], jambes:["Jambes","av",["quadriceps","calves"]] };
const MU_MN = { chest:"Pectoraux", obliques:"Obliques", abs:"Abdos", biceps:"Biceps", triceps:"Triceps", front_deltoids:"Deltoïdes", back_deltoids:"Deltoïdes arrière", trapezius:"Trapèzes", upper_back:"Dorsaux", lower_back:"Lombaires", gluteal:"Fessiers", adductor:"Adducteurs", abductors:"Abducteurs", hamstring:"Ischios", quadriceps:"Quadriceps", calves:"Mollets", forearm:"Avant-bras" };
const muIdNom = n => Object.keys(MU_X).find(k=>MU_X[k].n===n)||null;
const muImg = (id,cl) => `<span class="${cl} mu-dess"><img src="img/exos/${esc(id)}.webp" alt="" loading="lazy" decoding="async"></span>`;
/* un corps (avant ou arrière) : muscles principaux en rouge, secondaires en bleu */
function muCorps(cote,P,S,cl){
  const D=(MU_CORPS[cote]||[]);
  return `<svg class="${cl||"mu-corps"}" viewBox="0 0 1000 2000" aria-hidden="true">${D.map(([m,pts])=>{ const c=P.includes(m)?"p":(S.includes(m)?"s":(m==="head"?"h":""));
    return pts.map(q=>`<polygon points="${q}" class="${c}"/>`).join(""); }).join("")}</svg>`;
}
/* l'exercice prévu au programme pour cet id (séance, index), s'il y en a un */
function muProg(id){
  for(const [k,v] of Object.entries(MU_S)) for(let i=0;i<v.ex.length;i++){ const e=v.ex[i]; if(e.v===id||(MU.alt[k+i]&&muIdNom(MU.alt[k+i])===id)||e.alt.some(n=>muIdNom(n)===id)) return {k,i,e,prevu:e.v===id}; }
  return null;
}
function muTuile(id,i){
  const x=MU_X[id]; if(!x) return "";
  const d=muD(), fav=(d.f||[]).includes(id);
  const pr=i!=null?MU_S[MU.k].ex[i]:null;
  return `<button class="mu-tu" data-mu="x" data-id="${id}"${i!=null?` data-i="${i}"`:""}>
    <span class="mu-tu-im">${muImg(id,"mu-tu-d")}${fav?`<i class="mu-fav" aria-label="Favori">${cqI("heart")}</i>`:""}</span>
    <b>${esc(x.n)}</b><small>${pr?`${pr.s} × ${esc(pr.r.replace(" à ","-"))} reps`:esc(MU_GR[x.g][0])}</small></button>`;
}

/* ---------- l'onglet : « Mon programme » (PNJ + séance) ou « Exercices » (toute la bibliothèque) */
function muPage(){
  const d=muMoi(), p=muActif(d), s=MU_S[MU.k], b=cqPage("muscu","Muscu"), vue=MU.vue||"prog";
  const haut=`<button class="mu-who" data-mu="profils">${cqI("users")}<span><small>Séance pour</small><b>${esc(p.nom)}</b></span>${cqI("chev")}</button>
  <div class="mu-seg" role="tablist"><button role="tab" data-mu="vue" data-v="prog" aria-selected="${vue==="prog"}">Mon programme</button><button role="tab" data-mu="vue" data-v="lib" aria-selected="${vue==="lib"}">Exercices</button></div>`;
  if(vue==="lib"){
    const g=MU.g||"", q=(MU.q||"").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g,"");
    const ids=Object.keys(MU_X).filter(k=>(!g||(g==="fav"?(d.f||[]).includes(k):MU_X[k].g===g))&&(!q||MU_X[k].n.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g,"").includes(q)));
    b.innerHTML=haut+`
    <label class="mu-cherche"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg><input id="muQ" type="search" placeholder="Chercher un exercice" value="${esc(MU.q||"")}" autocomplete="off"></label>
    <div class="mu-grp">${[["","Tous"],["fav","Favoris"],...Object.entries(MU_GR).map(([k,v])=>[k,v[0]])].map(([k,t])=>`<button data-mu="g" data-g="${k}" aria-pressed="${g===k}"><span class="mu-gi">${k===""?muCorps("av",["chest","abs","biceps","quadriceps","front_deltoids","calves","forearm","triceps","obliques"],[],"mu-mini"):k==="fav"?cqI("heart"):muCorps(MU_GR[k][1],MU_GR[k][2],[],"mu-mini")}</span>${t}</button>`).join("")}</div>
    <p class="mu-nb">${ids.length} exercice${ids.length>1?"s":""}</p>
    <div class="mu-grille">${ids.map(k=>muTuile(k)).join("")||`<p class="mu-vide">${g==="fav"?"Touche le cœur sur un exercice pour le retrouver ici.":"Aucun exercice trouvé."}</p>`}</div>`;
    const inp=$("muQ"); inp.oninput=()=>{ MU.q=inp.value; clearTimeout(MU.qt); MU.qt=setTimeout(()=>{ const pos=inp.selectionStart; muPage(); const n=$("muQ"); if(n){ n.focus(); try{ n.setSelectionRange(pos,pos); }catch(e){} } },200); };
  } else {
    b.innerHTML=haut+`
  <div class="mu-chips" role="tablist" aria-label="Choisis ta séance">${Object.entries(MU_S).map(([k,v])=>`<button role="tab" aria-selected="${k===MU.k}" data-mu="s" data-k="${k}">${v.t}</button>`).join("")}</div>
  <div class="mu-pnj" id="muPnj" data-mu="pnj">
    <div class="mu-zoom" style="transform-origin:${s.zoom[0]}% ${s.zoom[1]}%"><img src="${MU_IMG+s.img}.webp" alt="" onerror="this.closest('.mu-pnj').classList.add('vide')">
    <svg class="mu-ln" aria-hidden="true"></svg>
    ${s.m.map(([t,x,y],i)=>`<i class="mu-pt" data-j="${i}" style="left:${x}%;top:${y}%;--i:${i}"></i><button class="mu-lb" data-mu="m" data-j="${i}" data-x="${x}" data-y="${y}" style="--i:${i}">${esc(t)}</button>`).join("")}</div>
    <p class="mu-astuce">Touche un muscle</p>
  </div>
  <div id="muInfo" class="mu-info" hidden></div>
  <button class="gm-go mu-go" data-mu="go">${typeof ic==="function"?ic("bolt"):""} Je suis à la salle</button>
  <div class="mu-h"><h2>Ta séance ${esc(s.t.toLowerCase())}</h2><small>${s.ex.length} exercices · ${s.ex.reduce((n,e)=>n+e.s,0)} séries</small></div>
  <div class="mu-grille">${s.ex.map((e,i)=>{ const a=MU.alt[MU.k+i]; return muTuile((a&&muIdNom(a))||e.v,i); }).join("")}</div>
  <div class="mu-h"><h2>Suivi de ${esc(p.nom)}</h2></div>
  ${muSuivi(d,p)}`;
  }
  const pg=b.closest(".cq-page"); if(!pg.dataset.mu){ pg.dataset.mu=1; pg.addEventListener("click",muClic); }
  MU.mj=null;
  if(vue==="prog"){ muPlace(); requestAnimationFrame(()=>{ const z=$("muPnj"); if(z){ z.classList.remove("on"); void z.offsetWidth; z.classList.add("on"); } }); }
  try{ seBouton(); }catch(e){}
}
/* les noms se posent à côté de leur muscle sans se chevaucher ; un trait les relie quand ils ont dû s'écarter */
function muPlace(){
  const z=$("muPnj"); if(!z) return; const W=z.clientWidth, H=z.clientHeight; if(!W||!H) return;
  const P=[...z.querySelectorAll(".mu-lb")].map(el=>{ const px=+el.dataset.x/100*W, py=+el.dataset.y/100*H, w=el.offsetWidth, h=el.offsetHeight;
    const droite=px<W*.55; let l=droite?px+14:px-14-w; l=Math.max(6,Math.min(W-w-6,l)); return {el,px,py,w,h,l,t:py-h/2}; }).sort((a,b)=>a.t-b.t);
  const ok=[];
  P.forEach(q=>{ q.t=Math.max(6,Math.min(H-q.h-6,q.t)); let n=0, chevauche;
    do{ chevauche=ok.find(o=>q.l<o.l+o.w+4&&q.l+q.w+4>o.l&&q.t<o.t+o.h+4&&q.t+q.h+4>o.t); if(chevauche) q.t=chevauche.t+chevauche.h+5; }while(chevauche&&++n<20);
    ok.push(q); q.el.style.left=q.l+"px"; q.el.style.top=q.t+"px"; });
  z.querySelector(".mu-ln").innerHTML=P.map(q=>{ const ex=q.px<q.l?q.l:(q.px>q.l+q.w?q.l+q.w:q.px), ey=q.t+q.h/2;
    return Math.hypot(ex-q.px,ey-q.py)>15?`<line data-j="${q.el.dataset.j}" x1="${q.px}" y1="${q.py}" x2="${ex}" y2="${ey}" style="--i:${P.indexOf(q)}"/>`:""; }).join("");
  z.querySelector(".mu-ln").setAttribute("viewBox",`0 0 ${W} ${H}`);
}
addEventListener("resize",()=>{ if(CQ.tab==="muscu") muPlace(); });
/* toucher un muscle : le PNJ zoome dessus, les autres s'effacent, la fiche du muscle s'ouvre dessous */
function muMuscle(j){
  const z=$("muPnj"), inf=$("muInfo"); if(!z||!inf) return; const s=MU_S[MU.k];
  if(j==null||MU.mj===j){ MU.mj=null; z.classList.remove("foc"); z.querySelectorAll(".sel").forEach(x=>x.classList.remove("sel")); inf.hidden=true; document.querySelectorAll(".lie").forEach(x=>x.classList.remove("lie")); return; }
  MU.mj=j; const [nom,x,y]=s.m[j], L=(MU_LIEN[MU.k]&&MU_LIEN[MU.k].m[j])||[];
  z.querySelector(".mu-zoom").style.transformOrigin=`${x}% ${y}%`; z.classList.add("foc");
  z.querySelectorAll("[data-j]").forEach(el=>el.classList.toggle("sel",+el.dataset.j===j));
  inf.innerHTML=`<div class="mu-ih">${muVign(MU.k,j,"mu-iv",4)}<div><small>Muscle</small><h3>${esc(nom)}</h3></div><button class="mu-x" data-mu="mx" aria-label="Fermer">${cqI("x")}</button></div>
    <p>${esc(MU_ROLE[nom]||"")}</p>
    ${L.length?`<small class="mu-it">${L.length>1?"Ces exercices le travaillent":"Cet exercice le travaille"}</small>${L.map(i=>{ const e=s.ex[i], nm=MU.alt[MU.k+i]||e.n; const id=muIdNom(nm)||e.v; return `<button class="mu-il" data-mu="x" data-id="${id}" data-i="${i}">${muImg(id,"mu-iv2")}<span><b>${esc(nm)}</b><small>${e.s} séries · ${esc(e.r)} reps</small></span>${cqI("chev")}</button>`; }).join("")}`:""}`;
  inf.hidden=false;
  document.querySelectorAll(".mu-ex,.mu-tu[data-i]").forEach(c=>c.classList.toggle("lie",L.includes(+c.dataset.i)));
  cqVib("choix");
  const r=inf.getBoundingClientRect(); if(r.bottom>innerHeight-80) inf.scrollIntoView({behavior:"smooth",block:"nearest"});
}
function muSuivi(d,p){
  const L=d.l.filter(l=>l.pid===p.id), M=d.m.filter(m=>m.pid===p.id).sort((a,b)=>a.date<b.date?-1:1);
  const jours=[...new Set(L.map(l=>l.date))].sort().reverse();
  const fiche=[p.age?p.age+" ans":"",p.taille?p.taille+" cm":"",(M.length&&M[M.length-1].poids)?M[M.length-1].poids+" kg":(p.poids?p.poids+" kg":"")].filter(Boolean).join(" · ")||"Âge, taille et poids pas encore remplis";
  const pts=M.filter(m=>m.poids!=null);
  let courbe="";
  if(pts.length>=2){ const W=320,H=90,v=pts.map(m=>m.poids),mn=Math.min(...v),mx=Math.max(...v),rg=(mx-mn)||1;
    const xy=pts.map((m,i)=>[8+i*(W-16)/(pts.length-1),H-12-(m.poids-mn)/rg*(H-28)]);
    courbe=`<svg class="mu-courbe" viewBox="0 0 ${W} ${H}" role="img" aria-label="Évolution du poids"><polyline points="${xy.map(a=>a.join(",")).join(" ")}" fill="none" stroke="#5b9dff" stroke-width="2.5" stroke-linejoin="round"/>${xy.map(a=>`<circle cx="${a[0]}" cy="${a[1]}" r="3.5" fill="#5b9dff"/>`).join("")}<text x="8" y="12">${pts[0].poids} kg</text><text x="${W-8}" y="12" text-anchor="end">${pts[pts.length-1].poids} kg</text></svg>`; }
  return `<div class="mu-card">
    <div class="mu-fi"><span>${esc(fiche)}</span><button data-mu="fiche">Modifier</button></div>
    ${courbe||`<p class="mu-vide">Ajoute une mesure par semaine pour voir l'évolution physique.</p>`}
    <button class="mu-p plein" data-mu="mesure">Ajouter une mesure</button>
  </div>
  <div class="mu-card">${jours.length?jours.slice(0,8).map(j=>{ const x=L.filter(l=>l.date===j); return `<div class="mu-hi"><b>${muDate(j)}</b><span>${esc([...new Set(x.map(l=>MU_S[l.seance]?MU_S[l.seance].t:l.seance))].join(", "))} · ${x.length} exercice${x.length>1?"s":""}</span><small>${esc(x.map(l=>l.ex+" "+Math.max(...l.series.map(s=>s.kg||0))+" kg").join(" · "))}</small></div>`; }).join(""):`<p class="mu-vide">Les séances notées apparaissent ici.</p>`}</div>`;
}

/* ---------- les actions */
function muClic(e){
  const b=e.target.closest("[data-mu]"); if(!b) return; const k=b.dataset.mu;
  if(k==="s"){ if(MU.k!==b.dataset.k){ MU.k=b.dataset.k; cqVib("choix"); muPage(); const c=CQ.page&&CQ.page.querySelector(".cq-body"); if(c) c.scrollTo({top:0,behavior:"smooth"}); } }
  else if(k==="m") muMuscle(+b.dataset.j);
  else if(k==="vue"){ if(MU.vue!==b.dataset.v){ MU.vue=b.dataset.v; cqVib("choix"); muPage(); } }
  else if(k==="g"){ MU.g=b.dataset.g; cqVib("choix"); muPage(); }
  else if(k==="x") muFicheEx(b.dataset.id, b.dataset.i!=null&&b.dataset.i!==""?+b.dataset.i:null, b.dataset.k||null);
  else if(k==="tab"){ MU.tab=b.dataset.t; muFicheEx(MU.fx.id,MU.fx.i,MU.fx.k,true); }
  else if(k==="fav"){ const D=muD(); D.f=D.f||[]; const id=MU.fx.id; D.f=D.f.includes(id)?D.f.filter(x=>x!==id):[...D.f,id]; muSave(D); cqVib("choix"); muFicheEx(MU.fx.id,MU.fx.i,MU.fx.k,true); }
  else if(k==="nx"){ const f=MU.fx; muNoterX(f.id,f.cfg); }
  else if(k==="mx") muMuscle(null);
  else if(k==="pnj"){ /* toucher l'image : le muscle le plus proche du doigt */
    const r=b.getBoundingClientRect(), x=(e.clientX-r.left)/r.width*100, y=(e.clientY-r.top)/r.height*100, s=MU_S[MU.k];
    let best=null, dm=1e9; s.m.forEach((m,j)=>{ const dd=Math.hypot(m[1]-x,(m[2]-y)*1.77); if(dd<dm){ dm=dd; best=j; } });
    if(MU.mj!=null&&dm>30) muMuscle(null); else if(best!=null&&dm<40) muMuscle(best===MU.mj?null:best); }
  else if(k==="go"){ try{ doCheckin(); }catch(er){ toast("Le bouton de séance n'a pas répondu. Réessaie.",1); } }
  else if(k==="remp") muRemplace(b.dataset.id);
  else if(k==="profils") muProfils();
  else if(k==="fiche") muFiche(muActif(muD()).id);
  else if(k==="mesure") muMesure();
}
/* noter : un tableau de séries comme dans les applis de suivi (série, la fois d'avant, kg, reps) */
function muNoterX(id,cfg){
  const x=MU_X[id]; if(!x) return; cfg=cfg||{s:3,r:"10",rep:90};
  const d=muD(), p=muActif(d), nom=x.n, der=muDer(d,p.id,nom);
  const prec=n=>{ const s=der&&der.series[n-1]; return s?`${s.kg!=null?s.kg:"—"} × ${s.reps}`:"—"; };
  const ligne=n=>`<div class="mu-row"><span class="mu-sn">${n}</span><span class="mu-pr">${prec(n)}</span><input inputmode="decimal" name="kg" placeholder="${der&&der.series[n-1]&&der.series[n-1].kg!=null?der.series[n-1].kg:"0"}" aria-label="Poids série ${n} en kg"><input inputmode="numeric" name="reps" placeholder="${esc(String(cfg.r).split(" ")[0])}" aria-label="Répétitions série ${n}"></div>`;
  const f=cqFeuille(`<div class="mu-fh">${muImg(id,"mu-vg")}<div><h2>${esc(nom)}</h2><p class="mu-sub">${esc(p.nom)} · objectif ${cfg.s} × ${esc(cfg.r)} · repos ${muRep(cfg.rep)}</p></div></div>
    <form class="mu-form" id="muF"><div class="mu-row mu-th"><span>Série</span><span>Avant</span><span>kg</span><span>Reps</span></div>${Array.from({length:cfg.s},(_,n)=>ligne(n+1)).join("")}
    <button type="button" class="mu-s" data-plus>Ajouter une série</button><button class="mu-p plein">Enregistrer</button></form>`);
  const fm=f.el.querySelector("#muF");
  fm.querySelector("[data-plus]").onclick=()=>{ const n=fm.querySelectorAll(".mu-row:not(.mu-th)").length+1; fm.querySelector("[data-plus]").insertAdjacentHTML("beforebegin",ligne(n)); };
  fm.onsubmit=ev=>{ ev.preventDefault();
    const series=[...fm.querySelectorAll(".mu-row:not(.mu-th)")].map(r=>({kg:muNum(r.querySelector("[name=kg]").value),reps:parseInt(r.querySelector("[name=reps]").value||"",10)||0})).filter(s=>s.reps>0);
    if(!series.length){ toast("Note au moins une série (les répétitions).",1); return; }
    const D=muD(); D.l.push({id:muId(),pid:p.id,date:today(),at:new Date().toISOString(),seance:x.g,ex:nom,series}); muSave(D);
    cqVib("succes"); f.fermer(); toast("Séance notée pour "+p.nom+"."); if(CQ.sub&&MU.fx) muFicheEx(MU.fx.id,MU.fx.i,MU.fx.k,true); muPage(); };
}

/* ---------- la fiche d'un exercice : dessin, muscles ciblés (avant / arrière), étapes, alternatives, historique, progrès, records */
const MU_VID = MU_IMG.replace(/pnj\/$/,"exos/");
const mu1RM = (kg,r) => kg*(1+r/30);
function muFicheEx(id,i,k,rester){
  const x=MU_X[id]; if(!x) return;
  const d=muD(), p=muActif(d);
  let pr=null; if(i!=null){ const kk=k||MU.k; pr={k:kk,i,e:MU_S[kk].ex[i]}; } else { const m=muProg(id); if(m) pr=m; }
  const e=pr&&pr.e, cfg=e?{s:e.s,r:e.r,rep:e.rep}:{s:3,r:"10 à 12",rep:90};
  MU.fx={id,i:pr?pr.i:null,k:pr?pr.k:null,cfg};
  const tab=rester?(MU.tab||"info"):(MU.tab="info");
  const L=d.l.filter(l=>l.pid===p.id&&l.ex===x.n).sort((a,b)=>a.at<b.at?-1:1);
  const fav=(d.f||[]).includes(id);
  const alts=(e?[e.n,...e.alt].map(muIdNom).filter(a=>a&&a!==id):[]);
  const alts2=alts.length?alts:Object.keys(MU_X).filter(k2=>k2!==id&&MU_X[k2].g===x.g&&MU_X[k2].p.some(m=>x.p.includes(m))).slice(0,6);
  const cotes=[["av","Avant"],["ar","Arrière"]].filter(([c])=>MU_CORPS[c].some(([m])=>x.p.includes(m)||x.s.includes(m)));
  let corps="";
  if(tab==="info"){
    corps=`
    <h3 class="mu-h3">Muscles ciblés</h3>
    <div class="mu-cible"><div class="mu-corps2">${[["av","Avant"],["ar","Arrière"]].map(([c,t])=>`<figure>${muCorps(c,x.p,x.s)}<figcaption>${t}</figcaption></figure>`).join("")}</div>
      <div class="mu-leg">${x.p.map(m=>`<span class="p">${esc(MU_MN[m]||m)}</span>`).join("")}${x.s.map(m=>`<span class="s">${esc(MU_MN[m]||m)}</span>`).join("")}</div>
      <p class="mu-leg2"><i class="p"></i>Principal <i class="s"></i>Secondaire</p></div>
    ${e&&e.v===id?`<h3 class="mu-h3">Comment faire</h3><ol class="mu-et">${e.c.map((t,n)=>`<li><span>${n+1}</span><div><b>${MU_ET[n]||""}</b><p>${esc(t)}</p></div></li>`).join("")}</ol>`:
      e?`<h3 class="mu-h3">Comment faire</h3><p class="mu-sub">Même muscles que ${esc(e.n)} : garde ${e.s} séries de ${esc(e.r)} reps.</p>`:""}
    ${alts2.length?`<h3 class="mu-h3">${e?"Machine prise ? Fais plutôt":"Exercices proches"}</h3><div class="mu-alt2">${alts2.map(a=>`<button class="mu-tu" data-mu="${e?"remp":"x"}" data-id="${a}"><span class="mu-tu-im">${muImg(a,"mu-tu-d")}</span><b>${esc(MU_X[a].n)}</b><small>${e?(muIdNom(e.n)===a?"Prévu au programme":"Remplace dans ta séance"):esc(MU_GR[MU_X[a].g][0])}</small></button>`).join("")}</div>`:""}
    <p class="mu-cred">Dessin : Open Exercise Art, CC BY-SA 4.0</p>`;
  } else if(tab==="histo"){
    corps=L.length?`<div class="mu-card">${L.slice().reverse().map(l=>`<div class="mu-hi"><b>${muDate(l.date)}</b><span>${l.series.map(s=>`${s.kg!=null?s.kg+" kg":"—"} × ${s.reps}`).join(" · ")}</span></div>`).join("")}</div>`:`<p class="mu-vide mu-c">Pas encore de séance notée sur cet exercice.</p>`;
  } else if(tab==="prog"){
    const pts=L.map(l=>({date:l.date,v:Math.max(...l.series.map(s=>s.kg||0)),vol:l.series.reduce((a,s)=>a+(s.kg||0)*s.reps,0)})).filter(q=>q.v>0);
    if(pts.length>=2){ const W=320,H=150,v=pts.map(q=>q.v),mn=Math.min(...v),mx=Math.max(...v),rg=(mx-mn)||1;
      const xy=pts.map((q,n)=>[14+n*(W-28)/(pts.length-1),H-22-(q.v-mn)/rg*(H-50)]);
      corps=`<div class="mu-card"><p class="mu-k">Charge max par séance</p><svg class="mu-courbe" viewBox="0 0 ${W} ${H}" role="img" aria-label="Progression de la charge"><polyline points="${xy.map(a=>a.join(",")).join(" ")}" fill="none" stroke="#5b9dff" stroke-width="2.5" stroke-linejoin="round"/>${xy.map((a,n)=>`<circle cx="${a[0]}" cy="${a[1]}" r="4" fill="#5b9dff"/><text x="${a[0]}" y="${a[1]-9}" text-anchor="middle">${pts[n].v}</text>`).join("")}<text x="14" y="${H-4}">${muDate(pts[0].date)}</text><text x="${W-14}" y="${H-4}" text-anchor="end">${muDate(pts[pts.length-1].date)}</text></svg>
        <p class="mu-k">${pts[pts.length-1].v>=pts[0].v?"+":""}${Math.round((pts[pts.length-1].v-pts[0].v)*10)/10} kg depuis le début</p></div>`; }
    else corps=`<p class="mu-vide mu-c">Note au moins 2 séances pour voir ta courbe de progression.</p>`;
  } else {
    const S=L.flatMap(l=>l.series.map(s=>({...s,date:l.date}))).filter(s=>s.kg!=null);
    if(S.length){ const max=S.reduce((a,b)=>b.kg>a.kg?b:a), rm=S.reduce((a,b)=>mu1RM(b.kg,b.reps)>mu1RM(a.kg,a.reps)?b:a), vol=L.map(l=>({date:l.date,v:l.series.reduce((a,s)=>a+(s.kg||0)*s.reps,0)})).reduce((a,b)=>b.v>a.v?b:a), reps=S.reduce((a,b)=>b.reps>a.reps?b:a);
      const r=(t,v,dt)=>`<div class="mu-rec"><small>${t}</small><b>${v}</b><span>${muDate(dt)}</span></div>`;
      corps=`<div class="mu-recs">${r("Charge max",max.kg+" kg",max.date)}${r("1RM estimé",Math.round(mu1RM(rm.kg,rm.reps))+" kg",rm.date)}${r("Meilleure série",rm.kg+" kg × "+rm.reps,rm.date)}${r("Volume max",Math.round(vol.v)+" kg",vol.date)}${r("Plus de reps",reps.reps+" reps",reps.date)}</div>`; }
    else corps=`<p class="mu-vide mu-c">Tes records apparaîtront dès ta première séance notée.</p>`;
  }
  const html=`<div class="mu-fx-top"><div class="mu-fx-im">${muImg(id,"mu-fx-d")}<video src="${MU_VID+id}.mp4" autoplay loop muted playsinline preload="metadata" aria-hidden="true"></video></div></div>
    <h1 class="mu-fx-t">${esc(x.n)}</h1>
    <p class="mu-fx-s">${esc(MU_GR[x.g][0])}${e?` · ${e.s} séries × ${esc(e.r)} · repos ${muRep(e.rep)}`:""}${pr&&!pr.prevu&&e&&e.v!==id?` · à la place de ${esc(e.n)}`:""}</p>
    <div class="mu-pills"><button data-mu="fav" aria-pressed="${fav}">${cqI("heart")}${fav?"Favori":"Ajouter aux favoris"}</button></div>
    <div class="mu-tabs" role="tablist">${[["info","À propos"],["histo","Historique"],["prog","Progrès"],["rec","Records"]].map(([t,n])=>`<button role="tab" data-mu="tab" data-t="${t}" aria-selected="${tab===t}">${n}</button>`).join("")}</div>
    <div class="mu-tabc">${corps}</div>
    <div class="mu-fx-bas"><button class="mu-p plein" data-mu="nx">Noter mes séries</button></div>`;
  let body;
  if(rester&&CQ.sub&&CQ.sub.id==="pg-muex"){ body=CQ.sub.querySelector(".cq-body"); const y=body.scrollTop; body.innerHTML=html; body.scrollTop=y; }
  else { body=cqSub("muex",x.n); body.innerHTML=html; CQ.sub.classList.add("mu-sub-pg"); CQ.sub.addEventListener("click",muClic); }
  const v=body.querySelector("video"); if(v){ v.addEventListener("loadeddata",()=>v.parentNode.classList.add("vid")); v.addEventListener("error",()=>v.remove()); }
}
function muRemplace(id){
  const f=MU.fx; if(f.i==null) return muFicheEx(id);
  const e=MU_S[f.k].ex[f.i], n=MU_X[id].n;
  if(n===e.n) delete MU.alt[f.k+f.i]; else MU.alt[f.k+f.i]=n;
  cqVib("choix"); toast(n===e.n?"Retour à l'exercice prévu.":n+" remplace "+e.n+" dans ta séance."); MU.k=f.k; muPage(); muFicheEx(id,f.i,f.k);
}
function muProfils(){
  const d=muD(), adm=muAdmin();
  const f=cqFeuille(`<h2>${adm?"Mon équipe":"Profils"}</h2><p class="mu-sub">Toi, tes potes et tes clients. Choisis pour qui tu notes la séance.</p>
    <div class="mu-alts">${d.p.map(p=>{ const der=d.l.filter(l=>l.pid===p.id).map(l=>l.date).sort().pop(); return `<button data-id="${p.id}" aria-pressed="${p.id===d.a}">${esc(p.nom)}${p.moi?" <small>(toi)</small>":""}<small class="r">${der?"dernière séance "+muDate(der):"aucune séance"}</small></button>`; }).join("")}</div>
    <button class="mu-p plein" data-new>Ajouter une personne</button>${adm?`<button class="mu-s plein" data-team>Voir les comptes de tout le monde</button>`:""}`);
  const tb=f.el.querySelector("[data-team]"); if(tb) tb.onclick=()=>{ f.fermer(); setTimeout(muEquipe,230); };
  f.el.querySelector(".mu-alts").onclick=ev=>{ const b=ev.target.closest("[data-id]"); if(!b) return; const D=muD(); D.a=b.dataset.id; store.set("hmg-mu",D); f.fermer(); muPage(); };
  f.el.querySelector("[data-new]").onclick=()=>{ f.fermer(); setTimeout(()=>muFiche(null),230); };
}
function muFiche(id){
  const d=muD(), p=id?d.p.find(x=>x.id===id):{nom:"",age:"",taille:"",poids:""};
  const f=cqFeuille(`<h2>${id?"Fiche de "+esc(p.nom):"Nouvelle personne"}</h2>
    <form class="mu-form" id="muP">
      <label class="mu-l">Nom<input name="nom" value="${esc(p.nom)}" required maxlength="40" autocomplete="off"></label>
      <div class="mu-3"><label class="mu-l">Âge<input name="age" inputmode="numeric" value="${esc(p.age||"")}"></label>
      <label class="mu-l">Taille (cm)<input name="taille" inputmode="numeric" value="${esc(p.taille||"")}"></label>
      <label class="mu-l">Poids (kg)<input name="poids" inputmode="decimal" value="${esc(p.poids||"")}"></label></div>
      <label class="mu-l">Objectif<input name="obj" value="${esc(p.obj||"")}" maxlength="80" placeholder="Prise de masse, sèche, force…"></label>
      <button class="mu-p plein">${id?"Enregistrer":"Ajouter"}</button>
      ${id&&!p.moi?`<button type="button" class="mu-s plein" data-del>Supprimer ce profil</button>`:""}
    </form>`);
  const fm=f.el.querySelector("#muP");
  fm.onsubmit=ev=>{ ev.preventDefault(); const v=n=>fm.querySelector(`[name=${n}]`).value.trim();
    if(!v("nom")){ toast("Il faut un nom.",1); return; }
    const D=muD(); let q=id&&D.p.find(x=>x.id===id); if(!q){ q={id:muId(),cree:today()}; D.p.push(q); D.a=q.id; }
    Object.assign(q,{nom:v("nom"),age:parseInt(v("age"),10)||null,taille:parseInt(v("taille"),10)||null,poids:muNum(v("poids")),obj:v("obj")});
    if(q.poids!=null&&!D.m.some(m=>m.pid===q.id&&m.date===today())) D.m.push({id:muId(),pid:q.id,date:today(),poids:q.poids});
    muSave(D); f.fermer(); toast(id?"Fiche enregistrée.":q.nom+" est ajouté."); muPage(); };
  const del=fm.querySelector("[data-del]");
  if(del) del.onclick=()=>{ if(del.dataset.ok){ const D=muD(); D.p=D.p.filter(x=>x.id!==id); D.l=D.l.filter(x=>x.pid!==id); D.m=D.m.filter(x=>x.pid!==id); if(D.a===id) D.a=D.p[0]&&D.p[0].id; muSave(D); f.fermer(); muPage(); } else { del.dataset.ok=1; del.textContent="Touche encore pour confirmer"; } };
}
function muMesure(){
  const d=muD(), p=muActif(d);
  const f=cqFeuille(`<h2>Mesure du ${muDate(today())}</h2><p class="mu-sub">${esc(p.nom)} · remplis seulement ce que tu as.</p>
    <form class="mu-form" id="muM"><div class="mu-3">
      <label class="mu-l">Poids (kg)<input name="poids" inputmode="decimal"></label>
      <label class="mu-l">Tour de bras<input name="bras" inputmode="decimal" placeholder="cm"></label>
      <label class="mu-l">Tour de taille<input name="ventre" inputmode="decimal" placeholder="cm"></label></div>
      <button class="mu-p plein">Enregistrer</button></form>`);
  const fm=f.el.querySelector("#muM");
  fm.onsubmit=ev=>{ ev.preventDefault(); const v=n=>muNum(fm.querySelector(`[name=${n}]`).value);
    const m={poids:v("poids"),bras:v("bras"),ventre:v("ventre")}; if(m.poids==null&&m.bras==null&&m.ventre==null){ toast("Remplis au moins une mesure.",1); return; }
    const D=muD(); D.m=D.m.filter(x=>!(x.pid===p.id&&x.date===today())); D.m.push({id:muId(),pid:p.id,date:today(),...m}); muSave(D); f.fermer(); toast("Mesure enregistrée."); muPage(); };
}
/* ---------- le coach : les carnets de tous les comptes (admin) */
async function muEquipe(){
  const b=cqSub("muequipe","Tous les comptes"); b.insertAdjacentHTML("beforeend",`<p class="mu-sub">Chargement…</p>`);
  let r=null; try{ r=await HMGS.admin("muscu_team",{}); }catch(e){}
  const w=b.querySelector(".mu-sub"); if(!r||!r.ok){ w.textContent="Impossible de charger les comptes. Connecte-toi en admin (Moi › Réglages), puis réessaie."; return; }
  if(!r.team.length){ w.textContent="Personne n'a encore noté de séance."; return; }
  w.textContent=r.team.length+" compte"+(r.team.length>1?"s":"")+" avec un carnet muscu.";
  b.insertAdjacentHTML("beforeend",r.team.map(t=>{ const d=t.data||{}, P=d.p||[], L=d.l||[], M=d.m||[];
    return `<div class="mu-card"><div class="mu-fi"><span><b>${esc(t.pseudo||"Compte n°"+t.no)}</b></span></div>${P.map(p=>{ const l=L.filter(x=>x.pid===p.id), m=M.filter(x=>x.pid===p.id&&x.poids!=null).sort((a,b)=>a.date<b.date?-1:1), der=l.map(x=>x.date).sort().pop();
      const fi=[p.age?p.age+" ans":"",p.taille?p.taille+" cm":"",m.length?m[m.length-1].poids+" kg":(p.poids?p.poids+" kg":""),m.length>1?((m[m.length-1].poids-m[0].poids>0?"+":"")+Math.round((m[m.length-1].poids-m[0].poids)*10)/10+" kg depuis le "+muDate(m[0].date)):""].filter(Boolean).join(" · ");
      return `<div class="mu-hi"><b>${esc(p.nom)}</b><span>${esc(fi||"fiche vide")}</span><small>${l.length} exercice${l.length>1?"s":""} noté${l.length>1?"s":""}${der?" · dernière séance "+muDate(der):""}${p.obj?" · "+esc(p.obj):""}</small></div>`; }).join("")}</div>`; }).join(""));
}
function muAdmin(){ try{ return !!(typeof isAdmin==="function"&&isAdmin()); }catch(e){ return false; } }

/* ---------- serveur : envoi quand les tables muscu existent (supabase/08-muscu.sql), sinon rien (tout reste sur l'appareil) */
let muT=0;
function muSync(d){
  clearTimeout(muT); muT=setTimeout(async()=>{
    try{ if(!window.HMGS||!HMGS.rpc) return; const r=await HMGS.rpc("muscu_save",{p_data:d}); if(r&&r.ok) store.set("hmg-mu-sync",new Date().toISOString()); }catch(e){ /* pas encore installé ou hors connexion */ }
  },1500);
}

async function muCharger(){
  try{ if(!window.HMGS) return; await HMGS.pret(); const r=await HMGS.rpc("muscu_load",{}); const sd=r&&r.data;
    if(sd&&Array.isArray(sd.p)&&sd.p.length){ const loc=store.get("hmg-mu",null); if(!loc||(!(loc.l||[]).length&&(loc.p||[]).length<=1&&!(loc.m||[]).length)){ store.set("hmg-mu",sd); if(CQ.tab==="muscu") muPage(); } } }catch(e){}
}

/* ================= BRANCHEMENTS : l'onglet Aventure devient Muscu, le jeu est coupé ================= */
{ const nb=document.querySelector('#cqTabs [data-tab="aventure"]');
  if(nb){ nb.dataset.tab="muscu"; nb.setAttribute("aria-label","Muscu"); nb.innerHTML=cqI("db")+"<span>Muscu</span>"; } }
{ const _t=cqTab; cqTab=function(t,o={}){
    if(t==="aventure") t="muscu";
    if(t!=="muscu"){ document.body.classList.remove("t-muscu"); return _t(t,o); }
    if(CQ.tab==="muscu"&&!o.force&&CQ.page){ const b=CQ.page.querySelector(".cq-body"); if(b) b.scrollTo({top:0,behavior:"smooth"}); return; }
    cqVib("choix"); cqSubClose(true); cqMark("muscu"); document.body.classList.add("t-muscu");
    if(GM.on){ CQ.lock=true; try{ MU.gmSet(false); }finally{ CQ.lock=false; } }
    muPage();
    try{ history.replaceState(null,"",location.pathname+location.search+"#muscu"); }catch(e){}
  }; }
MU.gmSet=gmSet; gmSet=function(on,silent){ if(on) return; return MU.gmSet(false,silent); };   // le jeu ne s'ouvre plus
if(window.HMGA) HMGA.tutoriel=function(){ store.set("hmg-tuto-done",true); };
store.set("hmg-mode","map");
(function muInit(){
  const h=decodeURIComponent(location.hash.slice(1));
  if(GM.on){ CQ.lock=true; try{ MU.gmSet(false); }finally{ CQ.lock=false; } }
  setTimeout(muCharger,2500);
  if(!(h==="carte"||h==="classement"||h==="moi"||(typeof byId!=="undefined"&&byId[h])||/groupe=/.test(location.search))) setTimeout(()=>cqTab("muscu",{force:true}),30);
})();

/* ================= LE JEU SUPPRIMÉ PARTOUT (Mino, 10/12) =================
   L'accueil des nouveaux ne parle plus du héros ni des coffres : Bienvenue muscu · Objectif · Position · Salle · (Notifications) · Pseudo.
   La page Moi ne montre plus le héros, le vestiaire ni les cœurs. */
if(typeof ONB!=="undefined"&&typeof ONB_ETAPES!=="undefined"){
  for(const x of [2,8]){ const i=ONB_ETAPES.indexOf(x); if(i>=0) ONB_ETAPES.splice(i,1); }
  ONB[1]=()=>`<div class="onb-scene mu-onb"><img src="${MU_IMG}dos.webp" alt=""></div>
    <small class="onb-kick">HMG Fitness</small><h1>Ton coach muscu dans la poche</h1>
    <p>Choisis ta séance, vois les muscles travaillés, suis les 3 machines proposées et note tes séries. Pour toi, tes potes et tes clients.</p>
    <div class="onb-bas"><button class="cq-btn" data-o="go">C'est parti</button>${HMGA.revoir?"":`<button class="cq-link" data-o="compte">J'ai déjà un compte</button>`}</div>`;
  { const o3=ONB[3]; ONB[3]=()=>o3().replace(/<div class="onb-coeurs">[\s\S]*?<\/div>\s*/,"").replace(/<p>Ton héros a 3 cœurs[^<]*<\/p>/,"<p>On t'aide à tenir le rythme toute l'année.</p>").replace(/<ul class="onb-regles">[\s\S]*?<\/ul>/,"").replace(/Tu mets ton héros en pause\./,"Tu mets en pause."); }
  { const o6=ONB[6]; ONB[6]=()=>o6().replace("Ton cœur compte sur toi","C'est l'heure de ta séance").replace("Encore 1 séance d'ici dimanche pour le garder.","Encore 1 séance d'ici dimanche pour ton objectif.").replace("On veille sur tes cœurs","Un petit rappel pour ta séance").replace("Un rappel quand un cœur est en danger, et ton bilan chaque lundi.","Un rappel quand ton objectif de la semaine est en danger, et ton bilan chaque lundi."); }
  ONB[8]=()=>{ setTimeout(()=>{ try{ onbFini(); }catch(e){} },0); return ""; };
  if(HMGA.actif){ if(HMGA.etape===2) HMGA.etape=3; if(HMGA.etape===8){ try{ onbFini(); }catch(e){} } else try{ onbAff(); }catch(e){} }
}
CQ.hooks.moi.push(b=>{
  b.querySelectorAll(".moi-av,.moi-acts,.plus-card,.moi-hero .lv,.moi-hero .hearts,.crown").forEach(x=>x.remove());
  b.querySelectorAll(".cq-sec").forEach(x=>{ if(/héros/i.test(x.textContent)) x.remove(); });
});
CQ.hooks.reglages.push(b=>{
  b.querySelectorAll('[data-cq="plus"]').forEach(x=>x.remove());
  b.querySelectorAll(".cq-list > *").forEach(x=>{ if(/Cœur en danger|Jouer sans cœurs|cœurs sont gelés/.test(x.textContent)) x.remove(); });
  const w=document.createTreeWalker(b,NodeFilter.SHOW_TEXT), r=[["Sons du jeu","Sons"],["Ton héros et sa collection te suivent","Tes données te suivent"],["Pour retrouver ton héros sur un autre téléphone","Pour retrouver ton compte sur un autre téléphone"]];
  for(let t;(t=w.nextNode());) for(const [a,z] of r) if(t.nodeValue.includes(a)) t.nodeValue=t.nodeValue.replace(a,z);
});
