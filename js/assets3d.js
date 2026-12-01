"use strict";
if (window.HMG_PRIVE) throw new Error("HMG : accès privé");
/* =====================================================================================
   AVENTURE HMG · CHARGEUR DE MODÈLES 3D (GLB) · refonte « low-poly premium », lots 0 et 1
   - Désactivé par défaut : tant que le drapeau n'est pas mis, aucun fichier n'est chargé
     et l'Aventure reste exactement comme avant (ancienne scène = secours).
   - Activer sur un appareil : ouvrir l'appli avec ?decor=glb (mémorisé). Couper : ?decor=off.
     ?decor=test ajoute en plus la caisse de test (assets/test/) au départ de la Zone Industrielle.
   - Les chargeurs Three.js r147 (GLTFLoader, décodeur meshopt, SkeletonUtils) ne sont
     téléchargés qu'au premier besoin.
   - Si un modèle échoue (fichier absent, réseau, WebGL), on l'écrit dans la console et
     l'ancien décor reste en place : jamais d'écran cassé.
   - Les géométries et matériaux d'un modèle sont partagés entre ses copies (marqués
     userData.shared) : buildWorld() de aventure3d.js ne les libère pas en reconstruisant.
   Ne touche à aucune donnée du joueur ni à la progression.
   ===================================================================================== */
(function (W) {
  const T = W.THREE;
  const CLE = "hmg-decor";
  const VENDOR = ["js/vendor/GLTFLoader.js", "js/vendor/meshopt_decoder.js", "js/vendor/SkeletonUtils.js"];

  /* ---------- drapeau ---------- */
  function lireDrapeau() {
    let v = null;
    try {
      const q = new URLSearchParams(W.location.search).get("decor");
      if (q === "off") localStorage.removeItem(CLE);
      else if (q === "glb" || q === "test") localStorage.setItem(CLE, q);
      v = localStorage.getItem(CLE);
    } catch (e) { /* stockage bloqué : drapeau coupé */ }
    return v === "glb" || v === "test" ? v : null;
  }
  const MODE = lireDrapeau();
  const on = () => !!MODE && !!T && !!W.HMG3D && W.HMG3D.supported();

  /* ---------- chargeurs r147 à la demande ---------- */
  let vendorP = null;
  function script(src) {
    return new Promise((ok, ko) => {
      const s = document.createElement("script");
      s.src = src + "?v=r147";
      s.onload = ok;
      s.onerror = () => ko(new Error("chargement impossible : " + src));
      document.head.appendChild(s);
    });
  }
  function ready() {
    if (!vendorP) {
      vendorP = VENDOR.reduce((p, f) => p.then(() => script(f)), Promise.resolve()).then(() => {
        if (!T.GLTFLoader || !W.MeshoptDecoder || !T.SkeletonUtils) throw new Error("chargeurs GLB incomplets");
        return W.MeshoptDecoder.ready;
      });
      vendorP.catch(() => { vendorP = null; });
    }
    return vendorP;
  }

  /* ---------- chargement + cache ---------- */
  const cache = new Map();
  function preparer(root) {
    root.traverse(o => {
      if (!o.isMesh) return;
      o.castShadow = true;
      o.receiveShadow = true;
      if (o.geometry) o.geometry.userData.shared = true;
      (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => {
        if (!m) return;
        m.userData.shared = true;
        if (m.map) m.map.anisotropy = 4;
      });
    });
  }
  function load(url) {
    if (!cache.has(url)) {
      const p = ready().then(() => new Promise((ok, ko) => {
        const l = new T.GLTFLoader();
        l.setMeshoptDecoder(W.MeshoptDecoder);
        l.load(url, g => { preparer(g.scene); ok(g); }, undefined, ko);
      }));
      p.catch(e => { cache.delete(url); console.warn("HMG GLB :", url, e && e.message || e); });
      cache.set(url, p);
    }
    return cache.get(url);
  }
  // copie indépendante (os compris) d'un modèle chargé ; ses animations sont dans userData.clips
  function instance(url) {
    return load(url).then(g => {
      const o = T.SkeletonUtils.clone(g.scene);
      o.userData.clips = g.animations || [];
      o.userData.glb = url;
      return o;
    });
  }

  /* ---------- animations ---------- */
  const mixers = new Set();
  function play(obj, nom, opts) {
    const clips = obj.userData.clips || [];
    const clip = nom ? T.AnimationClip.findByName(clips, nom) : clips[0];
    if (!clip) return null;
    let mx = obj.userData.mixer;
    if (!mx) { mx = obj.userData.mixer = new T.AnimationMixer(obj); mixers.add(mx); }
    const a = mx.clipAction(clip);
    a.reset().setEffectiveWeight(1).fadeIn((opts && opts.fade) || 0.2).play();
    if (opts && opts.once) { a.setLoop(T.LoopOnce, 1); a.clampWhenFinished = true; }
    if (obj.userData.action && obj.userData.action !== a) obj.userData.action.fadeOut((opts && opts.fade) || 0.2);
    obj.userData.action = a;
    return a;
  }
  function attache(o) { while (o.parent) o = o.parent; return o.isScene; }
  function tick(dt) {
    mixers.forEach(mx => {
      const o = mx.getRoot();
      if (!attache(o)) { mx.stopAllAction(); mixers.delete(mx); o.userData.mixer = null; return; }
      mx.update(dt);
    });
  }

  W.HMGAssets = { on, mode: () => MODE, ready, load, instance, play, tick };

  /* =====================================================================================
     DÉCOR GLB PAR MONDE (lot 4 et suivants remplissent PLACEMENTS)
     Un placement : { url, step, cote: -1 gauche | 1 droite, dist: écart au chemin, h: hauteur
     voulue en mètres (le modèle est mis à l'échelle), rot: rotation Y en radians, anim: nom }
     step = numéro de séance dans le monde (0 à 9), comme le reste du jeu.
     ===================================================================================== */
  const PLACEMENTS = {
    plaine: [],   // Zone Industrielle : à remplir au lot 4 avec les modèles validés
  };
  const TEST = [{ url: "assets/test/caisse-test.glb", step: 1.5, cote: -1, dist: 2.4, h: 1.1, rot: 0.5, anim: "Saut" }];

  function poser(ctx, w, p, o) {
    const step = w * ctx.GM_PER + p.step;
    const c = ctx.pathPoint(step);
    const x = c.x + p.cote * p.dist, z = c.z;
    const box = new T.Box3().setFromObject(o), taille = box.getSize(new T.Vector3());
    const k = p.h && taille.y > 0 ? p.h / taille.y : (p.s || 1);
    o.scale.setScalar(k);
    o.position.set(x, ctx.terrainHeight(x, z) - box.min.y * k, z);
    o.rotation.y = p.rot || 0;
  }

  function build(ctx) {
    if (!on()) return;
    for (let w = ctx.range.w0; w <= ctx.range.w1; w++) {
      const liste = (PLACEMENTS[ctx.worldKey(w)] || []).concat(MODE === "test" && w === 0 ? TEST : []);
      liste.forEach(p => instance(p.url).then(o => {
        if (!ctx.current()) return;          // le monde a été reconstruit entre-temps
        poser(ctx, w, p, o);
        ctx.group.add(o);
        if (p.anim) play(o, p.anim);
        if (MODE === "test") console.info("HMG GLB posé", p.url, o.position.toArray().map(v => +v.toFixed(2)).join(" "), "échelle", +o.scale.x.toFixed(2));
      }).catch(() => { /* reste sur l'ancien décor */ }));
    }
  }

  W.HMGDecor = { on, build, tick, PLACEMENTS };
})(window);
