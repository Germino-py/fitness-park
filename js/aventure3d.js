"use strict";
if (window.HMG_PRIVE) throw new Error("HMG : accès privé");
/* =====================================================================================
   AVENTURE HMG · MOTEUR 3D TEMPS RÉEL (Three.js, 100 % embarqué hors-ligne)
   Remplace la carte SVG 2D par un véritable diorama 3D interactif :
   - Terrain continu sculpté avec relief, rivières/lave/lacs animés et transition par monde
   - Route 3D en relief avec rail d'énergie Volt, dalles octogonales et coffres 3D
   - Monuments et décors 3D (Tour Eiffel, Louvre, Arc, Sacré-Cœur, Mont-Saint-Michel,
     Pont du Gard, Mont Blanc, Puy de Dôme, Ariane 6, planètes, arbres, cristaux…)
   - Héros Chibi Volt et fantômes du classement montés sur socles 3D avec ombres
   - Caméra 3D tactile (glisser sur le parcours, pincer pour zoomer, recentrer)
   ===================================================================================== */
(function (W) {
  const T = W.THREE;
  const STEP_Z = 5.4;          // distance 3D entre deux séances le long de l'axe Z (négatif = vers l'avant)
  const ROAD_AMP = 2.65;       // amplitude sinusoïdale du chemin en X

  const S = {
    ok: null,
    mounted: false,
    paused: false,
    wrap: null,
    canvas: null,
    ui: null,
    recenterBtn: null,
    renderer: null,
    scene: null,
    cam: null,
    sun: null,
    hemi: null,
    heroLight: null,
    heroGroup: null,
    heroSprite: null,
    heroRing: null,
    heroTex: null,
    heroKey: "",
    heroMood: "",
    heroJumpT: 0,
    worldGroup: null,
    ghostGroup: null,
    waterMeshes: [],
    animList: [],
    partPoints: null,
    labels: [],                // { pos, el, kind } étiquettes 3D projetées (arches, coffres prêts)
    nodes: new Map(),          // n -> { group, ring, topMat, pos }
    chests: new Map(),         // n -> { group, lid, halo, glowMat, pos, state }
    ghostMeshes: [],           // { mesh, data, pos }
    curve: null,
    doneCurve: null,
    doneMesh: null,
    doneBuiltTo: -1,
    range: { i0: 0, i1: 20, w0: 0, w1: 1, d: 0 },
    pos: 0,
    camPos: 0,                 // position lissée sur le parcours (en pas)
    camTargetPos: 0,
    panOffset: 0,              // décalage utilisateur en pas
    zoom: 1,                   // 0.72 (loin) .. 1.45 (proche)
    latPan: 0,                 // léger décalage latéral au toucher
    drag: null,
    pinch: null,
    lastTap: 0,
    raf: 0,
    clock: null,
    ray: null,
    w: 1,
    h: 1,
  };

  /* ---------- détection WebGL sûre ---------- */
  function supported() {
    if (S.ok !== null) return S.ok;
    if (!T || !T.WebGLRenderer) return (S.ok = false);
    try {
      const c = document.createElement("canvas");
      const gl = c.getContext("webgl2", { powerPreference: "high-performance" }) ||
                 c.getContext("webgl") || c.getContext("experimental-webgl");
      S.ok = !!gl;
    } catch (e) { S.ok = false; }
    return S.ok;
  }

  /* ---------- bruit cohérent & fonctions terrain ---------- */
  const hash2 = (x, z) => {
    const h = Math.sin(x * 127.1 + z * 311.7) * 43758.5453123;
    return h - Math.floor(h);
  };
  function noise2(x, z) {
    const ix = Math.floor(x), iz = Math.floor(z), fx = x - ix, fz = z - iz;
    const ux = fx * fx * (3 - 2 * fx), uz = fz * fz * (3 - 2 * fz);
    const a = hash2(ix, iz), b = hash2(ix + 1, iz), c = hash2(ix, iz + 1), d = hash2(ix + 1, iz + 1);
    return a + (b - a) * ux + (c - a) * uz + (a - b - c + d) * ux * uz;
  }
  const fbm = (x, z) => noise2(x, z) * 0.62 + noise2(x * 2.1, z * 2.1) * 0.28 + noise2(x * 4.3, z * 4.3) * 0.1;

  function pathX(step) {
    if (step <= 0.001) return 0;
    const fade = Math.min(1, step / 0.9);
    return Math.sin(step * 0.78 + 0.35) * ROAD_AMP * fade;
  }
  function pathY(step) {
    return Math.sin(step * 0.32) * 0.65 + Math.cos(step * 0.14) * 0.35;
  }
  function pathPoint(step) {
    return new T.Vector3(pathX(step), pathY(step), -step * STEP_Z);
  }
  function worldAt(step) {
    return Math.max(0, Math.floor(step / GM_PER));
  }
  function terrainHeight(x, z) {
    const step = -z / STEP_Z;
    const rx = pathX(step), ry = pathY(step);
    const dx = Math.abs(x - rx);
    const w = gmWorld(worldAt(step));
    // Couloir aplati pour la route + talus doux puis relief naturel
    const roadBlend = Math.max(0, Math.min(1, (dx - 2.2) / 4.2));
    const smooth = roadBlend * roadBlend * (3 - 2 * roadBlend);
    let hill = (fbm(x * 0.085 + 7.2, z * 0.085 - 3.1) - 0.36) * 8.5;
    if (w.k === "glacier" || w.k === "volcan") hill *= 1.45;
    else if (w.k === "cite") hill = Math.max(-0.4, hill * 0.28);
    else if (w.k === "cosmos") hill = (fbm(x * 0.12, z * 0.12) - 0.55) * 3.2;
    else if (w.k === "desert") hill = Math.sin(x * 0.19 + z * 0.09) * 1.8 + (fbm(x * 0.07, z * 0.07) - 0.35) * 4.5;
    return ry - 0.12 + hill * smooth - (1 - smooth) * 0.06;
  }

  /* ---------- palettes 3D des mondes ---------- */
  const BIOME = {
    plaine:  { ground: "#184f3c", hi: "#2da06e", rock: "#25394d", path: "#172536", sky: "#071819", fog: "#081a1a", water: "#1b89a8" },
    cite:    { ground: "#1b102d", hi: "#391a59", rock: "#26153c", path: "#141026", sky: "#0b0618", fog: "#120822", water: "#261855" },
    desert:  { ground: "#8b4b22", hi: "#cc7a38", rock: "#5a2f15", path: "#442310", sky: "#1a0c06", fog: "#241108", water: "#1d8ea3" },
    glacier: { ground: "#1e4b70", hi: "#9be0ff", rock: "#12324d", path: "#10283f", sky: "#061424", fog: "#081c30", water: "#1e6e94" },
    jungle:  { ground: "#1e1640", hi: "#3c7e58", rock: "#281c4d", path: "#1a1338", sky: "#09061a", fog: "#100b26", water: "#3f2c82" },
    volcan:  { ground: "#2e120f", hi: "#6e2214", rock: "#1d0a09", path: "#220c0a", sky: "#160404", fog: "#1e0605", water: "#ff551c" },
    cosmos:  { ground: "#121536", hi: "#323b7a", rock: "#0b0d24", path: "#111636", sky: "#03040e", fog: "#040614", water: "#432896" },
  };
  function biomeColors(k) {
    const b = Object.assign({}, BIOME[k] || BIOME.plaine);
    if (k === "plaine" && typeof gmSeason === "function") {
      const ss = gmSeason();
      if (ss === "hiver") { b.ground = "#1b3650"; b.hi = "#689ec4"; b.path = "#102033"; b.sky = "#050d1a"; b.fog = "#081426"; }
      else if (ss === "automne") { b.ground = "#5c3917"; b.hi = "#c26925"; b.sky = "#180f07"; b.fog = "#1f140a"; }
      else if (ss === "printemps") { b.ground = "#18593f"; b.hi = "#4ad68e"; }
    }
    return b;
  }

  /* ---------- helpers matériaux & géométries ---------- */
  const matCache = new Map();
  function mStd(hex, o) {
    o = o || {};
    const key = hex + "|" + (o.r ?? 0.72) + "|" + (o.m ?? 0.1) + "|" + (o.em || "") + "|" + (o.ei ?? 0) + "|" + (o.op ?? 1) + "|" + (o.fs ? 1 : 0);
    if (matCache.has(key)) return matCache.get(key);
    const m = new T.MeshStandardMaterial({
      color: new T.Color(hex),
      roughness: o.r ?? 0.72,
      metalness: o.m ?? 0.1,
      emissive: o.em ? new T.Color(o.em) : new T.Color(0x000000),
      emissiveIntensity: o.ei ?? 0,
      flatShading: !!o.fs,
      transparent: (o.op ?? 1) < 1,
      opacity: o.op ?? 1,
      side: o.ds ? T.DoubleSide : T.FrontSide,
    });
    matCache.set(key, m);
    return m;
  }
  function placeMesh(parent, mesh, x, y, z, rx, ry, rz) {
    mesh.position.set(x, y, z);
    if (rx || ry || rz) mesh.rotation.set(rx || 0, ry || 0, rz || 0);
    parent.add(mesh);
    return mesh;
  }
  function makeShadow(mesh, cast, recv) {
    mesh.traverse(c => { if (c.isMesh) { c.castShadow = !!cast; c.receiveShadow = recv !== false; } });
    return mesh;
  }

  /* ---------- rendu SVG -> Texture Sprite (héros & fantômes) ---------- */
  function svgToCanvasTex(svgStr, w, h, cb) {
    const cv = document.createElement("canvas");
    cv.width = w; cv.height = h;
    const tex = new T.CanvasTexture(cv);
    tex.encoding = T.sRGBEncoding;
    const img = new Image();
    const fixed = svgStr.includes("xmlns=") ? svgStr : svgStr.replace("<svg", '<svg xmlns="http://www.w3.org/2000/svg"');
    img.onload = () => {
      const ctx = cv.getContext("2d");
      ctx.clearRect(0, 0, w, h);
      ctx.drawImage(img, 0, 0, w, h);
      tex.needsUpdate = true;
      if (cb) cb(tex);
    };
    img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(fixed);
    return tex;
  }

  /* ---------- construction des monuments 3D par monde ---------- */
  function buildMonument3D(kind, wCol) {
    const g = new T.Group();
    if (kind === "eiffel") {
      const gold = mStd("#d79b44", { r: 0.42, m: 0.65, fs: true });
      const glow = mStd("#ffe49e", { r: 0.25, em: "#ffb547", ei: 0.7 });
      // 4 piliers inclinés + 2 plateformes + flèche + faisceau lumineux
      const legs = [[-1.3, -1.3], [1.3, -1.3], [-1.3, 1.3], [1.3, 1.3]];
      legs.forEach(([lx, lz]) => {
        const leg = new T.Mesh(new T.CylinderGeometry(0.18, 0.48, 3.8, 6), gold);
        leg.position.set(lx * 0.55, 1.75, lz * 0.55);
        leg.rotation.set(-lz * 0.22, 0, lx * 0.22);
        g.add(leg);
      });
      placeMesh(g, new T.Mesh(new T.BoxGeometry(2.1, 0.28, 2.1), gold), 0, 3.4, 0);
      placeMesh(g, new T.Mesh(new T.CylinderGeometry(0.45, 0.95, 3.0, 4), gold), 0, 4.9, 0, 0, Math.PI / 4, 0);
      placeMesh(g, new T.Mesh(new T.BoxGeometry(1.1, 0.24, 1.1), gold), 0, 6.4, 0);
      placeMesh(g, new T.Mesh(new T.ConeGeometry(0.48, 4.2, 4), gold), 0, 8.6, 0, 0, Math.PI / 4, 0);
      placeMesh(g, new T.Mesh(new T.SphereGeometry(0.24, 10, 10), glow), 0, 10.9, 0);
      // Faisceau tournant
      const beam = new T.Group();
      beam.position.set(0, 10.7, 0);
      const cone = new T.Mesh(new T.ConeGeometry(1.8, 12, 16, 1, true), mStd("#fff4b8", { r: 0.2, em: "#ffe680", ei: 0.85, op: 0.16, ds: true }));
      cone.rotation.z = Math.PI / 2; cone.position.x = 6;
      beam.add(cone);
      g.add(beam);
      S.animList.push(t => { beam.rotation.y = t * 0.7; });
    } else if (kind === "louvre") {
      const glass = mStd("#7ce6ff", { r: 0.15, m: 0.4, em: "#3fd8ff", ei: 0.35, op: 0.72, fs: true });
      const pal = mStd("#342842", { r: 0.75, fs: true });
      placeMesh(g, new T.Mesh(new T.BoxGeometry(8.5, 1.8, 1.8), pal), 0, 0.9, -2.5);
      placeMesh(g, new T.Mesh(new T.ConeGeometry(2.8, 3.2, 4), glass), 0, 1.6, 0.8, 0, Math.PI / 4, 0);
      placeMesh(g, new T.Mesh(new T.ConeGeometry(0.95, 1.1, 4), glass), -2.7, 0.55, 1.2, 0, Math.PI / 4, 0);
      placeMesh(g, new T.Mesh(new T.ConeGeometry(0.95, 1.1, 4), glass), 2.7, 0.55, 1.2, 0, Math.PI / 4, 0);
      placeMesh(g, new T.Mesh(new T.BoxGeometry(5.6, 0.12, 5.6), mStd("#3fd8ff", { em: "#3fd8ff", ei: 0.4, op: 0.55 })), 0, 0.05, 0.8);
    } else if (kind === "arc") {
      const stone = mStd("#cdbd94", { r: 0.78, fs: true });
      placeMesh(g, new T.Mesh(new T.BoxGeometry(1.2, 3.6, 1.8), stone), -1.35, 1.8, 0);
      placeMesh(g, new T.Mesh(new T.BoxGeometry(1.2, 3.6, 1.8), stone), 1.35, 1.8, 0);
      placeMesh(g, new T.Mesh(new T.BoxGeometry(4.1, 1.6, 1.9), stone), 0, 4.1, 0);
      placeMesh(g, new T.Mesh(new T.BoxGeometry(4.4, 0.32, 2.1), mStd("#b5a47a", { r: 0.7 })), 0, 4.95, 0);
      const flame = placeMesh(g, new T.Mesh(new T.ConeGeometry(0.24, 0.7, 8), mStd("#ffb547", { em: "#ff7a3d", ei: 1.4 })), 0, 0.45, 0);
      S.animList.push(t => { flame.scale.y = 0.85 + Math.sin(t * 7) * 0.25; });
    } else if (kind === "sacre") {
      const wh = mStd("#efe9dc", { r: 0.72, fs: true });
      placeMesh(g, new T.Mesh(new T.BoxGeometry(3.8, 2.2, 2.4), wh), 0, 1.1, 0);
      placeMesh(g, new T.Mesh(new T.CylinderGeometry(0.85, 0.95, 1.2, 12), wh), 0, 2.6, 0);
      placeMesh(g, new T.Mesh(new T.SphereGeometry(0.86, 12, 10), wh), 0, 3.3, 0);
      placeMesh(g, new T.Mesh(new T.CylinderGeometry(0.25, 0.35, 1.2, 8), wh), 0, 4.4, 0);
      placeMesh(g, new T.Mesh(new T.SphereGeometry(0.55, 10, 8), wh), -1.25, 2.4, 0);
      placeMesh(g, new T.Mesh(new T.SphereGeometry(0.55, 10, 8), wh), 1.25, 2.4, 0);
    } else if (kind === "msm") {
      const rock = mStd("#39453e", { r: 0.9, fs: true }), wall = mStd("#7c7669", { r: 0.8, fs: true });
      placeMesh(g, new T.Mesh(new T.ConeGeometry(3.8, 3.2, 9), rock), 0, 1.5, 0);
      placeMesh(g, new T.Mesh(new T.BoxGeometry(2.2, 1.6, 2.0), wall), 0, 3.2, 0);
      placeMesh(g, new T.Mesh(new T.ConeGeometry(1.1, 1.2, 4), mStd("#565047", { fs: true })), 0, 4.5, 0, 0, Math.PI / 4, 0);
      placeMesh(g, new T.Mesh(new T.ConeGeometry(0.32, 2.8, 8), wall), 0, 6.2, 0);
      placeMesh(g, new T.Mesh(new T.SphereGeometry(0.22, 8, 8), mStd("#ffd166", { em: "#ffd166", ei: 1.3 })), 0, 7.7, 0);
    } else if (kind === "gard") {
      const stone = mStd("#d9b77a", { r: 0.8, fs: true });
      for (let i = -3; i <= 3; i++) placeMesh(g, new T.Mesh(new T.BoxGeometry(0.55, 2.6, 0.85), stone), i * 1.15, 1.3, 0);
      placeMesh(g, new T.Mesh(new T.BoxGeometry(8.2, 0.45, 0.95), stone), 0, 2.75, 0);
      for (let i = -3; i <= 3; i++) placeMesh(g, new T.Mesh(new T.BoxGeometry(0.42, 1.5, 0.7), stone), i * 1.15, 3.65, 0);
      placeMesh(g, new T.Mesh(new T.BoxGeometry(8.2, 0.42, 0.8), stone), 0, 4.5, 0);
    } else if (kind === "blanc") {
      const ice = mStd("#8ccae8", { r: 0.45, fs: true }), snow = mStd("#f4fbff", { r: 0.65, fs: true });
      placeMesh(g, new T.Mesh(new T.ConeGeometry(4.4, 6.6, 6), ice), 0, 3.2, 0);
      placeMesh(g, new T.Mesh(new T.ConeGeometry(2.1, 3.0, 6), snow), 0, 5.1, 0);
      placeMesh(g, new T.Mesh(new T.ConeGeometry(3.0, 4.5, 5), ice), -3.2, 2.1, 1.0);
      placeMesh(g, new T.Mesh(new T.ConeGeometry(2.8, 4.2, 5), ice), 3.4, 1.9, -0.8);
    } else if (kind === "puy") {
      const lava = mStd("#ff5a36", { r: 0.35, em: "#ff4818", ei: 1.1, fs: true });
      const dark = mStd("#2d110d", { r: 0.9, fs: true });
      placeMesh(g, new T.Mesh(new T.CylinderGeometry(1.5, 5.2, 5.0, 9), dark), 0, 2.4, 0);
      placeMesh(g, new T.Mesh(new T.CylinderGeometry(1.35, 1.35, 0.4, 9), lava), 0, 4.82, 0);
      placeMesh(g, new T.Mesh(new T.CylinderGeometry(0.18, 0.25, 2.4, 6), mStd("#cfd6e6")), 0, 5.8, -0.4);
      const beacon = placeMesh(g, new T.Mesh(new T.SphereGeometry(0.22, 8, 8), mStd("#ff4d6d", { em: "#ff3355", ei: 1.5 })), 0, 7.1, -0.4);
      S.animList.push(t => { beacon.material.emissiveIntensity = 0.8 + Math.sin(t * 4) * 0.7; });
    } else if (kind === "ariane") {
      const body = mStd("#eef3ff", { r: 0.35, m: 0.35 }), volt = mStd("#c8ff1e", { em: "#c8ff1e", ei: 0.6 });
      const rocket = new T.Group();
      placeMesh(rocket, new T.Mesh(new T.CylinderGeometry(0.55, 0.6, 5.8, 12), body), 0, 3.4, 0);
      placeMesh(rocket, new T.Mesh(new T.ConeGeometry(0.56, 1.4, 12), body), 0, 7.0, 0);
      placeMesh(rocket, new T.Mesh(new T.CylinderGeometry(0.58, 0.58, 0.35, 12), volt), 0, 4.6, 0);
      [-0.85, 0.85].forEach(bx => {
        placeMesh(rocket, new T.Mesh(new T.CylinderGeometry(0.28, 0.32, 3.2, 10), body), bx, 2.1, 0);
        placeMesh(rocket, new T.Mesh(new T.ConeGeometry(0.28, 0.75, 10), body), bx, 4.08, 0);
      });
      const flame = placeMesh(rocket, new T.Mesh(new T.ConeGeometry(0.62, 1.9, 10), mStd("#ffb547", { em: "#ff5a1f", ei: 1.4, op: 0.85 })), 0, 0.2, 0, Math.PI, 0, 0);
      g.add(rocket);
      placeMesh(g, new T.Mesh(new T.BoxGeometry(0.45, 7.0, 0.45), mStd("#4e5970", { m: 0.6 })), -1.8, 3.5, -0.4);
      S.animList.push(t => { rocket.position.y = Math.sin(t * 2.2) * 0.22; flame.scale.y = 0.85 + Math.sin(t * 14) * 0.28; });
    }
    if (wCol) {
      const p = new T.PointLight(new T.Color(wCol), 0.9, 16);
      p.position.set(0, 3.5, 1.5);
      g.add(p);
    }
    return makeShadow(g, true, true);
  }

  /* ---------- petits décors 3D par biome ---------- */
  function buildProp3D(kind, wCol, r) {
    const g = new T.Group();
    if (kind === "plaine") {
      const ss = typeof gmSeason === "function" ? gmSeason() : "hiver";
      const trunk = mStd("#463022", { r: 0.9, fs: true });
      const leafHex = ss === "hiver" ? ["#1d5a46", "#2a735a"] : ss === "automne" ? ["#d46024", "#f29b38"] : ["#1f8a5c", "#2bc27a"];
      const h = 1.4 + r() * 1.4;
      placeMesh(g, new T.Mesh(new T.CylinderGeometry(0.14, 0.22, h * 0.65, 6), trunk), 0, h * 0.32, 0);
      placeMesh(g, new T.Mesh(new T.ConeGeometry(0.95, h * 1.15, 7), mStd(leafHex[0], { r: 0.8, fs: true })), 0, h * 0.95, 0);
      placeMesh(g, new T.Mesh(new T.ConeGeometry(0.68, h * 0.85, 7), mStd(leafHex[1], { r: 0.78, fs: true })), 0, h * 1.42, 0);
      if (ss === "hiver") placeMesh(g, new T.Mesh(new T.ConeGeometry(0.46, h * 0.5, 7), mStd("#eef7ff", { r: 0.55, fs: true })), 0, h * 1.65, 0);
    } else if (kind === "cite") {
      const bh = 2.4 + r() * 5.2, bw = 1.4 + r() * 1.4;
      placeMesh(g, new T.Mesh(new T.BoxGeometry(bw, bh, bw), mStd("#150b24", { r: 0.55, m: 0.35 })), 0, bh / 2, 0);
      const nc = r() < 0.5 ? wCol : "#3fd8ff";
      placeMesh(g, new T.Mesh(new T.BoxGeometry(bw + 0.08, 0.16, bw + 0.08), mStd(nc, { em: nc, ei: 1.1 })), 0, bh - 0.18, 0);
    } else if (kind === "desert") {
      if (r() < 0.42) {
        // Haltère géant planté dans le sable
        const bar = mStd("#9aa3b5", { r: 0.35, m: 0.75 }), disc = mStd("#232938", { r: 0.6, m: 0.3 });
        placeMesh(g, new T.Mesh(new T.CylinderGeometry(0.14, 0.14, 2.4, 8), bar), 0, 1.0, 0, 0, 0, 0.28);
        placeMesh(g, new T.Mesh(new T.CylinderGeometry(0.65, 0.65, 0.32, 10), disc), -0.3, 2.0, 0, 0, 0, 0.28);
        placeMesh(g, new T.Mesh(new T.CylinderGeometry(0.65, 0.65, 0.32, 10), disc), 0.28, 0.15, 0, 0, 0, 0.28);
      } else {
        const cac = mStd("#2f8f5a", { r: 0.75, fs: true });
        placeMesh(g, new T.Mesh(new T.CylinderGeometry(0.24, 0.28, 2.1, 7), cac), 0, 1.0, 0);
        placeMesh(g, new T.Mesh(new T.CylinderGeometry(0.16, 0.18, 0.85, 7), cac), -0.42, 1.25, 0, 0, 0, 0.45);
        placeMesh(g, new T.Mesh(new T.CylinderGeometry(0.16, 0.18, 0.75, 7), cac), 0.42, 1.05, 0, 0, 0, -0.45);
      }
    } else if (kind === "glacier") {
      const h = 1.6 + r() * 2.8;
      placeMesh(g, new T.Mesh(new T.OctahedronGeometry(0.68, 0), mStd("#8ce6ff", { r: 0.2, m: 0.2, em: "#3fd8ff", ei: 0.3, op: 0.86, fs: true })), 0, h * 0.45, 0, r() * 0.2, r() * 3, r() * 0.2);
      g.children[0].scale.set(0.75, h / 1.1, 0.75);
    } else if (kind === "jungle") {
      const capCol = ["#c77dff", "#ff4fd8", "#3fd8ff"][Math.floor(r() * 3)];
      placeMesh(g, new T.Mesh(new T.CylinderGeometry(0.16, 0.24, 1.4, 7), mStd("#e9dcff", { r: 0.7 })), 0, 0.7, 0);
      placeMesh(g, new T.Mesh(new T.ConeGeometry(1.05, 0.8, 9), mStd(capCol, { r: 0.45, em: capCol, ei: 0.65, fs: true })), 0, 1.55, 0);
    } else if (kind === "volcan") {
      const h = 1.2 + r() * 2.2;
      placeMesh(g, new T.Mesh(new T.DodecahedronGeometry(0.85, 0), mStd("#261210", { r: 0.9, fs: true })), 0, h * 0.35, 0, r(), r(), r());
      if (r() < 0.45) placeMesh(g, new T.Mesh(new T.SphereGeometry(0.28, 7, 7), mStd("#ff5a36", { em: "#ff5a36", ei: 1.2 })), 0, 0.18, 0);
    } else {
      const col = ["#ff7a3d", "#3fd8ff", "#c8ff1e", "#c77dff"][Math.floor(r() * 4)];
      const pr = 0.55 + r() * 0.75;
      const pl = placeMesh(g, new T.Mesh(new T.SphereGeometry(pr, 14, 12), mStd(col, { r: 0.4, em: col, ei: 0.25 })), 0, 2.2 + r() * 2.4, 0);
      if (r() < 0.55) placeMesh(pl, new T.Mesh(new T.TorusGeometry(pr * 1.6, 0.07, 6, 20), mStd(col, { em: col, ei: 0.6 })), 0, 0, 0, 1.2, 0.3, 0);
      S.animList.push(t => { pl.position.y += Math.sin(t * 1.4 + pr * 8) * 0.004; });
    }
    return makeShadow(g, true, true);
  }

  /* ---------- textures procédurales (pierre pavée, bois) ---------- */
  let roadTex = null, woodTex = null;
  function getRoadTex() {
    if (roadTex) return roadTex;
    const cv = document.createElement("canvas"); cv.width = 256; cv.height = 256;
    const x = cv.getContext("2d");
    x.fillStyle = "#263147"; x.fillRect(0, 0, 256, 256);
    for (let r = 0; r < 8; r++) {
      const y = r * 32, off = (r % 2) * 32;
      for (let c = -1; c < 5; c++) {
        const shade = 34 + ((r * 17 + c * 31) & 15);
        x.fillStyle = `rgb(${shade},${shade + 9},${shade + 24})`;
        x.fillRect(c * 64 + off + 2, y + 2, 60, 28);
        x.fillStyle = "rgba(255,255,255,0.06)";
        x.fillRect(c * 64 + off + 2, y + 2, 60, 4);
      }
    }
    x.fillStyle = "rgba(200,255,30,0.08)"; x.fillRect(118, 0, 20, 256);
    roadTex = new T.CanvasTexture(cv);
    roadTex.wrapS = roadTex.wrapT = T.RepeatWrapping;
    roadTex.repeat.set(1, 24);
    roadTex.encoding = T.sRGBEncoding;
    return roadTex;
  }
  function getWoodTex() {
    if (woodTex) return woodTex;
    const cv = document.createElement("canvas"); cv.width = 128; cv.height = 128;
    const x = cv.getContext("2d");
    x.fillStyle = "#5c3318"; x.fillRect(0, 0, 128, 128);
    for (let i = 0; i < 4; i++) {
      x.fillStyle = i % 2 ? "#4a2712" : "#6b3c1d";
      x.fillRect(0, i * 32 + 2, 128, 28);
      x.fillStyle = "rgba(0,0,0,0.35)"; x.fillRect(0, i * 32, 128, 2);
      x.fillStyle = "rgba(255,215,170,0.08)"; x.fillRect(0, i * 32 + 3, 128, 3);
    }
    woodTex = new T.CanvasTexture(cv);
    woodTex.encoding = T.sRGBEncoding;
    return woodTex;
  }

  /* ---------- coffre 3D sculpté & animé ---------- */
  function buildChest3D(kind, isBig, opened, ready) {
    const g = new T.Group();
    const sc = isBig ? 1.32 : 1.04;
    g.scale.set(sc, sc, sc);
    const colHex = gmChestCol(kind);
    const metalHex = isBig ? "#ffd166" : kind === "w" ? "#8de8ff" : "#eab84e";
    const woodHex = isBig ? "#331e14" : kind === "w" ? "#263f6b" : "#703d1f";

    // Socle octogonal à deux gradins + anneau néon
    placeMesh(g, new T.Mesh(new T.CylinderGeometry(1.18, 1.36, 0.16, 8), mStd("#101626", { r: 0.45, m: 0.55, fs: true })), 0, 0.08, 0);
    placeMesh(g, new T.Mesh(new T.CylinderGeometry(1.02, 1.14, 0.14, 8), mStd("#1b253d", { r: 0.35, m: 0.6, fs: true })), 0, 0.22, 0);
    const glowMat = new T.MeshStandardMaterial({
      color: new T.Color(colHex), emissive: new T.Color(colHex),
      emissiveIntensity: ready ? 1.45 : opened ? 0.25 : 0.65, roughness: 0.22,
    });
    const ring = placeMesh(g, new T.Mesh(new T.TorusGeometry(1.03, 0.05, 8, 28), glowMat), 0, 0.29, 0, Math.PI / 2, 0, 0);

    // Corps du coffre (bois texturé + cornières métal + poignées + serrure diamant)
    const woodMat = new T.MeshStandardMaterial({ color: new T.Color(woodHex), map: getWoodTex(), roughness: 0.58, metalness: 0.08 });
    const metalMat = mStd(metalHex, { r: 0.24, m: 0.85, em: metalHex, ei: ready ? 0.28 : 0.08 });
    const gemMat = new T.MeshStandardMaterial({ color: new T.Color(colHex), emissive: new T.Color(colHex), emissiveIntensity: ready ? 1.6 : 0.7, roughness: 0.12, metalness: 0.2, flatShading: true });

    const chestBody = new T.Group();
    chestBody.position.y = 0.29;
    // Coffre principal + plateau doré d'ouverture + lueur intérieure
    placeMesh(chestBody, new T.Mesh(new T.BoxGeometry(1.38, 0.72, 0.94), woodMat), 0, 0.38, 0);
    placeMesh(chestBody, new T.Mesh(new T.BoxGeometry(1.44, 0.09, 1.0), metalMat), 0, 0.72, 0);
    placeMesh(chestBody, new T.Mesh(new T.BoxGeometry(1.42, 0.1, 0.98), metalMat), 0, 0.07, 0);
    const innerGlow = placeMesh(chestBody, new T.Mesh(new T.PlaneGeometry(1.16, 0.74), new T.MeshBasicMaterial({ color: new T.Color(colHex), transparent: true, opacity: opened ? 0.85 : 0 })), 0, 0.78, 0, -Math.PI / 2, 0, 0);

    // 4 piliers d'angle + rivets + 2 sangles verticales avant/arrière
    [[-0.67, -0.45], [0.67, -0.45], [-0.67, 0.45], [0.67, 0.45]].forEach(([px, pz]) => {
      placeMesh(chestBody, new T.Mesh(new T.BoxGeometry(0.14, 0.76, 0.14), metalMat), px, 0.39, pz);
    });
    [-0.42, 0.42].forEach(sx => {
      placeMesh(chestBody, new T.Mesh(new T.BoxGeometry(0.11, 0.72, 1.02), metalMat), sx, 0.38, 0);
    });
    // Poignées anneaux sur les côtés
    [-0.74, 0.74].forEach(sx => {
      placeMesh(chestBody, new T.Mesh(new T.TorusGeometry(0.14, 0.032, 6, 14), metalMat), sx, 0.44, 0, 0, Math.PI / 2, 0);
    });
    // Blason serrure + gemme facettée
    placeMesh(chestBody, new T.Mesh(new T.BoxGeometry(0.28, 0.32, 0.1), metalMat), 0, 0.64, 0.49);
    const gem = placeMesh(chestBody, new T.Mesh(new T.OctahedronGeometry(0.12, 0), gemMat), 0, 0.65, 0.55);
    gem.scale.set(0.95, 1.25, 0.65);

    // Couvercle bombé sculpté + joues pleines + 3 arceaux + rivets + couronne si grand coffre
    const lidPivot = new T.Group();
    lidPivot.position.set(0, 0.76, -0.48);
    const lidMesh = new T.Mesh(new T.CylinderGeometry(0.48, 0.48, 1.38, 16, 1, false, 0, Math.PI), woodMat);
    lidMesh.rotation.z = Math.PI / 2; lidMesh.position.set(0, 0, 0.48);
    lidPivot.add(lidMesh);
    // Fermeture des bouts du cylindre + bordure inférieure
    [-0.69, 0.69].forEach(lx => {
      const cap = new T.Mesh(new T.CircleGeometry(0.48, 14, 0, Math.PI), woodMat);
      cap.rotation.y = lx < 0 ? -Math.PI / 2 : Math.PI / 2; cap.position.set(lx, 0, 0.48);
      lidPivot.add(cap);
    });
    placeMesh(lidPivot, new T.Mesh(new T.BoxGeometry(1.44, 0.08, 1.02), metalMat), 0, 0.03, 0.48);
    [-0.67, -0.42, 0.42, 0.67].forEach(bx => {
      const band = new T.Mesh(new T.TorusGeometry(0.495, 0.045, 7, 16, Math.PI), metalMat);
      band.rotation.y = Math.PI / 2; band.position.set(bx, 0, 0.48);
      lidPivot.add(band);
    });
    if (isBig) {
      // Crête couronnée sur le grand coffre
      placeMesh(lidPivot, new T.Mesh(new T.OctahedronGeometry(0.18, 0), gemMat), 0, 0.56, 0.48);
      [-0.22, 0.22].forEach(cx => placeMesh(lidPivot, new T.Mesh(new T.ConeGeometry(0.08, 0.22, 5), metalMat), cx, 0.54, 0.48));
    }
    lidPivot.rotation.x = opened ? -1.05 : 0;
    chestBody.add(lidPivot);
    g.add(chestBody);

    // Colonne de lumière douce quand prêt à ouvrir
    const beamMat = new T.MeshBasicMaterial({ color: new T.Color(colHex), transparent: true, opacity: ready ? 0.14 : 0, depthWrite: false, side: T.DoubleSide });
    const beam = placeMesh(g, new T.Mesh(new T.CylinderGeometry(0.35, 0.95, 3.6, 12, 1, true), beamMat), 0, 2.0, 0);

    makeShadow(g, true, true);
    return { group: g, chestBody, lid: lidPivot, ring, glowMat, gem, innerGlow, beam, beamMat };
  }

  /* ---------- plateau terrain + route + mondes ---------- */
  function buildWorld(pos) {
    if (!S.scene) return;
    if (S.worldGroup) {
      S.scene.remove(S.worldGroup);
      S.worldGroup.traverse(o => { if (o.geometry) o.geometry.dispose(); });
    }
    S.nodes.clear();
    S.chests.clear();
    S.waterMeshes = [];
    S.animList = [];
    S.labels = [];
    if (S.ui) S.ui.innerHTML = "";
    S.doneBuiltTo = -1;

    const d = typeof gDays === "function" ? gDays() : Math.floor(pos);
    const wc = worldAt(d);
    const w0 = Math.max(0, worldAt(Math.min(pos, d)) - 1);
    const adm = typeof isAdmin === "function" && isAdmin();
    const w1 = adm ? Math.max((typeof GM_W !== "undefined" ? GM_W.length : 7) - 1, wc + 1) : (wc + 1);
    const i0 = w0 * GM_PER, i1 = (w1 + 1) * GM_PER;
    S.range = { i0, i1, w0, w1, d };

    const wg = new T.Group();
    S.worldGroup = wg;
    S.scene.add(wg);

    // 1) Terrain sculpté continu avec vertex colors par biome et altitude
    const zStart = -i0 * STEP_Z + 18;
    const zEnd = -i1 * STEP_Z - 26;
    const lenZ = zStart - zEnd;
    const widthX = 56;
    const segX = 48, segZ = Math.min(340, Math.max(80, Math.round(lenZ / 1.4)));
    const geo = new T.PlaneGeometry(widthX, lenZ, segX, segZ);
    geo.rotateX(-Math.PI / 2);
    const posA = geo.attributes.position;
    const colA = new Float32Array(posA.count * 3);
    const c1 = new T.Color(), c2 = new T.Color(), c3 = new T.Color();

    for (let k = 0; k < posA.count; k++) {
      const vx = posA.getX(k);
      const vz = posA.getZ(k) + (zStart + zEnd) / 2;
      posA.setZ(k, vz);
      const vy = terrainHeight(vx, vz);
      posA.setY(k, vy);

      const step = -vz / STEP_Z;
      const wi = worldAt(step);
      const frac = Math.max(0, (step % GM_PER) - 8.2) / 1.8;
      const bA = biomeColors(gmWorld(wi).k);
      const bB = biomeColors(gmWorld(wi + 1).k);
      c1.set(bA.ground).lerp(c3.set(bB.ground), Math.min(1, frac));
      c2.set(bA.hi).lerp(c3.set(bB.hi), Math.min(1, frac));
      const rx = Math.abs(vx - pathX(step));
      const hNorm = Math.max(0, Math.min(1, (vy + 1.5) / 5.2));
      c1.lerp(c2, hNorm * 0.85);
      if (rx < 2.6) c1.lerp(c3.set(bA.path), 0.72 * (1 - rx / 2.6));
      if (wi > wc) c1.multiplyScalar(0.55); // mondes verrouillés plus sombres / brumeux
      colA[k * 3] = c1.r; colA[k * 3 + 1] = c1.g; colA[k * 3 + 2] = c1.b;
    }
    geo.setAttribute("color", new T.BufferAttribute(colA, 3));
    geo.computeVertexNormals();
    const terr = new T.Mesh(geo, new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.88, metalness: 0.06, flatShading: true }));
    terr.receiveShadow = true;
    wg.add(terr);

    // 2) Chemin 3D pavé sculpté (chaussée large texturée + bordures en pierre + pavés biseautés + bornes lumineuses)
    const pts = [];
    for (let i = i0; i <= i1; i++) pts.push(pathPoint(i).add(new T.Vector3(0, 0.04, 0)));
    S.curve = new T.CatmullRomCurve3(pts);

    const roadSegs = Math.min(360, Math.max(96, (i1 - i0) * 6));
    const rt = getRoadTex();
    rt.repeat.set(1, Math.max(24, Math.round((i1 - i0) * 1.2)));
    const roadMat = new T.MeshStandardMaterial({ color: 0xa6b8d4, map: rt, roughness: 0.76, metalness: 0.18 });
    const roadMesh = new T.Mesh(new T.TubeGeometry(S.curve, roadSegs, 1.05, 8, false), roadMat);
    roadMesh.scale.set(1.22, 0.14, 1);
    roadMesh.receiveShadow = true;
    wg.add(roadMesh);

    // Bordures latérales en pierre sculptées le long de la courbe
    const leftPts = [], rightPts = [];
    for (let s = 0; s <= roadSegs; s++) {
      const u = s / roadSegs, p = S.curve.getPointAt(u), tg = S.curve.getTangentAt(u);
      const nx = -tg.z, nz = tg.x, nl = Math.hypot(nx, nz) || 1;
      leftPts.push(new T.Vector3(p.x + (nx / nl) * 1.24, p.y + 0.06, p.z + (nz / nl) * 1.24));
      rightPts.push(new T.Vector3(p.x - (nx / nl) * 1.24, p.y + 0.06, p.z - (nz / nl) * 1.24));
    }
    const curbMat = mStd("#2d3c59", { r: 0.65, m: 0.3, fs: true });
    wg.add(makeShadow(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(leftPts), roadSegs, 0.13, 6, false), curbMat), false, true));
    wg.add(makeShadow(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(rightPts), roadSegs, 0.13, 6, false), curbMat), false, true));

    // Dalles de pierre biseautées le long du chemin + petites bornes lanternes sur le bas-côté
    const stoneGeo = new T.BoxGeometry(1.18, 0.11, 0.56);
    const postGeo = new T.CylinderGeometry(0.06, 0.09, 0.58, 6);
    const lampGeo = new T.SphereGeometry(0.11, 8, 6);
    const stoneMats = [mStd("#293752", { r: 0.72, m: 0.22, fs: true }), mStd("#314261", { r: 0.7, m: 0.24, fs: true })];
    const subSteps = (i1 - i0) * 4;
    for (let s = 1; s < subSteps; s++) {
      if (s % 4 === 0) continue; // les plateformes d'étapes occupent déjà les entiers
      const u = s / subSteps, p = S.curve.getPointAt(u), tg = S.curve.getTangentAt(u);
      const yaw = Math.atan2(tg.x, tg.z);
      const st = new T.Mesh(stoneGeo, stoneMats[s % 2]);
      st.position.set(p.x, p.y + 0.09, p.z);
      st.rotation.y = yaw + ((s % 3) - 1) * 0.04;
      st.receiveShadow = true;
      wg.add(st);
      if (s % 2 === 1) {
        const side = s % 4 === 1 ? 1.52 : -1.52;
        const nx = -tg.z, nz = tg.x, nl = Math.hypot(nx, nz) || 1;
        const lx = p.x + (nx / nl) * side, lz = p.z + (nz / nl) * side;
        const wc = gmWorld(worldAt(i0 + u * (i1 - i0))).wc;
        placeMesh(wg, new T.Mesh(postGeo, curbMat), lx, p.y + 0.28, lz);
        placeMesh(wg, new T.Mesh(lampGeo, mStd(wc, { em: wc, ei: 1.15 })), lx, p.y + 0.6, lz);
      }
    }

    const railBg = new T.Mesh(new T.TubeGeometry(S.curve, roadSegs, 0.1, 6, false), mStd("#3a4d73", { r: 0.35, m: 0.45 }));
    railBg.position.y = 0.1;
    wg.add(railBg);

    // 3) Plans d'eau / lave / océan par bande de monde
    for (let w = w0; w <= w1; w++) {
      const Wd = gmWorld(w), bc = biomeColors(Wd.k);
      const zA = -w * GM_PER * STEP_Z, zB = -(w + 1) * GM_PER * STEP_Z;
      if (["plaine", "glacier", "volcan", "desert", "jungle"].includes(Wd.k)) {
        const wm = new T.Mesh(
          new T.PlaneGeometry(54, Math.abs(zA - zB) - 0.6, 12, 12),
          new T.MeshStandardMaterial({
            color: new T.Color(bc.water), emissive: new T.Color(Wd.k === "volcan" ? "#ff4510" : bc.water),
            emissiveIntensity: Wd.k === "volcan" ? 0.7 : 0.18, roughness: 0.18, metalness: 0.35, transparent: true, opacity: 0.82,
          })
        );
        wm.rotation.x = -Math.PI / 2;
        wm.position.set(0, -1.55, (zA + zB) / 2);
        wg.add(wm);
        S.waterMeshes.push({ mesh: wm, baseY: -1.55, ph: w * 1.7 });
      }

      // Portique de monde + monuments + décors procéduraux
      if (w > w0) {
        const gp = pathPoint(w * GM_PER);
        const lock = w * GM_PER > d;
        const arch = new T.Group();
        arch.position.set(gp.x, gp.y, gp.z + STEP_Z * 0.5);
        const pMat = mStd(lock ? "#2c354c" : Wd.wc, { r: 0.35, m: 0.5, em: Wd.wc, ei: lock ? 0.15 : 0.65 });
        placeMesh(arch, new T.Mesh(new T.CylinderGeometry(0.18, 0.26, 3.6, 8), pMat), -2.3, 1.8, 0);
        placeMesh(arch, new T.Mesh(new T.CylinderGeometry(0.18, 0.26, 3.6, 8), pMat), 2.3, 1.8, 0);
        placeMesh(arch, new T.Mesh(new T.TorusGeometry(2.3, 0.16, 8, 24, Math.PI), pMat), 0, 3.6, 0);
        wg.add(makeShadow(arch, true, true));
        if (S.ui) {
          const lb = document.createElement("div");
          lb.className = "gm-3d-gate" + (lock ? " lock" : "");
          lb.style.setProperty("--wc", Wd.wc);
          lb.innerHTML = `<b>Monde ${w + 1}${typeof gmLap === "function" && gmLap(w) > 1 ? " · Tour " + gmLap(w) : ""}</b><span>${esc(Wd.n)}</span>${lock ? `<small>À ${w * GM_PER} séances</small>` : ""}`;
          S.ui.appendChild(lb);
          S.labels.push({ pos: new T.Vector3(gp.x, gp.y + 4.45, gp.z + STEP_Z * 0.5), el: lb, kind: "gate" });
        }
      }

      // Monuments emblématiques du monde
      (Wd.mon || []).forEach(([mk, yy, mx]) => {
        const step = w * GM_PER + yy * GM_PER;
        const sideX = pathX(step) + (mx < 0 ? -9.5 : 9.5);
        const mz = -step * STEP_Z;
        const my = terrainHeight(sideX, mz);
        const mon = buildMonument3D(mk, Wd.wc);
        mon.position.set(sideX, my - 0.15, mz);
        mon.rotation.y = mx < 0 ? 0.35 : -0.35;
        wg.add(mon);
      });

      // Décors procéduraux autour du chemin
      const rng = gmRng(gmHash("3d_props_" + w));
      const count = Wd.k === "cite" ? 22 : 28;
      for (let p = 0; p < count; p++) {
        const st = w * GM_PER + rng() * GM_PER;
        const side = rng() < 0.5 ? -1 : 1;
        const px = pathX(st) + side * (4.2 + rng() * 14);
        const pz = -st * STEP_Z;
        const py = terrainHeight(px, pz);
        if (py < -1.6) continue;
        const prop = buildProp3D(Wd.k, Wd.wc, rng);
        prop.position.set(px, py - 0.08, pz);
        prop.rotation.y = rng() * Math.PI * 2;
        wg.add(prop);
      }
    }

    // 4) Plateformes des pas (séances) + Coffres 3D
    const nGeo = new T.CylinderGeometry(1.05, 1.24, 0.34, 8);
    const rGeo = new T.TorusGeometry(1.0, 0.055, 8, 20);
    for (let i = i0; i <= i1; i++) {
      const pt = pathPoint(i);
      const ng = new T.Group();
      ng.position.copy(pt);
      const topMat = new T.MeshStandardMaterial({ color: 0x1a243b, roughness: 0.42, metalness: 0.35, emissive: 0x000000, emissiveIntensity: 0, flatShading: true });
      const base = new T.Mesh(nGeo, topMat);
      base.position.y = 0.17;
      base.castShadow = true; base.receiveShadow = true;
      base.userData = { step: i };
      ng.add(base);
      const ringMat = new T.MeshStandardMaterial({ color: 0x3b4b6e, emissive: 0x3b4b6e, emissiveIntensity: 0.2, roughness: 0.3 });
      const ring = new T.Mesh(rGeo, ringMat);
      ring.rotation.x = Math.PI / 2; ring.position.y = 0.35;
      ng.add(ring);
      wg.add(ng);
      let sBadge = null;
      if (S.ui && i > 0) {
        sBadge = document.createElement("div");
        sBadge.className = "gm-3d-step";
        sBadge.textContent = String(i);
        S.ui.appendChild(sBadge);
        S.labels.push({ pos: new T.Vector3(pt.x, pt.y + 0.42, pt.z), el: sBadge, kind: "step", stepN: i });
      }
      S.nodes.set(i, { group: ng, base, topMat, ring, ringMat, pos: pt, sBadge });

      const k = typeof gmKind === "function" ? gmKind(i) : null;
      if (k) {
        const side = pt.x > 0 ? -1 : pt.x < 0 ? 1 : (i === 0 ? 1 : -1);
        const cx = pt.x + side * (k === "g" ? 3.2 : 2.75);
        const cz = pt.z;
        const cy = Math.max(pt.y - 0.05, terrainHeight(cx, cz));
        const ch = buildChest3D(k, k === "g", false, false);
        ch.group.position.set(cx, cy, cz);
        ch.group.rotation.y = side * -0.45;
        ch.group.traverse(o => { if (o.isMesh) o.userData = { chest: i }; });
        wg.add(ch.group);
        let badge = null;
        if (S.ui) {
          badge = document.createElement("div");
          badge.className = "gm-3d-cbadge";
          badge.textContent = "!";
          badge.hidden = true;
          S.ui.appendChild(badge);
          S.labels.push({ pos: new T.Vector3(cx, cy + (k === "g" ? 2.4 : 1.9), cz), el: badge, kind: "chest", chestN: i });
        }
        S.chests.set(i, Object.assign(ch, { pos: new T.Vector3(cx, cy, cz), kind: k, big: k === "g", badge }));
      }
    }

    // 5) Particules 3D atmosphériques
    const pCount = 260;
    const pArr = new Float32Array(pCount * 3);
    const pr = gmRng(gmHash("3d_part_" + wc));
    for (let i = 0; i < pCount; i++) {
      pArr[i * 3] = (pr() - 0.5) * 34;
      pArr[i * 3 + 1] = 1 + pr() * 14;
      pArr[i * 3 + 2] = zEnd + pr() * lenZ;
    }
    const pGeo = new T.BufferGeometry();
    pGeo.setAttribute("position", new T.BufferAttribute(pArr, 3));
    const ss = typeof gmSeason === "function" ? gmSeason() : "hiver";
    const pCol = ss === "hiver" ? "#e8f6ff" : (BIOME[gmWorld(wc).k] ? gmWorld(wc).wc : "#c8ff1e");
    S.partPoints = new T.Points(pGeo, new T.PointsMaterial({ color: new T.Color(pCol), size: ss === "hiver" ? 0.24 : 0.2, transparent: true, opacity: 0.72 }));
    wg.add(S.partPoints);

    // Mise à jour atmosphère ciel/brouillard
    const bcCur = biomeColors(gmWorld(wc).k);
    S.scene.background = new T.Color(bcCur.sky);
    S.scene.fog = new T.FogExp2(bcCur.fog, 0.0155);

    mark(pos);
    place(pos, 0);
  }

  /* ---------- mise à jour progression, coffres et rail d'énergie ---------- */
  function mark(pos) {
    if (!S.worldGroup) return;
    const d = Math.floor(pos);
    S.nodes.forEach((n, i) => {
      const done = i <= d, next = i === d + 1;
      n.topMat.color.set(done ? "#2d4c16" : next ? "#1e2e4f" : "#182136");
      n.topMat.emissive.set(done ? "#c8ff1e" : next ? "#3fd8ff" : "#000000");
      n.topMat.emissiveIntensity = done ? 0.28 : next ? 0.22 : 0;
      n.ringMat.color.set(done ? "#c8ff1e" : next ? "#7fe3ff" : "#3a496b");
      n.ringMat.emissive.set(done ? "#c8ff1e" : next ? "#3fd8ff" : "#222e47");
      n.ringMat.emissiveIntensity = done ? 1.15 : next ? 0.85 : 0.15;
      if (n.sBadge) { n.sBadge.classList.toggle("done", done); n.sBadge.classList.toggle("next", next); }
    });
    S.chests.forEach((ch, n) => {
      const op = Array.isArray(gmS.open) && gmS.open.includes(n);
      const rd = !op && n <= d;
      ch.ready = rd; ch.opened = op;
      ch.lid.rotation.x = op ? -1.05 : 0;
      ch.glowMat.emissiveIntensity = rd ? 1.45 : op ? 0.25 : 0.55;
      if (ch.innerGlow) ch.innerGlow.material.opacity = op ? 0.85 : 0;
      if (ch.beamMat) ch.beamMat.opacity = rd ? 0.15 : 0;
      if (ch.badge) ch.badge.hidden = !rd;
    });
    // Rail d'énergie Volt jusqu'à pos
    const clamped = Math.max(S.range.i0, Math.min(S.range.i1, pos));
    if (Math.abs(clamped - S.doneBuiltTo) > 0.02 || !S.doneMesh) {
      S.doneBuiltTo = clamped;
      if (S.doneMesh) { S.worldGroup.remove(S.doneMesh); S.doneMesh.geometry.dispose(); S.doneMesh = null; }
      const dPts = [];
      const whole = Math.floor(clamped);
      for (let i = S.range.i0; i <= whole; i++) dPts.push(pathPoint(i).add(new T.Vector3(0, 0.14, 0)));
      const frac = clamped - whole;
      if (frac > 0.01 && whole < S.range.i1) dPts.push(pathPoint(clamped).add(new T.Vector3(0, 0.14, 0)));
      if (dPts.length >= 2) {
        const dc = new T.CatmullRomCurve3(dPts);
        S.doneMesh = new T.Mesh(new T.TubeGeometry(dc, Math.max(16, dPts.length * 6), 0.19, 6, false), mStd("#c8ff1e", { r: 0.2, em: "#c8ff1e", ei: 1.35 }));
        S.worldGroup.add(S.doneMesh);
      }
    }
  }

  /* ---------- héros Chibi Volt sur socle 3D ---------- */
  function ensureHero() {
    if (S.heroGroup) return;
    const g = new T.Group();
    const ped = placeMesh(g, new T.Mesh(new T.CylinderGeometry(0.75, 0.92, 0.22, 16), mStd("#141b2d", { r: 0.3, m: 0.6 })), 0, 0.11, 0);
    ped.receiveShadow = true;
    S.heroRing = placeMesh(g, new T.Mesh(new T.TorusGeometry(0.84, 0.055, 8, 28), mStd("#c8ff1e", { em: "#c8ff1e", ei: 1.4 })), 0, 0.23, 0, Math.PI / 2, 0, 0);
    const mat = new T.SpriteMaterial({ transparent: true, depthWrite: false });
    S.heroSprite = new T.Sprite(mat);
    S.heroSprite.scale.set(2.45, 3.0, 1);
    S.heroSprite.position.set(0, 1.72, 0);
    g.add(S.heroSprite);
    S.heroLight = new T.PointLight(0xc8ff1e, 1.25, 11);
    S.heroLight.position.set(0, 2.2, 1.0);
    g.add(S.heroLight);
    S.heroGroup = g;
    S.scene.add(g);
  }
  function paintHero(cls) {
    if (!S.scene || typeof drawHero !== "function") return;
    ensureHero();
    const mood = cls || (typeof gmMood === "function" ? gmMood() : "idle");
    const svg = drawHero(gmS.eq, { cls: mood, dyn: false, static: true, w: 320, h: 392 });
    const key = mood + "|" + JSON.stringify(gmS.eq) + "|" + (W.HMG_HEROS_ETAT || "") + "|" + (typeof gDays === "function" ? gDays() : 0);
    if (S.heroKey === key) return;
    S.heroKey = key;
    S.heroMood = mood;
    svgToCanvasTex(svg, 384, 470, tex => {
      if (S.heroTex && S.heroTex !== tex) S.heroTex.dispose();
      S.heroTex = tex;
      S.heroSprite.material.map = tex;
      S.heroSprite.material.needsUpdate = true;
    });
  }
  function setHeroMood(cls) { paintHero(cls); }
  function jumpHero() { S.heroJumpT = performance.now(); }

  /* ---------- fantômes du classement en 3D ---------- */
  function setGhosts(rows) {
    if (!S.scene) return;
    if (!S.ghostGroup) { S.ghostGroup = new T.Group(); S.scene.add(S.ghostGroup); }
    while (S.ghostGroup.children.length) {
      const c = S.ghostGroup.children.pop();
      c.traverse(o => { if (o.material && o.material.map) o.material.map.dispose(); if (o.material) o.material.dispose(); });
    }
    S.ghostMeshes = [];
    if (!Array.isArray(rows) || !rows.length || typeof drawHero !== "function") return;
    const per = {}; let k = 0;
    for (const r of rows) {
      if (r.me) continue;
      const d = Math.round((r.points || 0) / 10);
      if (d < S.range.i0 || d > S.range.i1 || k >= 22) continue;
      const j = per[d] = (per[d] || 0) + 1;
      if (j > 2) continue;
      k++;
      const pt = pathPoint(d), side = j === 1 ? -1.45 : 1.45;
      const r2 = gmRng(gmHash(String(r.no)))();
      const eq = { hero: GM_HEROES[(r2 * 3) | 0].k, tone: ["clair", "hale", "brun", "fonce"][((r2 * 97) % 1 * 4) | 0], skin: d >= 3 ? ["blanc", "volt", "braise", "ocean"][(r2 * 4) | 0] : null, legs: d >= 6 ? (r2 > 0.7 ? "jogging" : "short_noir") : null, feet: d >= 13 ? "baskets" : null, hand: "haltere" };
      const ml = gmMusLv(d);
      const tex = svgToCanvasTex(drawHero(eq, { cls: "idle", mus: ml, lite: true, static: true, w: 200, h: 245 }), 200, 245);
      const sp = new T.Sprite(new T.SpriteMaterial({ map: tex, transparent: true, opacity: 0.86, depthWrite: false }));
      sp.scale.set(1.5, 1.84, 1);
      const gy = Math.max(pt.y, terrainHeight(pt.x + side, pt.z - 0.6));
      sp.position.set(pt.x + side, gy + 1.05, pt.z - 0.6);
      const label = `${typeof nameOf === "function" ? nameOf(r.no) : "Machine " + r.no} · ${d} séance${d > 1 ? "s" : ""} · ${GM_MUS[ml].n}`;
      sp.userData = { ghost: label };
      S.ghostGroup.add(sp);
      S.ghostMeshes.push({ mesh: sp, label, baseY: gy + 1.05, ph: r2 * 6.28 });
    }
  }

  /* ---------- placement & caméra ---------- */
  function place(pos, scroll) {
    S.pos = pos;
    if (S.heroGroup) {
      const pt = pathPoint(pos);
      S.heroGroup.position.set(pt.x, pt.y + 0.34, pt.z);
    }
    if (scroll === 0) {
      S.panOffset = 0;
      S.latPan = 0;
      S.camPos = pos;
      S.camTargetPos = pos;
    } else if (scroll !== false) {
      S.panOffset = 0;
      S.camTargetPos = pos;
    }
    updateRecenterBtn();
  }
  function updateRecenterBtn() {
    if (!S.recenterBtn) return;
    const far = Math.abs(S.panOffset) > 1.2 || Math.abs(S.latPan) > 1.5;
    S.recenterBtn.hidden = !far;
  }
  function heroScreenPos() {
    if (!S.cam || !S.heroGroup || !S.wrap) return null;
    const v = S.heroGroup.position.clone().add(new T.Vector3(0, 3.05, 0));
    v.project(S.cam);
    return { x: (v.x * 0.5 + 0.5) * S.w, y: (-v.y * 0.5 + 0.5) * S.h };
  }
  function popPlus(step) {
    if (!S.cam || !S.ui) return;
    const v = pathPoint(step).add(new T.Vector3(0, 2.4, 0));
    v.project(S.cam);
    const el = document.createElement("div");
    el.className = "gm-plus";
    el.textContent = "+1";
    el.style.left = ((v.x * 0.5 + 0.5) * S.w).toFixed(1) + "px";
    el.style.top = ((-v.y * 0.5 + 0.5) * S.h).toFixed(1) + "px";
    S.ui.appendChild(el);
    setTimeout(() => el.remove(), 1700);
  }

  /* ---------- boucle 60fps & interactions ---------- */
  function renderLoop() {
    if (!S.mounted || S.paused) { S.raf = 0; return; }
    S.raf = requestAnimationFrame(renderLoop);
    const t = S.clock.getElapsedTime();

    // Caméra spring follow (cadrage diorama cinématique au-dessus du bouton principal)
    S.camTargetPos = Math.max(S.range.i0 - 0.5, Math.min(S.range.i1 + 0.5, S.pos + S.panOffset));
    S.camPos += (S.camTargetPos - S.camPos) * 0.11;
    const heroPt = pathPoint(S.camPos);
    const ahead = pathPoint(S.camPos + 1.6);
    const camZ = -S.camPos * STEP_Z + 12.6 / S.zoom;
    const camY = heroPt.y + 7.2 / S.zoom;
    const camX = heroPt.x * 0.65 + ahead.x * 0.35 + S.latPan;
    S.cam.position.set(camX, camY, camZ);
    S.cam.lookAt(heroPt.x * 0.5 + ahead.x * 0.5 + S.latPan * 0.3, ahead.y + 1.05, -S.camPos * STEP_Z - 5.4);

    // Lumière directionnelle suit la caméra pour des ombres toujours nettes
    if (S.sun) {
      S.sun.position.set(camX + 12, camY + 18, camZ - 6);
      S.sun.target.position.set(ahead.x, ahead.y, -S.camPos * STEP_Z - 3);
      S.sun.target.updateMatrixWorld();
    }

    // Animations héros, coffres, eau, particules et monuments
    if (S.heroGroup) {
      const basePt = pathPoint(S.pos);
      let jy = 0;
      if (S.heroJumpT) {
        const dt = (performance.now() - S.heroJumpT) / 520;
        if (dt >= 1) S.heroJumpT = 0; else jy = Math.sin(dt * Math.PI) * 1.15;
      }
      const walkBob = S.heroMood === "walk" ? Math.abs(Math.sin(t * 15)) * 0.26 : Math.sin(t * 2.6) * 0.05;
      S.heroGroup.position.set(basePt.x, basePt.y + 0.34 + jy, basePt.z);
      S.heroSprite.position.y = 1.72 + walkBob;
      S.heroSprite.material.rotation = S.heroMood === "walk" ? Math.sin(t * 15) * 0.08 : 0;
      if (S.heroRing) {
        const sc = 1 + Math.sin(t * 3) * 0.06;
        S.heroRing.scale.set(sc, sc, 1);
      }
    }
    S.chests.forEach(ch => {
      if (ch.gem) ch.gem.rotation.y = t * 1.4;
      if (ch.ready) {
        ch.chestBody.position.y = 0.29 + Math.abs(Math.sin(t * 3.4)) * 0.22;
        ch.chestBody.rotation.z = Math.sin(t * 6.8) * 0.05;
        if (ch.beam) ch.beam.rotation.y = t * 0.8;
      } else {
        ch.chestBody.position.y = 0.29;
        ch.chestBody.rotation.z = 0;
      }
    });
    S.waterMeshes.forEach(w => { w.mesh.position.y = w.baseY + Math.sin(t * 1.4 + w.ph) * 0.08; });
    S.ghostMeshes.forEach(g => { g.mesh.position.y = g.baseY + Math.sin(t * 2 + g.ph) * 0.05; });
    S.animList.forEach(fn => fn(t));
    if (S.partPoints) {
      const a = S.partPoints.geometry.attributes.position;
      const snow = typeof gmSeason === "function" && gmSeason() === "hiver";
      for (let i = 0; i < a.count; i++) {
        let y = a.getY(i) + (snow ? -0.025 : 0.014);
        if (y < 0.2) y = 14.5; else if (y > 15) y = 0.5;
        a.setY(i, y);
      }
      a.needsUpdate = true;
    }

    S.renderer.render(S.scene, S.cam);

    // Mise à jour des étiquettes flottantes projetées depuis le monde 3D
    if (S.labels.length) {
      const pv = new T.Vector3();
      for (let i = 0; i < S.labels.length; i++) {
        const lb = S.labels[i];
        if (lb.kind === "chest") {
          const ch = S.chests.get(lb.chestN);
          if (!ch || !ch.ready) { lb.el.style.display = "none"; continue; }
        }
        pv.copy(lb.pos).project(S.cam);
        if (pv.z > 1 || pv.z < -1 || Math.abs(pv.x) > 1.25 || Math.abs(pv.y) > 1.25) {
          lb.el.style.display = "none"; continue;
        }
        lb.el.style.display = "";
        lb.el.style.transform = `translate3d(${((pv.x * 0.5 + 0.5) * S.w).toFixed(1)}px,${((-pv.y * 0.5 + 0.5) * S.h).toFixed(1)}px,0) translate(-50%,-50%)`;
      }
    }
  }

  function resize() {
    if (!S.wrap || !S.renderer || !S.cam) return;
    S.w = Math.max(1, S.wrap.clientWidth);
    S.h = Math.max(1, S.wrap.clientHeight);
    S.cam.aspect = S.w / S.h;
    S.cam.updateProjectionMatrix();
    S.renderer.setSize(S.w, S.h, false);
  }

  function onTap(cx, cy) {
    if (!S.cam || !S.ray || !S.worldGroup) return;
    const r = S.canvas.getBoundingClientRect();
    const nx = ((cx - r.left) / r.width) * 2 - 1;
    const ny = -((cy - r.top) / r.height) * 2 + 1;
    S.ray.setFromCamera(new T.Vector2(nx, ny), S.cam);

    const targets = [];
    if (S.heroSprite) targets.push(S.heroSprite);
    S.chests.forEach(ch => targets.push(ch.group));
    if (S.ghostGroup) targets.push(S.ghostGroup);
    S.nodes.forEach(n => targets.push(n.base));

    const hits = S.ray.intersectObjects(targets, true);
    if (!hits.length) return;
    const obj = hits[0].object;

    if (obj === S.heroSprite) {
      jumpHero();
      if (typeof gmSnd === "function") gmSnd("pop");
      if (typeof gmSay === "function" && typeof gDays === "function") {
        const left = gmNextChest(gDays()) - gDays();
        gmSay(pickR([`Prêt pour la séance, <b>${esc(myName())}</b> ?`, `Encore <b>${left}</b> séance${left > 1 ? "s" : ""} et on ouvre un coffre !`, "Cette vue 3D change tout, pas vrai ?", "Allez, on va soulever de la fonte !"]));
      }
      return;
    }
    if (obj.userData && obj.userData.chest != null) {
      const n = obj.userData.chest, d = typeof gDays === "function" ? gDays() : Math.floor(S.pos);
      if (gmS.open && !gmS.open.includes(n) && n <= d && !GM.busy && typeof gmOpenChest === "function") {
        GM.busy = true;
        gmOpenChest(n).then(() => { GM.busy = false; mark(S.pos); if (typeof gmHud === "function") gmHud(); });
      } else if (typeof toast === "function") {
        toast(gmS.open.includes(n) ? `Coffre #${n} déjà ouvert.` : `Coffre #${n} : encore ${n - d} séance${n - d > 1 ? "s" : ""} !`);
      }
      return;
    }
    if (obj.userData && obj.userData.ghost) {
      if (typeof toast === "function") toast(obj.userData.ghost);
      return;
    }
    if (obj.userData && obj.userData.step != null) {
      const st = obj.userData.step, wi = worldAt(st) + 1;
      if (typeof toast === "function") toast(st === 0 ? "Départ · Monde 1" : `Séance ${st} · Monde ${wi} (${gmWorld(wi - 1).n})`);
    }
  }

  function bindEvents() {
    const el = S.canvas;
    const pts = new Map();
    let moved = false;

    el.addEventListener("pointerdown", e => {
      pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pts.size === 1) {
        S.drag = { x: e.clientX, y: e.clientY, p0: S.panOffset, l0: S.latPan };
        moved = false;
      } else if (pts.size === 2) {
        const [a, b] = [...pts.values()];
        S.pinch = { d: Math.hypot(a.x - b.x, a.y - b.y), z: S.zoom };
        S.drag = null;
      }
    });
    el.addEventListener("pointermove", e => {
      if (!pts.has(e.pointerId)) return;
      pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pts.size === 2 && S.pinch) {
        const [a, b] = [...pts.values()];
        const nd = Math.hypot(a.x - b.x, a.y - b.y);
        if (S.pinch.d > 10) S.zoom = Math.max(0.68, Math.min(1.5, S.pinch.z * (nd / S.pinch.d)));
        moved = true;
        return;
      }
      if (!S.drag) return;
      const dx = e.clientX - S.drag.x, dy = e.clientY - S.drag.y;
      if (Math.hypot(dx, dy) > 6) moved = true;
      S.panOffset = Math.max(S.range.i0 - S.pos, Math.min(S.range.i1 - S.pos + 1, S.drag.p0 + dy * 0.038));
      S.latPan = Math.max(-5.5, Math.min(5.5, S.drag.l0 - dx * 0.025));
      updateRecenterBtn();
    });
    const up = e => {
      const was = pts.size === 1 && S.drag && !moved;
      pts.delete(e.pointerId);
      if (pts.size < 2) S.pinch = null;
      if (pts.size === 0) S.drag = null;
      if (was) onTap(e.clientX, e.clientY);
    };
    el.addEventListener("pointerup", up);
    el.addEventListener("pointercancel", up);
    el.addEventListener("wheel", e => {
      if (e.ctrlKey) { e.preventDefault(); S.zoom = Math.max(0.68, Math.min(1.5, S.zoom * (e.deltaY > 0 ? 0.94 : 1.06))); }
      else { S.panOffset = Math.max(S.range.i0 - S.pos, Math.min(S.range.i1 - S.pos + 1, S.panOffset - e.deltaY * 0.015)); updateRecenterBtn(); }
    }, { passive: false });
    W.addEventListener("resize", resize);
  }

  /* ---------- montage / contrôle public ---------- */
  function mount(gameEl) {
    if (!supported() || S.mounted || !gameEl) return false;
    const wrap = document.createElement("div");
    wrap.className = "gm-3d";
    const cv = document.createElement("canvas");
    const ui = document.createElement("div");
    ui.className = "gm-3d-ui";
    const rec = document.createElement("button");
    rec.type = "button"; rec.className = "gm-recenter glass"; rec.hidden = true;
    rec.innerHTML = `<svg class="i" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="3"/></svg><span>Mon héros</span>`;
    rec.addEventListener("click", () => { S.panOffset = 0; S.latPan = 0; S.zoom = 1; updateRecenterBtn(); });
    wrap.appendChild(cv);
    wrap.appendChild(ui);
    wrap.appendChild(rec);
    const sc = gameEl.querySelector(".gm-scroll");
    if (sc) sc.style.display = "none";
    gameEl.prepend(wrap);

    try {
      S.renderer = new T.WebGLRenderer({ canvas: cv, antialias: true, powerPreference: "high-performance" });
      S.renderer.setPixelRatio(Math.min(W.devicePixelRatio || 1, 2));
      S.renderer.shadowMap.enabled = true;
      S.renderer.shadowMap.type = T.PCFSoftShadowMap;
      S.renderer.outputEncoding = T.sRGBEncoding;
      S.renderer.toneMapping = T.ACESFilmicToneMapping;
      S.renderer.toneMappingExposure = 1.15;
    } catch (e) {
      wrap.remove();
      if (sc) sc.style.display = "";
      S.ok = false;
      return false;
    }

    S.wrap = wrap; S.canvas = cv; S.ui = ui; S.recenterBtn = rec;
    S.scene = new T.Scene();
    S.cam = new T.PerspectiveCamera(42, 1, 0.4, 150);
    S.hemi = new T.HemisphereLight(0xaad4ff, 0x101828, 0.95);
    S.scene.add(S.hemi);
    S.sun = new T.DirectionalLight(0xfff4dd, 1.35);
    S.sun.castShadow = true;
    S.sun.shadow.mapSize.set(1024, 1024);
    S.sun.shadow.camera.near = 2; S.sun.shadow.camera.far = 65;
    const sd = 18;
    S.sun.shadow.camera.left = -sd; S.sun.shadow.camera.right = sd;
    S.sun.shadow.camera.top = sd; S.sun.shadow.camera.bottom = -sd;
    S.sun.shadow.bias = -0.0005;
    S.scene.add(S.sun);
    S.scene.add(S.sun.target);

    S.clock = new T.Clock();
    S.ray = new T.Raycaster();
    S.mounted = true;
    S.paused = false;
    resize();
    bindEvents();
    renderLoop();
    return true;
  }

  function pause(p) {
    S.paused = !!p;
    if (!S.paused && S.mounted && !S.raf) { S.clock.getDelta(); resize(); renderLoop(); }
  }

  W.HMG3D = {
    supported,
    mount,
    pause,
    isActive: () => S.mounted,
    range: () => S.range,
    sync: pos => { if (S.mounted) { buildWorld(pos); paintHero(); mark(pos); place(pos, 0); } },
    place,
    mark,
    paintHero,
    jumpHero,
    setHeroMood,
    setGhosts,
    heroScreenPos,
    popPlus,
    uiEl: () => S.ui,
  };
})(window);
