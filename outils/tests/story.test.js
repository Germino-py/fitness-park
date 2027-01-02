'use strict';
const test = require('node:test'), assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const source = fs.readFileSync(path.join(__dirname, '../../js/partage.js'), 'utf8');

test('les quatre affiches d’avatar restent en pied et sans données personnelles, même sans 3D', () => {
  const rien = () => {}, document = { createElement: () => ({ getContext: () => pinceau }) };
  const { peindreStory, stylesDe } = vm.runInNewContext(source +
    ';({ peindreStory, stylesDe })', { document: { ...document, addEventListener: rien, getElementById: rien }, actions: {}, feuilles: {}, MutationObserver: class { observe() {} }, Path2D: class {}, moitie: '' });
  const textes = [], prises = [], dessins = [];
  const pinceau = new Proxy({
    measureText: t => ({ width: t.length * 52 }),
    fillText: t => textes.push(t), drawImage: (...args) => dessins.push(args),
    createLinearGradient: () => ({ addColorStop: rien }), createRadialGradient: () => ({ addColorStop: rien })
  }, { get: (o, k) => o[k] ?? rien });
  const corps = { photographier(l, h, p) { prises.push(p); return {}; } };
  for (const modele of [corps, null]) {
    const s = { avatar: true, mode: 'corps', d: { titre: 'Privé' }, geste: {}, corps: modele, tourne: .9, vues: {}, teintes: {} };
    const styles = Object.keys(stylesDe(s));
    assert.deepEqual(styles, ['carte', 'podium', 'couverture', 'seul']);
    for (const style of styles) {
      textes.length = dessins.length = 0;
      const z = document.createElement();
      peindreStory(z, { ...s, style });
      assert.deepEqual([z.width, z.height], [1080, 1920]);
      assert.ok(textes.includes('HMG Fitness') && textes.includes('hmgfitness.fr'));
      assert.doesNotMatch(textes.join(' '), /Privé|[0-9]|poids|kg|cm/i);
      const [image, , y, , hauteur] = dessins.at(-1);
      if (!modele) assert.equal(image, s.geste);
      assert.ok(y >= 0 && y + hauteur <= z.height);
    }
  }
  assert.equal(prises.length, 1);
  assert.equal(prises[0].muscle, '');
  assert.equal(prises[0].recul, 1);
  assert.ok(prises[0].angle > .9);
});
