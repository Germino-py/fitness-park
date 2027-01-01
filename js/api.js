'use strict';
/* Le lien avec la base (Supabase, Paris). Une seule fonction est ouverte au site : hmg(op, t, a), décrite dans serveur/hmg.sql.
   La clé ci-dessous est publique par nature : sans le jeton secret du téléphone, elle ne donne accès à rien. */
const Api = (() => {
  const local = ['localhost', '127.0.0.1'].includes(location.hostname) && !!location.port;   // sans port, c'est l'appli mobile
  const base = local ? location.origin + '/supabase' : 'https://yxkudultggrcsphxguud.supabase.co';
  const cle = 'sb_publishable_b6NTouZNiIeD4S0DF5nLlQ_TK2kJZt5';
  const entetes = { apikey: cle, authorization: 'Bearer ' + cle };
  const lire = (k, d = null) => { try { const v = localStorage.getItem('hmgeq-' + k); return v == null ? d : JSON.parse(v); } catch { return d; } };
  const garder = (k, v) => { try { v == null ? localStorage.removeItem('hmgeq-' + k) : localStorage.setItem('hmgeq-' + k, JSON.stringify(v)); return true; } catch { return false; } };

  // rend toujours un objet ; {err:'reseau'} si la base n'a pas répondu
  async function appel(op, a = {}, delai = 15000, t = lire('jeton')) {
    const arret = new AbortController(), minuteur = setTimeout(() => arret.abort(), delai);
    try {
      const r = await fetch(base + '/rest/v1/rpc/hmg', { method: 'POST', signal: arret.signal, cache: 'no-store', credentials: 'omit', referrerPolicy: 'no-referrer',
        headers: { apikey: cle, 'content-type': 'application/json' }, body: JSON.stringify({ op, t, a }) });
      const x = r.ok ? await r.json() : null; if (!r.ok && op !== 'panne' && moi.surErreur) moi.surErreur(r.status, op);
      return x && typeof x === 'object' ? x : { err: 'reseau' };
    } catch { return { err: 'reseau' }; } finally { clearTimeout(minuteur); }
  }

  // un envoi dont personne n'attend la réponse : il survit à la fermeture de la page, et son échec ne se voit nulle part. Rend la réponse, ou rien
  async function glisser(op, a = {}, t = lire('jeton')) {
    try {
      const r = await fetch(base + '/rest/v1/rpc/hmg', { method: 'POST', keepalive: true, cache: 'no-store', credentials: 'omit', referrerPolicy: 'no-referrer', headers: { apikey: cle, 'content-type': 'application/json' }, body: JSON.stringify({ op, t, a }) });
      return r.ok ? await r.json() : null;
    } catch { return null; }
  }

  const videoUrl = nom => base + '/storage/v1/object/public/hmg-videos/' + encodeURIComponent(nom);
  const typesVideo = { 'video/mp4': 'mp4', 'video/quicktime': 'mov', 'video/webm': 'webm' };
  // dépose une vidéo ; avance(0 à 1) suit l'envoi ; rend {nom} ou {err}
  async function deposer(fichier, avance) {
    const ext = typesVideo[fichier.type];
    if (!ext) return { err: 'format' };
    if (fichier.size > 41943040) return { err: 'lourd' };
    const place = await appel('video_place', { ext });
    if (place.err) return place;
    const ok = await new Promise(fin => {
      const x = new XMLHttpRequest();
      x.open('POST', base + '/storage/v1/object/hmg-videos/' + place.nom);
      for (const k in entetes) x.setRequestHeader(k, entetes[k]);
      x.setRequestHeader('content-type', fichier.type);
      x.setRequestHeader('cache-control', 'max-age=31536000');
      x.upload.onprogress = e => e.lengthComputable && avance(e.loaded / e.total);
      x.onload = () => fin(x.status >= 200 && x.status < 300); x.onerror = x.ontimeout = () => fin(false);
      x.timeout = 300000; x.send(fichier);
    });
    if (!ok) return { err: 'reseau' };
    const prete = await appel('video_prete', { nom: place.nom });
    return prete.err ? prete : { nom: place.nom };
  }
  const jeter = nom => fetch(base + '/storage/v1/object/hmg-videos/' + encodeURIComponent(nom), { method: 'DELETE', headers: entetes }).catch(() => {});

  const moi = { appel, glisser, lire, garder, videoUrl, deposer, jeter, local, surErreur: null }; return moi;
})();
