// Filme la vraie appli, image par image, avec des membres et des séances inventés. Lancer : bash serveur/base-locale.sh node serveur/essai.js film.js
const{chromium}=require('/opt/node22/lib/node_modules/playwright'),fs=require('fs'),B=process.env.BASE+'/',O=process.env.OUT||'/tmp/film/',F=30,essai=+process.env.ESSAI||0;
const op=async(o,t,a={})=>{const r=await(await fetch(B+'supabase/rest/v1/rpc/hmg',{method:'POST',body:JSON.stringify({op:o,t,a})})).json();if(r&&r.err)console.log('op',o,r.err);return r};
// chaque scène : durée, et des gestes à des instants donnés. S.app est la fenêtre de l'appli
const SCENES={
 intro:{duree:2.1,async debut(p){await p.evaluate(()=>{document.querySelector('#haut').style.opacity=document.querySelector('#bas').style.opacity=0;const m=document.querySelector('#mot');m.querySelector('b').textContent='HMG Fitness';m.querySelector('span').textContent='Plus jamais seul à la salle.'})},
  image:t=>{const e=x=>1-Math.pow(1-Math.max(0,Math.min(1,x)),3),q=document.querySelector('#mot'),f=1-e((t-1.85)/.25);q.style.opacity=f;const a=1;m1.style.transform=`translate(${-(1-a)*260}px)`;m2.style.transform=`translate(${-(1-a)*260}px)`;q.querySelector('svg').style.opacity=a;for(const[s,d]of[['b',.1],['span',.3]]){const y=e((t-d)/.45),n=q.querySelector(s);n.style.opacity=y;n.style.transform=`translateY(${(1-y)*14}px)`}}},
 programme:{duree:1.7,ecran:'seances',titre:'Un programme pour ta semaine',cadre:[[0,.92,0,-46],[1.7,.92,0,-86]]},
 groupe:{duree:1.9,ecran:'chat',titre:'Un groupe qui te motive',cadre:[[0,.92,0,-330],[1.9,.92,0,-290]]},
 mentors:{duree:1.9,ecran:'aide',titre:'Des mentors qui te répondent',cadre:[[0,.92,0,-40],[1.9,.92,0,-70]]},
 corps:{duree:12.2,ecran:'progres',corps:1,titre:'Et ici, tes progrès',titres:[[2.1,'Chaque séance allume tes muscles'],[4.3,'Touche un muscle'],[6.1,'Tu vois tout ce que tu as fait'],[8.2,'Tourne le corps, le dos aussi']],
  cadre:[[0,1,0,30],[4.9,1,0,30],[5.4,1,0,-2],[5.8,1,0,-2],[6.5,1,0,-270],[7.9,1,0,-270],[8.6,1,0,30],[10.05,1,0,30],[10.6,1,0,-2],[12.2,1,0,-2]],
  gestes:[[4.6,'toucher','Quadriceps'],[8.15,'dezoom'],[8.75,'glisser'],[9.75,'toucher','Dorsaux']]},
 charges:{duree:2.7,ecran:'progres',bas:1,titre:'Note tes charges,\nta courbe se dessine',cadre:[[0,1,0,0],[2.7,1,0,0]],vise:'.courbe'},
 mesures:{duree:2.5,ecran:'progres',bas:1,mesures:1,titre:'Tes mesures\nrestent privées',cadre:[[0,1,0,0],[2.5,1,0,0]],vise:'.courbe'},
 fin:{duree:2.6,ecran:'progres',corps:1,plein:1,titre:'Ta prochaine séance\nt’attend. À toi !',cadre:[[0,1,0,34],[2.6,1,0,34]]}};
