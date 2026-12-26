// Un ami répond pendant que le joueur ouvre l'épisode : dans tous les ordres, les deux doivent vivre la même histoire.
'use strict';
const {execFile}=require('node:child_process'),{randomBytes}=require('node:crypto');
const secret=()=>randomBytes(16).toString('hex').toUpperCase();
const duo=(...args)=>new Promise((oui,non)=>execFile('psql',['-X','-q','-At','-c','set role anon','-c',
  'select public.c07_duo('+args.map(a=>a===null?'null':typeof a==='number'?a:"'"+a+"'").join(',')+')'],
  (erreur,sortie)=>erreur?non(erreur):oui(sortie.trim())));
(async()=>{
  const vus={};
  for(let tour=0;tour<40;tour++){
    const lien=secret(),cle=secret();
    await duo('create',lien,cle);
    const demandes=[()=>duo('vote',lien,null,1),()=>duo('vote',lien,null,0),()=>duo('close',cle)];
    if(tour%2)demandes.reverse();
    const reponses=await Promise.all(demandes.map(d=>d()));
    if(tour%2)reponses.reverse();
    const [un,zero,joueur]=reponses;
    const juste=joueur==='closed'?un==='gone'&&zero==='gone':
      joueur==='1'?un==='sent'&&zero==='taken':joueur==='0'&&zero==='sent'&&un==='taken';
    if(!juste){console.error('  ÉCHEC  course',{un,zero,joueur});process.exit(1)}
    vus[joueur]=(vus[joueur]||0)+1;
  }
  console.log('  ok     40 réponses en pleine ouverture',JSON.stringify(vus));
})().catch(e=>{console.error(e);process.exit(1)});
