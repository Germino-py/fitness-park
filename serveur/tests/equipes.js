'use strict';
// Vérifie la fonction hmg() comme le site l'appelle, avec le rôle public « anon ». Lancé par base-locale.sh.
const { execFileSync } = require('node:child_process');
const assert = require('node:assert/strict');
const sql = (q, role = 'postgres') => execFileSync('psql', ['-X', '-q', '-At', '-v', 'ON_ERROR_STOP=1', '-c', role === 'anon' ? `set role anon; ${q}` : q], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
const lit = x => x == null ? 'null' : "'" + String(x).replace(/'/g, "''") + "'";
const h = (op, t = null, a = {}) => JSON.parse(sql(`select public.hmg(${lit(op)},${lit(t)},${lit(JSON.stringify(a))}::jsonb)`, 'anon'));
let n = 0; const ok = (nom, f) => { f(); n++; console.log('  ok  ' + nom); };
const prog = (titre = 'Jambes') => ({ mot: 'Doucement', seances: [{ id: 's1', titre, exos: [{ k: 'squat', nom: 'Squat', series: 3, reps: 10, repos: 60 }] }, { id: 's2', titre: 'Haut', exos: [{ k: 'tirage', nom: 'Tirage', series: 3, reps: 10, repos: 60 }] }] });
const refuse = q => assert.throws(() => sql(q, 'anon'), /permission denied|violates row-level/);

ok('le public ne lit aucune table et n’appelle aucune aide', () => {
  for (const t of ['etapes', 'visites', 'invitations', 'aidees', 'fondateurs', 'mercis', 'avis', 'codes_courts', 'carnets', 'candidatures', 'signalements', 'images', 'suggestions', 'relectures', 'pannes', 'reglages', 'membres', 'appareils', 'messages', 'seances', 'cles_coach', 'voix', 'videos', 'equipes', 'programmes'])
    refuse(`select * from hmg.${t}`);
  refuse('select hmg.ouvrir(gen_random_uuid())'); refuse('select hmg.hasard(4)'); refuse("select hmg.veille('prendre')"); refuse("select hmg.regles('x', true)"); refuse("select public.hmg_ia('prendre', 'x')"); refuse('select hmg.reveiller()');
  assert.equal(sql("select count(*) from pg_tables where schemaname='hmg' and not rowsecurity"), '0');
});
sql("insert into hmg.cles_coach values (hmg.empreinte('essai'), 2, now() + interval '1 day'), (hmg.empreinte('vieille'), 5, now() - interval '1 day')");
let mino, ines, hugo, autre;
const groupe = (nom, objectif = 'force', p = prog()) => ({ nom, objectif, programme: p });
ok('ouvrir ses groupes demande une clé valable, qui s’use', () => {
  const equipes = [groupe('Les débutants')];
  assert.equal(h('creer', null, { seize: true, cle: 'non', nom: 'X', equipes }).err, 'cle');
  assert.equal(h('creer', null, { seize: true, cle: 'vieille', nom: 'X', equipes }).err, 'cle');
  assert.equal(h('creer', null, { seize: true, cle: 'essai', nom: 'X', equipes: [groupe('E', 'force', {})] }).err, 'programme');
  for (const e of [[], {}, null, Array(7).fill(groupe('E'))]) assert.equal(h('creer', null, { seize: true, cle: 'essai', nom: 'X', equipes: e }).err, 'invalide');
  assert.equal(h('cle', null, { cle: 'essai' }).ok, true);
  mino = h('creer', null, { seize: true, cle: 'essai', nom: 'Mino', equipes });
  autre = h('creer', null, { seize: true, cle: 'essai', nom: 'Zoé', equipes: [groupe('Autre', 'force', prog('Autre'))] });
  assert.match(mino.jeton, /^[a-f0-9]{64}$/); assert.match(mino.code, /^[0-9A-Z]{12}$/); assert.equal(mino.etat.moi.coach, true);
  assert.equal(h('cle', null, { cle: 'essai' }).ok, false);
});
const lien = x => h('inviter', x.jeton).lien;
ok('on n’entre qu’avec l’invitation d’un membre', () => {
  const v = h('voir', null, { invite: lien(mino) }); assert.deepEqual([v.parrain, v.equipes.length, v.equipes[0].nom], ['Mino', 1, 'Les débutants']);
  assert.equal(h('voir', null, { invite: 'ZZZZ' }).err, 'inconnu'); assert.equal(h('voir', null, {}).err, 'inconnu');
  assert.equal(h('rejoindre', null, { seize: true, invite: '', nom: 'X' }).err, 'inconnu'); assert.equal(h('rejoindre', null, { seize: true, equipe: mino.etat.equipe.id, nom: 'X' }).err, 'inconnu', 'connaître le groupe ne suffit pas');
  assert.equal(h('rejoindre', null, { seize: true, invite: lien(mino), equipe: autre.etat.equipe.id, nom: 'X' }).err, 'inconnu', 'le lien n’ouvre pas les groupes d’un autre');
  ines = h('rejoindre', null, { seize: true, invite: ' ' + lien(mino).toLowerCase(), nom: '  Inès ' });
  assert.equal(ines.etat.moi.nom, 'Inès'); assert.equal(ines.etat.programme.data.seances.length, 2);
  assert.equal(h('rejoindre', null, { seize: true, invite: lien(mino), nom: 'INÈS' }).err, 'pris');
  assert.equal(h('rejoindre', null, { seize: true, invite: lien(mino), nom: ' ' }).err, 'nom');
  assert.equal(h('rejoindre', null, { invite: lien(mino), nom: 'Jeune' }).err, 'age'); assert.equal(h('creer', null, { cle: 'essai', nom: 'X', equipes: [groupe('E')] }).err, 'age');
  // un membre invite à son tour, et on sait qui a invité qui
  hugo = h('rejoindre', null, { seize: true, invite: lien(ines), nom: 'Hugo' });
  assert.equal(hugo.etat.membres.find(m => m.nom === 'Hugo').r, ines.etat.moi.id); assert.equal(h('etat', ines.jeton).moi.invites, 1); assert.equal(h('etat', mino.jeton).moi.invites, 1);
  assert.equal(h('etat', mino.jeton).nonlus.equipe, 2);
  const vieux = lien(ines); h('lien_neuf', ines.jeton); assert.equal(h('voir', null, { invite: vieux }).err, 'inconnu'); assert.equal(h('voir', null, { invite: lien(ines) }).parrain, 'Inès');
});
ok('le code de secours ouvre un autre téléphone', () => {
  const r = h('retrouver', null, { code: ines.code.replace(/(.{4})/g, '$1-').toLowerCase() });
  assert.equal(r.etat.moi.id, ines.etat.moi.id); assert.notEqual(r.jeton, ines.jeton);
  assert.equal(h('retrouver', null, { code: 'AAAAAAAAAAAA' }).err, 'inconnu');
  const neuf = h('code', ines.jeton).code; assert.equal(h('retrouver', null, { code: ines.code }).err, 'inconnu');
  assert.ok(h('retrouver', null, { code: neuf }).jeton);
});
ok('un jeton faux ou absent est refusé', () => { for (const t of [null, '', 'x', 'a'.repeat(64)]) assert.equal(h('etat', t).err, 'compte'); });
const jour = mino.etat.jour;
ok('une séance finie compte une fois, prévient l’équipe et garde la charge', () => {
  const s = { jour, seance: 's1', titre: 'Jambes', data: [{ k: 'squat', kg: 8, s: 3 }], ressenti: 2, mot: 'Contente !' };
  let e = h('seance', ines.jeton, s); assert.equal(e.charges.squat, 8); assert.equal(e.faites.length, 1);
  e = h('seance', ines.jeton, { ...s, data: [{ k: 'squat', kg: 10, s: 3 }] }); assert.equal(e.faites.length, 1); assert.equal(e.charges.squat, 10);
  assert.equal(h('fil', hugo.jeton).messages.filter(m => m.g === 'seance').length, 1);
  { const v = h('fil', hugo.jeton).messages.find(m => m.g === 'seance').f; assert.equal(v.n, 1); assert.ok(v.d.length > 0); assert.ok(v.d.every(e => Object.keys(e).sort().join() === 'k,s'), 'le groupe voit les exercices et les séries, jamais un poids'); }
  { const nb = () => h('fil', hugo.jeton).messages.filter(m => m.g === 'seance').length, p = { ...s, seance: 's9', titre: 'Dos', mot: 'secret', prive: true };
    const avant = h('etat', ines.jeton).faites.length; assert.equal(h('seance', ines.jeton, p).faites.length, avant + 1); assert.equal(nb(), 1, 'terminée avec la croix : elle compte, le groupe ne reçoit rien');
    assert.ok(h('progres', ines.jeton).seances.some(x => x.seance === 's9')); assert.ok(!JSON.stringify(h('fil', hugo.jeton)).includes('secret'));
    h('seance', ines.jeton, { ...p, prive: undefined, mot: '' }); assert.equal(nb(), 2, 'refaite puis envoyée : elle part'); h('seance', ines.jeton, { ...p, prive: undefined }); h('seance', ines.jeton, p); assert.equal(nb(), 2, 'une seule fois');
    sql("delete from hmg.messages where titre = 'Dos' and genre = 'seance'"); sql("delete from hmg.seances where seance = 's9'"); }
  assert.equal(h('seance', ines.jeton, { ...s, jour: '2020-01-01' }).err, 'date');
  assert.equal(h('seance', ines.jeton, { ...s, jour: '2026-99-99' }).err, 'invalide');
  assert.equal(h('progres', ines.jeton).seances.length, 1); assert.equal(h('progres', hugo.jeton).seances.length, 0);
  assert.equal(h('etat', mino.jeton).suivi.find(x => x.id === ines.etat.moi.id).derniere, jour);
  assert.equal(h('etat', hugo.jeton).suivi, undefined);
});
ok('le chat : écrire, bravo, lu, effacer', () => {
  const { id } = h('ecrire', ines.jeton, { texte: '<b>Salut</b> l’équipe' });
  h('bravo', hugo.jeton, { id }); let m = h('fil', hugo.jeton).messages.at(-1); assert.equal(m.b, 1); assert.equal(m.moi, true); assert.equal(m.x, '<b>Salut</b> l’équipe');
  h('bravo', hugo.jeton, { id }); assert.equal(h('fil', hugo.jeton).messages.at(-1).b, 0); assert.equal(h('etat', hugo.jeton).nonlus.equipe, 0);
  assert.equal(h('effacer', hugo.jeton, { id }).err, 'interdit'); assert.equal(h('effacer', mino.jeton, { id }).ok, true);
  assert.equal(h('ecrire', ines.jeton, { texte: '  ' }).err, 'vide');
});
let karim;
ok('Mentor HMG : 4 ans au moins, le responsable décide, peut demander une preuve', () => {
  karim = h('rejoindre', null, { seize: true, invite: lien(hugo), nom: 'Karim' }); const t = karim.jeton, k = { annees: '6', salle: 'Lyon', parcours: 'Je m’entraîne trois fois par semaine depuis 2020.' };
  assert.equal(h('candidater', t, { ...k, annees: '3' }).err, 'annees'); assert.equal(h('candidater', t, { ...k, annees: 'x' }).err, 'annees'); assert.equal(h('candidater', t, { ...k, parcours: 'court' }).err, 'parcours');
  assert.equal(h('candidater', t, k).moi.candidature.etat, 'attente'); assert.equal(h('candidater', t, k).err, 'deja');
  for (const op of ['bureau', 'decider', 'preuve_voir', 'classer', 'assistant_retirer', 'pannes_vider']) { assert.equal(h(op, t, {}).err, 'interdit'); assert.equal(h(op, ines.jeton, {}).err, 'interdit'); }
  assert.equal(h('etat', mino.jeton).bureau.candidatures, 1); assert.equal(h('etat', ines.jeton).bureau, undefined); assert.deepEqual(h('bureau', autre.jeton).candidatures, []);
  const { id } = h('bureau', mino.jeton).candidatures[0];
  assert.equal(h('decider', autre.jeton, { id, choix: 'accepter' }).err, 'inconnu'); assert.equal(h('preuve', t, { texte: 'x' }).err, 'invalide');
  assert.equal(h('decider', mino.jeton, { id, choix: 'preuve' }).err, 'vide'); h('decider', mino.jeton, { id, choix: 'preuve', mot: 'Une photo ?' }); assert.equal(h('etat', t).moi.candidature.demande, 'Une photo ?');
  assert.equal(h('preuve', t, { photo: 'data:text/html;base64,AAAA' }).err, 'photo'); h('preuve', t, { texte: 'Voilà', photo: 'data:image/jpeg;base64,AAAA' });
  assert.equal(h('bureau', mino.jeton).candidatures[0].preuve, true); assert.equal(h('preuve_voir', mino.jeton, { id }).src, 'data:image/jpeg;base64,AAAA'); assert.equal(h('preuve_voir', autre.jeton, { id }).err, 'inconnu');
  assert.equal(h('etat', t).moi.assistant, false); h('decider', mino.jeton, { id, choix: 'accepter' }); assert.equal(h('etat', t).moi.assistant, true);
  assert.equal(sql('select count(*) from hmg.candidatures where preuve is not null'), '0', 'la preuve est effacée'); assert.equal(h('fil', ines.jeton).messages.at(-1).t, 'assistant');
  assert.equal(h('etat', ines.jeton).membres.find(m => m.nom === 'Karim').a, true); assert.deepEqual(h('etat', ines.jeton).aidants, { total: 2, ici: 2 });
});
ok('une question est lue par les assistants et le responsable, pas par le groupe', () => {
  const i = ines.etat.moi.id, { id } = h('ecrire', ines.jeton, { fil: i, texte: 'La machine est prise', exo: 'presse' });
  assert.equal(h('fil', hugo.jeton, { fil: i }).err, 'interdit'); assert.equal(h('ecrire', hugo.jeton, { fil: i, texte: 'x' }).err, 'interdit'); assert.equal(h('regler', hugo.jeton, { fil: i, dernier: 1 }).err, 'interdit');
  assert.equal(h('fil', autre.jeton, { fil: i }).err, 'interdit'); assert.equal(h('bravo', hugo.jeton, { id }).err, 'inconnu'); assert.equal(h('etat', hugo.jeton).aide, undefined);
  assert.ok(!JSON.stringify(h('fil', hugo.jeton)).includes('machine est prise'));
  for (const x of [mino, karim]) { const q = h('etat', x.jeton).aide[0]; assert.deepEqual([q.texte, q.exo, q.attend, q.nom], ['La machine est prise', 'presse', true, 'Inès']); }
  h('ecrire', karim.jeton, { fil: i, texte: 'Fais le squat', exo: 'squat' });
  assert.equal(h('etat', mino.jeton).aide[0].attend, false); let e = h('etat', ines.jeton); assert.equal(e.nonlus.aide, 1); assert.deepEqual([e.reponse.nom, e.reponse.x, e.reponse.e], ['Karim', 'Fais le squat', 'squat']);
  const f = h('fil', ines.jeton, { fil: i }); assert.equal(f.gens[karim.etat.moi.id].a, true); assert.equal(f.messages.at(-1).e, 'squat'); assert.equal(h('etat', ines.jeton).reponse, null);
  const vu = h('ecrire', ines.jeton, { fil: i, texte: 'merci' }).id; assert.equal(h('etat', karim.jeton).aide[0].attend, true); assert.equal(h('regler', karim.jeton, { fil: i }).err, 'invalide');
  sql(`update hmg.messages set envoye = envoye - interval '1 minute' where auteur = '${i}'`); const tard = h('ecrire', ines.jeton, { fil: i, texte: 'Et le repos ?' }).id; assert.equal(h('regler', karim.jeton, { fil: i, dernier: vu }).aide[0].attend, true, 'une question arrivée entre-temps reste en attente');
  assert.equal(h('regler', karim.jeton, { fil: i, dernier: tard }).aide[0].attend, false);
  assert.equal(h('ecrire', ines.jeton, { fil: i, texte: 'x', exo: '<b>' }).id > 0, true); assert.equal(h('fil', ines.jeton, { fil: i }).messages.at(-1).e, null);
});
ok('une photo seulement dans un fil d’aide, lue par qui peut lire le fil', () => {
  const i = ines.etat.moi.id, image = 'data:image/jpeg;base64,BBBB';
  assert.equal(h('ecrire', ines.jeton, { texte: 'x', image }).err, 'interdit'); assert.equal(h('ecrire', ines.jeton, { fil: i, image: 'data:image/svg+xml;base64,AAAA' }).err, 'photo');
  const { id } = h('ecrire', ines.jeton, { fil: i, image }); assert.equal(h('image', karim.jeton, { id }).src, image); assert.equal(h('image', hugo.jeton, { id }).err, 'inconnu'); assert.equal(h('image', autre.jeton, { id }).err, 'inconnu');
});
ok('les alertes : règles automatiques et signalements, pour le responsable seul', () => {
  const regle = (t, aide = false) => sql(`select hmg.regles(${lit(t)}, ${aide})`);
  for (const [t, m, aide] of [['Va te faire enculé', '2|Insulte'], ['je vais te défoncer', '3|Menace'], ['je veux mourir', '3|Personne en détresse'], ['je veux plus vivre', '3|Personne en détresse'], ['envoie un nude', '3|Propos sexuels'], ['tu prends de la testostérone ?', '2|Produit dopant'], ['Je mange plus rien pour maigrir', '2|Rapport à la nourriture qui inquiète'], ['parfois je me fais vomir', '2|Rapport à la nourriture qui inquiète'], ['je ne mange plus de sucre', ''], ['regarde http://arnaque.example', '1|Lien vers un autre site'],
    ['j’ai une douleur dans la poitrine', '3|Problème de santé à voir vite'], ['appelle-moi au 06 12 34 56 78', '2|Numéro de téléphone', true], ['t’as snap ?', '2|Demande de passer sur une autre appli', true], ['a.b@exemple.fr', '2|Adresse e-mail', true]]) assert.equal(regle(t, !!aide), m, t);
  for (const t of ['Salut, on se voit samedi ?', '3 séries de 10 à 60 kg', 'Je suis mort après les squats', 'Cette séance va me tuer', 'viens sur https://hmgfitness.fr/#e=ABC', 'Pose les mains sur la poitrine', 'on pousse avec les pectoraux', 'dispute de match']) for (const a of [true, false]) assert.equal(regle(t, a), '', t);
  h('ecrire', hugo.jeton, { texte: 'espèce de connard' }); const { id } = h('ecrire', hugo.jeton, { texte: 'Bizarre' });
  assert.equal(h('signaler', ines.jeton, { id, motif: 'Gênant' }).ok, true); h('signaler', ines.jeton, { id, motif: 'encore' }); assert.equal(h('signaler', hugo.jeton, { id }).err, 'interdit'); assert.equal(h('signaler', autre.jeton, { id }).err, 'inconnu');
  const b = h('bureau', mino.jeton); assert.deepEqual(b.alertes.map(x => [x.source, x.motif, x.nom, x.par]), [['membre', 'Gênant', 'Hugo', 'Inès'], ['regle', 'Insulte', 'Hugo', null]]);
  assert.equal(h('etat', mino.jeton).bureau.alertes, 2); assert.equal(h('etat', karim.jeton).bureau, undefined); assert.deepEqual(h('bureau', autre.jeton).alertes, []);
  h('classer', autre.jeton, { id: b.alertes[0].id }); assert.equal(h('etat', mino.jeton).bureau.alertes, 2); h('classer', mino.jeton, { id: b.alertes[0].id }); assert.equal(h('etat', mino.jeton).bureau.alertes, 1);
});
ok('les pannes remontent sans compte, une ligne par panne', () => {
  h('panne', null, { quoi: 'x is not a function' }); h('panne', null, { quoi: 'x is not a function' }); assert.equal(h('panne', null, {}).ok, false);
  const p = h('bureau', mino.jeton).sante.pannes; assert.equal(p.length, 1); assert.equal(p[0].n, 2); h('pannes_vider', mino.jeton); assert.equal(h('etat', mino.jeton).bureau.pannes, 0);
});
ok('la lecture par l’IA : sans prénom, une seule fois, et elle ne fait que proposer', () => {
  const v = (op, a = {}) => JSON.parse(sql(`select hmg.veille(${lit(op)}, ${lit(JSON.stringify(a))}::jsonb)`)), i = ines.etat.moi.id, { id } = h('ecrire', ines.jeton, { fil: i, texte: 'Je mets combien ?', exo: 'squat' });
  let l = []; for (let x; (x = v('prendre').messages).length;) l.push(...x); const q = l.find(x => x.id === id); assert.deepEqual([q.lieu, q.role, q.question, q.exo], ['aide', 'membre', true, 'squat']); assert.ok(!/Inès|Hugo|Karim|Mino/.test(JSON.stringify(l)));
  v('rendre', { ids: l.map(x => x.id), alertes: [{ id, gravite: 9, motif: 'Essai' }], reponses: [{ id, texte: 'Léger.', exo: 'squat' }] }); assert.equal(v('prendre').messages.length, 0);
  assert.deepEqual(h('fil', karim.jeton, { fil: i }).messages.at(-1).s, { x: 'Léger.', e: 'squat' }); assert.equal(h('fil', ines.jeton, { fil: i }).messages.at(-1).s, null, 'le débutant ne voit pas la proposition');
  assert.equal(h('bureau', mino.jeton).alertes[0].source, 'ia');
  // plus grave que la règle : l'alerte monte, sans doublon ; les coordonnées ne partent pas vers Claude
  sql(`update hmg.messages set envoye = envoye - interval '2 minutes'`); const w = h('ecrire', ines.jeton, { fil: i, texte: 'regarde https://exemple.test ou a@b.fr ou 06 12 34 56 78' }).id, y = v('prendre').messages.find(x => x.id === w);
  assert.equal(y.texte, 'regarde https://exemple.test ou [adresse e-mail] ou [numéro de téléphone]'); const n0 = h('bureau', mino.jeton).alertes.length;
  v('rendre', { ids: [w], alertes: [{ id: w, gravite: 3, motif: 'Grave' }, { id: w, gravite: 1, motif: 'Moins' }] }); const f = h('bureau', mino.jeton).alertes; assert.equal(f.length, n0); assert.deepEqual([f[0].gravite, f[0].motif, f[0].source], [3, 'Grave', 'ia']);
});
ok('l’IA est réveillée à chaque message, une panne ne coûte pas d’essai, et la dépense est bornée', () => {
  const appels = () => +sql('select count(*) from net.appels'), i = ines.etat.moi.id, ia = (op, a = {}, mot = sql("select valeur from hmg.reglages where cle = 'ia_mot'")) => JSON.parse(sql(`set role service_role; select public.hmg_ia(${lit(op)}, ${lit(mot)}, ${lit(JSON.stringify(a))}::jsonb)`));
  sql(`update hmg.messages set envoye = envoye - interval '2 minutes'`); assert.equal(appels(), 0, 'éteinte sans adresse');
  sql("insert into hmg.reglages values ('ia_adresse', 'http://ia.test')"); const { id } = h('ecrire', ines.jeton, { fil: i, texte: 'Le dos rond, c’est grave ?' });
  assert.equal(appels(), 1); assert.equal(sql("select headers->>'x-hmg-mot' = (select valeur from hmg.reglages where cle = 'ia_mot') and url = 'http://ia.test' from net.appels"), 't');
  h('ecrire', mino.jeton, { texte: 'Message du responsable' }); assert.deepEqual([ia('prendre', {}, 'faux').err, ia('mot', {}, 'faux').err, ia('mot').ok], ['interdit', 'interdit', true]);
  for (let k = 0; k < 5; k++) { assert.deepEqual(ia('prendre').messages.map(x => x.id), [id]); ia('panne', { quoi: 'IA : plus de crédit', ids: [id] }); sql(`update hmg.relectures set pris = pris - interval '3 minutes'`); }
  assert.equal(h('bureau', mino.jeton).sante.pannes.find(p => p.quoi === 'IA : plus de crédit').n, 5);
  const n = appels(); sql('select hmg.reveiller()'); assert.equal(appels(), n + 1, 'la reprise toutes les cinq minutes');
  assert.equal(ia('prendre').messages.length, 1); ia('rendre', { ids: [id], reponses: [{ id, texte: 'Garde le dos droit.' }] }); sql('select hmg.reveiller()'); assert.equal(appels(), n + 1, 'rien à lire, rien à payer');
  sql("update hmg.compteurs set n = 500 where quoi = 'ia'"); h('ecrire', ines.jeton, { fil: i, texte: 'Encore une question' }); assert.equal(appels(), n + 1, 'plafond du jour');
  sql("delete from hmg.reglages where cle = 'ia_adresse'"); sql(`update hmg.messages set envoye = envoye - interval '2 minutes'`); h('pannes_vider', mino.jeton);
});
ok('vingt messages par minute au plus', () => {
  let r; for (let i = 0; i < 22; i++) r = h('ecrire', hugo.jeton, { texte: 'm' + i }); assert.equal(r.err, 'doucement');
});
const plus = (d, n) => new Date(Date.parse(d + 'T00:00Z') + n * 864e5).toISOString().slice(0, 10), lundi = mino.etat.lundi, suivant = plus(lundi, 7);
ok('le programme : brouillon invisible, publication annoncée une fois', () => {
  assert.equal(h('programmer', ines.jeton, { semaine: suivant, data: prog(), publier: true }).err, 'interdit');
  h('programmer', mino.jeton, { semaine: suivant, data: prog('Suite'), publier: false }); assert.equal(h('etat', ines.jeton).prochain, null);
  assert.equal(h('programme', mino.jeton, { semaine: suivant }).publie, false);
  h('programmer', mino.jeton, { semaine: suivant, data: prog('Suite'), publier: true }); assert.equal(h('etat', ines.jeton).prochain.data.seances[0].titre, 'Suite');
  h('programmer', mino.jeton, { semaine: suivant, data: prog('Suite 2'), publier: false }); assert.equal(h('etat', ines.jeton).prochain.data.seances[0].titre, 'Suite 2');
  assert.equal(h('fil', ines.jeton).messages.filter(m => m.g === 'programme').length, 1);
  // une version à part pour moins de jours reste dans le programme, telle quelle
  const courtes = { 2: [prog('À part').seances[0]] }; h('programmer', mino.jeton, { semaine: suivant, data: { ...prog('Suite 2'), courtes }, publier: true }); assert.deepEqual(h('etat', ines.jeton).prochain.data.courtes, courtes);
  assert.equal(h('programmer', mino.jeton, { semaine: plus(lundi, 1), data: prog() }).err, 'date');
  assert.equal(h('programmer', mino.jeton, { semaine: plus(lundi, -7), data: prog() }).err, 'date');
  for (const d of [null, {}, { seances: [] }, { seances: [{ id: 's1', titre: 'x', exos: [] }] }, { seances: [{ id: 's1', titre: 'x', exos: [{ nom: 'x', series: '3', reps: 1, repos: 1 }] }] },
    { seances: [prog().seances[0], prog().seances[0]] }]) assert.equal(h('programmer', mino.jeton, { semaine: suivant, data: d }).err, 'programme');
});
ok('une semaine sans programme garde le dernier publié', () => {
  sql(`update hmg.programmes set semaine = semaine - 21 where semaine = '${lundi}'`);
  assert.equal(h('etat', hugo.jeton).programme.data.seances[0].titre, 'Jambes');
});
ok('voix : gardée par le coach, écoutée par son équipe seulement', () => {
  assert.equal(h('voix_garder', ines.jeton, { type: 'audio/mp4', son: 'AAAA' }).err, 'interdit'); assert.equal(h('voix_garder', mino.jeton, { type: 'text/html', son: 'AAAA' }).err, 'son');
  const { id } = h('voix_garder', mino.jeton, { type: 'audio/mp4', son: 'AAAA' });
  assert.equal(h('voix', ines.jeton, { id }).son, 'AAAA'); assert.equal(h('voix', autre.jeton, { id }).err, 'inconnu');
});
ok('vidéo : seul un nom réservé par un coach peut être déposé, puis retiré à sa demande', () => {
  assert.equal(h('video_place', ines.jeton, { ext: 'mp4' }).err, 'interdit'); assert.equal(h('video_place', mino.jeton, { ext: 'exe' }).err, 'format');
  const { nom } = h('video_place', mino.jeton, { ext: 'mp4' });
  refuse("insert into storage.objects (bucket_id, name) values ('hmg-videos', 'intrus.mp4')");
  refuse(`insert into storage.objects (bucket_id, name) values ('ailleurs', '${nom}')`);
  assert.equal(h('video_prete', mino.jeton, { nom }).err, 'inconnu');
  sql(`insert into storage.objects (bucket_id, name) values ('hmg-videos', '${nom}')`, 'anon');
  assert.equal(h('video_prete', mino.jeton, { nom }).ok, true);
  refuse(`insert into storage.objects (bucket_id, name) values ('hmg-videos', '${nom}')`);
  sql("delete from storage.objects where bucket_id = 'hmg-videos'", 'anon'); assert.equal(sql('select count(*) from storage.objects'), '1');
  assert.equal(h('video_retirer', autre.jeton, { nom }).err, 'inconnu'); assert.equal(h('video_retirer', mino.jeton, { nom }).ok, true);
  sql("delete from storage.objects where bucket_id = 'hmg-videos'", 'anon'); assert.equal(sql('select count(*) from storage.objects'), '0');
});
ok('profil : prénom et photo', () => {
  assert.equal(h('profil', hugo.jeton, { nom: 'Inès' }).err, 'pris'); assert.equal(h('profil', hugo.jeton, { photo: 'data:text/html;base64,AAAA' }).err, 'photo');
  h('profil', hugo.jeton, { nom: 'Hugo B', photo: 'data:image/jpeg;base64,AAAA' });
  const x = h('etat', ines.jeton).membres.find(m => m.nom === 'Hugo B'); assert.equal(x.p, 1); assert.equal(h('photos', ines.jeton)[x.id].src, 'data:image/jpeg;base64,AAAA');
  assert.deepEqual(h('photos', autre.jeton), {}); h('profil', hugo.jeton, { photo: null }); assert.deepEqual(h('photos', ines.jeton), {});
});
ok('le responsable retire un badge et exclut un membre', () => {
  h('assistant_retirer', mino.jeton, { membre: karim.etat.moi.id }); assert.equal(h('etat', karim.jeton).moi.assistant, false); assert.equal(h('fil', karim.jeton, { fil: ines.etat.moi.id }).err, 'interdit'); assert.equal(h('candidater', karim.jeton, { annees: 5, parcours: 'Je recommence une candidature.' }).moi.candidature.etat, 'attente'); assert.equal(h('retirer_candidature', karim.jeton).moi.candidature, null);
  assert.equal(h('retirer', hugo.jeton, { membre: ines.etat.moi.id }).err, 'interdit');
  h('retirer', mino.jeton, { membre: hugo.etat.moi.id }); assert.equal(h('etat', hugo.jeton).err, 'compte');
  assert.equal(h('retirer', mino.jeton, { membre: mino.etat.moi.id }).err, 'inconnu'); assert.equal(h('retirer', mino.jeton, { membre: autre.etat.moi.id }).err, 'inconnu');
});
ok('s’effacer retire tout : séances, messages, appareils', () => {
  assert.equal(h('donnees', ines.jeton).seances.length, 1); h('partir', ines.jeton);
  assert.equal(h('etat', ines.jeton).err, 'compte');
  assert.equal(sql(`select (select count(*) from hmg.seances where membre='${ines.etat.moi.id}') + (select count(*) from hmg.messages where auteur='${ines.etat.moi.id}' or prive='${ines.etat.moi.id}')`), '0');
  h('partir', mino.jeton); assert.equal(sql("select count(*) from hmg.equipes"), '1'); assert.equal(h('etat', autre.jeton).equipe.nom, 'Autre');
});
ok('entrées tordues : une réponse propre, jamais une erreur', () => {
  for (const op of ['etat', 'fil', 'ecrire', 'bravo', 'effacer', 'seance', 'oublier', 'voix', 'profil', 'programme', 'programmer', 'voix_garder', 'video_place', 'video_prete', 'video_retirer', 'equipe', 'retirer', 'candidater', 'preuve', 'decider', 'signaler', 'image', 'regler', 'classer', 'changer', 'passer', 'programme_assistant', 'suivre', 'inviter', 'lien_neuf', 'mon_programme', 'programme_proposer', 'programme_retirer', 'programmes_assistants', 'programme_decider', 'panne', 'rien', 'creer', 'rejoindre', 'voir', 'retrouver', 'cle'])
    for (const a of [{}, [], { id: 'x', fil: 'x', semaine: 'x', jour: 'x', nom: null, membre: 1, photo: 5, texte: { a: 1 }, data: 'x', type: 1, son: 2, ext: 3, programme: 1 }]) assert.equal(typeof h(op, autre.jeton, a), 'object');
});
ok('trois groupes d’un coup, un membre en change, les questions passent d’un groupe à l’autre', () => {
  sql("update hmg.cles_coach set reste = 5, fin = now() + interval '1 day' where empreinte = hmg.empreinte('essai')");
  const c = h('creer', null, { seize: true, cle: 'essai', nom: 'Alex', equipes: [groupe('Jambes', 'gras'), groupe('Haut', 'muscle', prog('Haut')), groupe('Tout', 'force')] }), t = c.jeton, [bas, haut, tout] = c.etat.equipes, aller = id => h('passer', t, { equipe: id });
  assert.deepEqual(c.etat.equipes.map(x => x.objectif), ['gras', 'muscle', 'force']); assert.equal(c.etat.equipe.nom, 'Jambes'); const l = lien(c); assert.equal(h('voir', null, { invite: l }).equipes.length, 3);
  const k = h('rejoindre', null, { seize: true, invite: l, equipe: bas.id, nom: 'Kim' }), jean = h('rejoindre', null, { seize: true, invite: lien(k), equipe: haut.id, nom: 'Jean' }), kim = k.etat.moi.id; assert.equal(jean.etat.equipe.nom, 'Haut');
  h('seance', k.jeton, { jour, seance: 's1', titre: 'Jambes', data: [{ k: 'squat', kg: 8, s: 3 }], ressenti: 2 }); h('ecrire', k.jeton, { fil: kim, texte: 'Je préfère le haut' });
  // un assistant d'un autre groupe répond ; son prénom et son badge sont visibles dans le fil
  h('candidater', jean.jeton, { annees: 4, parcours: 'Quatre ans de musculation.' }); h('decider', t, { id: h('bureau', t).candidatures[0].id, choix: 'accepter' });
  assert.equal(h('etat', jean.jeton).aide[0].equipe, 'Jambes'); h('ecrire', jean.jeton, { fil: kim, texte: 'Viens avec nous !' }); assert.equal(h('fil', k.jeton, { fil: kim }).gens[jean.etat.moi.id].nom, 'Jean');
  assert.equal(h('etat', t).autres[bas.id].venus, 1); assert.equal(aller(haut.id).equipe.nom, 'Haut'); h('ecrire', t, { fil: kim, texte: 'Change !' });
  assert.equal(h('changer', t, { equipe: tout.id }).err, 'interdit'); assert.equal(h('changer', k.jeton, { equipe: autre.etat.equipe.id }).err, 'inconnu'); assert.equal(h('changer', k.jeton, { equipe: bas.id }).err, 'inconnu');
  const e = h('changer', k.jeton, { equipe: haut.id }); assert.equal(e.equipe.nom, 'Haut'); assert.equal(e.charges.squat, 8); assert.equal(e.programme.data.seances[0].titre, 'Haut'); assert.equal(e.faites.length, 1);
  assert.equal(h('fil', k.jeton, { fil: kim }).messages.length, 3); assert.equal(sql(`select count(*) from hmg.messages where auteur = '${kim}' and genre = 'arrivee'`), '1');
  assert.equal(h('etat', jean.jeton).autres, undefined); assert.equal(h('passer', k.jeton, { equipe: bas.id }).err, 'interdit'); assert.equal(aller(autre.etat.equipe.id).err, 'inconnu');
  // un prénom, un objectif, un seul code de secours
  assert.equal(h('profil', t, { nom: 'kim' }).err, 'pris'); h('profil', t, { nom: 'Alix' }); assert.equal(aller(tout.id).moi.nom, 'Alix');
  assert.equal(h('equipe', t, { nom: 'Haut', objectif: 'x' }).equipe.objectif, 'force'); assert.equal(h('retrouver', null, { code: c.code }).etat.equipe.nom, 'Jambes');
  aller(bas.id); assert.equal(h('partir', t).etat.moi.coach, true); assert.ok(h('retrouver', null, { code: c.code }).jeton, 'le code suit le responsable'); const neuf = h('code', t).code; assert.equal(h('retrouver', null, { code: c.code }).err, 'inconnu'); assert.ok(h('retrouver', null, { code: neuf }).jeton);
  for (let i = 0; i < 4; i++) assert.ok(h('equipe_neuve', t, { equipe: 'E' + i, objectif: 'force', programme: prog() }).equipe); assert.equal(h('equipe_neuve', t, { equipe: 'trop', objectif: 'force', programme: prog() }).err, 'plein'); assert.equal(h('equipe_neuve', t, { equipe: 'X', objectif: 'non', programme: prog() }).err, 'invalide');
  aller(h('etat', t).equipes[0].id); assert.ok(h('retirer', t, { membre: kim }).moi, 'exclure dans n’importe quel groupe'); assert.equal(h('etat', k.jeton).err, 'compte');
  for (let i = 0; i < 6; i++) assert.ok(h('partir', t).ok); assert.equal(h('etat', t).err, 'compte'); assert.equal(h('voir', null, { invite: l }).err, 'inconnu');
});
ok('se déconnecter ferme ce téléphone, pas les autres ; la plus vieille question passe en tête', () => {
  const l = lien(autre), a = h('rejoindre', null, { seize: true, invite: l, nom: 'Ana' }), b = h('rejoindre', null, { seize: true, invite: lien(autre), nom: 'Bob' }), a2 = h('retrouver', null, { code: a.code });
  h('ecrire', a.jeton, { fil: a.etat.moi.id, texte: 'Première question' }); h('ecrire', b.jeton, { fil: b.etat.moi.id, texte: 'Deuxième question' });
  assert.deepEqual(h('etat', autre.jeton).aide.map(q => q.nom), ['Ana', 'Bob']); h('regler', autre.jeton, { fil: a.etat.moi.id, dernier: 999999 }); assert.deepEqual(h('etat', autre.jeton).aide.map(q => q.nom), ['Bob', 'Ana']);
  assert.equal(h('sortir', a.jeton).ok, true); assert.equal(h('etat', a.jeton).err, 'compte'); assert.equal(h('sortir', a.jeton).err, 'compte'); assert.equal(h('etat', a2.jeton).moi.nom, 'Ana');
});
ok('le ménage de nuit s’exécute', () => { sql(sql("select command from cron.job where jobname='hmg_menage'")); });

ok('évolution : une photo Avant, une photo Après, accord, groupes et effacement', () => {
  refuse('select * from hmg.evolutions');
  refuse('select * from hmg.envois_evolution');

  sql("insert into hmg.cles_coach values (hmg.empreinte('albums'),1,now()+interval '1 day')");

  const c = h('creer', null, {
    seize: true,
    cle: 'albums',
    nom: 'Luc',
    equipes: [groupe('A'), groupe('B')]
  });

  const entrer = nom => h('rejoindre', null, {
    seize: true,
    invite: lien(c),
    nom
  }).jeton;

  const t = entrer('Ali');
  const v = entrer('Lou');
  const m = h('etat', t).moi.id;
  const chef = c.jeton;

  const src = 'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAgGBgcGBQgHBwcJCQgKDBQNDAsLDBkSEw8UHRofHh0aHBwgJC4nICIsIxwcKDcpLDAxNDQ0Hyc5PTgyPC4zNDL/wAALCAABAAEBAREA/8QAFAABAAAAAAAAAAAAAAAAAAAAAv/EABQQAQAAAAAAAAAAAAAAAAAAAAD/2gAIAQEAAD8AL//Z';

  const ajouter = (a = {}, jeton = t) => h('evolution_ajouter', jeton, {
    src,
    place: 'apres',
    mois: '2022-10',
    atteste: true,
    ...a
  });

  const voir = j => h('evolution', j, { membre: m });
  const moi = () => h('mes_evolutions', t).photos;
  const attente = j => h('evolution_attente', j);
  const retirer = id => h('evolution_enlever', t, { id });

  const choix = (id, choix = 'accepter', j = chef) =>
    h('evolution_decider', j, { id, choix });

  // Un membre ne peut pas déposer de photo.
  assert.equal(ajouter().err, 'interdit');

  // Donner le badge par le parcours normal.
  h('candidater', t, {
    annees: 5,
    parcours: 'Je pratique en salle depuis cinq ans.'
  });

  h('decider', chef, {
    id: h('bureau', chef).candidatures[0].id,
    choix: 'accepter'
  });

  // Deux places seulement : Avant et Après.
  for (const place of [undefined, null, 'milieu', '', 1])
    assert.equal(ajouter({ place }).err, 'invalide');

  // Seul le booléen true est accepté.
  for (const atteste of [undefined, false, 'true', 1, null])
    assert.equal(ajouter({ atteste }).err, 'attestation');

  // Mois absent, impossible, mal écrit ou futur.
  for (const mois of [
    undefined,
    '0000-01',
    '2022-13',
    '2022-2',
    '9999-12'
  ]) assert.equal(ajouter({ mois }).err, 'date');

  // Phrase trop longue, mesure ou mauvais type.
  for (const phrase of ['a'.repeat(81), '80 kg', {}])
    assert.equal(ajouter({ phrase }).err, 'phrase');

  // Adresse publique, JPEG tronqué et faux JPEG.
  for (const x of [
    undefined,
    'https://x',
    src.slice(0, -4),
    src + '#',
    'data:image/jpeg;base64,AAAA'
  ]) assert.equal(ajouter({ src: x }).err, 'photo');

  // Construire la chaîne directement dans Postgres pour éviter
  // la limite de taille des arguments de la commande psql.
  assert.equal(sql(`
    select public.hmg(
      'evolution_ajouter',
      '${t}',
      jsonb_build_object(
        'atteste',true,
        'place','avant',
        'mois','2020-01',
        'src',${lit(src)} || repeat('A',180000)
      )
    )->>'err'
  `, 'anon'), 'photo');

  // Exactement 80 caractères.
  const phrase = 'a'.repeat(80);

  assert.equal(ajouter({ phrase }).moi.evolutions, 1);

  const { id } = moi()[0];

  // Une photo déposée reste privée.
  assert.equal(moi()[0].acceptee, false);
  assert.deepEqual(voir(t).photos, []);
  assert.deepEqual(voir(v).photos, []);
  assert.equal(voir(autre.jeton).err, 'inconnu');

  // Seul le responsable du bon groupe peut la vérifier.
  assert.equal(attente(t).err, 'interdit');
  assert.equal(attente(chef).src, src);
  assert.deepEqual(attente(autre.jeton), {});
  assert.equal(h('etat', chef).bureau.evolutions, 1);

  assert.equal(choix(id, 'accepter', t).err, 'interdit');
  assert.equal(choix(id, 'refuser', autre.jeton).err, 'inconnu');
  assert.equal(choix(id, 'x').err, 'invalide');

  // Un autre membre ne peut pas la retirer.
  assert.equal(h('evolution_enlever', v, { id }).err, 'inconnu');

  // L'acceptation est définitive pour cette demande.
  assert.equal(choix(id).bureau.evolutions, 0);
  assert.equal(choix(id, 'refuser').err, 'inconnu');

  // Une seule photo ne se montre pas : il faut les deux.
  assert.deepEqual(voir(v).photos, []);
  assert.equal(h('etat', v).evolutions[m], undefined);

  // La photo Avant est plus ancienne que la photo Après, dans les deux sens.
  assert.equal(ajouter({ place: 'avant', mois: '2022-10' }).err, 'ordre');
  assert.equal(ajouter({ place: 'avant', mois: '2023-01' }).err, 'ordre');
  assert.ok(ajouter({ place: 'avant', mois: '2020-02' }).moi);
  assert.equal(ajouter({ mois: '2020-02' }).err, 'ordre');
  assert.equal(attente(chef).place, 'avant');
  choix(attente(chef).id);

  assert.deepEqual(
    voir(v).photos.map(p => p.mois),
    ['2020-02', '2022-10']
  );

  assert.equal(voir(v).photos[1].phrase, phrase);
  assert.equal(voir(autre.jeton).err, 'inconnu');

  // Le changement d'équipe conserve les photos.
  assert.equal(h('changer', t, {
    equipe: c.etat.equipes[1].id
  }).moi.evolutions, 2);

  // L'ancien coéquipier appartient toujours au même groupe.
  assert.equal(voir(v).photos.length, 2);
  assert.equal(h('etat', v).evolutions[m], 2);

  // Le groupe d'un autre responsable ne reçoit aucun compteur.
  assert.equal(h('etat', autre.jeton).evolutions[m], undefined);

  // Une nouvelle photo Après attend : l'ancienne reste visible.
  const mois = () => voir(v).photos.map(p => p.mois);

  assert.equal(ajouter({ mois: '2024-05' }).moi.evolutions, 3);
  assert.deepEqual(mois(), ['2020-02', '2022-10']);

  // Un nouvel envoi remplace celui qui attend, il ne s'ajoute pas.
  assert.equal(ajouter({ mois: '2025-06' }).moi.evolutions, 3);
  assert.equal(h('etat', chef).bureau.evolutions, 1);

  // Refusée, elle est effacée et l'ancienne reste.
  const non = attente(chef).id;

  choix(non, 'refuser');

  assert.equal(sql(`
    select count(*) from hmg.evolutions where id='${non}'
  `), '0');
  assert.deepEqual(mois(), ['2020-02', '2022-10']);

  // Acceptée, elle prend la place de l'ancienne, qui est effacée.
  ajouter({ mois: '2025-06' });

  const { id: neuve } = attente(chef);

  assert.equal(choix(neuve).bureau.evolutions, 0);
  assert.deepEqual(mois(), ['2020-02', '2025-06']);
  assert.equal(sql(`
    select count(*) from hmg.evolutions where id='${id}'
  `), '0');
  assert.equal(moi().length, 2);

  // Les photos figurent uniquement dans l'export du propriétaire.
  assert.equal(h('donnees', t).evolutions.length, 2);
  assert.deepEqual(h('donnees', v).evolutions, []);

  // Aucune image dans l'état complet, quel que soit le rôle.
  for (const j of [chef,t,v])
    assert.ok(!JSON.stringify(h('etat', j)).includes(src));

  // Les photos d'avant les deux places restent à la personne, sans être montrées.
  sql(`
    insert into hmg.evolutions (membre, mois, src, atteste, acceptee)
    select '${m}', x, '${src}', true, true from unnest(array['2021-01','2023-03']) x
  `);

  assert.deepEqual(mois(), ['2020-02', '2025-06']);
  assert.equal(h('etat', v).evolutions[m], 2);
  assert.equal(moi().filter(p => !p.place).length, 2);
  assert.equal(retirer('autres').moi.evolutions, 2);
  assert.equal(retirer('autres').err, 'inconnu');

  // Le propriétaire retire une photo publiée : plus rien n'est montré.
  assert.ok(retirer(neuve).moi);
  assert.deepEqual(voir(v).photos, []);
  assert.equal(h('etat', v).evolutions[m], undefined);

  // Retirer une photo ne permet pas de contourner le plafond quotidien.
  // Huit envois le même jour passent, le vingt-et-unième non.
  for (let i = 0; i < 4; i++) assert.ok(ajouter().moi);

  sql(`insert into hmg.envois_evolution select '${m}' from generate_series(1, 11)`);
  assert.equal(ajouter().err, 'photos');

  const reste = attente(chef).id;

  // Le retrait du badge coupe immédiatement les lectures des autres.
  h('assistant_retirer', chef, { membre: m });

  assert.equal(voir(v).err, 'inconnu');
  assert.equal(voir(chef).err, 'inconnu');
  assert.deepEqual(attente(chef), {});
  assert.equal(choix(reste).err, 'inconnu');
  assert.equal(ajouter().err, 'interdit');

  // L'ancien assistant garde la maîtrise de ses photos.
  assert.equal(moi().length, 2);
  assert.equal(retirer(reste).moi.evolutions, 1);

  // La suppression du compte efface les photos et leurs compteurs.
  h('partir', t);

  for (const table of ['evolutions','envois_evolution'])
    assert.equal(sql(`
      select count(*) from hmg.${table} where membre='${m}'
    `), '0');
});
ok('le responsable a son profil assistant et son profil membre, et personne d’autre', () => {
  const equipes = [groupe('Perte de gras', 'gras'), groupe('Muscle', 'muscle')];
  sql("insert into hmg.cles_coach values (hmg.empreinte('modes'), 2, now() + interval '1 day')");
  const chef = h('creer', null, { seize: true, cle: 'modes', nom: 'Nora', equipes }), pote = h('rejoindre', null, { seize: true, invite: lien(chef), nom: 'Mentor' });
  for (const quoi of [null, '', 'coach', 'responsable']) assert.equal(h('mode', chef.jeton, { quoi }).err, 'invalide');
  for (const j of [pote.jeton, mino.jeton.replace(/^./, c => c === 'a' ? 'b' : 'a')]) assert.match(h('mode', j, { quoi: 'assistant' }).err, /interdit|compte/);
  const messages = () => +sql(`select count(*) from hmg.messages where equipe='${chef.etat.equipe.id}'`), avant = messages();
  const a = h('mode', chef.jeton, { quoi: 'assistant' }), v = h('mode', chef.jeton, { quoi: 'membre' });
  assert.deepEqual([a.etat.moi.nom, a.etat.moi.assistant, a.etat.moi.coach, a.etat.moi.essai], ['Mentor 2', true, false, 'assistant'], 'le prénom était pris');
  assert.deepEqual([v.etat.moi.nom, v.etat.moi.assistant, v.etat.moi.coach, v.etat.moi.essai], ['Invité', false, false, 'membre']);
  assert.equal(messages(), avant, 'le groupe n’est pas dérangé par une arrivée'); assert.equal(a.etat.nonlus.equipe, 0);
  assert.equal(chef.etat.moi.essai, null); assert.equal(a.code, undefined);
  // la fois d'après, les mêmes profils, même depuis un autre groupe ou après un changement de groupe
  h('changer', v.jeton, { equipe: chef.etat.equipes.find(e => e.id !== v.etat.equipe.id).id });
  assert.equal(h('mode', chef.jeton, { quoi: 'membre' }).etat.moi.id, v.etat.moi.id);
  h('assistant_retirer', chef.jeton, { membre: a.etat.moi.id });
  const encore = h('mode', chef.jeton, { quoi: 'assistant' }); assert.equal(encore.etat.moi.id, a.etat.moi.id); assert.equal(encore.etat.moi.assistant, true);
  assert.equal(h('mode', a.jeton, { quoi: 'membre' }).err, 'interdit', 'un profil d’essai n’ouvre pas les autres');
  // un profil supprimé revient à la demande
  h('partir', v.jeton); assert.notEqual(h('mode', chef.jeton, { quoi: 'membre' }).etat.moi.id, v.etat.moi.id);
});
const carnet = (titre = 'Muscle simple', plus = {}, exo = {}) => ({ titre, mot: 'Prends ton temps', ...plus, seances: [{ id: 'sk1', titre: 'Jambes et dos', exos: [{ k: 'squat', nom: 'Squat', series: 3, reps: 10, repos: 60, ...exo }, { k: 'tirage', nom: 'Tirage', series: 3, reps: 10, repos: 60 }] }] });
function salle(cle) {   // un responsable, deux groupes, un assistant
  sql(`insert into hmg.cles_coach values (hmg.empreinte('${cle}'), 2, now() + interval '1 day')`);
  const chef = h('creer', null, { seize: true, cle, nom: 'Nora', equipes: [groupe('Muscle', 'muscle'), groupe('Force', 'force')] }), [muscle, force] = chef.etat.equipes;
  const entre = (nom, e) => h('rejoindre', null, { seize: true, invite: lien(chef), equipe: e.id, nom }), assistant = (nom, e) => { const x = entre(nom, e); sql(`update hmg.membres set assistant = true where id = '${x.etat.moi.id}'`); return x; };
  return { t: chef.jeton, chef, muscle, force, entre, assistant };
}
ok('le carnet d’un assistant arrive tout seul chez le responsable, qui choisit de le proposer aux débutants', () => {
  const { t, muscle, force, entre, assistant } = salle('carnets'), karim = assistant('Karim', muscle), lea = entre('Léa', muscle), tom = entre('Tom', force), k = karim.etat.moi.id;
  const garde = (data, j = karim.jeton) => h('carnet', j, { data }), propose = (a, j = t) => h('carnet_proposer', j, { membre: k, ...a }), recus = () => h('carnets', t).carnets, etat = x => h('etat', x.jeton);
  assert.equal(h('carnet', karim.jeton).vide, true); assert.equal(etat(karim).carnet, null);
  const seance = carnet().seances[0], jours = n => ({ ...carnet(), seances: [...Array(n)].map((_, i) => ({ ...seance, id: 's' + i })) });
  for (const d of [null, {}, { ...carnet(), seances: [] }, jours(8), carnet('Vidéo', {}, { video: 'x.mp4' }), carnet('Voix', {}, { voix: 'x' })]) assert.equal(garde(d).err, 'programme');
  assert.equal(garde(jours(7)).carnet.n, 7, 'une séance par jour, pas plus'); h('carnet_effacer', karim.jeton); h('suivre', karim.jeton);
  // il l'écrit, il le suit, et le responsable l'a déjà
  const r = garde(carnet()); assert.equal(r.carnet.version, 1); assert.equal(r.carnet.suit, true); assert.equal(r.suivi.data.titre, 'Muscle simple'); assert.equal(etat(karim).programme.de.id, k);
  assert.equal(h('etat', t).bureau.carnets, 1); assert.deepEqual(recus().map(c => [c.nom, c.objectif, c.neuf, c.propose, c.version]), [['Karim', 'muscle', true, false, 1]]); assert.equal(h('etat', t).bureau.carnets, 0, 'lu, il ne compte plus');
  assert.equal(garde(carnet()).carnet.version, 1, 'rien n’a changé : pas de nouvelle version');
  garde(carnet('Muscle, deux')); assert.equal(h('etat', t).bureau.carnets, 1, 'une mise à jour se voit'); assert.equal(etat(karim).programme.data.titre, 'Muscle, deux');
  // tant qu'il n'est pas proposé, personne d'autre ne le voit
  assert.deepEqual(etat(lea).programmes, []); assert.equal(h('programme_assistant', lea.jeton, { membre: k }).err, 'inconnu'); assert.equal(h('suivre', lea.jeton, { membre: k }).err, 'inconnu');
  for (const x of [karim, lea]) { assert.equal(h('carnets', x.jeton).err, 'interdit'); assert.equal(propose({ version: 2 }, x.jeton).err, 'interdit'); }
  assert.equal(propose({ version: 2 }, autre.jeton).err, 'inconnu', 'le responsable d’un autre groupe n’y peut rien'); assert.deepEqual(h('carnets', autre.jeton).carnets, []);
  sql(`update hmg.membres set photo = 'data:image/webp;base64,AA', photo_v = 1 where id = '${k}'`); assert.equal(h('photos', tom.jeton)[k], undefined, 'pas avant d’être proposé');
  assert.equal(propose({ version: 1 }).err, 'change', 'on ne propose que la version qu’on a lue'); assert.equal(propose({ version: 2 }).err, undefined);
  // proposé : tout le monde le voit, et le chat de chaque groupe le dit une fois
  const vu = etat(lea).programmes[0]; assert.deepEqual([vu.nom, vu.titre, vu.n, vu.suivis, vu.exos], ['Karim', 'Muscle, deux', 1, 0, ['squat', 'tirage']]); assert.deepEqual(etat(karim).programmes, [], 'le sien n’est pas dans sa liste');
  const lui = etat(tom).programmes[0]; assert.deepEqual([lui.nom, lui.objectif], ['Karim', 'muscle'], 'un autre objectif le voit aussi'); assert.equal(h('suivre', tom.jeton, { membre: k }).programme.de.nom, 'Karim'); assert.equal(h('programme_assistant', tom.jeton, { membre: k }).nom, 'Karim'); assert.equal(h('suivre', tom.jeton).programme.de, undefined);
  assert.equal(h('suivre', autre.jeton, { membre: k }).err, 'inconnu'); assert.equal(h('programme_assistant', autre.jeton, { membre: k }).err, 'inconnu', 'jamais ceux d’un autre responsable');
  assert.equal(h('photos', tom.jeton)[k].p, 1, 'la photo d’un mentor proposé se voit dans tous les groupes'); assert.equal(h('photos', autre.jeton)[k], undefined);
  const annonces = e => sql(`select string_agg(texte, '|') from hmg.messages where equipe = '${e.id}' and titre = 'programme'`); assert.equal(annonces(muscle), 'Karim : Muscle, deux'); assert.equal(annonces(force), 'Karim : Muscle, deux');
  assert.equal(h('programme_assistant', lea.jeton, { membre: k }).data.seances[0].id, 'sk1'); assert.equal(etat(lea).programme.data.seances.length, 2, 'rien ne change sans son geste');
  const suit = h('suivre', lea.jeton, { membre: k }); assert.equal(suit.programme.de.nom, 'Karim'); assert.equal(suit.programme.data.titre, 'Muscle, deux'); assert.equal(suit.prochain, null); assert.equal(etat(karim).carnet.suivis, 1); assert.equal(h('suivre', t, { membre: k }).err, 'inconnu', 'le responsable ne suit que son propre carnet');
  // il change encore : les débutants gardent la version lue par le responsable, jusqu'à ce qu'il propose la nouvelle
  garde(carnet('Muscle, trois')); assert.equal(etat(lea).programme.data.titre, 'Muscle, deux'); assert.equal(recus()[0].pareil, false); propose({ version: 3 }); assert.equal(etat(lea).programme.data.titre, 'Muscle, trois'); assert.equal(annonces(muscle), 'Karim : Muscle, deux'); assert.equal(recus()[0].pareil, true);
  // revenir au groupe, changer d'objectif, perdre le badge, ne plus être proposé
  assert.equal(h('suivre', lea.jeton).programme.de, undefined); h('suivre', lea.jeton, { membre: k }); assert.equal(h('changer', lea.jeton, { equipe: force.id }).programme.de, undefined); h('changer', lea.jeton, { equipe: muscle.id }); assert.equal(etat(lea).programme.de, undefined);
  h('suivre', lea.jeton, { membre: k }); h('assistant_retirer', t, { membre: k }); assert.equal(etat(lea).programme.de, undefined); assert.deepEqual(etat(lea).programmes, []); assert.equal(etat(karim).programme.de, undefined, 'sans badge, son carnet a besoin d’un avis comme les autres');
  sql(`update hmg.membres set assistant = true where id = '${k}'`); assert.equal(etat(lea).programme.de.nom, 'Karim');
  assert.equal(propose({ retirer: true }).err, undefined); assert.equal(etat(lea).programme.de, undefined); assert.equal(h('carnet', karim.jeton).data.titre, 'Muscle, trois', 'l’assistant garde son carnet'); assert.equal(etat(karim).programme.de.id, k);
  propose({ version: 3 }); h('suivre', lea.jeton, { membre: k }); assert.equal(h('donnees', karim.jeton).carnet.propose.titre, 'Muscle, trois'); assert.equal(h('donnees', lea.jeton).programme_suivi, 'Karim');
  assert.equal(h('carnet_effacer', karim.jeton).carnet, null); assert.equal(etat(lea).programme.de, undefined); assert.equal(sql(`select count(*) from hmg.membres where suit = '${k}'`), '0');
  garde(carnet('')); propose({ version: 1 }); assert.equal(etat(lea).programmes[0].titre, '', 'le nom est facultatif'); h('suivre', lea.jeton, { membre: k }); h('partir', karim.jeton); assert.equal(etat(lea).programme.de, undefined); assert.equal(sql(`select count(*) from hmg.carnets where membre = '${k}'`), '0');
});
ok('le responsable a son carnet à lui, le même dans tous ses groupes, et le programme du groupe ne bouge pas', () => {
  const { t, muscle, force, entre, assistant } = salle('perso'), karim = assistant('Karim', muscle), lea = entre('Léa', muscle), e = () => h('etat', t), passer = x => h('passer', t, { equipe: x.id });
  passer(muscle); const groupe = e().programme.data, id = e().moi.id; assert.equal(e().perso, null); assert.equal(e().carnet, null); assert.equal(h('carnet', t).vide, true);
  const quatre = { ...carnet('À moi'), seances: ['sa', 'sb', 'sc', 'sd'].map(i => ({ ...carnet().seances[0], id: i, titre: 'Séance ' + i })) }, r = h('carnet', t, { data: quatre });
  assert.deepEqual([r.carnet.n, r.carnet.suit, r.carnet.version, r.suivi.de.id], [4, true, 1, id]);
  // ses séances sont à part : le groupe, les membres et les mentors ne voient rien
  assert.deepEqual([e().perso.data.titre, e().perso.de.id, e().perso.de.par], ['À moi', id, null]); assert.deepEqual(e().programme.data, groupe); assert.equal(e().programme.de, undefined);
  for (const x of [karim, lea]) { const s = JSON.stringify(h('etat', x.jeton)); assert.equal(/À moi|Séance sa/.test(s), false); assert.equal('perso' in JSON.parse(s) && JSON.parse(s).perso, null); assert.equal(h('programme_assistant', x.jeton, { membre: id }).err, 'inconnu'); assert.equal(h('suivre', x.jeton, { membre: id }).err, 'inconnu'); assert.ok(h('carnet_lire', x.jeton, { membre: id }).err); }
  assert.deepEqual(h('carnets', t).carnets, []); assert.equal(e().bureau.carnets, 0);
  // une séance faite dans un groupe compte aussi quand il en ouvre un autre
  h('seance', t, { jour: e().jour, seance: 'sa', titre: 'Séance sa', data: [{ k: 'squat', nom: 'Squat', s: 3, r: 10, kg: 60 }], ressenti: 2 });
  const f = passer(force); assert.notEqual(f.moi.id, id); assert.deepEqual([f.perso.data.titre, f.perso.de.id, f.carnet.n, f.carnet.suit], ['À moi', f.moi.id, 4, true]); assert.deepEqual(f.faites.map(x => [x.m, x.s]), [[f.moi.id, 'sa']]);
  assert.equal(h('carnet', t).data.seances.length, 4); assert.equal(h('carnet', t, { data: { ...quatre, titre: 'À moi, deux' } }).carnet.version, 2); assert.equal(sql(`select count(*) from hmg.carnets k join hmg.membres z on z.id = k.membre where z.coach and k.data->>'titre' like 'À moi%'`), '1', 'un seul carnet');
  assert.equal(h('donnees', t).carnet.seances.titre, 'À moi, deux'); assert.ok(h('donnees', t).programme_suivi);
  // revenir au programme du groupe, puis au sien
  const g = h('suivre', t); assert.equal(g.perso, null); assert.equal(g.carnet.suit, false); assert.deepEqual(g.faites, []); assert.equal(h('suivre', t, { membre: id }).err, 'inconnu', 'pas depuis l’autre groupe'); assert.equal(h('suivre', t, { membre: f.moi.id }).perso.data.titre, 'À moi, deux');
  // il supprime le groupe où son carnet est né : le carnet le suit
  passer(muscle); h('partir', t); const reste = e(); assert.equal(reste.equipe.id, force.id); assert.deepEqual([reste.perso.data.titre, reste.carnet.suit], ['À moi, deux', true]);
  const fini = h('carnet_effacer', t); assert.equal(fini.carnet, null); assert.equal(fini.perso, null); assert.equal(h('carnet', t).vide, true);
});
ok('un débutant construit sa séance, choisit un assistant, et la suit une fois validée', () => {
  const { t, chef, muscle, force, entre, assistant } = salle('avis'), karim = assistant('Karim', force), sami = assistant('Sami', muscle), lea = entre('Léa', muscle), tom = entre('Tom', muscle), id = x => x.etat.moi.id, etat = x => h('etat', x.jeton);
  const demande = (a, mot, j = lea.jeton) => h('carnet_demander', j, { a, mot }), repond = (a, j = karim.jeton) => h('carnet_repondre', j, { membre: id(lea), ...a });
  // à qui demander : tous les assistants, quel que soit leur groupe, puis le responsable
  assert.deepEqual(h('assistants', lea.jeton).assistants.map(x => [x.nom, x.coach, x.objectif]).sort(), [['Karim', false, 'force'], ['Nora', true, null], ['Sami', false, 'muscle']]);
  assert.equal(demande(id(karim)).err, 'programme', 'il faut d’abord une séance');
  assert.equal(h('carnet', lea.jeton, { data: carnet('') }).carnet.suit, false); assert.equal(h('suivre', lea.jeton, { membre: id(lea) }).err, 'inconnu', 'pas avant d’être validée'); assert.equal(etat(lea).programme.de, undefined);
  assert.equal(h('etat', t).bureau.carnets, 0, 'le carnet d’un membre reste à lui'); assert.deepEqual(h('carnets', t).carnets, []); assert.equal(h('carnet_lire', karim.jeton, { membre: id(lea) }).err, 'inconnu');
  assert.equal(demande(id(tom)).err, 'inconnu', 'un membre ne valide rien'); assert.equal(demande(id(autre)).err, 'inconnu'); assert.equal(h('carnet_demander', karim.jeton, { a: id(sami) }).err, 'interdit');
  const d = demande(id(karim), ''); assert.deepEqual([d.carnet.etat, d.carnet.pour.nom, d.carnet.valide], ['attente', 'Karim', false]);
  // l'assistant choisi la voit en attente ; les autres lisent la demande sans qu'elle les attende
  const ligne = x => h('etat', x).aide.find(q => q.m === id(lea)); assert.deepEqual([ligne(karim.jeton).attend, ligne(karim.jeton).relire], [true, true]); assert.deepEqual([ligne(sami.jeton).attend, ligne(sami.jeton).relire], [false, false]); assert.equal(ligne(t).pour, 'Karim'); assert.equal(ligne(t).attend, true);
  assert.equal(h('fil', sami.jeton, { fil: id(lea) }).messages[0].x, 'Karim, tu peux regarder ma séance ?'); assert.equal(h('fil', tom.jeton).messages.some(m => m.t === 'carnet'), false, 'le groupe n’en voit rien');
  const lu = h('carnet_lire', karim.jeton, { membre: id(lea) }); assert.deepEqual([lu.nom, lu.moi, lu.version, lu.objectif], ['Léa', true, 1, 'muscle']); assert.equal(h('carnet_lire', sami.jeton, { membre: id(lea) }).moi, false); assert.equal(h('carnet_lire', tom.jeton, { membre: id(lea) }).err, 'interdit');
  assert.equal(repond({ choix: 'valider', version: 1 }, sami.jeton).err, 'change', 'seul l’assistant choisi répond'); assert.equal(repond({ choix: 'valider', version: 1 }, tom.jeton).err, 'change'); assert.equal(repond({ choix: 'non', version: 1 }).err, 'invalide'); assert.equal(repond({ choix: 'conseil', version: 1 }).err, 'vide');
  // un conseil : elle corrige et redemande
  repond({ choix: 'conseil', version: 1, mot: 'Ajoute du gainage' }); assert.equal(etat(lea).carnet.etat, 'conseil'); assert.deepEqual([etat(lea).carnet.avis, etat(lea).reponse.x, etat(lea).reponse.carnet], ['Ajoute du gainage', 'Ajoute du gainage', true]); assert.equal(ligne(karim.jeton).attend, false); assert.equal(repond({ choix: 'valider', version: 1 }).err, 'change');
  h('carnet', lea.jeton, { data: carnet('', { mot: 'v2' }) }); demande(id(karim), 'C’est mieux ?'); assert.equal(repond({ choix: 'valider', version: 1 }).err, 'change', 'on ne valide que la version qu’on a lue');
  const e = repond({ choix: 'valider', version: 2 }); assert.equal(e.moi.nom, 'Karim');
  const v = etat(lea); assert.deepEqual([v.carnet.etat, v.carnet.par, v.carnet.suit, v.carnet.change], ['valide', 'Karim', true, false]); assert.equal(v.programme.de.par, 'Karim'); assert.equal(v.programme.data.mot, 'v2'); assert.equal(v.prochain, null); assert.equal(h('assistants', tom.jeton).assistants.find(x => x.nom === 'Karim').avis, 1);
  // elle la change après coup : la version validée reste en place, la nouvelle a besoin d'un avis
  h('carnet', lea.jeton, { data: carnet('', { mot: 'v3' }) }); assert.equal(etat(lea).programme.data.mot, 'v2'); assert.equal(etat(lea).carnet.change, true);
  assert.equal(h('suivre', lea.jeton).programme.de, undefined); assert.equal(h('suivre', lea.jeton, { membre: id(lea) }).programme.de.id, id(lea)); assert.equal(h('suivre', tom.jeton, { membre: id(lea) }).err, 'inconnu', 'personne d’autre ne la suit');
  demande(id(karim)); assert.equal(h('carnet_annuler', lea.jeton).carnet.etat, 'valide'); assert.equal(ligne(karim.jeton).attend, false);
  // l'assistant la corrige pour elle
  demande(id(sami)); assert.equal(repond({ choix: 'modifier', version: 3, data: {} }, sami.jeton).err, 'programme'); repond({ choix: 'modifier', version: 3, data: carnet('Pour Léa', { mot: 'v4' }) }, sami.jeton);
  assert.deepEqual([etat(lea).programme.data.mot, etat(lea).carnet.par, etat(lea).carnet.change], ['v4', 'Sami', false]); assert.equal(h('carnet', lea.jeton).data.titre, 'Pour Léa');
  // le responsable peut répondre à la place d'un assistant, et un assistant qui s'en va libère la demande
  demande(id(karim)); assert.equal(repond({ choix: 'valider', version: 4 }, t).moi.coach, true); demande(id(karim)); h('assistant_retirer', t, { membre: id(karim) }); assert.deepEqual([etat(lea).carnet.etat, etat(lea).carnet.pour], ['attente', null]);
  // les règles de sécurité lisent aussi les demandes et les réponses
  const alertes = () => h('bureau', t).alertes.map(x => x.motif), avant = alertes().length; h('carnet', tom.jeton, { data: carnet('', {}, { conseil: 'Écris-moi sur Snap' }) }); demande(id(sami), 'Tu peux regarder ?', tom.jeton); assert.equal(alertes().length, avant + 1);
  for (let i = 0; i < 9; i++) demande(id(sami)); assert.equal(demande(id(sami)).err, 'plafond');
  assert.equal(h('donnees', lea.jeton).carnet.valide.titre, 'Pour Léa'); h('partir', lea.jeton); assert.equal(sql(`select count(*) from hmg.carnets where membre = '${id(lea)}'`), '0');
});
ok('les anciens groupes par partie du corps deviennent des groupes par objectif, sans perdre personne', () => {
  const fichier = require('node:fs').readFileSync(require('node:path').join(__dirname, '../hmg.sql'), 'utf8'), bout = fichier.slice(fichier.indexOf('alter table hmg.equipes drop constraint if exists equipes_objectif_check'), fichier.indexOf("check (objectif in ('muscle', 'gras', 'force'));") + "check (objectif in ('muscle', 'gras', 'force'));".length);
  const avant = sql('select count(*) from hmg.membres');
  sql("alter table hmg.equipes drop constraint equipes_objectif_check; insert into hmg.equipes (nom, objectif) values ('vieux bas', 'bas'), ('vieux haut', 'haut'), ('vieux tout', 'tout')");
  for (let i = 0; i < 2; i++) sql(bout); assert.equal(sql("select string_agg(objectif, ',' order by nom) from hmg.equipes where nom like 'vieux%'"), 'gras,muscle,force'); assert.equal(sql('select count(*) from hmg.membres'), avant);
  sql("delete from hmg.equipes where nom like 'vieux%'");
});
ok('six chiffres rouvrent le compte du responsable, seulement sur un téléphone déjà connu', () => {
  sql("insert into hmg.cles_coach values (hmg.empreinte('court'), 2, now() + interval '1 day')");
  const chef = h('creer', null, { seize: true, cle: 'court', nom: 'Nora', equipes: [groupe('Perte de gras', 'gras'), groupe('Muscle', 'muscle')] }), pote = h('rejoindre', null, { seize: true, invite: lien(chef), nom: 'Léo' });
  const tel = 'a1'.repeat(32), autreTel = 'b2'.repeat(32), code = '730518', ouvre = (appareil, c) => h('court_ouvrir', null, { appareil, code: c });
  assert.equal(h('court', pote.jeton, { appareil: tel, code }).err, 'interdit'); assert.equal(h('court', null, { appareil: tel, code }).err, 'compte');
  for (const a of [{}, { appareil: tel }, { appareil: tel, code: '12345' }, { appareil: tel, code: '1234567' }, { appareil: tel, code: '12a456' }, { appareil: 'court', code }]) assert.equal(h('court', chef.jeton, a).err, 'invalide');
  for (const c of ['000000', '123456', '654321']) assert.equal(h('court', chef.jeton, { appareil: tel, code: c }).err, 'simple');
  assert.equal(h('court', chef.jeton, { appareil: tel, code }).ok, true);
  assert.equal(sql(`select count(*) from hmg.codes_courts where code = hmg.empreinte('${code}') or appareil = hmg.empreinte('${code}')`), '0', 'les six chiffres seuls ne se retrouvent pas dans la base');
  const r = ouvre(tel, code); assert.equal(r.etat.moi.id, chef.etat.moi.id); assert.notEqual(r.jeton, chef.jeton); assert.equal(h('etat', r.jeton).moi.coach, true);
  for (const a of [[autreTel, code], [null, code], ['', code]]) assert.equal(ouvre(...a).err, 'inconnu', 'ailleurs, les six chiffres n’ouvrent rien');
  assert.equal(h('retrouver', null, { code }).err, 'inconnu');
  // cinq erreurs, puis plus rien, même avec le bon code
  assert.deepEqual([1, 2].map(() => ouvre(tel, '111222').reste), [4, 3]); assert.ok(ouvre(tel, code).jeton, 'le bon code remet le compteur à zéro');
  assert.deepEqual([1, 2, 3, 4, 5].map(() => ouvre(tel, '111222').err), ['faux', 'faux', 'faux', 'faux', 'bloque']); assert.equal(ouvre(tel, code).err, 'bloque');
  assert.equal(h('etat', chef.jeton).moi.coach, true, 'le compte déjà ouvert le reste');
  assert.equal(h('court', chef.jeton, { appareil: tel, code: '481516' }).ok, true); assert.equal(ouvre(tel, code).err, 'faux'); assert.ok(ouvre(tel, '481516').jeton);
  // il survit au groupe effacé, et disparaît quand on le retire ou quand le code de secours change
  h('partir', chef.jeton); assert.equal(ouvre(tel, '481516').etat.equipe.nom, 'Muscle');
  const j = ouvre(tel, '481516').jeton; h('court', j, { appareil: tel, code: null }); assert.equal(ouvre(tel, '481516').err, 'inconnu');
  h('court', j, { appareil: tel, code }); h('code', j); assert.equal(ouvre(tel, code).err, 'inconnu', 'un nouveau code de secours ferme les codes courts');
});
ok('de Safari à l’écran d’accueil : le laissez-passer ouvre le même compte, sept jours, et meurt avec Safari', () => {
  sql("insert into hmg.cles_coach values (hmg.empreinte('passage'), 1, now() + interval '1 day')");
  const chef = h('creer', null, { seize: true, cle: 'passage', nom: 'Nora', equipes: [groupe('Muscle', 'muscle')] }), lea = h('rejoindre', null, { seize: true, invite: lien(chef), nom: 'Léa' });
  assert.equal(h('icone').err, 'compte'); for (const passe of [undefined, null, '', 'x']) assert.equal(h('icone_ouvrir', null, { passe }).err, 'inconnu');
  const p = h('icone', lea.jeton); assert.match(p.passe, /^[a-f0-9]{64}$/); assert.match(p.cle, /^[a-f0-9]{64}$/); assert.notEqual(p.passe, p.cle);
  assert.equal(sql(`select count(*) from hmg.appareils where passe_cle = '${p.passe}' or encode(passe, 'escape') like '%${p.passe}%'`), '0', 'la base ne garde que son empreinte');
  const i = h('icone_ouvrir', null, { passe: p.passe }); assert.equal(i.etat.moi.id, lea.etat.moi.id); assert.equal(i.cle, p.cle); assert.notEqual(i.jeton, lea.jeton);
  assert.equal(h('icone_ouvrir', null, { passe: p.cle }).err, 'inconnu'); assert.equal(h('icone_ouvrir', null, { passe: lea.jeton }).err, 'inconnu');
  // prolongé, c'est le même ; un autre téléphone n'y touche pas
  sql("update hmg.appareils set passe_le = now() - interval '8 days' where passe is not null"); assert.equal(h('icone_ouvrir', null, { passe: p.passe }).err, 'inconnu', 'sept jours');
  assert.notEqual(h('icone', chef.jeton, { passe: p.passe }).passe, undefined); assert.equal(h('icone_ouvrir', null, { passe: p.passe }).err, 'inconnu');
  assert.deepEqual(h('icone', lea.jeton, { passe: p.passe }), { ok: true }); assert.ok(h('icone_ouvrir', null, { passe: p.passe }).jeton);
  const neuf = h('icone', lea.jeton); assert.equal(h('icone_ouvrir', null, { passe: p.passe }).err, 'inconnu', 'un neuf remplace l’ancien'); assert.ok(h('icone_ouvrir', null, { passe: neuf.passe }).jeton);
  // se déconnecter de Safari ferme le laissez-passer, pas l'appli déjà ouverte
  h('sortir', lea.jeton); assert.equal(h('icone_ouvrir', null, { passe: neuf.passe }).err, 'inconnu'); assert.equal(h('etat', i.jeton).moi.nom, 'Léa');
});
ok('les notifications : un téléphone dit oui, la base range ce qu’il y a à dire, et la nuit reste calme', () => {
  const av = (op, a = {}, mot = sql("select valeur from hmg.reglages where cle = 'avis_mot'")) => JSON.parse(sql(`select public.hmg_avis(${lit(op)}, ${lit(mot)}, ${lit(JSON.stringify(a))}::jsonb)`));
  refuse("select public.hmg_avis('prendre', 'x')"); refuse("select hmg.avertir(gen_random_uuid(), 'essai', null)"); refuse('select hmg.envoyer_avis()'); refuse('select * from hmg.avis');
  assert.equal(av('prendre', {}, 'faux').err, 'interdit'); assert.equal(av('prendre').cles, null);
  assert.equal(av('cles', { publique: 'A'.repeat(87), privee: '{}' }).publique, 'A'.repeat(87)); assert.equal(av('cles', { publique: 'B'.repeat(87), privee: '{}' }).publique, 'A'.repeat(87), 'les clés ne changent plus');
  sql("insert into hmg.cles_coach values (hmg.empreinte('prevenir'), 1, now() + interval '1 day')");
  const chef = h('creer', null, { seize: true, cle: 'prevenir', nom: 'Chef', equipes: [groupe('Un', 'muscle'), groupe('Deux', 'force')] }), entre = nom => h('rejoindre', null, { seize: true, invite: lien(chef), equipe: chef.etat.equipe.id, nom });
  const aide = entre('Aide'), autreAide = entre('Aide2'), eleve = entre('Élève'), id = x => x.etat.moi.id; sql(`update hmg.membres set assistant = true where id in ('${id(aide)}', '${id(autreAide)}')`);
  assert.equal(chef.etat.avis, 'A'.repeat(87));
  const tel = (n, plus = {}) => ({ avis: { endpoint: 'https://fcm.googleapis.com/fcm/send/' + n, p256dh: 'P'.repeat(87), auth: 'a'.repeat(22), ...plus } });
  for (const x of [{ endpoint: 'https://ailleurs.fr/x' }, { endpoint: 'https://fcm.googleapis.com.ailleurs.fr/x' }, { endpoint: 'http://fcm.googleapis.com/x' }, { p256dh: 'x' }, { auth: null }]) assert.equal(h('avis', aide.jeton, tel('1', x)).err, 'invalide');
  const attend = () => sql(`select string_agg(m.nom || ' ' || v.genre || coalesce(' ' || v.de, ''), ', ' order by v.id) from hmg.avis v join hmg.membres m on m.id = v.membre where v.envoye is null and m.id in ('${[chef, aide, autreAide, eleve].map(id).join("','")}')`);
  const demande = texte => h('ecrire', eleve.jeton, { fil: id(eleve), texte });
  demande('Quel poids ?'); assert.equal(attend(), '', 'personne n’a dit oui');
  h('avis', aide.jeton, tel('aide')); h('avis', chef.jeton, tel('chef')); h('avis', eleve.jeton, tel('eleve'));
  const neuf = h('retrouver', null, { code: aide.code }); h('avis', neuf.jeton, tel('aide')); assert.equal(sql(`select count(*) from hmg.appareils where avis is not null and membre = '${id(aide)}'`), '1', 'le même téléphone ne compte qu’une fois');
  demande('Et combien de séries ?'); demande('Allô ?'); assert.deepEqual(attend().split(', ').sort(), ['Aide question Élève', 'Chef question Élève'], 'une seule fois chacun, et pas l’assistant qui n’a rien demandé');
  h('ecrire', aide.jeton, { fil: id(eleve), texte: 'Trois.' }); assert.match(attend(), /Élève reponse Aide$/);
  h('ecrire', eleve.jeton, { texte: 'Bonjour le groupe' }); assert.equal(attend().split(', ').length, 3, 'le chat du groupe ne prévient personne');
  sql('update hmg.avis set quand = now(), cree = now()'); const l = av('prendre').avis.filter(a => a.de); assert.deepEqual(l.map(a => a.genre).sort(), ['question', 'question', 'reponse']); assert.equal(l[0].tels.length, 1);
  assert.equal(av('prendre').avis.length, 0, 'pas deux fois en même temps'); av('rendre', { partis: l.map(a => a.id), morts: [l.find(a => a.genre === 'reponse').tels[0].t] }); assert.equal(attend(), '');
  h('ecrire', aide.jeton, { fil: id(eleve), texte: 'Ça va ?' }); assert.equal(attend(), '', 'son téléphone n’en veut plus');
  // la nuit, une question attend 7 h 30 ; une alerte grave n'attend pas
  for (const [avant, apres] of [['2026-12-27 22:59+01', '2026-12-27 22:59+01'], ['2026-12-27 23:00+01', '2026-12-28 07:30+01'], ['2026-12-28 02:00+01', '2026-12-28 07:30+01'], ['2026-12-28 07:30+01', '2026-12-28 07:30+01'], ['2027-07-01 23:30+02', '2027-07-02 07:30+02']])
    assert.equal(sql(`select hmg.au_calme('${avant}') = '${apres}'::timestamptz`), 't', avant);
  sql(`delete from hmg.avis; select hmg.avertir('${id(aide)}', 'question', 'X', true)`); assert.equal(sql('select bool_and(quand = hmg.au_calme(cree)) from hmg.avis'), 't');
  sql('delete from hmg.avis'); demande('je veux mourir'); assert.equal(sql(`select count(*) from hmg.signalements where membre = '${id(eleve)}' and gravite = 3`), '1'); assert.equal(sql("select count(*) from hmg.avis where genre = 'alerte' and quand <= now()"), '1');
  // une question de la nuit déjà réglée au matin ne réveille personne
  sql("delete from hmg.avis where genre <> 'question'; update hmg.avis set cree = now() - interval '8 hours', quand = now() - interval '1 second'"); h('ecrire', autreAide.jeton, { fil: id(eleve), texte: 'Je suis là.' });
  assert.equal(av('prendre').avis.filter(a => a.genre === 'question').length, 0);
  h('avis', chef.jeton, { avis: null }); assert.equal(sql(`select count(*) from hmg.appareils where avis is not null and membre = '${id(chef)}'`), '0');
  assert.equal(h('donnees', aide.jeton).notifications, 1);
  sql("insert into hmg.reglages values ('avis_adresse', 'https://exemple.test/avis')"); const avant = +sql('select count(*) from net.appels'); const reveils = () => sql('select count(*) from net.appels') - avant;
  sql('delete from hmg.avis; select hmg.envoyer_avis()'); assert.equal(reveils(), 0, 'rien à envoyer, la fonction dort'); h('avis', neuf.jeton, { ...tel('aide'), essai: true }); assert.equal(reveils(), 1); sql("delete from hmg.reglages where cle = 'avis_adresse'");
});
ok('un nouveau membre : le responsable est prévenu une fois par personne, et une panne n’empêche jamais d’entrer', () => {
  sql("delete from hmg.avis; insert into hmg.cles_coach values (hmg.empreinte('arrivee'), 2, now() + interval '1 day')");
  const chef = h('creer', null, { seize: true, cle: 'arrivee', nom: 'Chef', equipes: [groupe('Un', 'muscle'), groupe('Deux', 'force')] }), [un, deux] = chef.etat.equipes.map(e => e.id);
  const autre = h('creer', null, { seize: true, cle: 'arrivee', nom: 'Autre', equipes: [groupe('Trois')] }), entre = (nom, equipe = un, par = chef.jeton) => h('rejoindre', null, { seize: true, invite: h('inviter', par).lien, equipe, nom });
  const tel = n => ({ avis: { endpoint: 'https://fcm.googleapis.com/fcm/send/' + n, p256dh: 'P'.repeat(87), auth: 'a'.repeat(22) } }), liste = () => sql("select coalesce(string_agg(m.nom || ' ' || v.de || ' ' || v.nombre, ', ' order by v.id), '') from hmg.avis v join hmg.membres m on m.id = v.membre where v.genre = 'arrivee'");
  const sara = entre('Sara'); assert.equal(liste(), '', 'notifications éteintes');
  h('avis', chef.jeton, tel('arr1')); h('avis', autre.jeton, tel('arr2')); h('avis', sara.jeton, tel('arr3'));
  // invitée par une membre, dans un autre groupe que celui ouvert sur le téléphone : le responsable seul le sait, et pas celui d'un autre espace
  const lea = entre('Léa', deux, sara.jeton); assert.ok(lea.jeton); assert.equal(liste(), 'Chef Léa 1'); assert.equal(sql("select bool_and(quand = hmg.au_calme(cree)) from hmg.avis where genre = 'arrivee'"), 't');
  h('changer', lea.jeton, { equipe: un }); h('mode', chef.jeton, { mode: 'membre' }); assert.equal(liste(), 'Chef Léa 1', 'ni un changement de groupe, ni un profil d’essai');
  entre('Tom'); entre('Zoé'); assert.equal(liste(), 'Chef Zoé 3', 'ensemble tant que rien n’est parti');
  sql("update hmg.avis set quand = now()"); const mot = sql("select valeur from hmg.reglages where cle = 'avis_mot'"), pris = JSON.parse(sql(`select public.hmg_avis('prendre', ${lit(mot)})`)).avis; assert.deepEqual(pris.map(a => [a.genre, a.de, a.nombre, a.tels.length]), [['arrivee', 'Zoé', 3, 1]]);
  entre('Max'); entre('Ana'); assert.equal(liste(), 'Chef Zoé 3, Chef Ana 2', 'personne n’est oublié'); assert.equal(sql("select quand >= pris_avant + interval '5 minutes' from (select quand, (select max(pris) from hmg.avis) pris_avant from hmg.avis where pris is null and genre = 'arrivee') x"), 't');
  // la notification casse : la personne entre quand même
  sql("alter table hmg.avis add constraint casse check (genre <> 'arrivee') not valid"); sql("delete from hmg.avis"); const bob = entre('Bob'); assert.ok(bob.jeton); assert.equal(bob.etat.moi.nom, 'Bob'); assert.equal(liste(), ''); sql('alter table hmg.avis drop constraint casse');
  refuse('select hmg.arrivee_avis()');
});
ok('le responsable voit tous ses membres et leur date d’entrée, et lui seul', () => {
  sql("insert into hmg.cles_coach values (hmg.empreinte('registre'), 2, now() + interval '1 day')");
  const chef = h('creer', null, { seize: true, cle: 'registre', nom: 'Chef', equipes: [groupe('Un', 'muscle'), groupe('Deux', 'force')] }), ailleurs = h('creer', null, { seize: true, cle: 'registre', nom: 'Autre', equipes: [groupe('Trois')] });
  assert.deepEqual(h('membres', chef.jeton), { membres: [], essais: 0 }); assert.equal(h('etat', chef.jeton).bureau.membres, 0);
  const [un, deux] = chef.etat.equipes.map(e => e.id), entre = (nom, lien, equipe) => h('rejoindre', null, { seize: true, invite: lien, equipe, nom });
  const lea = entre('Léa', lien(chef), un), sami = entre('Sami', lien(lea), deux); h('mode', chef.jeton, { quoi: 'membre' }); entre('Loin', lien(ailleurs), ailleurs.etat.equipe.id);
  sql(`update hmg.membres set arrive = '2026-10-02 08:30+02' where id = '${lea.etat.moi.id}'`); h('seance', lea.jeton, { jour, seance: 's1', titre: 'Jambes', data: [{ k: 'squat', kg: 8, s: 3 }], ressenti: 2, mot: '' });
  const r = h('membres', chef.jeton); assert.equal(r.essais, 1);
  assert.deepEqual(r.membres.map(m => [m.nom, m.equipe, m.n, m.j, m.par, m.a]), [['Sami', deux, 0, null, 'Léa', false], ['Léa', un, 1, jour, '', false]], 'les deux groupes, le plus récent d’abord, sans lui ni son profil d’essai');
  assert.equal(new Date(r.membres[1].q).toISOString(), '2026-10-02T06:30:00.000Z'); assert.ok(Date.now() - new Date(r.membres[0].vu) < 6e4);
  const b = h('etat', chef.jeton).bureau; assert.deepEqual([b.membres, b.nouveaux], [2, 1]); assert.equal(h('bureau', chef.jeton).sante.membres, 2);
  sql(`update hmg.membres set assistant = true where id = '${sami.etat.moi.id}'`); for (const x of [lea, sami]) assert.equal(h('membres', x.jeton).err, 'interdit'); assert.equal(h('membres').err, 'compte');
  assert.deepEqual(h('membres', ailleurs.jeton).membres.map(m => m.nom), ['Loin']);
  sql(`delete from hmg.membres where id = '${lea.etat.moi.id}'`); assert.deepEqual(h('membres', chef.jeton).membres.map(m => m.par), [null], 'la personne qui l’a invité est partie');
});
ok('en silence, on ne parle plus au groupe, mais on s’entraîne et on demande de l’aide', () => {
  sql("insert into hmg.cles_coach values (hmg.empreinte('silence'), 2, now() + interval '1 day')");
  const chef = h('creer', null, { seize: true, cle: 'silence', nom: 'Chef', equipes: [groupe('Un', 'muscle')] }), ailleurs = h('creer', null, { seize: true, cle: 'silence', nom: 'Autre', equipes: [groupe('Deux')] });
  const entre = nom => h('rejoindre', null, { seize: true, invite: lien(chef), nom }), lea = entre('Léa'), sami = entre('Sami'), id = x => x.etat.moi.id, taire = (heures, qui = lea, par = chef) => h('silence', par.jeton, { membre: id(qui), heures });
  assert.equal(lea.etat.moi.silence, null); const mot = h('ecrire', sami.jeton, { texte: 'Salut' }).id;
  for (const x of [2, -1, null, '1 day', 1e9]) assert.equal(taire(x).err, 'invalide', String(x));
  assert.equal(taire(1, lea, sami).err, 'interdit'); assert.equal(taire(1, lea, ailleurs).err, 'inconnu', 'chacun ses membres'); assert.equal(taire(1, chef).err, 'inconnu', 'pas lui-même');
  const fin = new Date(taire(24).silence) - Date.now(); assert.ok(Math.abs(fin - 864e5) < 6e4, String(fin));
  assert.ok(h('etat', lea.jeton).moi.silence); assert.ok(!JSON.stringify(h('etat', sami.jeton)).includes('"silence": "') && !h('etat', sami.jeton).membres.some(m => 'silence' in m || 's' in m), 'les autres ne le voient pas');
  assert.ok(h('membres', chef.jeton).membres.find(m => m.nom === 'Léa').s); assert.equal(h('membres', chef.jeton).membres.find(m => m.nom === 'Sami').s, null);
  assert.equal(h('ecrire', lea.jeton, { texte: 'Coucou' }).err, 'silence'); assert.equal(h('bravo', lea.jeton, { id: mot }).err, 'silence'); assert.equal(h('profil', lea.jeton, { nom: 'Pirate' }).err, 'silence');
  assert.ok(h('ecrire', lea.jeton, { fil: id(lea), texte: 'J’ai mal au dos, je fais quoi ?' }).id, 'sa question d’aide passe');
  const r = h('seance', lea.jeton, { jour, seance: 's1', titre: 'Jambes', data: [{ k: 'squat', kg: 8, s: 3 }], ressenti: 2, mot: 'Un mot caché' }); assert.ok(!r.err); assert.equal(sql(`select texte from hmg.messages where auteur = '${id(lea)}' and genre = 'seance'`), '', 'la séance compte, sans le mot');
  // un assistant en silence ne répond plus aux autres
  sql(`update hmg.membres set assistant = true where id = '${id(sami)}'`); assert.ok(h('ecrire', sami.jeton, { fil: id(lea), texte: 'Repose-toi.' }).id); taire(168, sami); assert.equal(h('ecrire', sami.jeton, { fil: id(lea), texte: 'Encore' }).err, 'silence'); assert.equal(h('carnet_repondre', sami.jeton, { m: id(lea), choix: 'valider' }).err, 'silence');
  assert.equal(taire(0).silence, null); assert.ok(h('ecrire', lea.jeton, { texte: 'Coucou' }).id, 'la parole est rendue');
  // le temps passe : tout remarche, et rien ne reste noté
  sql(`update hmg.membres set silence = now() - interval '1 second', vu = now() - interval '1 hour' where id = '${id(sami)}'`); assert.ok(h('ecrire', sami.jeton, { texte: 'Me revoilà' }).id); assert.equal(sql(`select silence is null from hmg.membres where id = '${id(sami)}'`), 't');
  assert.ok('silence' in h('donnees', lea.jeton)); assert.ok(h('retirer', chef.jeton, { membre: id(lea) }).moi); assert.equal(h('etat', lea.jeton).err, 'compte');
});
ok('les badges des mentors : une personne compte une fois, et rien ne se gonfle tout seul', () => {
  sql("insert into hmg.cles_coach values (hmg.empreinte('badges'), 2, now() + interval '1 day')");
  const chef = h('creer', null, { seize: true, cle: 'badges', nom: 'Chef', equipes: [groupe('Un', 'muscle'), groupe('Deux', 'gras')] }), ailleurs = h('creer', null, { seize: true, cle: 'badges', nom: 'Autre', equipes: [groupe('Loin')] });
  const [un, deux] = chef.etat.equipes.map(e => e.id), entre = (nom, equipe = un) => h('rejoindre', null, { seize: true, invite: lien(chef), equipe, nom }), id = x => x.etat.moi.id;
  const accepte = x => { h('candidater', x.jeton, { annees: '6', parcours: 'Je m’entraîne trois fois par semaine.' }); const k = h('bureau', chef.jeton).candidatures.find(c => c.m === id(x)); h('decider', chef.jeton, { id: k.id, choix: 'accepter' }); return x; };
  const lea = entre('Léa'), tom = entre('Tom', deux); assert.equal(h('etat', lea.jeton).fondateurs, 19, 'le numéro 1 est à HMG');
  const karim = accepte(entre('Karim')), sami = accepte(entre('Sami', deux)), voit = (x, qui) => h('etat', x.jeton).membres.find(m => m.id === id(qui));
  assert.deepEqual([voit(lea, karim).fo, voit(tom, sami).fo, h('etat', lea.jeton).fondateurs], [2, 3, 17], 'les numéros suivent l’ordre des acceptations, tous groupes confondus'); assert.equal(voit(lea, karim).nb, 0); assert.ok(!('nb' in voit(lea, lea)));
  const demande = (x, texte = 'Je règle comment ?') => h('ecrire', x.jeton, { fil: id(x), texte }).id, repond = (m, x) => h('ecrire', m.jeton, { fil: id(x), texte: 'Comme ça.' }).id, aidee = (x, m, oui = true) => h('aidee', x.jeton, { id: m, oui });
  const q = demande(lea), r1 = repond(karim, lea), r2 = repond(karim, lea), r3 = repond(sami, lea);
  assert.equal(aidee(lea, r1).badges.nb, 1); assert.equal(aidee(lea, r2).badges.nb, 1, 'une personne compte une seule fois'); assert.equal(aidee(lea, r3).badges.nb, 1, 'un mentor d’un autre groupe aussi');
  const f = h('fil', lea.jeton, { fil: id(lea) }); assert.deepEqual(f.aidees, { [id(karim)]: r1, [id(sami)]: r3 }); assert.equal(f.gens[id(karim)].nb, 1); assert.equal(f.gens[id(karim)].fo, 2);
  assert.equal(h('fil', karim.jeton, { fil: id(lea) }).aidees, null, 'le mentor ne voit pas qui a touché'); assert.ok(!JSON.stringify(h('etat', karim.jeton)).includes('aidees'));
  for (const [x, m] of [[lea, q], [karim, r1], [tom, r1], [sami, r1], [chef, r1], [ailleurs, r1]]) assert.ok(['interdit', 'inconnu'].includes(aidee(x, m).err), 'ni soi-même, ni pour quelqu’un d’autre'); assert.equal(aidee(lea, 'x').err, 'invalide');
  const mot = h('ecrire', karim.jeton, { texte: 'Salut' }).id; assert.equal(aidee(lea, mot).err, 'interdit', 'pas dans le groupe'); demande(karim); assert.equal(aidee(karim, repond(karim, karim)).err, 'interdit', 'pas à sa propre question');
  assert.equal(aidee(lea, r3, false).badges.nb, 0, 'on peut l’enlever'); assert.equal(aidee(lea, r3).badges.nb, 1);
  // les profils d'essai du responsable : ils marchent entre eux, sans rien ajouter à un vrai mentor ni prendre un numéro
  const essai = { jeton: h('mode', chef.jeton, { quoi: 'membre' }).jeton }, faux = { jeton: h('mode', chef.jeton, { quoi: 'assistant' }).jeton }; for (const x of [essai, faux]) x.etat = h('etat', x.jeton);
  demande(essai); assert.equal(aidee(essai, repond(karim, essai)).badges.nb, 1, 'le vrai mentor ne gagne rien'); assert.equal(aidee(essai, repond(faux, essai)).badges.nb, 1); assert.ok(!('fo' in h('evolution', lea.jeton, { membre: id(faux) }).badges)); assert.equal(h('etat', lea.jeton).fondateurs, 17);
  // le merci du responsable, et lui seul
  const merci = (x, mot, par = chef) => h('merci', par.jeton, { membre: id(x), mot }); for (const x of [karim, lea]) assert.equal(merci(karim, 'Bravo', x).err, 'interdit'); assert.equal(merci(karim, 'Bravo', ailleurs).err, 'inconnu'); assert.equal(merci(lea, 'Bravo').err, 'inconnu', 'seulement un mentor');
  assert.deepEqual(merci(karim, 'Toujours <b>là</b>  ').badges.me, { x: 'Toujours <b>là</b>', de: 'Chef' }); assert.equal(merci(karim, 'é'.repeat(300)).badges.me.x.length, 120); assert.equal(voit(lea, karim).me.de, 'Chef'); assert.ok(h('evolution', tom.jeton, { membre: id(karim) }).badges.me, 'la fiche se lit depuis un autre groupe'); assert.ok(!('me' in merci(karim, ' ').badges));
  assert.equal(h('membres', chef.jeton).membres.find(m => m.nom === 'Karim').fo, 2); const d = h('donnees', lea.jeton); assert.deepEqual(d.mentors_remercies.map(m => m.mentor).sort(), ['Karim', 'Sami']); assert.equal(h('donnees', karim.jeton).badges.nb, 1);
  // qui part reste compté sans son nom ; un mentor retiré puis repris garde son numéro ; un numéro n'est jamais redonné
  h('retirer', chef.jeton, { membre: id(lea) }); assert.equal(voit(chef, karim).nb, 1); assert.equal(sql(`select count(*) from hmg.aidees where mentor = '${id(karim)}' and membre is null`), '1');
  h('assistant_retirer', chef.jeton, { membre: id(karim) }); assert.ok(!('nb' in voit(chef, karim))); accepte(karim); assert.equal(voit(chef, karim).fo, 2);
  h('retirer', chef.jeton, { membre: id(sami) }); assert.equal(h('etat', tom.jeton).fondateurs, 17); accepte(tom); assert.equal(h('etat', tom.jeton).membres.find(m => m.id === id(tom)).fo, 4);
  sql(`update hmg.fondateurs set numero = 20 where membre = '${id(tom)}'`); const tard = accepte(entre('Tard')); assert.ok(!('fo' in voit(chef, tard)), 'après le vingtième, plus de numéro'); assert.equal(h('etat', tard.jeton).fondateurs, 0);
});
ok('le responsable montre aussi son avant et son après, dans tous ses groupes', () => {
  sql("insert into hmg.cles_coach values (hmg.empreinte('photos'), 2, now() + interval '1 day')");
  const chef = h('creer', null, { seize: true, cle: 'photos', nom: 'Chef', equipes: [groupe('Un', 'muscle'), groupe('Deux', 'gras')] }), ailleurs = h('creer', null, { seize: true, cle: 'photos', nom: 'Autre', equipes: [groupe('Loin')] }), t = chef.jeton;
  const [un, deux] = chef.etat.equipes.map(e => e.id), entre = (nom, equipe) => h('rejoindre', null, { seize: true, invite: lien(chef), equipe, nom }), lea = entre('Léa', un), tom = entre('Tom', deux);
  const image = 'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAgGBgcGBQgHBwcJCQgKDBQNDAsLDBkSEw8UHRofHh0aHBwgJC4nICIsIxwcKDcpLDAxNDQ0Hyc5PTgyPC4zNDL/wAALCAABAAEBAREA/8QAFAABAAAAAAAAAAAAAAAAAAAAAv/EABQQAQAAAAAAAAAAAAAAAAAAAAD/2gAIAQEAAD8AL//Z';
  const poser = (place, mois, plus = {}) => h('evolution_ajouter', t, { src: image, place, mois, atteste: true, ...plus }), chez = x => { const e = h('etat', x.jeton), id = e.membres.find(m => m.coach).id; return { n: e.evolutions[id], fiche: h('evolution', x.jeton, { membre: id }) }; };
  assert.equal(poser('avant', '2020-01', { atteste: false }).err, 'attestation'); assert.equal(poser('avant', '2020-01', { phrase: '80 kg' }).err, 'phrase'); assert.equal(poser('avant', '2020-01', { src: 'x' }).err, 'photo'); assert.equal(poser('milieu', '2020-01').err, 'invalide');
  assert.equal(poser('avant', '2020-01', { phrase: 'Mes débuts' }).moi.evolutions, 1); assert.equal(chez(lea).n, undefined, 'une seule photo ne se montre pas'); assert.deepEqual(chez(lea).fiche.photos, []);
  assert.equal(poser('apres', '2019-12').err, 'ordre'); const e = poser('apres', '2024-01'); assert.equal(e.moi.evolutions, 2); assert.equal(e.bureau.evolutions, 0, 'rien à accepter : ce sont les siennes');
  for (const x of [lea, tom, chef]) { const c = chez(x); assert.equal(c.n, 2, 'vues de chaque groupe'); assert.deepEqual(c.fiche.photos.map(p => p.mois), ['2020-01', '2024-01']); assert.equal(c.fiche.nom, 'Chef'); assert.equal(c.fiche.coach, true); assert.equal(Object.keys(h('etat', x.jeton).evolutions).length, 1, 'une seule fois'); }
  assert.equal(h('evolution', ailleurs.jeton, { membre: chef.etat.moi.id }).err, 'inconnu');
  // il ouvre un autre groupe : ce sont toujours les mêmes photos, et une nouvelle prend la place de l'ancienne
  h('passer', t, { equipe: deux }); assert.equal(h('etat', t).moi.evolutions, 2); assert.equal(h('mes_evolutions', t).photos.length, 2); assert.equal(h('donnees', t).evolutions.length, 2);
  assert.equal(poser('apres', '2025-06').moi.evolutions, 2); for (const x of [lea, tom]) assert.deepEqual(chez(x).fiche.photos.map(p => p.mois), ['2020-01', '2025-06']);
  // supprimer un groupe ne supprime pas ses photos, les enlever si
  assert.ok(h('partir', t).ok); assert.equal(h('etat', t).equipe.id, un); assert.equal(h('mes_evolutions', t).photos.length, 2); assert.equal(chez(lea).n, 2);
  assert.ok(h('evolution_enlever', t, { id: h('mes_evolutions', t).photos[0].id }).moi); assert.equal(chez(lea).n, undefined); assert.deepEqual(chez(lea).fiche.photos, []); assert.equal(h('etat', lea.jeton).fondateurs, 19);
  // sur un seul téléphone, une photo remplacée pendant que le responsable la regarde n'est pas acceptée à la place de l'autre
  h('candidater', lea.jeton, { annees: 5, parcours: 'Je pratique en salle depuis cinq ans.' }); h('decider', t, { id: h('bureau', t).candidatures[0].id, choix: 'accepter' });
  const envoie = mois => h('evolution_ajouter', lea.jeton, { src: image, place: 'avant', mois, atteste: true }); envoie('2021-01'); const vue = h('evolution_attente', t).id; envoie('2021-02'); assert.equal(h('evolution_decider', t, { id: vue, choix: 'accepter' }).err, 'inconnu'); assert.equal(h('evolution_attente', t).mois, '2021-02');
});
ok('les mesures : à soi seul, après un oui, et effacées pour de vrai', () => {
  sql("insert into hmg.cles_coach values (hmg.empreinte('mesures'), 1, now() + interval '1 day')");
  const chef = h('creer', null, { seize: true, cle: 'mesures', nom: 'Chef', equipes: [groupe('Un', 'muscle'), groupe('Deux', 'gras')] }), t = chef.jeton, [un, deux] = chef.etat.equipes.map(e => e.id), entre = nom => h('rejoindre', null, { seize: true, invite: lien(chef), equipe: un, nom }), lea = entre('Léa'), tom = entre('Tom');
  const auj = sql('select hmg.aujourdhui()'), note = (x, quoi, valeur, plus = {}) => h('mesure', x.jeton, { quoi, valeur, jour: auj, ...plus });
  assert.deepEqual(h('progres', lea.jeton), { seances: [], mesures: {} }); assert.equal(note(lea, 'poids', 61.5).err, 'accord', 'rien sans son oui'); assert.deepEqual(h('progres', lea.jeton).mesures, {});
  assert.deepEqual(note(lea, 'poids', 61.55, { accord: true }).mesures, { accord: auj, poids: { [auj]: 61.6 } }); assert.equal(note(lea, 'poids', 61, { jour: '2026-01-10' }).mesures.poids['2026-01-10'], 61, 'une ancienne mesure, sans redemander');
  assert.equal(note(lea, 'poids', 60.9).mesures.poids[auj], 60.9, 'la même journée se corrige'); assert.equal(note(lea, 'taille', 70).mesures.taille[auj], 70);
  for (const [q, v, x] of [['epaules', 112, 221], ['avantbras', 25, 61], ['mollet', 37.5, 81], ['cou', 33, 71], ['entrejambe', 78.5, 131]]) { assert.equal(note(lea, q, v).mesures[q][auj], v, 'le corps en 3D : ' + q); assert.equal(note(lea, q, x).err, 'mesure', q); }
  for (const [q, v, plus, err] of [['poids', 12, {}, 'mesure'], ['poids', '61', {}, 'mesure'], ['poids', undefined, {}, 'mesure'], ['bras', 200, {}, 'mesure'], ['fesses', 90, {}, 'invalide'], ['poids', 61, { jour: '2099-01-01' }, 'date'], ['poids', 61, { jour: '2026-02-31' }, 'date'], ['poids', 61, { jour: null }, 'date']]) assert.equal(note(lea, q, v, plus).err, err, q + ' ' + v);
  // personne d'autre ne les reçoit, et le responsable non plus
  for (const x of [tom, chef]) for (const [op, a] of [['etat'], ['membres'], ['bureau'], ['progres'], ['donnees'], ['membre', { membre: lea.etat.moi.id }]]) assert.ok(!JSON.stringify(h(op, x.jeton, a || {})).includes('60.9'), op); assert.ok(!JSON.stringify(h('etat', lea.jeton)).includes('60.9')); assert.equal(h('donnees', lea.jeton).mesures.poids[auj], 60.9);
  assert.deepEqual(Object.keys(note(lea, 'poids', null).mesures.poids), ['2026-01-10']); assert.ok(!sql(`select mesures from hmg.membres where id = '${lea.etat.moi.id}'`).includes('60.9')); assert.deepEqual(h('mesures_effacer', lea.jeton).mesures, {}); assert.equal(note(lea, 'poids', 61).err, 'accord', 'tout effacer retire aussi le oui');
  // le responsable garde les siennes quand il ouvre un autre groupe
  note(chef, 'poids', 80, { accord: true }); h('passer', t, { equipe: deux }); assert.equal(h('progres', t).mesures.poids[auj], 80); note(chef, 'bras', 38); h('partir', t); assert.deepEqual(h('progres', t).mesures, { accord: auj, poids: { [auj]: 80 }, bras: { [auj]: 38 } });
  assert.equal(h('mesure', 'x'.repeat(40), { quoi: 'poids', valeur: 60, jour: auj }).err, h('etat', 'x'.repeat(40)).err);
});
ok('le responsable retrouve ses séances de tous ses groupes, et personne d’autre', () => {
  sql("insert into hmg.cles_coach values (hmg.empreinte('perfs'), 1, now() + interval '1 day')");
  const chef = h('creer', null, { seize: true, cle: 'perfs', nom: 'Chef', equipes: [groupe('Un', 'muscle'), groupe('Deux', 'force')] }), t = chef.jeton, [un, deux] = chef.etat.equipes.map(e => e.id), lea = h('rejoindre', null, { seize: true, invite: lien(chef), equipe: un, nom: 'Léa' });
  const fait = (x, kg) => h('seance', x.jeton, { jour, seance: 'm1', titre: 'Jambes', data: [{ k: 'squat', kg, s: 3 }], ressenti: 2 });
  h('passer', t, { equipe: un }); fait(chef, 60); fait(lea, 20); h('passer', t, { equipe: deux }); assert.equal(h('etat', t).charges.squat, 60, 'la dernière charge suit'); assert.equal(fait(chef, 65).charges.squat, 65);
  const l = h('progres', t).seances; assert.deepEqual(l.map(s => [s.g, s.data[0].kg]), [['Un', 60], [undefined, 65]]); h('passer', t, { equipe: un }); assert.deepEqual(h('progres', t).seances.map(s => s.g), [undefined, 'Deux']);
  assert.deepEqual(h('progres', lea.jeton).seances.map(s => [s.g, s.data[0].kg]), [[undefined, 20]]); assert.equal(h('etat', lea.jeton).charges.squat, 20);
  h('oublier', t, { semaine: l[0].semaine, seance: 'm1' }); assert.deepEqual(h('progres', t).seances.map(s => s.g), ['Deux'], 'supprimer ne touche que le groupe ouvert');
});
ok('une invitation fait entrer une seule personne', () => {
  sql("insert into hmg.cles_coach values (hmg.empreinte('liens'), 1, now() + interval '1 day')");
  const c = h('creer', null, { seize: true, cle: 'liens', nom: 'Chef', equipes: [groupe('Un', 'muscle'), groupe('Deux', 'force')] }), un = lien(c), deux = lien(c), cle = 'a'.repeat(64);
  const entre = (invite, nom, plus = {}) => h('rejoindre', null, { seize: true, invite, nom, ...plus }), voir = (invite, plus = {}) => h('voir', null, { invite, ...plus });
  assert.match(un, /^[0-9A-Z]{10}$/); assert.notEqual(un, deux);
  // l'ouvrir, même plusieurs fois, ou rater son prénom ne l'use pas
  voir(un); voir(un); assert.equal(entre(un, ' ').err, 'nom'); assert.equal(entre(un, 'Chef').err, 'pris'); assert.equal(voir(un).parrain, 'Chef');
  const lea = entre(un, 'Léa', { cle }); assert.equal(lea.etat.moi.nom, 'Léa');
  assert.equal(voir(un).err, 'servie'); assert.equal(entre(un, 'Sami').err, 'servie'); assert.equal(entre(un, 'Sami', { cle: 'b'.repeat(64) }).err, 'servie'); assert.equal(entre(un, 'Sami', { cle: null }).err, 'servie');
  assert.equal(voir(deux).parrain, 'Chef', 'les autres liens envoyés marchent toujours');
  // la réponse s'est perdue : le même téléphone retrouve son compte, sans en créer un deuxième
  assert.equal(voir(un, { cle }).parrain, 'Chef'); const encore = entre(un, 'Léa', { cle }); assert.equal(encore.etat.moi.id, lea.etat.moi.id); assert.equal(h('etat', lea.jeton).moi.nom, 'Léa');
  assert.equal(h('retrouver', null, { code: encore.code }).etat.moi.id, lea.etat.moi.id); assert.equal(+sql(`select count(*) from hmg.membres where nom = 'Léa' and equipe = '${lea.etat.equipe.id}'`), 1);
  sql(`update hmg.invitations set prise = now() - interval '2 days' where code = '${un}'`); assert.equal(entre(un, 'Léa', { cle }).err, 'servie', 'pas plus d’un jour');
  // sans clé, rien à reprendre
  const sami = entre(deux, 'Sami'); assert.equal(entre(deux, 'Sami').err, 'servie'); assert.equal(voir(deux, {}).err, 'servie');
  // une personne exclue ne revient pas avec son lien, et ceux qu'elle avait envoyés s'arrêtent
  const deSami = lien(sami); h('retirer', c.jeton, { membre: sami.etat.moi.id }); assert.equal(voir(deux).err, 'servie'); assert.equal(voir(deSami).err, 'inconnu');
  // annuler ce qui n'a pas servi
  const trois = lien(c), l = lien(lea); assert.ok(!h('lien_neuf', c.jeton).err); assert.equal(voir(trois).err, 'inconnu'); assert.equal(voir(l).parrain, 'Léa', 'seulement les siens');
  assert.equal(h('inviter', null).err, 'compte'); for (let i = 0; i < 59; i++) lien(lea); assert.equal(h('inviter', lea.jeton).err, 'plafond');
  assert.equal(sql("select string_agg(grantee, ',') from information_schema.role_table_grants where table_schema = 'hmg' and table_name = 'invitations' and grantee in ('anon', 'authenticated', 'PUBLIC')"), '');
});
ok('le lien public : beaucoup de monde par la même adresse, quand le responsable l’ouvre', () => {
  sql("insert into hmg.cles_coach values (hmg.empreinte('public'), 1, now() + interval '1 day')");
  const c = h('creer', null, { seize: true, cle: 'public', nom: 'Chef', equipes: [groupe('Un', 'muscle'), groupe('Deux', 'force')] }), deux = c.etat.equipes.find(e => e.nom === 'Deux').id;
  const entre = (nom, plus = {}) => h('rejoindre', null, { seize: true, invite: 'rejoindre', nom, ...plus }), voir = (plus = {}) => h('voir', null, { invite: 'rejoindre', ...plus }), regle = (quoi, x = c) => h('inviter', x.jeton, { public: quoi });
  // fermé au départ, et lire ne l'ouvre pas
  assert.equal(voir().err, 'ferme'); assert.equal(entre('Tôt').err, 'ferme'); assert.deepEqual(regle('lire'), { ouvert: false, entres: 0 }); assert.equal(voir().err, 'ferme');
  assert.deepEqual(regle('ouvrir'), { ouvert: true, entres: 0 }); assert.equal(voir().parrain, 'Chef'); assert.equal(voir().equipes.length, 2);
  // plusieurs personnes, dans le groupe de leur choix, avec les mêmes règles que les autres
  const cle = 'c'.repeat(64), ana = entre('Ana', { cle, equipe: deux }), bob = entre('Bob'), eve = entre('Ève', { cle: 'd'.repeat(64) });
  assert.equal(ana.etat.equipe.id, deux); assert.equal(bob.etat.moi.nom, 'Bob'); assert.equal(eve.etat.moi.nom, 'Ève'); assert.deepEqual(regle('lire'), { ouvert: true, entres: 3 }); assert.equal(h('etat', c.jeton).moi.invites, 3);
  assert.equal(entre('Bob').err, 'pris'); assert.equal(entre(' ').err, 'nom'); assert.equal(h('rejoindre', null, { invite: 'rejoindre', nom: 'Max' }).err, 'age'); assert.equal(entre('Max', { equipe: '00000000-0000-0000-0000-000000000000' }).err, 'inconnu');
  // la réponse s'est perdue : le même téléphone retrouve son compte, même si on a fermé entre-temps
  assert.deepEqual(regle('fermer'), { ouvert: false, entres: 3 }); assert.equal(entre('Ana', { cle, equipe: deux }).etat.moi.id, ana.etat.moi.id); assert.equal(voir({ cle }).parrain, 'Chef');
  assert.equal(entre('Ana', { cle: 'e'.repeat(64) }).err, 'ferme'); assert.equal(voir().err, 'ferme'); assert.equal(h('etat', bob.jeton).moi.nom, 'Bob', 'ceux qui sont entrés restent');
  // une personne exclue ne revient pas toute seule avec sa clé quand c'est fermé, et les liens de chacun ne changent pas
  h('retirer', c.jeton, { membre: eve.etat.moi.id }); assert.equal(entre('Ève', { cle: 'd'.repeat(64) }).err, 'ferme'); assert.equal(regle('lire').entres, 2);
  const seul = lien(bob); assert.ok(!h('rejoindre', null, { seize: true, invite: seul, nom: 'Zoé' }).err); assert.equal(h('voir', null, { invite: seul }).err, 'servie');
  // annuler ses liens ne ferme pas le lien public ; le responsable seul le règle, et seulement le sien
  regle('ouvrir'); h('lien_neuf', c.jeton); assert.equal(voir().parrain, 'Chef'); assert.equal(regle('fermer', bob).err, 'interdit'); assert.equal(regle('ouvrir', ana).err, 'interdit'); assert.equal(h('inviter', null, { public: 'ouvrir' }).err, 'compte'); assert.equal(voir().parrain, 'Chef');
  regle('fermer');
});
ok('choisir son mentor : lui et le responsable lisent la question, les autres mentors n’en voient rien', () => {
  sql("insert into hmg.cles_coach values (hmg.empreinte('choisir'), 1, now() + interval '1 day'); delete from hmg.avis");
  const chef = h('creer', null, { seize: true, cle: 'choisir', nom: 'Chef', equipes: [groupe('Un', 'muscle'), groupe('Deux', 'force')] }), autreGroupe = chef.etat.equipes.find(e => e.id !== chef.etat.equipe.id).id;
  const entre = (nom, equipe = chef.etat.equipe.id) => h('rejoindre', null, { seize: true, invite: lien(chef), equipe, nom }), id = x => x.etat.moi.id;
  const nour = entre('Nour'), sana = entre('Sana', autreGroupe), marc = entre('Marc'), lou = entre('Lou'); sql(`update hmg.membres set assistant = true where id in ('${id(sana)}', '${id(marc)}')`);
  const fil = (x, de = nour) => h('fil', x.jeton, { fil: id(de) }), textes = x => fil(x).messages.map(m => m.x), liste = x => h('etat', x.jeton).aide.find(q => q.m === id(nour));
  const demande = (texte, plus = {}) => h('ecrire', nour.jeton, { fil: id(nour), texte, ...plus }), repond = (x, texte) => h('ecrire', x.jeton, { fil: id(nour), texte });
  [chef, sana, marc].forEach((x, i) => assert.ok(!h('avis', x.jeton, { avis: { endpoint: 'https://fcm.googleapis.com/fcm/send/choisir' + i, p256dh: 'P'.repeat(87), auth: 'a'.repeat(22) } }).err));
  const attend = () => { const l = sql(`select string_agg(m.nom || ' ' || v.genre, ', ' order by m.nom) from hmg.avis v join hmg.membres m on m.id = v.membre where v.genre = 'question' and m.id in ('${[chef, sana, marc].map(id).join("','")}')`); sql("delete from hmg.avis"); return l; };
  // sans choix, rien ne change
  const un = demande('Question pour tous').id; for (const x of [chef, sana, marc]) assert.deepEqual([textes(x), liste(x).attend, liste(x).pour], [['Question pour tous'], true, null]); assert.equal(attend(), 'Chef question, Marc question, Sana question');
  // qui peut être choisi : un mentor ou le responsable de l'appli, pas un membre, pas soi, pas quelqu'un d'ailleurs
  for (const pour of [id(lou), id(nour), ines.etat.moi.id, 'x', "'"]) assert.equal(demande('x', { pour }).err, 'mentor'); assert.equal(h('ecrire', marc.jeton, { fil: id(nour), texte: 'x', pour: id(sana) }).err, 'invalide', 'le choix est à la personne qui demande');
  assert.equal(h('ecrire', nour.jeton, { texte: 'x', pour: id(sana) }).err, 'invalide', 'jamais dans le chat du groupe'); assert.equal(fil(nour).messages.length, 1);
  // une question pour Sana, d'un autre groupe
  const deux = demande('Une question pour Sana', { pour: id(sana), image: 'data:image/jpeg;base64,BBBB' }).id; assert.ok(deux); assert.equal(attend(), 'Sana question');
  assert.deepEqual([textes(sana).length, textes(chef).length, textes(marc)], [2, 2, ['Question pour tous']]); assert.ok(!JSON.stringify([h('etat', marc.jeton), fil(marc)]).includes('pour Sana'));
  assert.deepEqual([liste(sana).texte, liste(sana).moi, liste(sana).pour, liste(chef).pour, liste(chef).moi, liste(marc).texte, liste(marc).attend], ['Une question pour Sana', true, 'Sana', 'Sana', false, 'Question pour tous', true]);
  assert.deepEqual([fil(nour).messages.at(-1).p, fil(nour).choisis], [id(sana), { [id(sana)]: 'Sana' }]); assert.deepEqual(fil(marc).choisis, {});
  for (const op of ['image', 'bravo', 'signaler']) assert.equal(h(op, marc.jeton, { id: deux }).err, 'inconnu', op); assert.equal(h('image', sana.jeton, { id: deux }).src, 'data:image/jpeg;base64,BBBB'); assert.ok(h('image', chef.jeton, { id: deux }).src); assert.ok(!h('bravo', marc.jeton, { id: un }).err);
  // sa réponse et celle du responsable restent entre eux, avec leur prénom
  repond(sana, 'Réponse de Sana'); repond(chef, 'Le responsable ajoute'); assert.deepEqual([textes(nour).length, textes(sana).length, textes(chef).length, textes(marc).length], [4, 4, 4, 1]); assert.deepEqual(Object.values(fil(marc).gens).map(g => g.nom), ['Nour']);
  assert.equal(liste(sana).attend, false); assert.equal(liste(marc).attend, false, 'Sana a vu toute la discussion : la première question n’attend plus'); assert.ok(!h('aidee', nour.jeton, { id: fil(nour).messages[2].id }).err);
  // un autre mentor répond à ce qu'il voit, tout le monde le lit
  repond(marc, 'Moi je dis ça'); assert.equal(textes(sana).at(-1), 'Moi je dis ça'); assert.equal(fil(nour).messages.at(-1).p, undefined);
  // la question suivante sans choix repart à tous
  sql('delete from hmg.avis'); demande('Encore pour tous'); assert.equal(textes(marc).at(-1), 'Encore pour tous'); assert.equal(attend(), 'Chef question, Marc question, Sana question');
  // le responsable choisi : ses lignes sont prévenues, les mentors non
  demande('Pour le chef', { pour: id(chef) }); assert.ok(!textes(sana).includes('Pour le chef')); assert.equal(textes(chef).at(-1), 'Pour le chef'); assert.match(attend(), /^Chef question$/);
  // Sana ne répond pas : la question s'ouvre à tous, et seulement elle
  repond(chef, 'Réponse du chef'); demande('Sana, tu es là ?', { pour: id(sana) }); sql('delete from hmg.avis'); assert.ok(!textes(marc).includes('Sana, tu es là ?'));
  assert.equal(h('aide_ouvrir', marc.jeton).ok, true); assert.ok(!textes(marc).includes('Sana, tu es là ?'), 'seule la personne qui a demandé peut l’ouvrir'); assert.equal(h('aide_ouvrir', nour.jeton).ok, true); assert.equal(textes(marc).at(-1), 'Sana, tu es là ?'); assert.equal(liste(marc).attend, true);
  for (const t of ['Pour le chef', 'Réponse du chef', 'Une question pour Sana', 'Réponse de Sana']) assert.ok(!textes(marc).includes(t), t); assert.equal(attend(), 'Chef question, Marc question, Sana question'); h('aide_ouvrir', nour.jeton); assert.equal(attend(), '');
  // l'IA lit la question, mais ne s'en sert pas pour répondre à une question ouverte
  sql('delete from hmg.relectures'); const lu = JSON.parse(sql(`select hmg.veille('prendre')`)).messages.filter(x => x.texte.includes('tu es là')); assert.equal(lu.length, 1); assert.ok(!JSON.stringify(lu[0].avant).includes('pour Sana')); assert.ok(!JSON.stringify(lu[0].avant).includes('Pour le chef'));
  // elle n'aide plus, ou s'en va : ses questions ne s'ouvrent pas aux autres
  demande('Encore pour Sana', { pour: id(sana) }); h('assistant_retirer', chef.jeton, { membre: id(sana) }); assert.equal(fil(sana).err, 'interdit'); assert.equal(demande('x', { pour: id(sana) }).err, 'mentor'); h('retirer', chef.jeton, { membre: id(sana) });
  assert.ok(!textes(marc).includes('Encore pour Sana')); assert.equal(textes(chef).at(-1), 'Encore pour Sana'); assert.equal(h('fil', lou.jeton, { fil: id(nour) }).err, 'interdit');
});
ok('le parrainage compte seulement les amis qui s’entraînent, et le responsable seul le voit', () => {
  sql("insert into hmg.cles_coach values (hmg.empreinte('parrain'), 1, now() + interval '1 day')"); const chef = h('creer', null, { seize: true, cle: 'parrain', nom: 'Chef', equipes: [groupe('P')] });
  const entre = (qui, nom) => h('rejoindre', null, { seize: true, invite: lien(qui), nom }), id = x => x.etat.moi.id, voir = () => h('parrainages', chef.jeton).parrains, plein = [{ k: 'squat', nom: 'Squat', s: 3, r: 10 }];
  let no = 0; const seance = (x, data = plein, j = jour) => assert.equal(h('seance', x.jeton, { jour: j, seance: 'p' + ++no, titre: 'Jambes', data }).err, undefined);
  const vieillir = (x, j) => sql(`update hmg.seances set fait = fait - interval '${j} days' where membre = ${lit(id(x))}`), six = x => { for (let i = 0; i < 6; i++) { if (i) vieillir(x, 3); seance(x); } };
  const lea = entre(chef, 'Léa'); assert.deepEqual(voir(), [], 'venir par le responsable ne compte pour personne'); const amis = ['Ana', 'Bilal', 'Chloé', 'David', 'Eva'].map(x => entre(lea, x)); assert.deepEqual([voir()[0].nom, voir()[0].n, voir()[0].amis.length], ['Léa', 0, 5], 'entrer ne suffit pas');
  // la triche : tout le même jour, avec de fausses dates, ou des séances vides
  for (let i = 0; i < 8; i++) seance(amis[0], plein, sql(`select date '${jour}' - ${i}`)); assert.deepEqual([voir()[0].n, voir()[0].amis[0].jours], [0, 1]);
  for (let i = 0; i < 7; i++) { if (i) vieillir(amis[1], 4); seance(amis[1], []); } assert.equal(voir()[0].amis.find(x => x.nom === 'Bilal').jours, 0);
  // six jours de suite ne suffisent pas : il faut trois semaines
  for (let i = 0; i < 6; i++) { if (i) vieillir(amis[2], 1); seance(amis[2]); } assert.deepEqual([voir()[0].n, voir()[0].amis.find(x => x.nom === 'Chloé').jours], [0, 6]);
  const don = (x, donne = true, y = chef) => h('cadeau', y.jeton, { membre: id(x), donne });
  for (const x of amis.slice(0, 4)) six(x); assert.deepEqual([voir()[0].n, voir()[0].amis[0].ok, h('etat', chef.jeton).bureau.cadeaux], [4, true, 0]); assert.equal(don(lea).err, 'invalide', 'pas avant cinq');
  six(amis[4]); assert.deepEqual([voir()[0].n, h('etat', chef.jeton).bureau.cadeaux], [5, 1]);
  // personne d'autre ne le voit, et les membres n'en savent rien
  for (const x of [lea, amis[0]]) { assert.equal(h('parrainages', x.jeton).err, 'interdit'); assert.equal(don(lea, true, x).err, 'interdit'); assert.ok(!/cadeau/.test(JSON.stringify(h('etat', x.jeton)))); } assert.equal(h('parrainages', 'x').err, 'compte'); assert.equal(h('parrainages', autre.jeton).parrains.length, 0); assert.equal(don(lea, true, autre).err, 'invalide');
  assert.ok(don(lea).parrains[0].cadeau); assert.equal(don(lea).err, 'invalide', 'un seul cadeau'); assert.ok(h('donnees', lea.jeton).cadeau); assert.ok(!('cadeau' in h('donnees', amis[0].jeton))); assert.equal(h('etat', chef.jeton).bureau.cadeaux, 0); assert.equal(don(lea, false).parrains[0].cadeau, null); assert.equal(don(lea, 'oui').err, 'invalide'); assert.equal(don(amis[0]).err, 'invalide');
  // un compte supprimé ne compte plus ; un profil d'essai ne parraine pas
  h('partir', amis[4].jeton); assert.deepEqual([voir()[0].n, voir()[0].amis.length], [4, 4]); const essai = h('mode', chef.jeton, { quoi: 'membre' }); six(entre(essai, 'Zoé')); assert.equal(voir().length, 1);
});
ok('où les nouveaux s’arrêtent : des nombres sans personne, puis un parcours seulement après un oui', () => {
  sql("insert into hmg.cles_coach values (hmg.empreinte('chemin'), 1, now() + interval '1 day')"); const chef = h('creer', null, { seize: true, cle: 'chemin', nom: 'Chef', equipes: [groupe('C')] });
  const entre = nom => h('rejoindre', null, { seize: true, invite: lien(chef), nom }), id = x => x.etat.moi.id, voir = () => h('parcours_voir', chef.jeton), lui = x => voir().membres.find(m => m.id === id(x));
  // avant le compte : +1 par étape connue, et rien qui dise qui
  h('etape', null, { e: ['arrive', 'invite', 'arrive', 'pirate', "x'; drop"] }); h('etape', null, { e: ['arrive'] }); const sommes = () => Object.fromEntries(voir().sommes.map(x => [x[0], x.slice(1).join()])); assert.deepEqual(sommes(), { arrive: '2,2,2,2', invite: '1,1,1,1' });
  // le reste : des totaux, avec des noms de la liste et des nombres bornés ; la sorte de lien ne s'ajoute qu'aux étapes
  sql('delete from hmg.etapes'); h('etape', null, { e: ['cible'], o: 'public', c: { v_accueil_chat: 2, a_joue_serie: 3, f_accueil_profil: 1, t_chat: 99999, s_cible: 12, p_iphone: 1, x_chat: 1, v_accueil_pirate: 1, a_joue_message: 1, a_serie: 1, v_accueil_chat_x: 1, cible: 9, x_joue: '-4', t_joue: 'abc', t_aide: 1.5, '': 1 } });
  assert.deepEqual(sommes(), { cible: '1,1,1,1', o_public_cible: '1,1,1,1', v_accueil_chat: '2,2,2,2', a_joue_serie: '3,3,3,3', f_accueil_profil: '1,1,1,1', t_chat: '600,600,600,600', s_cible: '12,12,12,12', p_iphone: '1,1,1,1', x_chat: '1,1,1,1' });
  sql('delete from hmg.etapes'); h('etape', null, { e: ['corps', 'corpsDebut', 'c_poids', 'c_78', 'c_poids_78', 'corpsFini'], o: 'ami' }); assert.deepEqual(Object.keys(sommes()).sort(), ['c_poids', 'corps', 'corpsDebut', 'corpsFini', 'o_ami_corps', 'o_ami_corpsDebut', 'o_ami_corpsFini']); sql('delete from hmg.etapes'); h('etape', null, { e: ['cible'] });
  h('etape', null, { e: ['cible', 'x_chat'], o: 'Léa' }); assert.ok(!Object.keys(sommes()).some(k => /Léa|o_.*x_/.test(k))); for (const c of ['x', [1], 3]) assert.equal(h('etape', null, { c }).err, 'invalide');
  sql("insert into hmg.etapes values (current_date - 3, 'cible', 5), (current_date - 20, 'cible', 7), (current_date - 90, 'cible', 11)"); assert.equal(sommes().cible, '2,7,14,25');
  assert.equal(h('etape', null, { e: 'arrive' }).err, 'invalide'); assert.equal(sql("select string_agg(column_name, ',' order by column_name) from information_schema.columns where table_schema = 'hmg' and table_name = 'etapes'"), 'etape,jour,n');
  // avec un compte
  const ana = entre('Ana'), bob = entre('Bob'), cle = 'a'.repeat(16), pas = (x, n, l, plus = {}) => h('parcours_pas', x.jeton, { cle, n, t: 60, pas: l, ...plus });
  assert.equal(h('parcours_accord', ana.jeton).oui, null); assert.equal(lui(ana).oui, null);
  assert.equal(h('parcours_accord', ana.jeton, { oui: true }).oui, true); assert.equal(h('parcours_accord', ana.jeton, { oui: 'non' }).err, 'invalide');
  assert.equal(pas(ana, 0, [[0, 'e', 'accueil'], [9, 'a', 'commencer'], [10, 'e', 'joue']]).n, 3); assert.equal(pas(ana, 0, [[0, 'e', 'accueil'], [9, 'a', 'commencer'], [10, 'e', 'joue'], [50, 'q', '']]).n, 4, 'un envoi refait ne compte pas deux fois');
  assert.equal(pas(ana, 9, [[60, 'e', 'chat']]).n, 4, 'un trou ne se remplit pas'); assert.deepEqual([lui(ana).ou, lui(ana).v], [['e', 'joue'], 1], 'le dernier écran, pas la sortie');
  const v = h('parcours_voir', chef.jeton, { membre: id(ana) }).visites; assert.deepEqual([v.length, v[0].pas.length, new Date(v[0].f) - new Date(v[0].q)], [1, 4, 50000]);
  // rien d'autre que des noms courts : ni phrase, ni chiffre à virgule, ni élément en plus
  for (const x of [[1, 'e', 'mon message privé'], [1, 'e', '78.4'], [1, 'z', 'accueil'], ['x', 'e', 'accueil'], [1, 'e', 'accueil', 'plus'], 'accueil', null, {}]) assert.equal(pas(ana, 4, [x]).err, 'invalide', JSON.stringify(x));
  for (const x of [[], 'x', null]) assert.equal(pas(ana, 4, x).err, 'invalide'); assert.equal(pas(ana, 4, [[1, 'e', 'chat']], { cle: 'x' }).err, 'invalide');
  // non : rien ne se note, et changer d'avis efface tout
  h('parcours_accord', bob.jeton, { oui: false }); assert.equal(pas(bob, 0, [[0, 'e', 'accueil']]).oui, false); assert.deepEqual([lui(bob).oui, lui(bob).v], [false, null]);
  assert.equal(h('donnees', ana.jeton).parcours.visites.length, 1); assert.equal(h('donnees', ana.jeton).nom, 'Ana'); assert.ok(!('parcours' in h('donnees', chef.jeton)));
  h('parcours_accord', ana.jeton, { oui: false }); assert.equal(sql(`select count(*) from hmg.visites where membre = ${lit(id(ana))}`), '0'); assert.equal(h('parcours_voir', chef.jeton, { membre: id(ana) }).visites.length, 0);
  // la réponse s'était perdue : le téléphone n'envoie rien sans un oui
  const eve = entre('Eve'); assert.equal(pas(eve, 0, [[0, 'e', 'accueil']]).n, 1); assert.equal(lui(eve).oui, true); for (let i = 1; i < 8; i++) pas(eve, 1 + (i - 1) * 100, Array(100).fill([1, 'a', 'serie'])); assert.equal(sql(`select jsonb_array_length(pas) from hmg.visites where membre = ${lit(id(eve))}`), '600', 'une visite a une fin');
  // le responsable seul ; lui et ses profils d'essai ne sont pas notés ; un autre responsable ne voit pas ses membres
  assert.equal(h('parcours_voir', eve.jeton).err, 'interdit'); assert.equal(h('parcours_voir', 'x').err, 'compte'); assert.equal(pas(chef, 0, [[0, 'e', 'suivi']]).err, 'interdit'); const essai = h('mode', chef.jeton, { quoi: 'membre' }); assert.equal(h('parcours_accord', essai.jeton, { oui: true }).err, 'interdit'); assert.equal(voir().membres.length, 3);
  assert.equal(h('parcours_voir', autre.jeton).membres.some(m => m.id === id(eve)), false); assert.equal(h('parcours_voir', autre.jeton, { membre: id(eve) }).visites.length, 0);
  assert.ok(!/parcours/.test(JSON.stringify(h('etat', eve.jeton)))); h('partir', eve.jeton); assert.equal(sql("select count(*) from hmg.visites"), '0');
  // le ménage de nuit
  h('parcours_accord', ana.jeton, { oui: true }); pas(ana, 0, [[0, 'e', 'accueil']]); const menage = sql("select command from cron.job where jobname = 'hmg_parcours'"); sql(menage); assert.equal(sql('select count(*) from hmg.visites'), '1'); sql("update hmg.visites set debut = now() - interval '61 days'"); sql(menage); assert.equal(sql('select count(*) from hmg.visites'), '0');
});
console.log(`Serveur : ${n} vérifications passent.`);
