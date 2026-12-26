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
  for (const t of ['membres', 'appareils', 'messages', 'seances', 'cles_coach', 'voix', 'videos', 'equipes', 'programmes'])
    refuse(`select * from hmg.${t}`);
  refuse('select hmg.ouvrir(gen_random_uuid())'); refuse('select hmg.hasard(4)');
  assert.equal(sql("select count(*) from pg_tables where schemaname='hmg' and not rowsecurity"), '0');
});
sql("insert into hmg.cles_coach values (hmg.empreinte('essai'), 2, now() + interval '1 day'), (hmg.empreinte('vieille'), 5, now() - interval '1 day')");
let mino, ines, hugo, autre;
ok('créer une équipe demande une clé valable, qui s’use', () => {
  assert.equal(h('creer', null, { cle: 'non', nom: 'X', equipe: 'E', programme: prog() }).err, 'cle');
  assert.equal(h('creer', null, { cle: 'vieille', nom: 'X', equipe: 'E', programme: prog() }).err, 'cle');
  assert.equal(h('creer', null, { cle: 'essai', nom: 'X', equipe: 'E', programme: {} }).err, 'programme');
  assert.equal(h('cle', null, { cle: 'essai' }).ok, true);
  mino = h('creer', null, { cle: 'essai', nom: 'Mino', equipe: 'Les débutants', programme: prog() });
  autre = h('creer', null, { cle: 'essai', nom: 'Zoé', equipe: 'Autre', programme: prog('Autre') });
  assert.match(mino.jeton, /^[a-f0-9]{64}$/); assert.match(mino.code, /^[0-9A-Z]{12}$/); assert.equal(mino.etat.moi.coach, true);
  assert.equal(h('cle', null, { cle: 'essai' }).ok, false);
});
const invite = () => h('etat', mino.jeton).equipe.invite;
ok('rejoindre avec le lien, sans prénom en double', () => {
  assert.deepEqual(h('voir', null, { invite: invite() }), { equipe: 'Les débutants', coach: 'Mino', membres: 1 });
  assert.equal(h('voir', null, { invite: 'ZZZZ' }).err, 'inconnu');
  ines = h('rejoindre', null, { invite: ' ' + invite().toLowerCase(), nom: '  Inès ' });
  assert.equal(ines.etat.moi.nom, 'Inès'); assert.equal(ines.etat.programme.data.seances.length, 2);
  assert.equal(h('rejoindre', null, { invite: invite(), nom: 'INÈS' }).err, 'pris');
  assert.equal(h('rejoindre', null, { invite: invite(), nom: ' ' }).err, 'nom');
  hugo = h('rejoindre', null, { invite: invite(), nom: 'Hugo' });
  assert.equal(h('etat', mino.jeton).nonlus.equipe, 2);
});
ok('chacun choisit son objectif, seul le coach voit celui des autres', () => {
  const e = h('profil', ines.jeton, { objectif: 'bas' }); assert.equal(e.moi.objectif, 'bas'); assert.equal(h('profil', ines.jeton, { objectif: 'x' }).err, 'invalide');
  assert.equal(hugo.etat.moi.objectif, 'tout'); assert.equal(h('etat', mino.jeton).suivi.find(x => x.id === ines.etat.moi.id).objectif, 'bas');
  assert.ok(!JSON.stringify(h('etat', hugo.jeton)).includes('"bas"')); assert.equal(h('donnees', ines.jeton).objectif, 'bas');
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
ok('le fil privé reste entre le membre et le coach', () => {
  const i = ines.etat.moi.id, { id } = h('ecrire', ines.jeton, { fil: i, texte: 'La machine est prise' });
  assert.equal(h('fil', hugo.jeton, { fil: i }).err, 'interdit'); assert.equal(h('ecrire', hugo.jeton, { fil: i, texte: 'x' }).err, 'interdit');
  assert.equal(h('fil', autre.jeton, { fil: i }).err, 'interdit'); assert.equal(h('bravo', hugo.jeton, { id }).err, 'inconnu');
  assert.ok(!JSON.stringify(h('fil', hugo.jeton)).includes('machine est prise'));
  let e = h('etat', mino.jeton); assert.equal(e.questions[0].texte, 'La machine est prise'); assert.equal(e.nonlus.prives[i], 1);
  h('fil', mino.jeton, { fil: i }); h('ecrire', mino.jeton, { fil: i, texte: 'Fais la presse' });
  e = h('etat', mino.jeton); assert.equal(e.questions.length, 0); assert.deepEqual(e.nonlus.prives, {});
  assert.equal(h('etat', ines.jeton).nonlus.prives[i], 1); assert.deepEqual(h('etat', hugo.jeton).nonlus.prives, {});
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
ok('le coach change le lien et retire un membre', () => {
  const vieux = invite(); h('invitation', mino.jeton); assert.equal(h('voir', null, { invite: vieux }).err, 'inconnu');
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
  for (const op of ['etat', 'fil', 'ecrire', 'bravo', 'effacer', 'seance', 'oublier', 'voix', 'profil', 'programme', 'programmer', 'voix_garder', 'video_place', 'video_prete', 'video_retirer', 'equipe', 'retirer', 'rien', 'creer', 'rejoindre', 'voir', 'retrouver', 'cle'])
    for (const a of [{}, [], { id: 'x', fil: 'x', semaine: 'x', jour: 'x', nom: null, membre: 1, photo: 5, texte: { a: 1 }, data: 'x', type: 1, son: 2, ext: 3, programme: 1 }]) assert.equal(typeof h(op, autre.jeton, a), 'object');
});
ok('le ménage de nuit s’exécute', () => { sql(sql("select command from cron.job where jobname='hmg_menage'")); });
console.log(`Serveur des équipes : ${n} vérifications passent.`);
