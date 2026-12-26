'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const C=require('../../js/casier-core.js');
const S=require('../../js/casier-serveur.js');
const net={v:'A'.repeat(32),l:'B'.repeat(32)};
const invitee=()=>C.connect(C.invite(C.visit(C.empty(),'2027-01-04')),net);
const serveur=repondre=>{
  const vus=[];
  globalThis.fetch=async(url,options)=>{
    vus.push({url,options,corps:JSON.parse(options.body)});
    const r=await repondre(vus.at(-1).corps,options);
    return {ok:r!==undefined,json:async()=>r};
  };
  return vus;
};

test('le lien porte le secret de vote, jamais la clé de lecture du joueur',()=>{
  const s=invitee(),lien=C.link(s);
  assert(C.valid(s));
  assert(lien.endsWith('-'+net.v));assert(!lien.includes(net.l));
  assert.deepEqual(C.decode(lien),{index:0,keys:s.ticket.keys,vote:net.v});
});
test('les anciens liens sans serveur marchent toujours',()=>{
  const s=C.connect(invitee(),null);
  assert.equal(C.decode(C.link(s)).vote,null);
  assert.equal(C.decode(C.link(invitee()).slice(0,-1)),null);
});
test('une réponse reçue, par le serveur ou par code, coupe le lien',()=>{
  const s=invitee(),r=C.accept(s,s.ticket.keys[1]);
  assert.equal(r.ticket.pick,1);assert.equal(r.ticket.net,undefined);
  assert.equal(C.connect(r,net),r);
  assert.equal(C.visit(s,'2027-01-05',()=>0).ticket,null);
});
test('secrets abîmés refusés, champs inconnus oubliés à la reprise',()=>{
  const s=invitee();
  for(const mauvais of [{v:net.v,l:net.v},{v:net.v},{v:'<b>',l:net.l}]){
    assert(!C.valid({...s,ticket:{...s.ticket,net:mauvais}}));
    assert.equal(C.connect(C.connect(s,null),mauvais).ticket.net,undefined);
  }
  const r=C.restore({...s,intrus:1,ticket:{...s.ticket,intrus:1}},'2027-01-04');
  assert.deepEqual(r,s);
  assert.equal(C.restore(s,'2027-01-03'),null);
});

test('une invitation ouverte rend deux secrets différents, et rien au moindre doute',async()=>{
  const vus=serveur(()=>'created'),r=await S.ouvrir();
  assert.match(r.v,/^[A-F0-9]{32}$/);assert.match(r.l,/^[A-F0-9]{32}$/);assert.notEqual(r.v,r.l);
  assert.deepEqual(vus[0].corps,{op:'create',token:r.v,owner_key:r.l});
  for(const refus of ['full','conflict',null,undefined]){serveur(()=>refus);assert.equal(await S.ouvrir(),null)}
});
test('panne, erreur ou réponse étrange : le jeu reçoit « panne » et continue',async()=>{
  for(const repondre of [()=>{throw Error('réseau')},()=>undefined,()=>({message:'x'})]){
    serveur(repondre);assert.equal(await S.voter(net.v,1),'panne');assert.equal(await S.lire(net.l),'panne');
  }
});
test('un serveur muet est abandonné en trois secondes à l’ouverture du casier',async t=>{
  t.mock.timers.enable({apis:['setTimeout']});
  serveur((_,{signal})=>new Promise((_,non)=>signal.addEventListener('abort',()=>non(Error('trop long')))));
  const reponse=S.fermer(net.l);
  await new Promise(setImmediate);t.mock.timers.tick(3000);
  assert.equal(await reponse,'panne');
});
test('changer de téléphone : le serveur ne voit ni la partie ni le code',async()=>{
  const depots=new Map(),partie=JSON.stringify(invitee());
  const vus=serveur(({op,address,payload})=>{
    if(op==='save'){depots.set(address,payload);return 'saved'}
    if(op==='remove'){depots.delete(address);return 'closed'}
    return depots.get(address)??'gone';
  });
  const code=await S.deposer(partie),envoi=vus[0].options.body;
  assert.match(code,/^[0-9A-HJKMNP-TV-Z]{28}$/);
  assert(!envoi.includes(code));assert(!envoi.includes('2027'));
  assert.match(vus[0].corps.address,/^[A-F0-9]{64}$/);assert(vus[0].corps.payload.length<=4096);
  assert.equal(await S.reprendre(code.match(/.{4}/g).join(' ').toLowerCase()),partie);
  assert.equal(await S.reprendre((code[0]==='A'?'B':'A')+code.slice(1)),'gone');
  depots.set([...depots.keys()][0],Buffer.alloc(200,7).toString('base64'));
  assert.equal(await S.reprendre(code),'gone');
  await S.oublier(code);assert.equal(depots.size,0);
});
test('une partie complète tient dans une copie, sans trahir sa longueur',async()=>{
  let s=C.empty(),tailles=new Set();
  const vus=serveur(()=>'saved');
  for(let i=0;i<8;i++){s=C.visit(s,C.shift('2027-01-04',7*i));await S.deposer(JSON.stringify(s));tailles.add(vus.at(-1).corps.payload.length)}
  assert.equal(tailles.size,1);assert([...tailles][0]<=4096);
});
test('codes mal recopiés',()=>{
  assert(S.codeValide('0123 4567-89ab cdef ghjk mnpq rstv'));
  assert(S.codeValide('OI23 4567 89AB CDEF GHJK MNPQ RSTV'));
  for(const x of ['','0123','U'.repeat(28),'0'.repeat(29)])assert(!S.codeValide(x));
});
test('le dépôt ne contient aucune clé secrète et le jeu hors ligne garde ce fichier',()=>{
  const lire=f=>fs.readFileSync(path.join(__dirname,'../..',f),'utf8');
  assert.doesNotMatch(lire('js/casier-serveur.js'),/sb_secret|service_role|eyJ/);
  assert.match(lire('sw.js'),/'js\/casier-serveur\.js'/);
  assert.match(lire('index.html'),/casier-core\.js[\s\S]+casier-serveur\.js[\s\S]+js\/casier\.js/);
});
