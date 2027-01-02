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
const DU_SAC = ['code', 'jours', 'niveau', 'rodage', 'aussi', 'efforts', 'badgesVus', 'quota', 'avance', 'visite', 'allure', 'avatar', 'parcours', 'souple', 'debutCompte'], DU_TELEPHONE = ['theme', 'modele', 'sansVibration', 'court', 'progresGuide', 'etapes', 'origine', 'venu', 'finies'];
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

/* La page qui montre comment mettre l'appli sur l'écran d'accueil (demande de HMG du 28/12/2026) : une seule fois par navigateur, juste après avoir rejoint un groupe ou rouvert son compte. Ni rappel, ni bouton dans le profil (il l'a demandé le même jour).
   Elle ne revient que pour un iPhone qui veut les notifications : il les refuse à une appli qui n'est pas sur l'écran.
   Depuis iOS 26, Safari range Partager derrière trois points (guide de l'iPhone d'Apple). Chrome sur Android ajoute l'appli d'un bouton quand il nous donne « invitation ». */
let invitation = null;
addEventListener('beforeinstallprompt', e => { e.preventDefault(); invitation = e; if (vue.nom === 'ecran') rendre(); });
addEventListener('appinstalled', () => { invitation = null; Api.garder('ecran', Date.now()); if (vue.nom === 'ecran') quitterEcran(); toast('C’est fait. Ouvre l’appli avec son icône.'); });
const android = () => /Android/.test(navigator.userAgent), ipad = () => /iPad/.test(navigator.userAgent) || /Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1;
const navigateur = () => android() ? 'Chrome' : 'Safari';
/* Un lien touché dans Snapchat ou Instagram s'ouvre à l'intérieur : l'appli y marche, mais on ne peut pas la mettre sur l'écran, et Safari ne connaît pas le compte créé là.
   On propose donc de sortir avant les questions. Snapchat n'ouvre pas toujours Safari quand on le demande : l'invitation est copiée d'abord, et une feuille dit où la coller. */
const autreAppli = () => (Object.entries({ Snapchat: /Snapchat/i, Instagram: /Instagram/i, TikTok: /TikTok|musical_ly|Bytedance/i, Messenger: /Messenger/i, Facebook: /FBAN|FBAV/ }).find(([, r]) => r.test(navigator.userAgent)) || [''])[0];
const invitationIci = () => (Api.local ? location.origin + location.pathname : lienAppli()) + '#e=' + porte.code;
async function copierIci() { try { await navigator.clipboard.writeText(invitationIci()); return true; } catch { return false; } }
actions.sortirIci = async () => {
  const copie = await copierIci(); if (iphone() && !Api.local) location.href = 'x-safari-' + invitationIci();
  await new Promise(f => setTimeout(f, iphone() ? 900 : 0)); if (!document.hidden && vue.nom === 'rejoindre') ouvrir({ nom: 'sortirIci', copie });
};
actions.recopierIci = async () => { feuille.copie = await copierIci(); rendre(); toast(feuille.copie ? 'Invitation copiée.' : 'Appuie longtemps sur l’adresse pour la copier.'); };
feuilles.sortirIci = () => H`<h2>Ouvre ton invitation dans ${navigateur()}</h2>${feuille.copie ? '' : H`<div class="code petit">${invitationIci()}</div>`}
  <ol class="gestes"><li><div><b>${feuille.copie ? 'Ton invitation est copiée' : 'Copie l’adresse ci-dessus'}</b></div></li><li><div><b>Ouvre ${navigateur()}</b></div></li><li><div><b>Colle-la dans la barre d’adresse</b></div></li></ol>
  <button class="btn" data-a="recopierIci">${feuille.copie ? 'Copier encore' : 'Copier'}</button><button class="btn v" data-a="suite">Continuer dans ${autreAppli()}</button>`;
function ouAjouter() {
  const u = navigator.userAgent, v = u.match(/Version\/(\d+)/);
  if (autreAppli()) return 'dedans';   // la page s'est ouverte dans une autre appli, qui ne sait pas faire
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
    dedans: codeLisible() && [[H`Copie ton code ${touche('', codeLisible())}`, 'Il rouvre ton compte partout.'], [`Ouvre hmgfitness.fr dans ${navigateur()}`], ['Touche « J’ai déjà un compte »', 'Colle ton code, puis ajoute l’appli à ton écran.']],
    autre: [[...partager, 'À côté de l’adresse du site, ou dans le menu.'], choisir, ajouter],
    android: [[H`Touche ${touche('trois')}`, 'En haut à droite du navigateur.'], [H`Choisis ${touche('ajouter', 'Ajouter à l’écran d’accueil')}`, 'Ou « Installer l’application ».'], [H`Touche ${touche('', 'Installer')}`, 'L’icône arrive avec tes autres applis.']],
  }[ouAjouter()];
};
actions.ecran = () => aller('ecran');
const quitterEcran = () => aller(E.moi.coach ? 'suivi' : 'accueil', {}, true);
const bienvenue = () => installee() || ouAjouter() === 'ordi' || Api.lire('ecran') ? quitterEcran() : aller('ecran', { debut: true }, true);
actions.quitterEcran = () => vue.debut ? quitterEcran() : retour();
actions.installer = async () => { const i = invitation; if (!i) return; i.prompt(); const r = await i.userChoice; if (r && r.outcome === 'accepted') return; invitation = null; if (vue.nom === 'ecran') rendre(); };   // refusé : il ne resservira pas, on montre les gestes
ecrans.ecran = () => {
  const ou = ouAjouter(), l = GESTES_ECRAN(), suit = ['points', 'safari', 'ipad', 'bouton', 'android'].includes(ou);
  return H`<main class="${'page arrivee pret ecran ' + ou}">${vue.debut ? '' : H`<div class="tete"><button class="retour" data-a="retour" aria-label="Retour">${ico('retour')}</button></div>`}
    <div class="bureau" aria-hidden="true">${[0, 1, 2, 3, 4, 5, 6, 7].map(n => n === 5 ? H`<span class="la"><img src="icons/icone-192.png?v=3" alt=""><small>Fit ensemble</small></span>` : H`<i></i>`)}</div>
    <div class="titre"><h1>Mets l’appli sur ton écran</h1><p class="doux">${ou === 'dedans' ? `Tu es dans ${autreAppli()}, qui ne sait pas le faire. Passe par ${navigateur()}.` : ou === 'ordi' ? 'Ouvre hmgfitness.fr sur ton téléphone, puis reviens sur cette page.' : 'Elle s’ouvre alors comme une vraie appli.'}</p></div>
    ${l ? H`<ol class="gestes">${l.map(([t, p]) => H`<li><div><b>${t}</b>${p ? H`<small>${p}</small>` : ''}</div></li>`)}</ol>` : ''}
    ${ou === 'dedans' && l ? '' : H`<p class="doux note2">${suit ? 'Ton compte y sera déjà ouvert.' : 'Ton code de secours y rouvre ton compte.'}</p>`}
    <div class="pied">${ou === 'bouton' ? H`<button class="btn" data-a="installer">Installer l’appli</button>` : ou === 'dedans' && l ? H`<button class="btn" data-a="copierCode">Copier mon code</button>` : ''}<button class="btn v" data-a="quitterEcran">${vue.debut ? 'Continuer' : 'J’ai compris'}</button>${ou === 'points' || ou === 'safari' ? H`<span class="versla" aria-hidden="true">${ico('bas')}</span>` : ''}</div></main>`;
};
apres.ecran = () => Api.garder('ecran', Date.now());
