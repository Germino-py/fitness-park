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
  // Version des modèles : à changer à chaque mise à jour de assets/ (le site garde les .glb en cache)
  const V_MODELES = "3b";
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
        l.load(url + (url.indexOf("?") < 0 ? "?v=" + V_MODELES : ""), g => { preparer(g.scene); ok(g); }, undefined, ko);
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

  // boîte englobante réelle : pour un personnage à squelette, la boîte du fichier (pose de liaison)
  // ne correspond pas à la pose affichée ; on la calcule sur les sommets déformés par les os.
  function boite(o) {
    o.updateMatrixWorld(true);
    let skin = false;
    const b = new T.Box3(), v = new T.Vector3();
    o.traverse(m => {
      if (!m.isSkinnedMesh || !m.geometry.attributes.position) return;
      skin = true;
      m.skeleton.update();
      const n = m.geometry.attributes.position.count, pas = Math.max(1, Math.floor(n / 1500));
      for (let i = 0; i < n; i += pas) {
        v.fromBufferAttribute(m.geometry.attributes.position, i);
        m.boneTransform(i, v);
        b.expandByPoint(v.applyMatrix4(m.matrixWorld));
      }
    });
    return skin ? b : new T.Box3().setFromObject(o);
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

  W.HMGAssets = { on, mode: () => MODE, ready, load, instance, boite, play, tick };

  /* =====================================================================================
     DÉCOR GLB PAR MONDE (lot 4 et suivants remplissent PLACEMENTS)
     Un placement : { url, step, cote: -1 gauche | 1 droite, dist: écart au chemin, h: hauteur
     voulue en mètres (le modèle est mis à l'échelle), rot: rotation Y en radians, anim: nom }
     step = numéro de séance dans le monde (0 à 9), comme le reste du jeu.
     ===================================================================================== */
  // Échelle « diorama » : bâtiments à 0,55 (1 m = 0,55 unité), personnages à ~2,2 unités de haut.
  // r = rayon occupé (unités) : les petits décors aléatoires de l'ancienne scène s'écartent de cette zone.
  const B = "assets/buildings/", C = "assets/characters/", P = "assets/props/";
  const PLACEMENTS = {
    plaine: [   // Zone Industrielle : snack au départ, supermarché + parking, entrepôt, salle HMG au bout
      { url: B + "snack-tacos-2000.glb",       step: 0.35, cote: -1, dist: 8.0,  s: 0.55, rot: 0.75,  r: 4.5 },
      { url: B + "supermarche-prix-malin.glb", step: 2.6,  cote: 1,  dist: 11.0, s: 0.55, rot: -0.6,  r: 7.5 },
      { url: P + "parking-4-places.glb",       step: 4.1,  cote: 1,  dist: 7.5,  s: 0.55, rot: -0.35, r: 3.5 },
      { url: B + "entrepot.glb",               step: 5.6,  cote: -1, dist: 10.5, s: 0.55, rot: 0.65,  r: 6.5 },
      { url: B + "salle-hmg.glb",              step: 9.7,  cote: 1,  dist: 7.5,  s: 0.6,  rot: -0.3,  r: 6.5 },
      { url: C + "pnj-casual.glb",   step: 0.9, cote: -1, dist: 3.1, h: 2.1, rot: 1.2,  anim: "Wave" },
      { url: C + "pnj-debardeur.glb",step: 3.3, cote: 1,  dist: 3.6, h: 2.1, rot: -1.0, anim: "Idle" },
      { url: C + "pnj-ouvrier.glb",  step: 5.5, cote: -1, dist: 3.4, h: 2.1, rot: 0.9,  anim: "Interact" },
      { url: C + "pnj-sportive.glb", step: 8.4, cote: -1, dist: 3.2, h: 2.1, rot: 1.0,  anim: "Idle" },
    ],
  };
  // true si un petit décor de l'ancienne scène tomberait dans un bâtiment GLB (même côté, zone r)
  function occupe(cle, stepDansMonde, cote, dist, STEP_Z) {
    return (PLACEMENTS[cle] || []).some(p => p.r && p.cote === cote &&
      Math.abs(stepDansMonde - p.step) * (STEP_Z || 5.4) < p.r + 1.5 && Math.abs(dist - p.dist) < p.r + 1.5);
  }
  const TEST = [{ url: "assets/test/caisse-test.glb", step: 1.5, cote: -1, dist: 2.4, h: 1.1, rot: 0.5, anim: "Saut" }];

  function poser(ctx, w, p, o) {
    const step = w * ctx.GM_PER + p.step;
    const c = ctx.pathPoint(step);
    const x = c.x + p.cote * p.dist, z = c.z;
    const box = boite(o), taille = box.getSize(new T.Vector3());
    const k = p.h && taille.y > 0 ? p.h / taille.y : (p.s || 1);
    o.scale.setScalar(k);
    // sol : le point le plus bas sous l'emprise (un bâtiment ne flotte jamais au-dessus d'une pente)
    const ex = taille.x * k * 0.45, ez = taille.z * k * 0.45;
    let y = ctx.terrainHeight(x, z);
    if (!p.h) [[-ex, -ez], [ex, -ez], [-ex, ez], [ex, ez]].forEach(([dx, dz]) => { y = Math.min(y, ctx.terrainHeight(x + dx, z + dz)); });
    o.position.set(x, y - box.min.y * k - (p.h ? 0 : 0.05), z);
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


  /* =====================================================================================
     HÉROS GLB (lot 3) : homme / femme Quaternius retouchés, 6 paliers en shape keys
     (tacos, gros, petit, sec, massif, colosse ; base = sec), homme en débardeur au palier Colosse.
     Le robot garde le modèle actuel. aventure3d.js garde la main sur la position, le saut, la rotation.
     ===================================================================================== */
  const PALIERS = ["tacos", "gros", "petit", "sec", "massif", "colosse"];
  function heroUrl(hero, lv) {
    if (hero === "femme" || hero === "elle") return C + (lv >= 5 ? "heros-femme-brassiere.glb" : "heros-femme.glb");
    if (hero === "homme" || hero === "lui" || !hero) return C + (lv >= 5 ? "heros-homme-debardeur.glb" : "heros-homme.glb");
    return null;
  }
  function heroLoad(url, lv, hauteur) {
    return instance(url).then(o => {
      const box = boite(o), h = box.getSize(new T.Vector3()).y || 1;
      const k = (hauteur || 2.35) / h;
      o.scale.setScalar(k);
      o.position.y = -box.min.y * k;
      const wrap = new T.Group();
      wrap.add(o);
      const morphs = [];
      o.traverse(m => {
        if (!m.isMesh) return;
        m.frustumCulled = false;          // os + formes : la boîte d'origine ne suit pas
        m.userData.isHero = true;
        if (m.morphTargetDictionary && m.morphTargetInfluences) morphs.push(m);
      });
      wrap.userData = { glb: url, inner: o, morphs, lv: -1, anim: "" };
      heroUpdate(wrap, lv, false, 1, true);
      return wrap;
    });
  }
  // dt en secondes ; « net » = sans transition (premier affichage)
  function heroUpdate(wrap, lv, walking, dt, net) {
    const u = wrap && wrap.userData;
    if (!u || !u.glb) return;
    const cible = PALIERS[Math.max(0, Math.min(5, lv | 0))];
    const a = net ? 1 : Math.min(1, dt * 3.2);   // ~0,8 s pour changer de palier
    u.morphs.forEach(m => {
      const d = m.morphTargetDictionary, inf = m.morphTargetInfluences;
      PALIERS.forEach(n => { if (d[n] != null) inf[d[n]] += ((n === cible ? 1 : 0) - inf[d[n]]) * a; });
    });
    u.lv = lv;
    const anim = walking ? "Walk" : "Idle";
    if (u.anim !== anim) { u.anim = anim; play(u.inner, anim, { fade: 0.25 }); }
  }
  function heroWave(wrap) {
    const u = wrap && wrap.userData;
    if (!u || !u.glb) return;
    const clip = (u.inner.userData.clips || []).some(c => c.name === "Cheer") ? "Cheer" : "Wave";
    const a = play(u.inner, clip, { once: true, fade: 0.2 });
    u.anim = clip;
    if (a) setTimeout(() => { if (u.anim === clip) { u.anim = ""; } }, 1800);
  }
  W.HMGHeroGLB = { on, url: heroUrl, load: heroLoad, update: heroUpdate, wave: heroWave };

  W.HMGDecor = { on, build, tick, occupe, PLACEMENTS };
})(window);
