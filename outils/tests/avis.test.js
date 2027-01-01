'use strict';
// Les notifications, sans réseau : le chiffrement de la norme, la signature, et ce que le téléphone affiche.
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const envoi = import('../../serveur/avis/envoi.mjs'), racine = path.resolve(__dirname, '../..'), C = globalThis.crypto.subtle;
const b64 = b => Buffer.from(b).toString('base64url');

test('le chiffrement donne exactement l’exemple de la norme (RFC 8291, annexe A)', async () => {
  const { chiffrer } = await envoi, pub = Buffer.from('BP4z9KsN6nGRTbVYI_c7VJSPQTBtkgcy27mlmlMoZIIgDll6e3vCYLocInmYWAmS6TlzAC8wEqKK6PBru3jl7A8', 'base64url');
  const jwk = { kty: 'EC', crv: 'P-256', x: b64(pub.subarray(1, 33)), y: b64(pub.subarray(33)) }, alg = { name: 'ECDH', namedCurve: 'P-256' };
  const cles = { publicKey: await C.importKey('jwk', jwk, alg, true, []), privateKey: await C.importKey('jwk', { ...jwk, d: 'yfWPiYE-n46HLnH0KqZOF1fJJU3MYrct3AELtAQ-oRw' }, alg, true, ['deriveBits']) };
  const r = await chiffrer('When I grow up, I want to be a watermelon', { p256dh: 'BCVxsr7N_eNgVRqvHtD0zTZsEc6-VV-JvLexhqUzORcxaOzi6-AYWXvTBHm4bjyPjs7Vd8pZGH6SRpkNtoIAiw4', auth: 'BTBZMqHH6r4Tts7J_aSIgg' }, { cles, sel: Buffer.from('DGv6ra1nlYgDCS1FRnbzlw', 'base64url') });
  assert.equal(b64(r), 'DGv6ra1nlYgDCS1FRnbzlwAAEABBBP4z9KsN6nGRTbVYI_c7VJSPQTBtkgcy27mlmlMoZIIgDll6e3vCYLocInmYWAmS6TlzAC8wEqKK6PBru3jl7A_yl95bQpu6cVPTpK4Mqgkf1CXztLVBSt2Ks3oZwbuwXPXLWyouBWLVWGNWQexSgSxsj_Qulcy4a-fN');
});
test('la signature se vérifie avec la clé publique, pour l’adresse du téléphone', async () => {
  const { nouvellesCles, signer, octets } = await envoi, cles = await nouvellesCles();
  assert.match(cles.publique, /^[A-Za-z0-9_-]{87}$/);
  const [, t, k] = (await signer(cles, 'https://web.push.apple.com/abc', 0)).match(/^vapid t=(\S+), k=(\S+)$/), [tete, corps, s] = t.split('.');
  assert.equal(k, cles.publique); assert.deepEqual(JSON.parse(Buffer.from(corps, 'base64url')), { aud: 'https://web.push.apple.com', exp: 43200, sub: 'https://hmgfitness.fr/' });
  const cle = await C.importKey('raw', octets(k), { name: 'ECDSA', namedCurve: 'P-256' }, false, ['verify']);
  assert.ok(await C.verify({ name: 'ECDSA', hash: 'SHA-256' }, cle, octets(s), Buffer.from(tete + '.' + corps)));
});
test('un téléphone qui n’en veut plus est reconnu, un refus passager est à refaire', async () => {
  const { nouvellesCles, envoyer } = await envoi, cles = await nouvellesCles(), tel = { endpoint: 'https://web.push.apple.com/abc', p256dh: cles.publique, auth: 'BTBZMqHH6r4Tts7J_aSIgg' };
  let vu; const avec = status => envoyer(cles, tel, { genre: 'reponse', de: 'Karim' }, async (u, o) => { vu = o; return { status, body: null }; });
  assert.deepEqual([await avec(201), await avec(410), await avec(404), await avec(429)], ['parti', 'mort', 'mort', 'raté 429']);
  assert.equal(vu.headers['content-encoding'], 'aes128gcm'); assert.ok(vu.headers.ttl > 0);
});
test('sw.js affiche la même chose, et un appui ouvre le bon écran du site', async () => {
  const { notification } = await envoi, suite = {}, vus = [], ouverts = [];
  const self = { location: 'https://hmgfitness.fr/sw.js', addEventListener: (k, f) => suite[k] = f, registration: { showNotification: async (t, o) => vus.push([t, o]) }, clients: { matchAll: async () => [], openWindow: async u => ouverts.push(u) }, navigator: {} };
  vm.runInNewContext(fs.readFileSync(path.join(racine, 'sw.js'), 'utf8'), { self, URL, caches: {}, fetch, AbortController, setTimeout, clearTimeout, Response, console });
  const lance = async (k, e) => { let p; suite[k]({ ...e, waitUntil: x => p = x }); await p; };
  for (const genre of ['reponse', 'question', 'alerte']) await lance('push', { data: { json: () => notification({ genre, de: 'Karim' }) } });
  await lance('push', { data: null });   // un iPhone retire l'autorisation si rien ne s'affiche
  assert.deepEqual(vus.map(v => v[0]), ['Karim t’a répondu', 'Une question t’attend', 'Une alerte à lire', 'Fit ensemble']);
  const appuie = vers => lance('notificationclick', { notification: { close() {}, data: { vers } } });
  await appuie(vus[0][1].data.vers); await appuie('https://ailleurs.fr/?ouvre=aide'); assert.deepEqual(ouverts, ['https://hmgfitness.fr/?ouvre=aide', 'https://hmgfitness.fr/']);
});
test('un nouveau membre : un prénom, puis un nombre, et une arrivée n’efface pas l’autre', async () => {
  const { notification } = await envoi, n = (id, nombre) => notification({ id, genre: 'arrivee', de: 'Léa', nombre }).notification;
  assert.deepEqual([1, 2, 4].map(x => n(1, x).title), ['Léa a rejoint HMG', 'Léa et une autre personne ont rejoint HMG', 'Léa et 3 autres personnes ont rejoint HMG']);
  assert.notEqual(n(1, 1).tag, n(2, 1).tag); assert.equal(n(1, 1).navigate, 'https://hmgfitness.fr/?ouvre=membres');
});
