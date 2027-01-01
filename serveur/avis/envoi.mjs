// Le Web Push sans bibliothèque : chiffrer pour un seul téléphone (RFC 8291), signer pour Apple, Google ou Mozilla (RFC 8292), et les mots de chaque notification.
// Du Web Crypto seulement : le même fichier tourne dans la fonction Supabase et dans outils/tests/avis.test.js.
const SITE = 'https://hmgfitness.fr/', C = globalThis.crypto.subtle, EC = { name: 'ECDH', namedCurve: 'P-256' }, SIGNE = { name: 'ECDSA', namedCurve: 'P-256' };
const mots = s => new TextEncoder().encode(s), b64 = o => btoa(String.fromCharCode(...new Uint8Array(o))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=/g, '');
export const octets = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
const colle = (...l) => { const r = new Uint8Array(l.reduce((n, x) => n + x.length, 0)); let i = 0; for (const x of l) { r.set(x, i); i += x.length; } return r; };
const hkdf = async (sel, cle, info, n) => new Uint8Array(await C.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt: sel, info }, await C.importKey('raw', cle, 'HKDF', false, ['deriveBits']), n * 8));

// une notification dit qui et quoi, jamais le contenu du message : elle peut s'afficher sur un écran verrouillé
const MOTS = {
  reponse: de => [`${de} t’a répondu`, 'Touche pour lire sa réponse.', 'aide'],
  carnet: de => [`${de} a relu ta séance`, 'Touche pour voir son avis.', 'aide'],
  question: de => ['Une question t’attend', `${de} a besoin d’aide.`, 'aide'],
  relire: de => [`${de} te demande ton avis`, 'Sa séance attend ta réponse.', 'aide'],
  alerte: () => ['Une alerte à lire', 'Elle est dans ton espace responsable.', 'bureau'],
  candidature: de => ['Une candidature à lire', `${de} veut devenir Mentor HMG.`, 'bureau'],
  arrivee: (de, n) => [n > 1 ? `${de} et ${n === 2 ? 'une autre personne' : n - 1 + ' autres personnes'} ont rejoint HMG` : `${de} a rejoint HMG`, n > 1 ? 'Touche pour voir les nouveaux membres.' : 'Touche pour voir sa fiche dans tes membres.', 'membres'],
  essai: () => ['C’est prêt', 'On te préviendra ici.', 'accueil'],
};
// « web_push: 8030 » : un iPhone récent affiche la notification lui-même ; les autres téléphones passent par sw.js, qui lit la même chose
// une arrivée ne remplace pas la précédente sur l'écran : chacune garde sa place
export function notification({ id, genre, de, nombre }) {
  const [title, body, ouvre] = (MOTS[genre] || MOTS.essai)(de || 'Quelqu’un', nombre || 1);
  return { web_push: 8030, notification: { title, body, lang: 'fr', tag: genre === 'arrivee' ? genre + '-' + id : genre, navigate: SITE + '?ouvre=' + ouvre } };
}

export async function nouvellesCles() {
  const p = await C.generateKey(SIGNE, true, ['sign', 'verify']);
  return { publique: b64(await C.exportKey('raw', p.publicKey)), privee: JSON.stringify(await C.exportKey('jwk', p.privateKey)) };
}
export async function signer(cles, adresse, maintenant = Date.now()) {
  const x = b64(mots(JSON.stringify({ typ: 'JWT', alg: 'ES256' }))) + '.' + b64(mots(JSON.stringify({ aud: new URL(adresse).origin, exp: Math.floor(maintenant / 1000) + 12 * 3600, sub: SITE })));
  const s = await C.sign({ name: 'ECDSA', hash: 'SHA-256' }, await C.importKey('jwk', JSON.parse(cles.privee), SIGNE, false, ['sign']), mots(x));
  return `vapid t=${x}.${b64(s)}, k=${cles.publique}`;
}
// « fixe » ne sert qu'à vérifier l'exemple de la norme
export async function chiffrer(texte, tel, fixe = {}) {
  const lui = octets(tel.p256dh), nous = fixe.cles || await C.generateKey(EC, true, ['deriveBits']), notre = new Uint8Array(await C.exportKey('raw', nous.publicKey)), sel = fixe.sel || crypto.getRandomValues(new Uint8Array(16));
  const secret = new Uint8Array(await C.deriveBits({ name: 'ECDH', public: await C.importKey('raw', lui, EC, false, []) }, nous.privateKey, 256));
  const base = await hkdf(octets(tel.auth), secret, colle(mots('WebPush: info\0'), lui, notre), 32);
  const cle = await C.importKey('raw', await hkdf(sel, base, mots('Content-Encoding: aes128gcm\0'), 16), 'AES-GCM', false, ['encrypt']);
  const dit = new Uint8Array(await C.encrypt({ name: 'AES-GCM', iv: await hkdf(sel, base, mots('Content-Encoding: nonce\0'), 12) }, cle, colle(mots(texte), [2])));
  return colle(sel, [0, 0, 16, 0], [notre.length], notre, dit);
}
// rend 'parti', 'mort' (ce téléphone n'en veut plus) ou 'raté' (à refaire)
export async function envoyer(cles, tel, avis, appel = fetch) {
  const r = await appel(tel.endpoint, { method: 'POST', redirect: 'manual', signal: AbortSignal.timeout(10_000), body: await chiffrer(JSON.stringify(notification(avis)), tel),
    headers: { authorization: await signer(cles, tel.endpoint), 'content-encoding': 'aes128gcm', 'content-type': 'application/octet-stream', ttl: '86400', urgency: 'high' } });
  await r.body?.cancel(); return r.status >= 200 && r.status < 300 ? 'parti' : r.status === 404 || r.status === 410 ? 'mort' : 'raté ' + r.status;
}
