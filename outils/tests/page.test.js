'use strict';
// Les fichiers de l'appli partagent les mêmes noms : deux fois le même nom, et un fichier entier ne se charge pas, sans rien casser d'autre que les écrans.
const test = require('node:test'), assert = require('node:assert'), fs = require('node:fs'), path = require('node:path'), vm = require('node:vm'), crypto = require('node:crypto');
const racine = path.join(__dirname, '..', '..'), page = fs.readFileSync(path.join(racine, 'index.html'), 'utf8');

test('les fichiers de la page se chargent ensemble', () => {
  const fichiers = [...page.matchAll(/<script src="(js\/[^"?]+)/g)].map(x => x[1]);
  assert.ok(fichiers.length > 5);
  assert.doesNotThrow(() => new vm.Script(fichiers.map(f => fs.readFileSync(path.join(racine, f), 'utf8')).join('\n;\n')));
  for (const f of fs.readdirSync(path.join(racine, 'js')).filter(f => f.endsWith('.js'))) assert.ok(fichiers.includes('js/' + f), `js/${f} n'est pas dans index.html`);
});

// un bouton appelle son action par son nom : la même action écrite dans deux fichiers, et le dernier fichier gagne sans rien dire
test('aucune action, aucun écran, aucune feuille n’est écrit deux fois', () => {
  const vus = new Map();
  for (const [, f] of page.matchAll(/<script src="(js\/[^"?]+)/g)) for (const [, nom] of fs.readFileSync(path.join(racine, f), 'utf8').matchAll(/(?<![\w.])((?:actions|ecrans|feuilles|apres)\.\w+) = /g)) {
    assert.ok(!vus.has(nom), `${nom} est dans ${vus.get(nom)} et dans ${f}`); vus.set(nom, f);
  }
  assert.ok(vus.size > 100);
});

// sans ?v=, un téléphone garde pour toujours la première version qu'il a vue
test('chaque script et chaque style de la page porte l’empreinte de son contenu', () => {
  const liens = [...page.matchAll(/(?:src|href)="((?:js|css)\/[^"?]+)(?:\?v=([0-9a-f]*))?"/g)];
  assert.ok(liens.length > 5);
  for (const [, fichier, v] of liens) assert.equal(v, crypto.createHash('sha1').update(fs.readFileSync(path.join(racine, fichier))).digest('hex').slice(0, 8), fichier + ' : lance python3 outils/versions.py');
});

// l'objectif du groupe est écrit tel quel sur le chat et les feuilles : une carte nommée .muscle avait caché « Écrire au groupe »
test('aucun style ne vise un objectif tout seul', () => {
  const css = fs.readdirSync(path.join(racine, 'css')).filter(f => f.endsWith('.css')).map(f => fs.readFileSync(path.join(racine, 'css', f), 'utf8')).join('\n');
  const seuls = [...css.matchAll(/(?:^|[\s,{}>+~])(\.(?:muscle|gras|force))(?=[\s,{:>+~])/gm)].map(x => x[1]);
  assert.deepEqual(seuls, []);
});
