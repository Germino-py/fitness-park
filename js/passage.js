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

/* La page qui montre comment mettre l'appli sur l'écran d'accueil (demande de HMG du 28/12/2026) : une fois après avoir rejoint un groupe, puis depuis l'accueil et le profil.
   Depuis iOS 26, Safari range Partager derrière trois points (guide de l'iPhone d'Apple). Chrome sur Android ajoute l'appli d'un bouton quand il nous donne « invitation ». */
let invitation = null;
addEventListener('beforeinstallprompt', e => { e.preventDefault(); invitation = e; if (vue.nom === 'ecran') rendre(); });
addEventListener('appinstalled', () => { invitation = null; Api.garder('ecran', Date.now()); if (vue.nom === 'ecran') quitterEcran(); toast('C’est fait. Ouvre l’appli avec son icône.'); });
const android = () => /Android/.test(navigator.userAgent), ipad = () => /iPad/.test(navigator.userAgent) || /Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1;
function ouAjouter() {
  const u = navigator.userAgent, v = u.match(/Version\/(\d+)/);
  if (/Instagram|FBAN|FBAV|TikTok|musical_ly|BytedanceWebview|Snapchat/i.test(u)) return 'dedans';   // la page s'est ouverte dans une autre appli, qui ne sait pas faire
  if (invitation) return 'bouton'; if (ipad()) return 'ipad';
  if (iphone()) return /CriOS|FxiOS|EdgiOS|OPT\//.test(u) ? 'autre' : v && +v[1] < 26 ? 'safari' : 'points';
  return android() ? 'android' : 'ordi';
}
const touche = (i, t) => H`<span class="touche">${i ? ico(i) : ''}${t || ''}</span>`;
const GESTES_ECRAN = () => {
  const partager = [H`Touche ${touche('partage', 'Partager')}`], choisir = [H`Choisis ${touche('ajouter', 'Sur l’écran d’accueil')}`, 'Fais défiler la liste si tu ne le vois pas.'], ajouter = [H`Touche ${touche('', 'Ajouter')}`, 'Le bouton est en haut à droite.'];
  return {
    points: [[H`Touche ${touche('points')} puis ${touche('partage', 'Partager')}`, 'En bas de Safari. Si tu vois déjà Partager, touche-le directement.'], choisir, ajouter],
    safari: [[...partager, 'Le bouton est en bas de Safari.'], choisir, ajouter], ipad: [[...partager, 'Le bouton est en haut de Safari.'], choisir, ajouter],
    autre: [[...partager, 'À côté de l’adresse du site, ou dans le menu.'], choisir, ajouter],
    android: [[H`Touche ${touche('trois')}`, 'En haut à droite du navigateur.'], [H`Choisis ${touche('ajouter', 'Ajouter à l’écran d’accueil')}`, 'Ou « Installer l’application ».'], [H`Touche ${touche('', 'Installer')}`, 'L’icône arrive avec tes autres applis.']],
  }[ouAjouter()];
};
actions.ecran = () => aller('ecran');
const quitterEcran = () => aller(E.moi.coach ? 'suivi' : 'accueil', {}, true);
actions.codeNote = () => installee() || ouAjouter() === 'ordi' ? quitterEcran() : aller('ecran', { debut: true }, true);
actions.quitterEcran = () => vue.debut ? quitterEcran() : retour();
actions.installer = async () => { const i = invitation; if (!i) return; i.prompt(); const r = await i.userChoice; if (r && r.outcome === 'accepted') return; invitation = null; if (vue.nom === 'ecran') rendre(); };   // refusé : il ne resservira pas, on montre les gestes
actions.copierSite = () => copier('https://hmgfitness.fr', 'Adresse copiée.');
ecrans.ecran = () => {
  const ou = ouAjouter(), l = GESTES_ECRAN(), nav = android() ? 'Chrome' : 'Safari', suit = ['points', 'safari', 'ipad', 'bouton', 'android'].includes(ou);
  return H`<main class="${'page arrivee pret ecran ' + ou}">${vue.debut ? '' : H`<div class="tete"><button class="retour" data-a="retour" aria-label="Retour">${ico('retour')}</button></div>`}
    <div class="bureau" aria-hidden="true">${[0, 1, 2, 3, 4, 5, 6, 7].map(n => n === 5 ? H`<span class="la"><img src="icons/icone-192.png?v=3" alt=""><small>Fit ensemble</small></span>` : H`<i></i>`)}</div>
    <div class="titre"><h1>Mets l’appli sur ton écran</h1><p class="doux">${ou === 'dedans' ? `Ouvre d’abord hmgfitness.fr dans ${nav}. Ici, ton téléphone ne sait pas le faire.` : ou === 'ordi' ? 'Ouvre hmgfitness.fr sur ton téléphone, puis reviens sur cette page.' : 'Elle s’ouvre alors comme une vraie appli.'}</p></div>
    ${l ? H`<ol class="gestes">${l.map(([t, p]) => H`<li><div><b>${t}</b><small>${p}</small></div></li>`)}</ol>` : ''}
    <p class="doux note2">${suit ? 'Ton compte y sera déjà ouvert.' : 'Ton code de secours y rouvre ton compte.'}</p>
    <div class="pied">${ou === 'bouton' ? H`<button class="btn" data-a="installer">Installer l’appli</button>` : ou === 'dedans' ? H`<button class="btn" data-a="copierSite">Copier l’adresse</button>` : ''}<button class="btn v" data-a="quitterEcran">${vue.debut ? 'Plus tard' : 'J’ai compris'}</button>${ou === 'points' || ou === 'safari' ? H`<span class="versla" aria-hidden="true">${ico('bas')}</span>` : ''}</div></main>`;
};
apres.ecran = () => Api.garder('ecran', Date.now());
// un rappel discret à l'accueil, une semaine après la dernière fois qu'on a vu la page
const carteEcran = () => installee() || ouAjouter() === 'ordi' || Date.now() - (Api.lire('ecran') || 0) < 7 * JOUR_MS ? '' : H`<button class="carte" data-a="ecran"><img class="icone" src="icons/icone-192.png?v=3" alt=""><div><b>Mets l’appli sur ton écran</b><small>On te montre comment faire.</small></div>${ico('fleche')}</button>`;