const ORDRE=(process.env.SCENES||Object.keys(SCENES).join(',')).split(','),MODELES=(process.env.MODELES||'h,f').split(',');
(async()=>{const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium',args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const p0=await b.newPage();await p0.goto(B);const prog=await p0.evaluate(()=>['muscle','gras','force'].map(o=>({nom:BUTS[o],objectif:o,programme:EXOS.depart(o)})));await p0.close();
const c=await op('creer',null,{cle:'essai',nom:'Nora',seize:true,equipes:prog}),eq=(await op('etat',c.jeton)).equipes,J={},entre=async n=>J[n]=await op('rejoindre',null,{invite:(await op('inviter',c.jeton)).lien,equipe:eq[0].id,nom:n,seize:true});
for(const n of['Lina','Karim','Jade','Sam'])await entre(n);const id=n=>J[n].etat.moi.id;
await op('candidater',J.Karim.jeton,{annees:'6',salle:'Paris',parcours:'Six ans de musculation, je sais expliquer les bases du squat.'});await op('decider',c.jeton,{id:(await op('bureau',c.jeton)).candidatures[0].id,choix:'accepter'});
for(const[n,x]of[['Sam','J’ai la flemme ce soir…'],['Jade','Viens, juste 20 minutes ! On y va ensemble ?'],['Karim','Une petite séance, ça compte aussi.'],['Sam','Ok, je prends mon sac'],['Lina','Allez Sam !'],['Sam','Séance faite. Merci, sans vous j’y allais pas.'],['Jade','Trop fière de toi !']])await op('ecrire',J[n].jeton,{texte:x});
await op('ecrire',J.Lina.jeton,{fil:id('Lina'),texte:'Comment je règle le siège de la presse ?',exo:'presse'});await op('ecrire',J.Karim.jeton,{fil:id('Lina'),texte:'En bas, tes genoux font un angle droit. Recule le siège d’un cran et essaie sans poids.'});
const etat=await op('etat',J.Lina.jeton);
const jobs=ORDRE.flatMap(s=>SCENES[s].corps||s==='mesures'||s==='charges'||s==='programme'?MODELES.map(m=>[s,m]):[[s,'x']]).sort((a,b)=>SCENES[b[0]].duree-SCENES[a[0]].duree);
async function scene([nom,m]){const S=SCENES[nom],d=O+nom+'-'+m+'/';fs.rmSync(d,{recursive:true,force:true});fs.mkdirSync(d,{recursive:true});
 const x=await b.newContext({viewport:{width:390,height:520},deviceScaleFactor:720/390,hasTouch:true,locale:'fr-FR',timezoneId:'Europe/Paris',serviceWorkers:'block'}),p=await x.newPage();p.setDefaultTimeout(20000);p.on('pageerror',e=>console.log(nom,e.message));
 await p.route('**/film/',r=>r.fulfill({contentType:'text/html; charset=utf-8',body:fs.readFileSync(__dirname+'/film.html')}));
 await p.goto(B+'donnees/');await p.evaluate(o=>{for(const k in o)localStorage.setItem('hmgeq-'+k,JSON.stringify(o[k]))},{jeton:J.Lina.jeton,etat,modele:m==='x'?'f':m,niveau:'an',jours:[0,2,4],ecran:1,theme:'sombre',muscleVu:nom==='corps'?null:1,progresFilm:1});
 await p.addInitScript(()=>{window.T=1000;let l=[];window.requestAnimationFrame=f=>(l.push(f),l.length);window.cancelAnimationFrame=()=>{};if(window!==top){performance.now=()=>window.T;Object.defineProperty(window,'devicePixelRatio',{value:1.85})}
  const vus=new Map();window.avance=dt=>{window.T+=dt;const m=l;l=[];m.forEach(f=>f(window.T))};window.poser=()=>{for(const a of document.getAnimations()){if(!vus.has(a)){vus.set(a,window.T);a.pause()}const t=window.T-vus.get(a),e=a.effect.getComputedTiming().endTime;if(t>=e&&isFinite(e)){try{a.finish()}catch{}}else a.currentTime=t}}});
 await p.goto(B+'film/');await p.evaluate(()=>document.fonts.load('700 30px "Host Grotesk"'));await p.evaluate(s=>{window.E=x=>x<0?0:x>1?1:x*x*(3-2*x);window.lePlan=s},{cadre:S.cadre||[]});
 const app=()=>p.frames().find(f=>f!==p.mainFrame());
 if(S.ecran){await p.evaluate(u=>{const i=document.createElement('iframe');i.src=u;document.querySelector('#vue').append(i)},B);await p.waitForFunction(()=>document.querySelector('iframe').contentDocument?.querySelector('nav .ilot'),null,{polling:100});const a=app();
  if(S.ecran==='progres'){await a.evaluate(([mes,plein])=>{const vrai=Api.appel,l=[],s=EXOS.depart('muscle').seances;let q=0;for(let w=9;w>=0;w--)s.forEach((x,i)=>{q++;if(w&&q%7===3)return;const j=plusJours(lundi(),-7*w+[0,1,2,4][i]);if(j>aujourdhui()&&!(w===0))return;l.push({semaine:plusJours(lundi(),-7*w),seance:x.id,titre:x.titre,jour:j>aujourdhui()?aujourdhui():j,ressenti:2,data:x.exos.map((e,k)=>({k:e.k,nom:e.nom,s:e.series,r:e.reps,...(EXOS.par[e.k].temps?{}:{kg:20+2.5*[0,1,1,2,3,3,4,5,5,6][9-w]})}))})});const tour={};[76.5,76.5,77,75,74.5,74].forEach((v,i)=>tour[plusJours(lundi(),-35+7*i)]=[24,24.5,24.5,25,25.5,26][i]);
     Api.appel=async(o,a,...z)=>o==='progres'?{seances:l,mesures:mes?{accord:true,bras:tour}:{}}:vrai(o,a,...z);if(mes){labo.courbe='corps';labo.mesure='bras'}},[!!S.mesures]);}
  await a.evaluate(e=>actions.onglet(e),S.ecran);await p.waitForTimeout(700);
  if(S.corps)await a.waitForFunction(()=>labo.corps,null,{polling:100});
  if(S.plein)await a.evaluate(()=>{const s=document.createElement('style');s.textContent='.tete,.touche-moi{visibility:hidden}';document.head.append(s)});
  if(S.ecran==='progres'){await a.evaluate(()=>{const s=document.createElement('style');s.textContent='nav,.labo>.tete{visibility:hidden}';document.head.append(s)});}
  if(S.vise){await a.evaluate(q=>{const g=document.querySelector('.page'),n=document.querySelector(q);g.style.paddingBottom='600px';g.scrollTop=n.previousElementSibling.offsetTop-112;montrerCourbe()},S.vise)}
  await p.waitForTimeout(400)}
 if(S.debut)await S.debut(p);
 const N=Math.round(S.duree*F);let g=0,doigt=null;
 for(let i=0;i<N;i++){const t=i/F;
  while(S.gestes&&g<S.gestes.length&&S.gestes[g][0]<=t){const[t0,q,v]=S.gestes[g++];doigt={t0,q,v};
   if(q==='toucher'){const ou=await app().evaluate(v=>{const r=labo.toile.getBoundingClientRect();let m=[];for(let y=0;y<44;y++)for(let x=0;x<30;x++){const X=r.left+r.width*(.2+.6*x/29),Y=r.top+r.height*y/43;if(labo.corps.sous(X,Y)===v)m.push([X,Y])}if(!m.length)return null;const d=m.filter(a=>a[0]>r.left+r.width/2),k=d.length>3?d:m,cx=k.reduce((a,b)=>a+b[0],0)/k.length,cy=k.reduce((a,b)=>a+b[1],0)/k.length;return k.sort((a,b)=>Math.hypot(a[0]-cx,a[1]-cy)-Math.hypot(b[0]-cx,b[1]-cy))[0]},v);if(!ou)console.log(nom,m,'introuvable',v,t);doigt.ou=ou||[250,300]}
   if(q==='dezoom')await app().evaluate(()=>choisirMuscle('',true));}
  // le doigt : il se pose, l'appli réagit, il s'en va
  let dg=null;if(doigt){const u=t-doigt.t0;if(doigt.q==='toucher'){if(u>=.3&&!doigt.fait){doigt.fait=1;await app().evaluate(([x,y])=>{const c=labo.toile;for(const n of['pointerdown','pointerup'])c.dispatchEvent(new PointerEvent(n,{clientX:x,clientY:y,bubbles:true,pointerId:1,pointerType:'touch'}))},doigt.ou)}dg=[...doigt.ou,Math.min(1,u/.2)*(1-Math.max(0,Math.min(1,(u-.45)/.25))),u<.3?1.25-.45*Math.min(1,u/.3):.8+.5*Math.min(1,(u-.3)/.3)]}
   if(doigt.q==='glisser'&&u<=1){const k=Math.max(0,Math.min(1,(u-.1)/.72)),e=k*k*(3-2*k),X=70+250*e;await app().evaluate(([X,n])=>labo.toile.dispatchEvent(new PointerEvent(n,{clientX:X,clientY:330,bubbles:true,pointerId:1,pointerType:'touch'})),[X,!doigt.bas?(doigt.bas=1,'pointerdown'):u>.86?'pointerup':'pointermove']);dg=[X,330,Math.min(1,u/.15)*(1-Math.max(0,(u-.85)/.15)),1]}}
  const ti=S.titres?S.titres.filter(a=>a[0]<=t).at(-1):null,tt=ti?ti[1]:S.titre||'',t1=ti?ti[0]:0,suiv=S.titres?(S.titres.find(a=>a[0]>t)||[99])[0]:99;
  await p.evaluate(([t,tt,t1,suiv,fin,dg,C,dt])=>{const f=document.querySelector('iframe');if(f){const w=f.contentWindow;w.avance(dt/2);w.avance(dt/2);w.poser();const c=w.document.querySelector('.toile canvas');if(c)c.toDataURL('image/webp',.01);
    let k=0;while(k<C.length-1&&C[k+1][0]<=t)k++;const a=C[k],z=C[k+1]||a,e=E((t-a[0])/(z[0]-a[0]||1)),q=a.map((n,j)=>n+(z[j]-n)*e);const v=document.querySelector('#vue');v.style.transform=`translate(${q[2]+(390-390*q[1])/2}px,${q[3]}px) scale(${q[1]})`;v.style.opacity=Math.min(E(t/.22),E((fin-t)/.14));
    const d=document.querySelector('#doigt');d.style.opacity=dg?dg[2]:0;if(dg)d.style.transform=`translate(${dg[0]*q[1]+q[2]+(390-390*q[1])/2}px,${dg[1]*q[1]+q[3]}px) scale(${dg[3]})`}
    const h=document.querySelector('h1');h.textContent=tt;const y=E((t-t1)/.28);h.style.opacity=Math.min(y,E((Math.min(suiv,fin)-t)/.14));h.style.transform=`translateY(${(1-y)*12}px)`},[t,tt,t1,suiv,nom==='fin'?99:S.duree,dg,S.cadre||[],1000/F]);
  if(S.image)await p.evaluate(`(${S.image})(${t})`);
  if(!essai||i%Math.round(essai*F)===0||i===N-1)await p.screenshot({path:d+String(i).padStart(4,'0')+'.jpg',type:'jpeg',quality:96})}
 await x.close();console.log(nom,m,N)}
await Promise.all([0,1,2,3].map(async()=>{while(jobs.length)await scene(jobs.shift())}));await b.close();console.log('film ok')})().catch(e=>{console.error(e);process.exit(1)});
