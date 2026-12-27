'use strict';
/* Les notifications : une réponse pour qui a demandé, une question pour qui aide, une alerte pour le responsable. serveur/avis/ les envoie, sw.js les affiche.
   On ne les propose jamais à l'ouverture, seulement là où elles servent : après une question, et là où on aide. Un refus dans la fenêtre du téléphone est presque
   définitif, donc notre écran passe d'abord. Un iPhone ne les accepte que si l'appli est sur l'écran d'accueil. */
const avisPeut = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
const etatAvis = () => !E || !E.avis ? 'absent' : avisPeut() ? Notification.permission === 'denied' ? 'bloque' : Notification.permission === 'granted' && Api.lire('avis') ? 'oui' : 'non' : iphone() && !installee() ? 'installer' : 'absent';
const aProposer = () => ['non', 'installer'].includes(etatAvis()) && Date.now() - (Api.lire('avisPlus') || 0) > 7 * 864e5;
const reglageAvis = () => etatAvis() === 'absent' ? '' : reglage2('prevenir', 'Notifications', etatAvis() === 'oui');
const cartePrevenir = () => aProposer() ? H`<button class="carte" data-a="prevenir">${ico('cloche')}<div><b>Allumer les notifications</b><small>${aideur() ? 'Dès qu’une question attend.' : 'Dès qu’on te répond, même appli fermée.'}</small></div>${ico('fleche')}</button>` : '';
// dans le fil d'aide, seulement quand la dernière question attend encore
function dessinerAvis() { const z = $('#prevenir'), d = (fil.liste || []).at(-1); if (!z) return; const x = d && d.m === E.moi.id ? cartePrevenir() : ''; if (!!x !== !!z.firstChild) z.innerHTML = x ? x.s : ''; }

actions.prevenir = () => { if (etatAvis() !== 'oui') return ouvrir({ nom: 'prevenir' }); couperAvis(); };
feuilles.prevenir = () => {
  const etat = etatAvis(), fin = H`<button class="btn v" data-a="fermer">Fermer</button>`;
  if (etat === 'installer') return H`<h2>D’abord, ton écran d’accueil</h2><p class="doux">Sur iPhone, seule une appli posée sur l’écran d’accueil peut te prévenir.</p>
    <ol class="etapes"><li>Copie ton code de secours.${codeLisible() ? H`<button class="puce s" data-a="copierCode">Copier</button>` : ''}</li><li>Dans Safari, touche Partager, puis « Sur l’écran d’accueil ».</li><li>Ouvre l’appli avec son icône. Touche « J’ai déjà un compte » et colle ton code.</li><li>Dans ton profil, allume les notifications.</li></ol><button class="btn v" data-a="prevenirPlus">Plus tard</button>`;
  if (etat === 'bloque') return H`<h2>Ton téléphone les bloque</h2><p class="doux">${iphone() ? 'Ouvre les Réglages de l’iPhone, puis Notifications, puis « Fit ensemble », et autorise-les.' : 'Ouvre les réglages de ton navigateur, puis Notifications, et autorise hmgfitness.fr.'} Reviens ensuite ici.</p>${fin}`;
  if (etat !== 'non') return H`<h2>Notifications</h2><p class="doux">Ce navigateur ne sait pas te prévenir. Essaie depuis ton téléphone.</p>${fin}`;
  const [titre, mot, texte] = E.moi.coach ? ['Une question t’attend', 'Un débutant a besoin d’aide.', 'Une question, une candidature ou une alerte. La nuit, seulement les alertes graves.']
    : E.moi.assistant ? ['Une question t’attend', 'Un débutant a besoin d’aide.', 'Quand un débutant attend une réponse. Jamais entre 23 h et 7 h 30.'] : ['On t’a répondu', 'Touche pour lire sa réponse.', 'Quand un assistant te répond, et c’est tout. Tu peux ranger ton téléphone.'];
  return H`<h2>On te prévient ?</h2><div class="apercu" aria-hidden="true"><img src="icons/icone-192.png?v=3" alt=""><div><b>${titre}</b><small>${mot}</small></div><small>maintenant</small></div>
    <p style="font-size:17px">${texte}</p><p class="doux">Tes messages ne s’affichent pas sur l’écran verrouillé.</p><button class="btn" data-a="prevenirOui">Oui, préviens-moi</button><button class="btn v" data-a="prevenirPlus">Pas maintenant</button>`;
};
actions.prevenirPlus = () => { Api.garder('avisPlus', Date.now()); fermer(); };

const cleAvis = () => Uint8Array.from(atob(E.avis.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
const memeCle = s => { const a = s.options && s.options.applicationServerKey; return !a || String(new Uint8Array(a)) === String(cleAvis()); };
// le service worker n'est pas là tout de suite à la première visite, et jamais dans certains navigateurs privés
const veilleur = () => Promise.race([navigator.serviceWorker.ready, new Promise((_, non) => setTimeout(() => non(new Error('service worker absent')), 8000))]);
async function abonner(essai) {
  const r = await veilleur(); let s = await r.pushManager.getSubscription();
  if (s && !memeCle(s)) { await s.unsubscribe(); s = null; }
  s ||= await r.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: cleAvis() });
  if (!essai && Api.lire('avis') === s.endpoint) return {};
  const { endpoint, keys } = s.toJSON(), x = await Api.appel('avis', { avis: { endpoint, p256dh: keys.p256dh, auth: keys.auth }, essai: !!essai });
  if (!x.err) Api.garder('avis', endpoint); return x;
}
actions.prevenirOui = async () => {
  let p; try { p = await Notification.requestPermission(); } catch { p = 'denied'; }
  if (p === 'denied') return dessinerFeuille(); if (p !== 'granted') return;
  try { const x = await abonner(true); if (probleme(x)) return; } catch (e) { return toast('Ton navigateur n’a pas pu les allumer. Réessaie dans un instant.'); }
  Api.garder('avisPlus', null); fermer(); toast('C’est allumé. Une première notification arrive.');
};
async function couperAvis() {
  const x = await Api.appel('avis', { avis: null }); if (probleme(x)) return; Api.garder('avis', null);
  // un autre compte de ce téléphone (les modes du responsable) peut encore s'en servir
  if (!Object.values(comptes()).some(c => c.avis)) try { const s = await (await veilleur()).pushManager.getSubscription(); if (s) await s.unsubscribe(); } catch { /* la base n'enverra plus rien */ }
  dessinerFeuille(); toast('Les notifications sont coupées.');
}
// à l'ouverture : le navigateur change parfois l'adresse de lui-même
const revoirAvis = () => { if (etatAvis() === 'oui') abonner().catch(() => {}); };

/* un appui sur une notification ouvre l'endroit dont elle parle */
async function ouvrirAvis(v) {
  if (!jeton() || !E) return; await rafraichir(); if (!E) return;
  if (v === 'bureau' && E.moi.coach) return aller('bureau');
  if (v === 'aide') return cours && !aideur() ? aller('joue') : aller('aide');   // pendant une séance, la réponse s'affiche dedans
}
if ('serviceWorker' in navigator) navigator.serviceWorker.addEventListener('message', e => { if (e.data && e.data.ouvre) ouvrirAvis(e.data.ouvre); });
