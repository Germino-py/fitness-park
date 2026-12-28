'use strict';
/* De Safari à l'écran d'accueil sans se reconnecter. Un iPhone donne à l'icône une mémoire à part, vide : le compte ouvert dans Safari n'y est pas.
   Mais depuis iOS 17.2, il y copie les cookies du site au moment de l'ajout. Safari garde donc un laissez-passer dans un cookie, et l'icône l'échange
   contre sa propre clé à la première ouverture, puis l'efface. Les réglages du téléphone voyagent avec, chiffrés : leur clé est dans la base, qui ne les voit pas.
   Android n'en a pas besoin, l'icône y partage la mémoire du navigateur. */
const JOUR_MS = 864e5, chezApple = () => /Apple/.test(navigator.vendor || '');
const lireCookie = nom => (document.cookie.split('; ').find(c => c.startsWith(nom + '=')) || '').slice(nom.length + 1);
const poserCookie = (nom, v) => { document.cookie = `${nom}=${v}; Path=/; Max-Age=${v ? 604800 : 0}; SameSite=Strict; Secure`; };
const enBase64 = o => btoa(String.fromCharCode(...o)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''), deBase64 = t => Uint8Array.from(atob(t.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
const cleDuSac = cle => crypto.subtle.importKey('raw', Uint8Array.from(cle.match(/../g), x => parseInt(x, 16)), 'AES-GCM', false, ['encrypt', 'decrypt']);
async function fermerSac(cle, sac) { const iv = crypto.getRandomValues(new Uint8Array(12)), x = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await cleDuSac(cle), new TextEncoder().encode(JSON.stringify(sac))); return enBase64([...iv, ...new Uint8Array(x)]); }
async function ouvrirSac(cle, t) { try { const o = deBase64(t); return JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: o.slice(0, 12) }, await cleDuSac(cle), o.slice(12)))); } catch { return {}; } }

/* Dans Safari : le laissez-passer est toujours prêt, parce qu'on ne sait pas quand la personne ajoute l'icône. */
const DU_SAC = ['code', 'jours', 'niveau', 'rodage', 'aussi', 'efforts'], DU_TELEPHONE = ['theme', 'modele', 'discret', 'court'];
let passeEnCours = false, sacPose = '';
async function donnerPasse() {
  if (passeEnCours || !chezApple() || installee()) return; passeEnCours = true;
  try {
    // pas encore de compte : l'invitation suffit, l'icône reprendra les questions
    if (!E || !jeton()) { if (Api.lire('passe')) Api.garder('passe', null); if (lireCookie('passe')) poserCookie('passe', ''); sacPose = ''; const i = Api.lire('invite') || (Api.lire('nouveau') || {}).code || ''; if (i !== lireCookie('invite')) poserCookie('invite', i); return; }
    if (lireCookie('invite')) poserCookie('invite', '');
    // un responsable qui essaie un autre mode passe avec son vrai compte : l'icône rouvre ensuite le mode
    const chef = comptes().responsable || { ...Object.fromEntries(DU_COMPTE.map(k => [k, Api.lire(k)])), etat: E }, de = chef.etat.moi.id;
    let p = Api.lire('passe'); if (p && p.de !== de) p = null;
    if (!p || Date.now() - p.le > JOUR_MS) {   // le même est prolongé : une icône ajoutée hier doit encore s'ouvrir
      const r = await Api.appel('icone', p ? { passe: p.passe } : {}, 15000, chef.jeton); if (r.err) return;
      p = { ...p, ...r, de, le: Date.now() }; sacPose = ''; if (!Api.garder('passe', p)) return;
    }
    const sac = { mode: role(), compte: Object.fromEntries(DU_SAC.map(k => [k, chef[k]])), tel: Object.fromEntries(DU_TELEPHONE.map(k => [k, Api.lire(k)])) }, sig = JSON.stringify(sac);
    if (sig === sacPose && lireCookie('passe')) return;
    let x = await fermerSac(p.cle, sac); if (x.length > 3500) { sac.compte.efforts = null; x = await fermerSac(p.cle, sac); }   // un cookie s'arrête à 4 Ko
    if (jeton()) { poserCookie('passe', p.passe + '.' + x); sacPose = sig; }
  } finally { passeEnCours = false; }
}

/* Dans l'appli de l'écran d'accueil, à la première ouverture. Rend vrai si le compte est là. */
ecrans.passage = () => entree('On ouvre ton compte', 'Une seconde.', '');
async function recevoirPasse() {
  if (!installee() || jeton() || nouveau()) return false;
  const i = lireCookie('invite'); if (i) { poserCookie('invite', ''); Api.garder('invite', i); }
  const [passe, x] = lireCookie('passe').split('.'); if (!passe) return false;
  vue = { nom: 'passage' }; rendre();
  const r = await Api.appel('icone_ouvrir', { passe });
  if (r.err) { if (r.err !== 'reseau') poserCookie('passe', ''); vue = { nom: 'porte' }; return false; }   // sans réseau, il attend la prochaine fois
  const sac = x ? await ouvrirSac(r.cle, x) : {};
  entrer(r); poserCookie('passe', '');
  for (const k of DU_SAC) if (sac.compte && sac.compte[k] != null) Api.garder(k, sac.compte[k]);
  for (const k of DU_TELEPHONE) if (sac.tel && sac.tel[k] != null) Api.garder(k, sac.tel[k]);
  if (E.moi.coach && MODES[sac.mode] && sac.mode !== 'responsable') await actions.mode(sac.mode);
  if (vue.nom === 'passage') aller(E.moi.coach ? 'suivi' : 'accueil', {}, true);
  toast('Ton compte t’a suivi.'); return true;
}
addEventListener('online', () => { if (!jeton() && lireCookie('passe')) demarrer(); });
