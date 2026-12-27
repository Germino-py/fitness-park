'use strict';
// Les fichiers de l'appli partagent les mêmes noms : deux fois le même nom, et un fichier entier ne se charge pas, sans rien casser d'autre que les écrans.
const test = require('node:test'), assert = require('node:assert'), fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const racine = path.join(__dirname, '..', '..'), page = fs.readFileSync(path.join(racine, 'index.html'), 'utf8');

test('les fichiers de la page se chargent ensemble', () => {
  const fichiers = [...page.matchAll(/<script src="(js\/[^"?]+)/g)].map(x => x[1]);
  assert.ok(fichiers.length > 5);
  assert.doesNotThrow(() => new vm.Script(fichiers.map(f => fs.readFileSync(path.join(racine, f), 'utf8')).join('\n;\n')));
  for (const f of fs.readdirSync(path.join(racine, 'js')).filter(f => f.endsWith('.js'))) assert.ok(fichiers.includes('js/' + f), `js/${f} n'est pas dans index.html`);
});
