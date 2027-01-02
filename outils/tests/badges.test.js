'use strict';
// La fiche d'un mentor ouvre avec ses badges. Le 31/12/2026, un nom de fonction changé partout l'avait rendue muette : éclair éteint pour tout le monde, même pour le responsable (vu par HMG le 02/01/2027).
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const lire = f => fs.readFileSync(path.join(__dirname, '..', '..', 'js', f), 'utf8'), appli = lire('appli.js'), badges = lire('badges.js');
const fiche = appli.match(/^feuilles\.evolution = [\s\S]*?^};$/m)[0], suivi = appli.match(/^const mentorSuivi = .*$/m)[0], avatar = appli.match(/^const av = .*$/m)[0];

// la vraie fiche, avec un H qui écrit simplement le texte
function ouvrir(f, moi = { id: 'lea' }) {
  const H = (s, ...v) => s.raw.reduce((t, x, i) => t + x + (i < v.length ? [v[i]].flat(9).join('') : ''), '');
  const c = { H, E: { moi }, fige: true, photos: {}, brut: x => x, ico: n => `<i>${n}</i>`, membre: () => undefined, qui: () => undefined, actions: {}, feuilles: {}, document: { addEventListener() {} }, parcoursVisibles: () => [], comparer: () => '', f: { nom: 'evolution', photos: [], ...f } };
  return vm.runInNewContext(`${badges}\n${avatar}\n${suivi}\n${fiche}\nfeuilles.evolution(f)`, c);
}

test('le responsable porte tous les badges sur sa fiche, pour lui et pour les autres', () => {
  for (const moi of [{ id: 'hmg', coach: true }, { id: 'lea' }]) {
    const t = ouvrir({ id: 'hmg', auteur: 'HMG', coach: true, badges: {} }, moi);
    assert.match(t, /Tous les badges/); assert.doesNotMatch(t, /eteinte|à charger|verrou/);
    for (const b of ['eclair1', 'eclair10', 'eclair50', 'eclair100', 'fondateur1', 'merci']) assert.ok(t.includes(`img/badges/${b}.webp`), b);
    assert.match(t, />H<svg/, 'sa première lettre, et l’éclair autour');
  }
});
test('un mentor montre les siens, et son prénom', () => {
  const t = ouvrir({ id: 'sam', auteur: 'Sam', coach: false, badges: { nb: 12, fo: 3, me: { x: 'Toujours là', de: 'HMG' } } });
  assert.match(t, /Sam a aidé 12 personnes/); assert.match(t, /Fondateur n° 3/); assert.match(t, /Toujours là/); assert.doesNotMatch(t, /undefined|eteinte/);
});
test('le responsable donne Merci à la bonne personne', () => {
  assert.match(ouvrir({ id: 'sam', auteur: 'Sam', coach: false, badges: {} }, { id: 'hmg', coach: true }), /data-a="merci" data-v="sam"/);
});
