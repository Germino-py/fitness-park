'use strict';
// Ce qu'on note du passage d'un membre : que des noms choisis à la main. Le corps, les mesures et les signalements n'y entrent jamais (js/parcours.js).
const test = require('node:test'), assert = require('node:assert'), fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const js = path.join(__dirname, '..', '..', 'js'), lire = f => fs.readFileSync(path.join(js, f), 'utf8'), source = lire('parcours.js');
const noms = vm.runInNewContext(source.slice(source.indexOf('const ECRANS_SUIVIS'), source.indexOf('/* ---------- 1.')) + ';({ ECRANS_SUIVIS, FEUILLES_SUIVIES, APPUIS, PRIVES })', {});

test('rien du corps, des mesures ni des signalements n’est noté', () => {
  for (const nom of noms.PRIVES) assert.ok(!(nom in noms.APPUIS), nom);
  for (const nom of ['moncorps', 'mesurer', 'mesMesures', 'detail', 'signaler', 'message', 'pourQui', 'saisie']) assert.ok(!(nom in noms.ECRANS_SUIVIS) && !(nom in noms.FEUILLES_SUIVIES), nom);
  for (const f of ['moncorps.js', 'progres.js', 'avatar.js']) for (const [, nom] of lire(f).matchAll(/data-a="(\w+)"/g)) assert.ok(!(nom in noms.APPUIS) || nom === 'revoirGuide', `${f} : ${nom}`);
});
test('chaque nom noté existe dans l’appli, et passe le contrôle de la base', () => {
  const tout = fs.readdirSync(js).map(lire).join('\n'), a = (sorte, nom) => new RegExp(`${sorte}\\.${nom} = `).test(tout);
  for (const nom in noms.ECRANS_SUIVIS) assert.ok(a('ecrans', nom), nom);
  for (const nom in noms.FEUILLES_SUIVIES) assert.ok(a('feuilles', nom), nom);
  for (const nom in noms.APPUIS) assert.ok(a('actions', nom) || ['ecrire', 'visitePassee', 'visiteFinie'].includes(nom), nom);
  for (const o of [noms.ECRANS_SUIVIS, noms.FEUILLES_SUIVIES, noms.APPUIS]) for (const nom in o) assert.match(nom, /^[A-Za-z0-9]{1,24}$/);
});
test('seul le nom du bouton part, jamais sa valeur', () => {
  const suivi = source.slice(source.indexOf('/* ---------- 2.'), source.indexOf('/* ---------- la question'));
  assert.doesNotMatch(suivi, /dataset\.(v|w)\b|\.value\b|textContent|innerText/);
});
test('ce qu’on compte sans compte est exactement ce que la base accepte', () => {
  const sql = fs.readFileSync(path.join(js, '..', 'serveur', 'hmg.sql'), 'utf8'), f = sql.match(/function hmg\.nom_compte[\s\S]*?end \$\$;/)[0], liste = nom => [...f.match(new RegExp(`${nom} text\\[\\] := array\\[(.*?)\\]`))[1].matchAll(/'(\w+)'/g)].map(x => x[1]), lis = nom => Object.keys(vm.runInNewContext('(' + source.match(new RegExp(`const ${nom} = (\\{.*?\\});`))[1] + ')', {}));
  for (const [l, o] of [['entree', lis('ETAPES_ENTREE')], ['dedans', lis('ETAPES_SEANCE')], ['ecrans', Object.keys(noms.ECRANS_SUIVIS)], ['feuilles', Object.keys(noms.FEUILLES_SUIVIES)], ['appuis', Object.keys(noms.APPUIS)]]) assert.deepEqual(liste(l), o, l);
  const corps = lire('moncorps.js'), mesures = [...corps.slice(corps.indexOf('const ETAPES = ['), corps.indexOf('const FIN')).matchAll(/\['(\w+)', '/g)].map(x => x[1]); assert.equal(mesures.length, 12); assert.deepEqual(liste('mesures'), mesures);
  assert.match(source, /const QUESTION_PARCOURS = (true|false);/);
});
test('le corps en 3D : l’étape seulement, jamais une valeur ni un prénom', () => {
  const f = source.match(/const noterCorps = .*/)[0]; assert.doesNotMatch(f, /noterPas|compter\(|valeurs\[|choix|\.value/); assert.match(lire('moncorps.js'), /noterCorps\(n\);/); assert.equal(lire('moncorps.js').match(/noterCorps/g).length, 1);
});
test('le comptage part toujours sans jeton', () => {
  const envois = [...source.matchAll(/Api\.glisser\('etape', .*?\)/g)]; assert.equal(envois.length, 2);
  for (const l of source.split('\n').filter(x => x.includes("Api.glisser('etape'"))) assert.match(l, /\}, null\)/);
});

test('une paire de boutons (.duo) reste dans sa page : aucune règle ne la sort du cadre', () => {
  for (const f of fs.readdirSync(path.join(__dirname, '../../css'))) for (const [, regle] of fs.readFileSync(path.join(__dirname, '../../css', f), 'utf8').matchAll(/(?:^|[},])\s*\.duo\s*\{([^}]*)\}/g)) assert.doesNotMatch(regle, /position|inset|blend/);
});
