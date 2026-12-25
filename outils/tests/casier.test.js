'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const C=require('../../js/casier-core.js');
const first=()=>C.visit(C.empty(),'2027-01-03');
const sent=()=>C.invite(first());
test('une seule visite par jour, même après rechargement',()=>{
  assert.equal(C.visit(first(),'2027-01-03'),null);
  assert.equal(C.earliest(first().log,'2026-12-30'),'2027-01-04');
});
test('plafond lundi-dimanche, reprise après une pause et changement d’année',()=>{
  let s=C.visit(first(),'2027-01-04');s=C.visit(s,'2027-01-05');
  assert.equal(C.earliest(s.log,'2027-01-06'),'2027-01-11');
  assert.equal(C.visit(s,'2027-01-10'),null);
  assert.equal(C.visit(s,'2027-05-01').log.length,4);
  assert.equal(C.monday('2027-01-01'),'2026-12-28');
  assert.equal(C.shift('2027-03-28',1),'2027-03-29');
});
test('le lien consulté seul ne réserve aucune réponse',()=>{
  let s=sent();
  assert.equal(C.invite(s),s);
  assert.equal(C.decode('#choix=1-'+s.ticket.keys.join('-')).index,0);
  assert.equal(s.ticket.pick,null);
  assert.equal(C.decode('#choix=8-'+s.ticket.keys.join('-')),null);
  assert.equal(C.decode('#choix=2-X-Y'),null);
});
for(const pick of [0,1])test('choix scellé '+pick+' et réutilisation refusée',()=>{
  const s=sent(),r=C.accept(s,s.ticket.keys[pick]);
  for(const key of s.ticket.keys)assert.equal(C.accept(r,key),null);
  const t=C.visit(JSON.parse(JSON.stringify(r)),'2027-01-04');
  assert.deepEqual(t.log[1],{date:'2027-01-04',via:'friend',pick});
  assert.equal(t.ticket,null);
  assert.equal(C.accept(C.invite(t),s.ticket.keys[pick]),null);
});
test('sans réponse le hasard prend le relais et invalide les codes précédents',()=>{
  const s=sent(),t=C.visit(s,'2027-01-04',()=>0);
  assert.equal(t.log[1].via,'solo');assert.equal(t.log[1].pick,0);
  assert.equal(C.accept(t,s.ticket.keys[0]),null);
});
test('les huit visites terminent la saison sans neuvième épisode',()=>{
  let s=C.empty();
  for(let i=0;i<8;i++)s=C.visit(s,C.shift('2027-01-04',7*i));
  assert(C.valid(s));assert.equal(C.earliest(s.log,'2028-01-01'),null);
  assert.equal(C.visit(s,'2028-01-01'),null);assert.equal(C.invite(s).ticket,null);
});
test('sauvegardes invalides refusées',()=>{
  for(const x of [{},null,{log:[{date:'2027-02-31'}]},{...sent(),ticket:{keys:['a','b']}},{...first(),plan:'<html>'}])assert(!C.valid(x));
});
test('une sauvegarde ne peut pas ajouter trois visites la même semaine',()=>{
  let t=C.empty();
  t=C.visit(t,'2027-01-04');t=C.visit(t,'2027-01-05');
  t.log.push({date:'2027-01-06',pick:1,via:'solo'});
  assert(!C.valid(t));
});
