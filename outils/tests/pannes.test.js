'use strict';
// Le responsable voit les vraies pannes de l'appli, pas celles des scripts que Snapchat ou une extension ajoutent à la page.
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const code = fs.readFileSync(path.join(__dirname, '..', '..', 'js', 'appli.js'), 'utf8');
const dAilleurs = vm.runInNewContext(code.match(/^const CHEZ_NOUS = .*$/m)[0] + '\n' + code.match(/^function dAilleurs.*$/m)[0] + '\ndAilleurs', { URL, document: { baseURI: 'https://hmgfitness.fr/#e=ABC' } });
const nous = 'https://hmgfitness.fr/js/appli.js?v=cc30a808', e = (name, message, stack) => ({ name, message, stack });

test('une erreur ajoutée par une autre appli ne prévient personne', () => {
  const x = "Can't find variable: SCDynimacBridge";
  assert.ok(dAilleurs(e('ReferenceError', x, 'global code@'), ''));
  assert.ok(dAilleurs(e('ReferenceError', x, 'global code@user-script:3:1:15'), 'user-script:3'));
  assert.ok(dAilleurs(e('ReferenceError', x, ''), 'https://hmgfitness.fr/'));
  assert.ok(dAilleurs(e('ReferenceError', x, '')), 'dans une promesse, sans rien de plus');
  assert.ok(dAilleurs(e('TypeError', 'x', 'TypeError: x\n    at f (chrome-extension://abc/js/contenu.js:4:12)')));
});
test('une erreur de chez nous prévient toujours', () => {
  assert.ok(!dAilleurs(e('ReferenceError', "Can't find variable: machin", `rendre@${nous}:12:3`), nous));
  assert.ok(!dAilleurs(e('TypeError', 'x', ''), nous), 'le fichier suffit');
  assert.ok(!dAilleurs(e('ReferenceError', "Can't find variable: machin", `rendre@${nous}:12:3\n@user-script:3:1:15`)), 'appelée par un script ajouté');
  assert.ok(!dAilleurs(e('TypeError', 'x', `TypeError: x\n    at rendre (${nous}:12:3)`)));
});
test('dans le doute, on prévient', () => {
  assert.ok(!dAilleurs(e('TypeError', 'Load failed', '')));
  assert.ok(!dAilleurs(e('AbortError', 'play() interrompu', 'AbortError: play() interrompu')));
  assert.ok(!dAilleurs('une phrase')); assert.ok(!dAilleurs(undefined));
});
