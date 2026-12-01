"use strict";
if (window.HMG_PRIVE) throw new Error("HMG : accès privé");
/* =====================================================================================
   AVENTURE HMG · MOTEUR 3D TEMPS RÉEL (Three.js r147, 100 % embarqué hors-ligne)
   Monde diorama moderne façon jeu mobile :
   - Ciel GLSL procédural (dégradé atmosphérique, étoiles scintillantes, aurores/nébuleuses)
   - Terrain sculpté en vallée avec texture tactile + relief latéral + eau/lave shader GLSL
   - Chaussée continue profilée en pierre pavée, bordures biseautées, lanternes à halo lumineux
   - Médaillons octogonaux, portiques sculptés, coffres 3D animés et monuments emblématiques
   - Décors riches par biome (chalets éclairés, gratte-ciels néon, cristaux, oasis, volcans…)
   - Héros Chibi Volt et fantômes du classement montés sur socles 3D avec ombres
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
    rimLight: null,
    skyMesh: null,
    skyMat: null,
    heroLight: null,
    heroGroup: null,
    heroSprite: null,
    heroRing: null,
    heroAura: null,
    heroTex: null,
    heroKey: "",
    heroMood: "",
    heroJumpT: 0,
    worldGroup: null,
    ghostGroup: null,
    waterMats: [],
    animList: [],
    pulseRings: [],
    partPoints: null,
    labels: [],                // { pos, el, kind } étiquettes 3D projetées (arches, coffres prêts, étapes)
    nodes: new Map(),
    chests: new Map(),
    npcs: [],
    ghostMeshes: [],
    curve: null,
    doneMesh: null,
    doneBuiltTo: -1,
    range: { i0: 0, i1: 20, w0: 0, w1: 1, d: 0 },
    pos: 0,
    camPos: 0,
    camTargetPos: 0,
    panOffset: 0,
    zoom: 1,
    latPan: 0,
    drag: null,
    pinch: null,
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
    const roadBlend = Math.max(0, Math.min(1, (dx - 2.1) / 3.8));
    const smooth = roadBlend * roadBlend * (3 - 2 * roadBlend);
    let hill = (fbm(x * 0.085 + 7.2, z * 0.085 - 3.1) - 0.36) * 7.4;
    // Vallée sculptée qui monte doucement sur les bords pour encadrer le diorama
    const rim = Math.pow(Math.max(0, dx - 9.5) / 14.0, 1.45) * 4.6;
    if (w.k === "glacier" || w.k === "volcan") hill *= 1.42;
    else if (w.k === "cite") hill = Math.max(-0.35, hill * 0.24);
    else if (w.k === "cosmos") hill = (fbm(x * 0.12, z * 0.12) - 0.55) * 3.4;
    else if (w.k === "desert") hill = Math.sin(x * 0.19 + z * 0.09) * 1.9 + (fbm(x * 0.07, z * 0.07) - 0.35) * 4.8;
    return ry - 0.14 + (hill + rim) * smooth - (1 - smooth) * 0.08;
  }

  /* ---------- palettes 3D contrastées des mondes ---------- */
  const BIOME = {
    plaine:  { ground: "#103b2c", hi: "#299e68", rock: "#203347", path: "#132132", skyTop: "#040b16", skyHor: "#0c2e38", aurora: "#42f59b", fog: "#081c24", water: "#107b9e", waterHi: "#5ae0ff" },
    cite:    { ground: "#130a24", hi: "#37195e", rock: "#22123b", path: "#120e24", skyTop: "#050210", skyHor: "#220c46", aurora: "#ff4fd8", fog: "#0e061e", water: "#1d154a", waterHi: "#3fd8ff" },
    desert:  { ground: "#7d3d18", hi: "#d68238", rock: "#4f2610", path: "#3b1d0d", skyTop: "#120608", skyHor: "#5e2812", aurora: "#ffb547", fog: "#210e08", water: "#1487a1", waterHi: "#70f0ff" },
    glacier: { ground: "#143757", hi: "#a8e6ff", rock: "#0f2840", path: "#0e2238", skyTop: "#030917", skyHor: "#0d3559", aurora: "#5ceeff", fog: "#071a2d", water: "#0f5b82", waterHi: "#8ceeff" },
    jungle:  { ground: "#150e36", hi: "#2f8c5c", rock: "#211647", path: "#161032", skyTop: "#050314", skyHor: "#1e1245", aurora: "#c77dff", fog: "#0c0721", water: "#2a1b6e", waterHi: "#c77dff" },
    volcan:  { ground: "#240c0a", hi: "#782412", rock: "#160707", path: "#1d0908", skyTop: "#0a0203", skyHor: "#4d1208", aurora: "#ff5a36", fog: "#1b0504", water: "#e8420c", waterHi: "#ffd166" },
    cosmos:  { ground: "#0b0d29", hi: "#2d377a", rock: "#08091c", path: "#0e1333", skyTop: "#01020a", skyHor: "#1a1f52", aurora: "#7b5cff", fog: "#040616", water: "#2e1c78", waterHi: "#c8ff1e" },
  };
  function biomeColors(k) {
    const b = Object.assign({}, BIOME[k] || BIOME.plaine);
    if (k === "plaine" && typeof gmSeason === "function") {
      const ss = gmSeason();
      if (ss === "hiver") {
        b.ground = "#142740"; b.hi = "#92c5eb"; b.path = "#0e1d30";
        b.skyTop = "#030814"; b.skyHor = "#0e2c4a"; b.aurora = "#48f7b8"; b.fog = "#08182b";
      } else if (ss === "automne") {
        b.ground = "#4d2b11"; b.hi = "#d6772b";
        b.skyTop = "#0e0604"; b.skyHor = "#4a240e"; b.aurora = "#ffaa44"; b.fog = "#1c0e06";
      } else if (ss === "printemps") {
        b.ground = "#114531"; b.hi = "#4ee393";
        b.skyTop = "#050e1c"; b.skyHor = "#133d3c"; b.aurora = "#ff9ad5";
      }
    }
    return b;
  }

  /* ---------- helpers matériaux & géométries ---------- */
  const matCache = new Map();
  function mStd(hex, o) {
    o = o || {};
    const key = hex + "|" + (o.r ?? 0.72) + "|" + (o.m ?? 0.1) + "|" + (o.em || "") + "|" + (o.ei ?? 0) + "|" + (o.op ?? 1) + "|" + (o.fs ? 1 : 0) + "|" + (o.ds ? 1 : 0);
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

  /* ---------- textures procédurales (terrain, chaussée, bois, fenêtres néon, halos) ---------- */
  let roadTex = null, woodTex = null, terrainTex = null, winTex = null, glowTex = null;

  function getGlowTex() {
    if (glowTex) return glowTex;
    const cv = document.createElement("canvas"); cv.width = 128; cv.height = 128;
    const x = cv.getContext("2d");
    const gr = x.createRadialGradient(64, 64, 2, 64, 64, 62);
    gr.addColorStop(0, "rgba(255,255,255,1)");
    gr.addColorStop(0.24, "rgba(255,255,255,0.68)");
    gr.addColorStop(0.55, "rgba(255,255,255,0.18)");
    gr.addColorStop(1, "rgba(255,255,255,0)");
    x.fillStyle = gr; x.fillRect(0, 0, 128, 128);
    glowTex = new T.CanvasTexture(cv);
    glowTex.encoding = T.sRGBEncoding;
    return glowTex;
  }
  function addGlowSprite(parent, hex, x, y, z, size, op) {
    const sp = new T.Sprite(new T.SpriteMaterial({
      map: getGlowTex(),
      color: new T.Color(hex),
      transparent: true,
      opacity: op ?? 0.65,
      blending: T.AdditiveBlending,
      depthWrite: false,
    }));
    sp.position.set(x, y, z);
    sp.scale.set(size, size, 1);
    parent.add(sp);
    return sp;
  }

  function getTerrainTex() {
    if (terrainTex) return terrainTex;
    const cv = document.createElement("canvas"); cv.width = 256; cv.height = 256;
    const x = cv.getContext("2d");
    x.fillStyle = "#e6e6e6"; x.fillRect(0, 0, 256, 256);
    const rng = gmRng(4201);
    // Micro-texture organique (pierre/herbe/neige) pour casser l'aplat des polygones
    for (let i = 0; i < 1800; i++) {
      const px = rng() * 256, py = rng() * 256, r = 1 + rng() * 3.5;
      const v = Math.round(195 + rng() * 58);
      x.fillStyle = `rgba(${v},${v},${v},0.34)`;
      x.beginPath(); x.arc(px, py, r, 0, Math.PI * 2); x.fill();
    }
    x.strokeStyle = "rgba(255,255,255,0.14)"; x.lineWidth = 1.4;
    for (let i = 0; i < 90; i++) {
      const px = rng() * 256, py = rng() * 256;
      x.beginPath(); x.moveTo(px, py); x.lineTo(px + 6 + rng() * 14, py + (rng() - 0.5) * 8); x.stroke();
    }
    terrainTex = new T.CanvasTexture(cv);
    terrainTex.wrapS = terrainTex.wrapT = T.RepeatWrapping;
    terrainTex.repeat.set(16, 48);
    terrainTex.encoding = T.sRGBEncoding;
    return terrainTex;
  }

  function getRoadTex() {
    if (roadTex) return roadTex;
    const cv = document.createElement("canvas"); cv.width = 256; cv.height = 256;
    const x = cv.getContext("2d");
    // Fond ardoise riche + jointures pavées + bordures dorées/acier + rail central lumineux
    x.fillStyle = "#1a2234"; x.fillRect(0, 0, 256, 256);
    x.fillStyle = "#26334d"; x.fillRect(18, 0, 220, 256);
    for (let r = 0; r < 8; r++) {
      const y = r * 32, off = (r % 2) * 28;
      for (let c = 0; c < 4; c++) {
        const sx = 24 + ((c * 52 + off) % 208);
        const shade = 40 + ((r * 19 + c * 37) & 15);
        x.fillStyle = `rgb(${shade},${shade + 10},${shade + 26})`;
        x.fillRect(sx, y + 2, 46, 28);
        x.fillStyle = "rgba(255,255,255,0.09)";
        x.fillRect(sx, y + 2, 46, 3);
        x.fillStyle = "rgba(0,0,0,0.35)";
        x.fillRect(sx, y + 27, 46, 3);
      }
    }
    // Bordures latérales sculptées & rainures néon discrètes
    x.fillStyle = "#394a6b"; x.fillRect(0, 0, 20, 256); x.fillRect(236, 0, 20, 256);
    x.fillStyle = "rgba(127,227,255,0.22)"; x.fillRect(20, 0, 4, 256); x.fillRect(232, 0, 4, 256);
    x.fillStyle = "#101626"; x.fillRect(114, 0, 28, 256);
    x.fillStyle = "rgba(200,255,30,0.28)"; x.fillRect(123, 0, 10, 256);
    roadTex = new T.CanvasTexture(cv);
    roadTex.wrapS = roadTex.wrapT = T.RepeatWrapping;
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
      x.fillStyle = "rgba(255,215,170,0.1)"; x.fillRect(0, i * 32 + 3, 128, 3);
    }
    woodTex = new T.CanvasTexture(cv);
    woodTex.encoding = T.sRGBEncoding;
    return woodTex;
  }

  function getWinTex() {
    if (winTex) return winTex;
    const cv = document.createElement("canvas"); cv.width = 128; cv.height = 256;
    const x = cv.getContext("2d");
    x.fillStyle = "#110820"; x.fillRect(0, 0, 128, 256);
    const rng = gmRng(8842);
    for (let y = 10; y < 244; y += 16) {
      for (let px = 10; px < 118; px += 16) {
        if (rng() < 0.52) {
          const c = rng() < 0.45 ? "#3fd8ff" : rng() < 0.78 ? "#c8ff1e" : "#ff9af0";
          x.fillStyle = c;
          x.globalAlpha = 0.4 + rng() * 0.55;
          x.fillRect(px, y, 10, 10);
        }
      }
    }
    x.globalAlpha = 1;
    winTex = new T.CanvasTexture(cv);
    winTex.wrapS = winTex.wrapT = T.RepeatWrapping;
    winTex.encoding = T.sRGBEncoding;
    return winTex;
  }

  /* ---------- shaders GLSL personnalisés : Dôme Ciel + Eau / Lave animée ---------- */
  function createSkyDome() {
    if (S.skyMesh) return;
    S.skyMat = new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      uniforms: {
        uTop: { value: new T.Color("#030814") },
        uHor: { value: new T.Color("#0e2c4a") },
        uAur: { value: new T.Color("#48f7b8") },
        uTime: { value: 0 },
      },
      vertexShader: `
        varying vec3 vDir;
        void main() {
          vDir = normalize(position);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform vec3 uTop;
        uniform vec3 uHor;
        uniform vec3 uAur;
        uniform float uTime;
        varying vec3 vDir;

        float hash(vec2 p) {
          return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
        }
        void main() {
          float h = clamp(vDir.y * 1.15 + 0.08, 0.0, 1.0);
          vec3 col = mix(uHor, uTop, pow(h, 0.62));

          // Halo doux à l'horizon
          float horGlow = exp(-abs(vDir.y - 0.04) * 7.0);
          col += uAur * horGlow * 0.16;

          // Ruban d'aurore / nébuleuse animée
          float wave = sin(vDir.x * 4.5 + uTime * 0.25) * 0.08 + cos(vDir.z * 3.5 - uTime * 0.18) * 0.06;
          float band = exp(-pow((vDir.y - 0.28 - wave) * 6.5, 2.0));
          float shimmer = 0.55 + 0.45 * sin(vDir.x * 11.0 + vDir.z * 9.0 + uTime * 0.7);
          col += uAur * band * shimmer * 0.28;

          // Étoiles subtiles dans la partie haute du ciel
          vec2 uv = vDir.xz / (max(0.18, vDir.y + 0.35)) * 28.0;
          vec2 cell = floor(uv);
          float st = hash(cell);
          if (st > 0.968 && vDir.y > 0.08) {
            vec2 d = fract(uv) - 0.5;
            float tw = 0.55 + 0.45 * sin(uTime * 2.4 + st * 90.0);
            float star = smoothstep(0.24, 0.0, length(d)) * tw * smoothstep(0.08, 0.32, vDir.y);
            col += vec3(0.92, 0.96, 1.0) * star * 0.85;
          }
          gl_FragColor = vec4(col, 1.0);
        }
      `,
    });
    S.skyMesh = new T.Mesh(new T.SphereGeometry(120, 24, 16), S.skyMat);
    S.scene.add(S.skyMesh);
  }

  function createWaterMaterial(bc, isLava) {
    return new T.ShaderMaterial({
      transparent: !isLava,
      uniforms: {
        uBase: { value: new T.Color(bc.water) },
        uHi: { value: new T.Color(bc.waterHi || "#5ae0ff") },
        uLava: { value: isLava ? 1.0 : 0.0 },
        uTime: { value: 0 },
      },
      vertexShader: `
        uniform float uTime;
        varying vec2 vUv;
        varying vec3 vWPos;
        void main() {
          vUv = uv;
          vec3 p = position;
          p.z += sin(p.x * 0.45 + uTime * 1.4) * 0.08 + cos(p.y * 0.35 - uTime * 1.1) * 0.07;
          vec4 wp = modelMatrix * vec4(p, 1.0);
          vWPos = wp.xyz;
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: `
        uniform vec3 uBase;
        uniform vec3 uHi;
        uniform float uLava;
        uniform float uTime;
        varying vec2 vUv;
        varying vec3 vWPos;
        void main() {
          float w1 = sin(vWPos.x * 0.7 + uTime * 1.6) * cos(vWPos.z * 0.55 - uTime * 1.2);
          float w2 = sin((vWPos.x + vWPos.z) * 1.15 - uTime * 2.1);
          float crest = smoothstep(0.35, 0.92, (w1 + w2) * 0.5 + 0.35);
          vec3 col = mix(uBase, uHi, crest * (uLava > 0.5 ? 0.85 : 0.55));
          if (uLava > 0.5) {
            col += vec3(1.0, 0.45, 0.08) * crest * 0.5;
          }
          float alpha = uLava > 0.5 ? 0.98 : (0.76 + crest * 0.14);
          gl_FragColor = vec4(col, alpha);
        }
      `,
    });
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

  /* ---------- chaussée continue sculptée (remplace les blocs jouets) ---------- */
  function buildCausewayGeometry(curve, segs) {
    // Profil 2D transversal : talus gauche (-1.62) -> bordure (-1.28) -> chaussée (-1.18..+1.18) -> bordure (+1.28) -> talus (+1.62)
    const prof = [
      [-1.62, -0.34],
      [-1.34, 0.1],
      [-1.16, 0.1],
      [-1.12, 0.03],
      [1.12, 0.03],
      [1.16, 0.1],
      [1.34, 0.1],
      [1.62, -0.34],
    ];
    const ptsPerRing = prof.length;
    const positions = [];
    const uvs = [];
    const indices = [];
    const uProfile = [0.0, 0.08, 0.12, 0.14, 0.86, 0.88, 0.92, 1.0];

    for (let s = 0; s <= segs; s++) {
      const u = s / segs;
      const p = curve.getPointAt(u);
      const tg = curve.getTangentAt(u);
      const nx = -tg.z, nz = tg.x, nl = Math.hypot(nx, nz) || 1;
      const rx = nx / nl, rz = nz / nl;
      const vCoord = u * (segs * 0.25);

      for (let k = 0; k < ptsPerRing; k++) {
        const [ox, oy] = prof[k];
        positions.push(p.x + rx * ox, p.y + oy, p.z + rz * ox);
        uvs.push(uProfile[k], vCoord);
      }
      if (s < segs) {
        const a0 = s * ptsPerRing, b0 = (s + 1) * ptsPerRing;
        for (let k = 0; k < ptsPerRing - 1; k++) {
          const a = a0 + k, b = a0 + k + 1, c = b0 + k, d = b0 + k + 1;
          indices.push(a, c, b, b, c, d);
        }
      }
    }
    const geo = new T.BufferGeometry();
    geo.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
    geo.setAttribute("uv", new T.Float32BufferAttribute(uvs, 2));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    return geo;
  }

  /* ---------- construction des monuments 3D par monde ---------- */
  function buildMonument3D(kind, wCol) {
    const g = new T.Group();
    if (kind === "eiffel") {
      const gold = mStd("#e2a648", { r: 0.36, m: 0.72, fs: true });
      const glow = mStd("#fff0b3", { r: 0.2, em: "#ffb547", ei: 0.95 });
      [[-1.3, -1.3], [1.3, -1.3], [-1.3, 1.3], [1.3, 1.3]].forEach(([lx, lz]) => {
        const leg = new T.Mesh(new T.CylinderGeometry(0.18, 0.5, 3.8, 6), gold);
        leg.position.set(lx * 0.55, 1.75, lz * 0.55);
        leg.rotation.set(-lz * 0.22, 0, lx * 0.22);
        g.add(leg);
      });
      placeMesh(g, new T.Mesh(new T.BoxGeometry(2.2, 0.3, 2.2), gold), 0, 3.4, 0);
      placeMesh(g, new T.Mesh(new T.CylinderGeometry(0.45, 0.95, 3.0, 4), gold), 0, 4.9, 0, 0, Math.PI / 4, 0);
      placeMesh(g, new T.Mesh(new T.BoxGeometry(1.15, 0.26, 1.15), gold), 0, 6.4, 0);
      placeMesh(g, new T.Mesh(new T.ConeGeometry(0.48, 4.3, 4), gold), 0, 8.65, 0, 0, Math.PI / 4, 0);
      placeMesh(g, new T.Mesh(new T.SphereGeometry(0.26, 10, 10), glow), 0, 11.0, 0);
      addGlowSprite(g, "#ffd166", 0, 11.0, 0, 3.2, 0.85);
      const beam = new T.Group();
      beam.position.set(0, 10.8, 0);
      const cone = new T.Mesh(new T.ConeGeometry(1.9, 13, 16, 1, true), mStd("#fff4b8", { r: 0.2, em: "#ffe680", ei: 0.9, op: 0.16, ds: true }));
      cone.rotation.z = Math.PI / 2; cone.position.x = 6.5;
      beam.add(cone);
      g.add(beam);
      S.animList.push(t => { beam.rotation.y = t * 0.7; });
    } else if (kind === "louvre") {
      const glass = mStd("#7ce6ff", { r: 0.12, m: 0.45, em: "#3fd8ff", ei: 0.42, op: 0.76, fs: true });
      const pal = mStd("#2d213d", { r: 0.7, fs: true });
      placeMesh(g, new T.Mesh(new T.BoxGeometry(8.8, 1.9, 1.8), pal), 0, 0.95, -2.6);
      placeMesh(g, new T.Mesh(new T.ConeGeometry(2.9, 3.3, 4), glass), 0, 1.65, 0.8, 0, Math.PI / 4, 0);
      placeMesh(g, new T.Mesh(new T.ConeGeometry(0.95, 1.15, 4), glass), -2.8, 0.58, 1.2, 0, Math.PI / 4, 0);
      placeMesh(g, new T.Mesh(new T.ConeGeometry(0.95, 1.15, 4), glass), 2.8, 0.58, 1.2, 0, Math.PI / 4, 0);
      placeMesh(g, new T.Mesh(new T.BoxGeometry(5.8, 0.12, 5.8), mStd("#3fd8ff", { em: "#3fd8ff", ei: 0.48, op: 0.55 })), 0, 0.05, 0.8);
      addGlowSprite(g, "#3fd8ff", 0, 1.8, 0.8, 5.0, 0.45);
    } else if (kind === "arc") {
      const stone = mStd("#d4c397", { r: 0.76, fs: true });
      placeMesh(g, new T.Mesh(new T.BoxGeometry(1.25, 3.7, 1.85), stone), -1.35, 1.85, 0);
      placeMesh(g, new T.Mesh(new T.BoxGeometry(1.25, 3.7, 1.85), stone), 1.35, 1.85, 0);
      placeMesh(g, new T.Mesh(new T.BoxGeometry(4.2, 1.65, 1.95), stone), 0, 4.15, 0);
      placeMesh(g, new T.Mesh(new T.BoxGeometry(4.5, 0.34, 2.15), mStd("#b5a47a", { r: 0.68 })), 0, 5.05, 0);
      const flame = placeMesh(g, new T.Mesh(new T.ConeGeometry(0.24, 0.75, 8), mStd("#ffb547", { em: "#ff7a3d", ei: 1.5 })), 0, 0.48, 0);
      addGlowSprite(g, "#ff9933", 0, 0.8, 0, 2.5, 0.7);
      S.animList.push(t => { flame.scale.y = 0.85 + Math.sin(t * 7) * 0.25; });
    } else if (kind === "sacre") {
      const wh = mStd("#f3ede0", { r: 0.68, fs: true });
      placeMesh(g, new T.Mesh(new T.BoxGeometry(3.9, 2.3, 2.5), wh), 0, 1.15, 0);
      placeMesh(g, new T.Mesh(new T.CylinderGeometry(0.88, 0.98, 1.2, 12), wh), 0, 2.65, 0);
      placeMesh(g, new T.Mesh(new T.SphereGeometry(0.88, 12, 10), wh), 0, 3.35, 0);
      placeMesh(g, new T.Mesh(new T.CylinderGeometry(0.25, 0.35, 1.25, 8), wh), 0, 4.45, 0);
      placeMesh(g, new T.Mesh(new T.SphereGeometry(0.56, 10, 8), wh), -1.3, 2.45, 0);
      placeMesh(g, new T.Mesh(new T.SphereGeometry(0.56, 10, 8), wh), 1.3, 2.45, 0);
    } else if (kind === "msm") {
      const rock = mStd("#39453e", { r: 0.88, fs: true }), wall = mStd("#847e70", { r: 0.78, fs: true });
      placeMesh(g, new T.Mesh(new T.ConeGeometry(4.0, 3.3, 9), rock), 0, 1.55, 0);
      placeMesh(g, new T.Mesh(new T.BoxGeometry(2.3, 1.65, 2.1), wall), 0, 3.25, 0);
      placeMesh(g, new T.Mesh(new T.ConeGeometry(1.15, 1.25, 4), mStd("#565047", { fs: true })), 0, 4.55, 0, 0, Math.PI / 4, 0);
      placeMesh(g, new T.Mesh(new T.ConeGeometry(0.32, 2.9, 8), wall), 0, 6.3, 0);
      placeMesh(g, new T.Mesh(new T.SphereGeometry(0.24, 8, 8), mStd("#ffd166", { em: "#ffd166", ei: 1.4 })), 0, 7.8, 0);
      addGlowSprite(g, "#ffd166", 0, 7.8, 0, 2.4, 0.8);
    } else if (kind === "gard") {
      const stone = mStd("#dcb879", { r: 0.78, fs: true });
      for (let i = -3; i <= 3; i++) placeMesh(g, new T.Mesh(new T.BoxGeometry(0.56, 2.65, 0.88), stone), i * 1.15, 1.32, 0);
      placeMesh(g, new T.Mesh(new T.BoxGeometry(8.3, 0.48, 0.98), stone), 0, 2.78, 0);
      for (let i = -3; i <= 3; i++) placeMesh(g, new T.Mesh(new T.BoxGeometry(0.42, 1.55, 0.72), stone), i * 1.15, 3.68, 0);
      placeMesh(g, new T.Mesh(new T.BoxGeometry(8.3, 0.44, 0.82), stone), 0, 4.55, 0);
    } else if (kind === "blanc") {
      const ice = mStd("#78c2e8", { r: 0.4, fs: true }), snow = mStd("#f4fbff", { r: 0.6, fs: true });
      placeMesh(g, new T.Mesh(new T.ConeGeometry(4.6, 7.0, 6), ice), 0, 3.4, 0);
      placeMesh(g, new T.Mesh(new T.ConeGeometry(2.2, 3.2, 6), snow), 0, 5.4, 0);
      placeMesh(g, new T.Mesh(new T.ConeGeometry(3.2, 4.7, 5), ice), -3.3, 2.2, 1.0);
      placeMesh(g, new T.Mesh(new T.ConeGeometry(2.9, 4.3, 5), ice), 3.5, 2.0, -0.8);
    } else if (kind === "puy") {
      const lava = mStd("#ff5a36", { r: 0.35, em: "#ff4818", ei: 1.25, fs: true });
      const dark = mStd("#260d0a", { r: 0.9, fs: true });
      placeMesh(g, new T.Mesh(new T.CylinderGeometry(1.55, 5.4, 5.2, 9), dark), 0, 2.5, 0);
      placeMesh(g, new T.Mesh(new T.CylinderGeometry(1.38, 1.38, 0.42, 9), lava), 0, 4.95, 0);
      placeMesh(g, new T.Mesh(new T.CylinderGeometry(0.18, 0.25, 2.5, 6), mStd("#cfd6e6")), 0, 5.9, -0.4);
      const beacon = placeMesh(g, new T.Mesh(new T.SphereGeometry(0.24, 8, 8), mStd("#ff4d6d", { em: "#ff3355", ei: 1.5 })), 0, 7.2, -0.4);
      addGlowSprite(g, "#ff5a36", 0, 5.2, 0, 4.8, 0.65);
      S.animList.push(t => { beacon.material.emissiveIntensity = 0.8 + Math.sin(t * 4) * 0.7; });
    } else if (kind === "ariane") {
      const body = mStd("#f3efe7", { r: 0.32, m: 0.35 }), volt = mStd("#c8ff1e", { em: "#c8ff1e", ei: 0.7 });
      const rocket = new T.Group();
      placeMesh(rocket, new T.Mesh(new T.CylinderGeometry(0.56, 0.62, 5.9, 12), body), 0, 3.45, 0);
      placeMesh(rocket, new T.Mesh(new T.ConeGeometry(0.58, 1.45, 12), body), 0, 7.1, 0);
      placeMesh(rocket, new T.Mesh(new T.CylinderGeometry(0.6, 0.6, 0.38, 12), volt), 0, 4.65, 0);
      [-0.86, 0.86].forEach(bx => {
        placeMesh(rocket, new T.Mesh(new T.CylinderGeometry(0.28, 0.32, 3.25, 10), body), bx, 2.1, 0);
        placeMesh(rocket, new T.Mesh(new T.ConeGeometry(0.28, 0.75, 10), body), bx, 4.1, 0);
      });
      const flame = placeMesh(rocket, new T.Mesh(new T.ConeGeometry(0.64, 2.0, 10), mStd("#ffb547", { em: "#ff5a1f", ei: 1.5, op: 0.88 })), 0, 0.2, 0, Math.PI, 0, 0);
      addGlowSprite(rocket, "#ff8c2b", 0, -0.2, 0, 4.4, 0.75);
      g.add(rocket);
      placeMesh(g, new T.Mesh(new T.BoxGeometry(0.45, 7.1, 0.45), mStd("#4e5970", { m: 0.6 })), -1.85, 3.55, -0.4);
      S.animList.push(t => { rocket.position.y = Math.sin(t * 2.2) * 0.24; flame.scale.y = 0.85 + Math.sin(t * 14) * 0.28; });
    }
    if (wCol) {
      const p = new T.PointLight(new T.Color(wCol), 1.05, 18);
      p.position.set(0, 3.6, 1.8);
      g.add(p);
    }
    return makeShadow(g, true, true);
  }

  /* ---------- décors 3D détaillés par biome (chalets, rochers, gratte-ciels, cristaux…) ---------- */
  function buildProp3D(kind, wCol, r) {
    const g = new T.Group();
    if (kind === "plaine") {
      const ss = typeof gmSeason === "function" ? gmSeason() : "hiver";
      const roll = r();
      if (roll < 0.56) {
        // Bouquet de sapins / arbres sculptés à plusieurs étages
        const trunk = mStd("#4a3020", { r: 0.9, fs: true });
        const leafHex = ss === "hiver" ? ["#134b39", "#1d6950"] : ss === "automne" ? ["#d46024", "#f29b38"] : ["#167a4f", "#27ba74"];
        const nTrees = r() < 0.45 ? 2 : 1;
        for (let t = 0; t < nTrees; t++) {
          const ox = t === 0 ? 0 : (r() < 0.5 ? -0.9 : 0.9), oz = t === 0 ? 0 : (r() - 0.5) * 0.9;
          const h = (t === 0 ? 1.6 : 1.1) + r() * 1.3;
          placeMesh(g, new T.Mesh(new T.CylinderGeometry(0.14, 0.24, h * 0.65, 6), trunk), ox, h * 0.32, oz);
          placeMesh(g, new T.Mesh(new T.ConeGeometry(1.02, h * 1.12, 7), mStd(leafHex[0], { r: 0.78, fs: true })), ox, h * 0.94, oz);
          placeMesh(g, new T.Mesh(new T.ConeGeometry(0.74, h * 0.85, 7), mStd(leafHex[1], { r: 0.75, fs: true })), ox, h * 1.42, oz);
          if (ss === "hiver") placeMesh(g, new T.Mesh(new T.ConeGeometry(0.5, h * 0.52, 7), mStd("#f0f7ff", { r: 0.52, fs: true })), ox, h * 1.66, oz);
        }
      } else if (roll < 0.78) {
        // Groupe de rochers facettés (+ calotte neige en hiver)
        const rockMat = mStd("#314257", { r: 0.86, fs: true });
        const s1 = 0.7 + r() * 0.75;
        placeMesh(g, new T.Mesh(new T.DodecahedronGeometry(s1, 0), rockMat), 0, s1 * 0.42, 0, r(), r(), r());
        placeMesh(g, new T.Mesh(new T.DodecahedronGeometry(s1 * 0.58, 0), rockMat), s1 * 0.75, s1 * 0.25, 0.3, r(), r(), r());
        if (ss === "hiver") placeMesh(g, new T.Mesh(new T.ConeGeometry(s1 * 0.65, 0.28, 6), mStd("#eff7ff", { r: 0.55, fs: true })), 0, s1 * 0.95, 0);
      } else if (roll < 0.9) {
        // Cristal d'énergie / borne runique Volt lumineuse
        const cryCol = r() < 0.5 ? wCol : "#3fd8ff";
        const cryMat = mStd(cryCol, { r: 0.18, m: 0.25, em: cryCol, ei: 1.05, fs: true });
        placeMesh(g, new T.Mesh(new T.CylinderGeometry(0.55, 0.72, 0.22, 6), mStd("#1a253a", { fs: true })), 0, 0.11, 0);
        const h = 1.3 + r() * 0.9;
        placeMesh(g, new T.Mesh(new T.OctahedronGeometry(0.36, 0), cryMat), 0, h * 0.65, 0).scale.set(0.75, h, 0.75);
        addGlowSprite(g, cryCol, 0, h * 0.72, 0, 2.3, 0.6);
      } else {
        // Chalet / pavillon Fitness lumineux au toit enneigé (ou tuiles)
        const wall = mStd("#4f3322", { r: 0.82, fs: true }), roof = mStd(ss === "hiver" ? "#eef6ff" : "#22304a", { r: 0.6, fs: true });
        const win = mStd("#ffd875", { em: "#ffaa33", ei: 1.35 });
        placeMesh(g, new T.Mesh(new T.BoxGeometry(2.1, 1.35, 1.7), wall), 0, 0.68, 0);
        placeMesh(g, new T.Mesh(new T.ConeGeometry(1.68, 1.05, 4), roof), 0, 1.85, 0, 0, Math.PI / 4, 0);
        placeMesh(g, new T.Mesh(new T.BoxGeometry(0.45, 0.42, 0.08), win), -0.45, 0.72, 0.86);
        placeMesh(g, new T.Mesh(new T.BoxGeometry(0.45, 0.42, 0.08), win), 0.45, 0.72, 0.86);
        addGlowSprite(g, "#ffba42", 0, 0.75, 1.15, 2.4, 0.55);
      }
    } else if (kind === "cite") {
      const bh = 2.6 + r() * 5.8, bw = 1.5 + r() * 1.5;
      const bMat = new T.MeshStandardMaterial({ color: 0xffffff, map: getWinTex(), emissiveMap: getWinTex(), emissive: new T.Color("#88b8ff"), emissiveIntensity: 0.75, roughness: 0.45, metalness: 0.35 });
      placeMesh(g, new T.Mesh(new T.BoxGeometry(bw, bh, bw), bMat), 0, bh / 2, 0);
      const nc = r() < 0.5 ? wCol : "#3fd8ff";
      placeMesh(g, new T.Mesh(new T.BoxGeometry(bw + 0.1, 0.16, bw + 0.1), mStd(nc, { em: nc, ei: 1.25 })), 0, bh - 0.12, 0);
      if (r() < 0.45) {
        placeMesh(g, new T.Mesh(new T.CylinderGeometry(0.05, 0.08, 1.1, 6), mStd("#9aa8c7", { m: 0.7 })), 0, bh + 0.55, 0);
        addGlowSprite(g, nc, 0, bh + 1.1, 0, 1.6, 0.7);
      }
    } else if (kind === "desert") {
      if (r() < 0.38) {
        const bar = mStd("#aeb8cc", { r: 0.32, m: 0.78 }), disc = mStd("#1f2636", { r: 0.55, m: 0.35 });
        placeMesh(g, new T.Mesh(new T.CylinderGeometry(0.14, 0.14, 2.5, 8), bar), 0, 1.05, 0, 0, 0, 0.28);
        placeMesh(g, new T.Mesh(new T.CylinderGeometry(0.68, 0.68, 0.34, 10), disc), -0.32, 2.08, 0, 0, 0, 0.28);
        placeMesh(g, new T.Mesh(new T.CylinderGeometry(0.68, 0.68, 0.34, 10), disc), 0.28, 0.18, 0, 0, 0, 0.28);
      } else if (r() < 0.72) {
        const cac = mStd("#2b8f57", { r: 0.75, fs: true });
        placeMesh(g, new T.Mesh(new T.CylinderGeometry(0.24, 0.28, 2.2, 7), cac), 0, 1.05, 0);
        placeMesh(g, new T.Mesh(new T.CylinderGeometry(0.16, 0.18, 0.9, 7), cac), -0.44, 1.3, 0, 0, 0, 0.45);
        placeMesh(g, new T.Mesh(new T.CylinderGeometry(0.16, 0.18, 0.8, 7), cac), 0.44, 1.1, 0, 0, 0, -0.45);
      } else {
        const sand = mStd("#b8682c", { r: 0.85, fs: true });
        placeMesh(g, new T.Mesh(new T.CylinderGeometry(0.9, 1.6, 1.8, 6), sand), 0, 0.9, 0);
      }
    } else if (kind === "glacier") {
      const h = 1.8 + r() * 3.1;
      placeMesh(g, new T.Mesh(new T.OctahedronGeometry(0.72, 0), mStd("#8ee8ff", { r: 0.18, m: 0.25, em: "#3fd8ff", ei: 0.4, op: 0.88, fs: true })), 0, h * 0.45, 0, r() * 0.2, r() * 3, r() * 0.2).scale.set(0.75, h / 1.1, 0.75);
      addGlowSprite(g, "#5ceeff", 0, h * 0.6, 0, 2.4, 0.42);
    } else if (kind === "jungle") {
      const capCol = ["#c77dff", "#ff4fd8", "#3fd8ff"][Math.floor(r() * 3)];
      placeMesh(g, new T.Mesh(new T.CylinderGeometry(0.16, 0.25, 1.5, 7), mStd("#e9dcff", { r: 0.7 })), 0, 0.75, 0);
      placeMesh(g, new T.Mesh(new T.ConeGeometry(1.12, 0.85, 9), mStd(capCol, { r: 0.42, em: capCol, ei: 0.75, fs: true })), 0, 1.65, 0);
      addGlowSprite(g, capCol, 0, 1.6, 0, 2.2, 0.55);
    } else if (kind === "volcan") {
      const h = 1.3 + r() * 2.4;
      placeMesh(g, new T.Mesh(new T.DodecahedronGeometry(0.9, 0), mStd("#24100e", { r: 0.88, fs: true })), 0, h * 0.35, 0, r(), r(), r());
      if (r() < 0.55) {
        placeMesh(g, new T.Mesh(new T.SphereGeometry(0.3, 7, 7), mStd("#ff5a36", { em: "#ff5a36", ei: 1.4 })), 0, 0.22, 0);
        addGlowSprite(g, "#ff5a36", 0, 0.35, 0, 2.4, 0.65);
      }
    } else {
      const col = ["#ff7a3d", "#3fd8ff", "#c8ff1e", "#c77dff"][Math.floor(r() * 4)];
      const pr = 0.58 + r() * 0.75;
      const pl = placeMesh(g, new T.Mesh(new T.SphereGeometry(pr, 14, 12), mStd(col, { r: 0.35, em: col, ei: 0.35 })), 0, 2.2 + r() * 2.4, 0);
      if (r() < 0.55) placeMesh(pl, new T.Mesh(new T.TorusGeometry(pr * 1.62, 0.075, 6, 20), mStd(col, { em: col, ei: 0.7 })), 0, 0, 0, 1.2, 0.3, 0);
      addGlowSprite(pl, col, 0, 0, 0, pr * 3.4, 0.45);
      S.animList.push(t => { pl.position.y += Math.sin(t * 1.4 + pr * 8) * 0.004; });
    }
    return makeShadow(g, true, true);
  }

  /* ---------- PNJ sportifs animés avec vrais bras 3D articulés (IK) ---------- */
  const NPC_ROSTER = [
    { name: "Max", eq: { hero: "homme", tone: "hale", skin: "volt", legs: "short_noir", feet: "baskets_volt" }, mus: 3, sk: "#dfa278", sl: "#c8ff1e" },
    { name: "Léa", eq: { hero: "femme", tone: "clair", skin: "ocean", legs: "legging", feet: "baskets_bl" }, mus: 2, sk: "#f5c2a2", sl: "#3fd8ff" },
    { name: "Karim", eq: { hero: "homme", tone: "brun", skin: "braise", legs: "short_noir", feet: "montantes" }, mus: 4, sk: "#ae7249", sl: "#ff7a3d" },
    { name: "Titan-Bot", eq: { hero: "robot", tone: "hale", skin: "volt", legs: "short_volt", feet: "baskets" }, mus: 3, sk: "#9ba7b9", sl: "#c8ff1e" },
    { name: "Inès", eq: { hero: "femme", tone: "fonce", skin: "or", legs: "short_or", feet: "baskets_or" }, mus: 3, sk: "#77482b", sl: "#ffd166" },
    { name: "Yanis", eq: { hero: "homme", tone: "clair", skin: "galaxie", legs: "jogging", feet: "baskets" }, mus: 3, sk: "#f5c2a2", sl: "#7b5cff" },
    { name: "Chloé", eq: { hero: "femme", tone: "hale", skin: "volt", legs: "short_noir", feet: "baskets_volt" }, mus: 2, sk: "#dfa278", sl: "#c8ff1e" },
    { name: "Colosse", eq: { hero: "homme", tone: "fonce", skin: "chrome", legs: "short_volt", feet: "baskets_volt" }, mus: 4, sk: "#77482b", sl: "#30384a" },
  ];
  const npcTexCache = new Map();
  function getNpcTex(idx, armless) {
    const p = NPC_ROSTER[idx % NPC_ROSTER.length];
    const k = idx + "|" + (armless ? "noarm" : "full");
    if (npcTexCache.has(k)) return npcTexCache.get(k);
    let svg = drawHero(p.eq, { cls: "happy cheer", mus: p.mus, fat: 0, static: true, etat: "", w: 240, h: 294 });
    if (armless) svg = svg.replace("</svg>", "<style>.hv-arm{display:none !important}</style></svg>");
    const tex = svgToCanvasTex(svg, 240, 294);
    npcTexCache.set(k, tex);
    return tex;
  }
  const UP_AXIS = new T.Vector3(0, 1, 0);
  function createArm3D(parent, skinHex, sleeveHex, gloveHex, L1, L2) {
    const skM = mStd(skinHex, { r: 0.62, m: 0.08 });
    const slM = mStd(sleeveHex, { r: 0.52, m: 0.12 });
    const shoulder = new T.Mesh(new T.SphereGeometry(0.105, 10, 8), slM);
    const upper = new T.Mesh(new T.CylinderGeometry(0.076, 0.068, 1, 8), skM);
    const cuff = new T.Mesh(new T.CylinderGeometry(0.092, 0.085, 1, 8), slM);
    const elbow = new T.Mesh(new T.SphereGeometry(0.066, 8, 8), skM);
    const fore = new T.Mesh(new T.CylinderGeometry(0.068, 0.058, 1, 8), skM);
    let hand;
    if (gloveHex) {
      hand = new T.Group();
      const gl = new T.Mesh(new T.SphereGeometry(0.145, 10, 10), mStd(gloveHex, { r: 0.35, m: 0.15 }));
      gl.scale.set(0.95, 1.18, 0.92);
      gl.position.y = 0.03;
      const strap = new T.Mesh(new T.CylinderGeometry(0.078, 0.075, 0.08, 8), mStd("#c8ff1e", { em: "#c8ff1e", ei: 0.55 }));
      strap.position.y = -0.08;
      hand.add(gl); hand.add(strap);
    } else {
      hand = new T.Mesh(new T.SphereGeometry(0.092, 10, 8), skM);
    }
    parent.add(shoulder, upper, cuff, elbow, fore, hand);
    return { shoulder, upper, cuff, elbow, fore, hand, L1: L1 || 0.48, L2: L2 || 0.48 };
  }
  function poseArm3D(arm, A, B, pole) {
    const diff = new T.Vector3().subVectors(B, A);
    const rawD = diff.length();
    const maxR = arm.L1 + arm.L2 - 0.006;
    const d = Math.max(0.08, Math.min(maxR, rawD));
    const dir = rawD > 1e-4 ? diff.clone().divideScalar(rawD) : new T.Vector3(0, 1, 0);
    const H = rawD > maxR ? A.clone().addScaledVector(dir, maxR) : B;
    const cosA = Math.max(-1, Math.min(1, (arm.L1 * arm.L1 + d * d - arm.L2 * arm.L2) / (2 * arm.L1 * d)));
    const sinA = Math.sqrt(Math.max(0, 1 - cosA * cosA));
    const perp = pole.clone().addScaledVector(dir, -pole.dot(dir));
    if (perp.lengthSq() < 1e-5) perp.set(0, 0, 1);
    perp.normalize();
    const E = A.clone().addScaledVector(dir, arm.L1 * cosA).addScaledVector(perp, arm.L1 * sinA);

    arm.shoulder.position.copy(A);
    const uV = new T.Vector3().subVectors(E, A), uL = uV.length() || 0.001;
    arm.upper.position.copy(A).addScaledVector(uV, 0.5);
    arm.upper.scale.set(1, uL, 1);
    arm.upper.quaternion.setFromUnitVectors(UP_AXIS, uV.clone().divideScalar(uL));

    arm.cuff.position.copy(A).addScaledVector(uV, 0.22);
    arm.cuff.scale.set(1, uL * 0.44, 1);
    arm.cuff.quaternion.copy(arm.upper.quaternion);

    arm.elbow.position.copy(E);
    const fV = new T.Vector3().subVectors(H, E), fL = fV.length() || 0.001;
    arm.fore.position.copy(E).addScaledVector(fV, 0.5);
    arm.fore.scale.set(1, fL, 1);
    arm.fore.quaternion.setFromUnitVectors(UP_AXIS, fV.clone().divideScalar(fL));

    arm.hand.position.copy(H);
    arm.hand.quaternion.copy(arm.fore.quaternion);
  }
  function makeBarbell3D(wCol) {
    const b = new T.Group();
    const steel = mStd("#cfd8ea", { r: 0.25, m: 0.85 });
    const plate = mStd("#182032", { r: 0.5, m: 0.35 });
    const rim = mStd(wCol || "#c8ff1e", { em: wCol || "#c8ff1e", ei: 0.9 });
    placeMesh(b, new T.Mesh(new T.CylinderGeometry(0.036, 0.036, 2.05, 8), steel), 0, 0, 0, 0, 0, Math.PI / 2);
    [-0.78, 0.78].forEach(px => {
      placeMesh(b, new T.Mesh(new T.CylinderGeometry(0.32, 0.32, 0.12, 12), plate), px, 0, 0, 0, 0, Math.PI / 2);
      placeMesh(b, new T.Mesh(new T.TorusGeometry(0.24, 0.025, 6, 16), rim), px + (px < 0 ? -0.065 : 0.065), 0, 0, 0, Math.PI / 2, 0);
      placeMesh(b, new T.Mesh(new T.CylinderGeometry(0.23, 0.23, 0.09, 10), plate), px + (px < 0 ? -0.13 : 0.13), 0, 0, 0, 0, Math.PI / 2);
    });
    return b;
  }
  function buildWorkoutNpc3D(stepIdx, side, wCol) {
    if (typeof drawHero !== "function") return null;
    const g = new T.Group();
    const slot = { 1: 0, 2: 1, 4: 2, 7: 3, 9: 4 }[stepIdx % 10] ?? 0;
    const rosterIdx = (stepIdx * 3 + slot) % NPC_ROSTER.length;
    const athlete = NPC_ROSTER[rosterIdx];
    const ph = stepIdx * 1.37;

    const isWide = slot === 0 || slot === 1;
    placeMesh(g, new T.Mesh(new T.CylinderGeometry(isWide ? 1.42 : 1.18, isWide ? 1.56 : 1.32, 0.16, 12), mStd("#12192b", { r: 0.55, m: 0.4, fs: true })), 0, 0.08, 0);
    placeMesh(g, new T.Mesh(new T.TorusGeometry(isWide ? 1.38 : 1.14, 0.04, 6, 24), mStd(wCol, { em: wCol, ei: 0.95 })), 0, 0.16, 0, Math.PI / 2, 0, 0);

    let quote = "";
    if (slot === 0) {
      // 1) VRAI DÉVELOPPÉ COUCHÉ SUR BANC 3D : athlète allongé + deux bras 3D collés sur la barre olympique !
      quote = `${athlete.name} · Développé couché : « Contrôle la descente sur les pecs et explose en haut ! 💪 »`;
      const benchM = mStd("#1e2940", { r: 0.42, m: 0.65 }), padM = mStd("#263554", { r: 0.65 });
      placeMesh(g, new T.Mesh(new T.BoxGeometry(0.54, 0.12, 1.48), padM), 0, 0.54, 0.02);
      placeMesh(g, new T.Mesh(new T.BoxGeometry(0.12, 0.38, 0.12), benchM), 0, 0.34, -0.52);
      placeMesh(g, new T.Mesh(new T.BoxGeometry(0.12, 0.38, 0.12), benchM), 0, 0.34, 0.56);
      [-0.54, 0.54].forEach(rx => placeMesh(g, new T.Mesh(new T.BoxGeometry(0.09, 1.32, 0.09), benchM), rx, 0.82, -0.34));

      const skM = mStd(athlete.sk, { r: 0.62 }), slM = mStd(athlete.sl, { r: 0.5 }), shM = mStd("#1a2234", { r: 0.65 });
      placeMesh(g, new T.Mesh(new T.CylinderGeometry(0.24, 0.21, 0.66, 10), slM), 0, 0.72, -0.02, Math.PI / 2, 0, 0);
      placeMesh(g, new T.Mesh(new T.CylinderGeometry(0.21, 0.19, 0.32, 10), shM), 0, 0.7, 0.42, Math.PI / 2, 0, 0);
      [-0.16, 0.16].forEach(lx => {
        placeMesh(g, new T.Mesh(new T.CylinderGeometry(0.075, 0.068, 0.46, 8), skM), lx, 0.44, 0.66, -0.25, 0, 0);
        placeMesh(g, new T.Mesh(new T.BoxGeometry(0.15, 0.1, 0.24), slM), lx, 0.2, 0.76);
      });
      placeMesh(g, new T.Mesh(new T.SphereGeometry(0.27, 12, 10), skM), 0, 0.8, -0.52);
      placeMesh(g, new T.Mesh(new T.SphereGeometry(0.275, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.52), mStd("#261810", { r: 0.75 })), 0, 0.82, -0.54, -0.35, 0, 0);

      const bar = makeBarbell3D(wCol);
      bar.position.set(0, 1.15, -0.2);
      g.add(bar);

      const armL = createArm3D(g, athlete.sk, athlete.sl, null, 0.42, 0.42);
      const armR = createArm3D(g, athlete.sk, athlete.sl, null, 0.42, 0.42);
      const sL = new T.Vector3(-0.26, 0.76, -0.2), sR = new T.Vector3(0.26, 0.76, -0.2);
      const pL = new T.Vector3(-1, -0.25, 0.45), pR = new T.Vector3(1, -0.25, 0.45);
      S.animList.push(t => {
        const s = 0.5 - 0.5 * Math.cos(t * 3.1 + ph);
        const lift = s * s * (3 - 2 * s);
        const by = 0.96 + lift * 0.56;
        bar.position.y = by;
        poseArm3D(armL, sL, new T.Vector3(-0.46, by, -0.2), pL);
        poseArm3D(armR, sR, new T.Vector3(0.46, by, -0.2), pR);
      });
    } else {
      const sp = new T.Sprite(new T.SpriteMaterial({ map: getNpcTex(rosterIdx, true), transparent: true, depthWrite: false }));
      sp.scale.set(1.88, 2.3, 1);
      sp.position.set(0, 1.3, 0.06);
      g.add(sp);

      if (slot === 1) {
        // 2) BOXE AU SAC DE FRAPPE : gants 3D qui frappent physiquement la surface du sac + onde d'impact !
        quote = `${athlete.name} · Sac de frappe : « Gauche-droite en pleine cible, garde haute ! 🥊 »`;
        const dir = side > 0 ? -1 : 1;
        const bx = -dir * 0.44;
        sp.position.x = bx;

        const frameM = mStd("#26324d", { r: 0.35, m: 0.75 });
        placeMesh(g, new T.Mesh(new T.CylinderGeometry(0.06, 0.08, 2.68, 8), frameM), dir * 0.78, 1.42, -0.14);
        placeMesh(g, new T.Mesh(new T.BoxGeometry(0.6, 0.08, 0.08), frameM), dir * 0.53, 2.72, -0.04);
        const bagPivot = new T.Group();
        bagPivot.position.set(dir * 0.32, 2.7, 0.08);
        placeMesh(bagPivot, new T.Mesh(new T.CylinderGeometry(0.025, 0.025, 0.62, 6), mStd("#9aa8c7", { m: 0.8 })), 0, -0.3, 0);
        placeMesh(bagPivot, new T.Mesh(new T.CylinderGeometry(0.31, 0.33, 1.38, 12), mStd("#c92a42", { r: 0.52 })), 0, -1.26, 0);
        placeMesh(bagPivot, new T.Mesh(new T.CylinderGeometry(0.335, 0.335, 0.18, 12), mStd("#c8ff1e", { em: "#c8ff1e", ei: 0.7 })), 0, -1.32, 0);
        g.add(bagPivot);

        const armL = createArm3D(g, athlete.sk, athlete.sl, "#e62646", 0.48, 0.48);
        const armR = createArm3D(g, athlete.sk, athlete.sl, "#e62646", 0.48, 0.48);
        const hitSpark = addGlowSprite(g, "#ffd166", 0, 1.38, 0.22, 1.15, 0);
        const poleL = new T.Vector3(0, -0.6, 0.8), poleR = new T.Vector3(0, -0.6, -0.4);

        S.animList.push(t => {
          const cyc = (t * 2.1 + ph) % 2;
          const isRight = cyc >= 1;
          const beat = cyc % 1;
          const ext = beat < 0.22 ? Math.sin((beat / 0.22) * (Math.PI / 2))
            : beat < 0.58 ? Math.cos(((beat - 0.22) / 0.36) * (Math.PI / 2)) : 0;
          const impT = beat >= 0.18 ? beat - 0.18 : beat + 0.82;
          const bagAng = Math.exp(-impT * 4.5) * Math.sin(Math.min(1, impT * 5.2) * Math.PI * 0.88) * 0.34;
          bagPivot.rotation.z = dir * bagAng;

          const curBx = bx + dir * ext * 0.12;
          sp.position.x = curBx;
          const sL = new T.Vector3(curBx - 0.23, 1.09, 0.11);
          const sR = new T.Vector3(curBx + 0.23, 1.09, 0.09);

          const bagSurfX = dir * (0.32 + 1.32 * Math.sin(bagAng) - 0.36);
          const gL = new T.Vector3(curBx + dir * 0.24, 1.25, 0.22);
          const gR = new T.Vector3(curBx + dir * 0.2, 1.22, 0.06);
          const strike = new T.Vector3(bagSurfX, 1.38, 0.12);

          const hL = isRight ? gL : gL.clone().lerp(strike, ext);
          const hR = isRight ? gR.clone().lerp(strike, ext) : gR;
          poseArm3D(armL, sL, hL, poleL);
          poseArm3D(armR, sR, hR, poleR);

          const flash = beat >= 0.16 && beat < 0.32 ? Math.sin(((beat - 0.16) / 0.16) * Math.PI) : 0;
          hitSpark.position.set(bagSurfX, 1.38, 0.26);
          hitSpark.material.opacity = flash * 0.92;
          hitSpark.scale.set(0.6 + flash * 0.95, 0.6 + flash * 0.95, 1);
        });
      } else if (slot === 2) {
        quote = `${athlete.name} · Squat lourd : « Descends bien bas et remonte explosif ! 🔥 »`;
        const rackM = mStd("#24304a", { r: 0.38, m: 0.7 });
        [-0.68, 0.68].forEach(rx => {
          placeMesh(g, new T.Mesh(new T.BoxGeometry(0.1, 2.45, 0.1), rackM), rx, 1.3, -0.34);
          placeMesh(g, new T.Mesh(new T.BoxGeometry(0.1, 0.1, 0.75), rackM), rx, 0.2, -0.15);
        });
        placeMesh(g, new T.Mesh(new T.BoxGeometry(1.48, 0.1, 0.1), rackM), 0, 2.48, -0.34);
        const bar = makeBarbell3D(wCol);
        bar.position.set(0, 1.22, 0.14);
        g.add(bar);
        const armL = createArm3D(g, athlete.sk, athlete.sl, null, 0.42, 0.42);
        const armR = createArm3D(g, athlete.sk, athlete.sl, null, 0.42, 0.42);
        const pL = new T.Vector3(-1, -0.8, 0.3), pR = new T.Vector3(1, -0.8, 0.3);
        S.animList.push(t => {
          const sq = Math.pow(0.5 - 0.5 * Math.cos(t * 2.9 + ph), 1.4);
          const drop = sq * 0.38;
          sp.scale.y = 2.3 - sq * 0.38;
          sp.scale.x = 1.88 + sq * 0.14;
          sp.position.y = 1.3 - drop * 0.55;
          const shY = (sp.position.y - sp.scale.y * 0.5) + sp.scale.y * 0.405;
          const by = shY + 0.08;
          bar.position.y = by;
          poseArm3D(armL, new T.Vector3(-0.26, shY, 0.1), new T.Vector3(-0.52, by, 0.14), pL);
          poseArm3D(armR, new T.Vector3(0.26, shY, 0.1), new T.Vector3(0.52, by, 0.14), pR);
        });
      } else if (slot === 3) {
        quote = `${athlete.name} · Corde à sauter : « Rythme cardio à fond, zéro pause ! ⚡ »`;
        const ropePivot = new T.Group();
        ropePivot.position.set(0, 1.0, 0.12);
        const rope = new T.Mesh(new T.TorusGeometry(1.0, 0.035, 6, 26, Math.PI), mStd("#c8ff1e", { em: "#c8ff1e", ei: 1.45 }));
        rope.scale.set(0.5, 1.12, 1);
        ropePivot.add(rope);
        g.add(ropePivot);
        const armL = createArm3D(g, athlete.sk, athlete.sl, null, 0.38, 0.38);
        const armR = createArm3D(g, athlete.sk, athlete.sl, null, 0.38, 0.38);
        const pL = new T.Vector3(-1, -0.4, 0.3), pR = new T.Vector3(1, -0.4, 0.3);
        S.animList.push(t => {
          const ang = t * 6.4 + ph;
          const hop = Math.max(0, -Math.sin(ang)) * 0.34;
          sp.position.y = 1.3 + hop;
          const handY = 0.98 + hop;
          ropePivot.position.y = handY;
          ropePivot.rotation.x = ang;
          const shY = 1.08 + hop;
          poseArm3D(armL, new T.Vector3(-0.25, shY, 0.1), new T.Vector3(-0.5, handY, 0.12), pL);
          poseArm3D(armR, new T.Vector3(0.25, shY, 0.1), new T.Vector3(0.5, handY, 0.12), pR);
        });
      } else {
        quote = `${athlete.name} · Développé militaire : « Bras verrouillés en haut à chaque rep ! 🏆 »`;
        const bar = makeBarbell3D(wCol);
        bar.position.set(0, 1.4, 0.18);
        g.add(bar);
        const armL = createArm3D(g, athlete.sk, athlete.sl, null, 0.46, 0.46);
        const armR = createArm3D(g, athlete.sk, athlete.sl, null, 0.46, 0.46);
        const pL = new T.Vector3(-1, -0.35, 0.45), pR = new T.Vector3(1, -0.35, 0.45);
        S.animList.push(t => {
          const s = 0.5 - 0.5 * Math.cos(t * 3.3 + ph);
          const lift = s * s * (3 - 2 * s);
          const by = 1.14 + lift * 0.74;
          bar.position.y = by;
          sp.scale.y = 2.26 + lift * 0.1;
          sp.position.y = 1.28 + lift * 0.05;
          const shY = 1.08 + lift * 0.05;
          poseArm3D(armL, new T.Vector3(-0.26, shY, 0.1), new T.Vector3(-0.46, by, 0.18), pL);
          poseArm3D(armR, new T.Vector3(0.26, shY, 0.1), new T.Vector3(0.46, by, 0.18), pR);
        });
      }
    }

    const sfx = slot === 1 ? "punch" : slot === 3 ? "whip" : "clang";
    g.traverse(o => { o.userData = { npc: quote, sfx }; });
    return makeShadow(g, true, true);
  }

  /* ---------- coffre 3D sculpté & animé ---------- */
  function buildChest3D(kind, isBig, opened, ready) {
    const g = new T.Group();
    const sc = isBig ? 1.34 : 1.06;
    g.scale.set(sc, sc, sc);
    const colHex = gmChestCol(kind);
    const metalHex = isBig ? "#ffd166" : kind === "w" ? "#8de8ff" : "#eab84e";
    const woodHex = isBig ? "#331e14" : kind === "w" ? "#263f6b" : "#703d1f";

    placeMesh(g, new T.Mesh(new T.CylinderGeometry(1.18, 1.36, 0.16, 8), mStd("#101626", { r: 0.45, m: 0.55, fs: true })), 0, 0.08, 0);
    placeMesh(g, new T.Mesh(new T.CylinderGeometry(1.02, 1.14, 0.14, 8), mStd("#1b253d", { r: 0.35, m: 0.6, fs: true })), 0, 0.22, 0);
    const glowMat = new T.MeshStandardMaterial({
      color: new T.Color(colHex), emissive: new T.Color(colHex),
      emissiveIntensity: ready ? 1.55 : opened ? 0.25 : 0.7, roughness: 0.22,
    });
    const ring = placeMesh(g, new T.Mesh(new T.TorusGeometry(1.03, 0.055, 8, 28), glowMat), 0, 0.29, 0, Math.PI / 2, 0, 0);

    const woodMat = new T.MeshStandardMaterial({ color: new T.Color(woodHex), map: getWoodTex(), roughness: 0.56, metalness: 0.08 });
    const metalMat = mStd(metalHex, { r: 0.24, m: 0.85, em: metalHex, ei: ready ? 0.32 : 0.1 });
    const gemMat = new T.MeshStandardMaterial({ color: new T.Color(colHex), emissive: new T.Color(colHex), emissiveIntensity: ready ? 1.65 : 0.75, roughness: 0.12, metalness: 0.2, flatShading: true });

    const chestBody = new T.Group();
    chestBody.position.y = 0.29;
    placeMesh(chestBody, new T.Mesh(new T.BoxGeometry(1.38, 0.72, 0.94), woodMat), 0, 0.38, 0);
    placeMesh(chestBody, new T.Mesh(new T.BoxGeometry(1.44, 0.09, 1.0), metalMat), 0, 0.72, 0);
    placeMesh(chestBody, new T.Mesh(new T.BoxGeometry(1.42, 0.1, 0.98), metalMat), 0, 0.07, 0);
    const innerGlow = placeMesh(chestBody, new T.Mesh(new T.PlaneGeometry(1.16, 0.74), new T.MeshBasicMaterial({ color: new T.Color(colHex), transparent: true, opacity: opened ? 0.85 : 0 })), 0, 0.78, 0, -Math.PI / 2, 0, 0);

    [[-0.67, -0.45], [0.67, -0.45], [-0.67, 0.45], [0.67, 0.45]].forEach(([px, pz]) => {
      placeMesh(chestBody, new T.Mesh(new T.BoxGeometry(0.14, 0.76, 0.14), metalMat), px, 0.39, pz);
    });
    [-0.42, 0.42].forEach(sx => {
      placeMesh(chestBody, new T.Mesh(new T.BoxGeometry(0.11, 0.72, 1.02), metalMat), sx, 0.38, 0);
    });
    [-0.74, 0.74].forEach(sx => {
      placeMesh(chestBody, new T.Mesh(new T.TorusGeometry(0.14, 0.032, 6, 14), metalMat), sx, 0.44, 0, 0, Math.PI / 2, 0);
    });
    placeMesh(chestBody, new T.Mesh(new T.BoxGeometry(0.28, 0.32, 0.1), metalMat), 0, 0.64, 0.49);
    const gem = placeMesh(chestBody, new T.Mesh(new T.OctahedronGeometry(0.12, 0), gemMat), 0, 0.65, 0.55);
    gem.scale.set(0.95, 1.25, 0.65);

    const lidPivot = new T.Group();
    lidPivot.position.set(0, 0.76, -0.48);
    const lidMesh = new T.Mesh(new T.CylinderGeometry(0.48, 0.48, 1.38, 16, 1, false, 0, Math.PI), woodMat);
    lidMesh.rotation.z = Math.PI / 2; lidMesh.position.set(0, 0, 0.48);
    lidPivot.add(lidMesh);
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
      placeMesh(lidPivot, new T.Mesh(new T.OctahedronGeometry(0.18, 0), gemMat), 0, 0.56, 0.48);
      [-0.22, 0.22].forEach(cx => placeMesh(lidPivot, new T.Mesh(new T.ConeGeometry(0.08, 0.22, 5), metalMat), cx, 0.54, 0.48));
    }
    lidPivot.rotation.x = opened ? -1.05 : 0;
    chestBody.add(lidPivot);
    g.add(chestBody);

    const beamMat = new T.MeshBasicMaterial({ color: new T.Color(colHex), transparent: true, opacity: ready ? 0.16 : 0, depthWrite: false, side: T.DoubleSide });
    const beam = placeMesh(g, new T.Mesh(new T.CylinderGeometry(0.35, 0.98, 3.8, 12, 1, true), beamMat), 0, 2.05, 0);
    const halo = addGlowSprite(g, colHex, 0, 0.9, 0, isBig ? 4.4 : 3.2, ready ? 0.68 : 0.18);

    makeShadow(g, true, true);
    return { group: g, chestBody, lid: lidPivot, ring, glowMat, gem, innerGlow, beam, beamMat, halo };
  }

  /* ---------- plateau terrain + route sculptée + mondes ---------- */
  function buildWorld(pos) {
    if (!S.scene) return;
    if (S.worldGroup) {
      S.scene.remove(S.worldGroup);
      S.worldGroup.traverse(o => { if (o.geometry) o.geometry.dispose(); });
    }
    S.nodes.clear();
    S.chests.clear();
    S.npcs = [];
    S.waterMats = [];
    S.animList = [];
    S.pulseRings = [];
    S.labels = [];
    if (S.ui) S.ui.innerHTML = "";
    S.doneBuiltTo = -1;

    createSkyDome();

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

    // 1) Terrain continu texturé (map + bumpMap) avec vallée sculptée et couleurs par biome
    const zStart = -i0 * STEP_Z + 18;
    const zEnd = -i1 * STEP_Z - 26;
    const lenZ = zStart - zEnd;
    const widthX = 64;
    const segX = 56, segZ = Math.min(360, Math.max(96, Math.round(lenZ / 1.3)));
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
      const hNorm = Math.max(0, Math.min(1, (vy + 1.4) / 5.5));
      c1.lerp(c2, hNorm * 0.88);
      if (rx < 2.6) c1.lerp(c3.set(bA.path), 0.78 * (1 - rx / 2.6));
      if (wi > wc && !adm) c1.multiplyScalar(0.58);
      colA[k * 3] = c1.r; colA[k * 3 + 1] = c1.g; colA[k * 3 + 2] = c1.b;
    }
    geo.setAttribute("color", new T.BufferAttribute(colA, 3));
    geo.computeVertexNormals();
    const tt = getTerrainTex();
    const terr = new T.Mesh(geo, new T.MeshStandardMaterial({
      vertexColors: true,
      map: tt,
      bumpMap: tt,
      bumpScale: 0.22,
      roughness: 0.82,
      metalness: 0.08,
      flatShading: true,
    }));
    terr.receiveShadow = true;
    wg.add(terr);

    // 2) Chaussée continue sculptée + piliers de pont + lanternes à halo lumineux
    const pts = [];
    for (let i = i0; i <= i1; i++) pts.push(pathPoint(i).add(new T.Vector3(0, 0.04, 0)));
    S.curve = new T.CatmullRomCurve3(pts);

    const roadSegs = Math.min(420, Math.max(120, (i1 - i0) * 7));
    const rt = getRoadTex();
    rt.repeat.set(1, Math.max(24, Math.round((i1 - i0) * 1.4)));
    const roadMat = new T.MeshStandardMaterial({ color: 0xc2d0e8, map: rt, bumpMap: rt, bumpScale: 0.08, roughness: 0.62, metalness: 0.22 });
    const roadMesh = new T.Mesh(buildCausewayGeometry(S.curve, roadSegs), roadMat);
    roadMesh.receiveShadow = true;
    roadMesh.castShadow = true;
    wg.add(roadMesh);

    const railBg = new T.Mesh(new T.TubeGeometry(S.curve, roadSegs, 0.095, 6, false), mStd("#2b3a59", { r: 0.35, m: 0.5 }));
    railBg.position.y = 0.09;
    wg.add(railBg);

    // Piliers de soutien et lanternes élégantes le long du parcours
    const postMat = mStd("#1b253b", { r: 0.45, m: 0.55 });
    const postGeo = new T.CylinderGeometry(0.055, 0.09, 0.72, 6);
    const armGeo = new T.BoxGeometry(0.24, 0.06, 0.06);
    const lampGeo = new T.OctahedronGeometry(0.13, 0);
    const pillarGeo = new T.CylinderGeometry(0.22, 0.32, 2.2, 6);
    const subSteps = (i1 - i0) * 3;
    for (let s = 1; s < subSteps; s++) {
      const u = s / subSteps, p = S.curve.getPointAt(u), tg = S.curve.getTangentAt(u);
      const nx = -tg.z, nz = tg.x, nl = Math.hypot(nx, nz) || 1;
      const side = s % 2 === 0 ? 1 : -1;
      const lx = p.x + (nx / nl) * side * 1.44, lz = p.z + (nz / nl) * side * 1.44;
      const wc = gmWorld(worldAt(i0 + u * (i1 - i0))).wc;

      if (s % 2 === 1) {
        placeMesh(wg, new T.Mesh(postGeo, postMat), lx, p.y + 0.42, lz);
        placeMesh(wg, new T.Mesh(armGeo, postMat), lx - (nx / nl) * side * 0.1, p.y + 0.78, lz - (nz / nl) * side * 0.1, 0, Math.atan2(tg.x, tg.z), 0);
        const hx = lx - (nx / nl) * side * 0.18, hz = lz - (nz / nl) * side * 0.18;
        placeMesh(wg, new T.Mesh(lampGeo, mStd(wc, { em: wc, ei: 1.5 })), hx, p.y + 0.68, hz);
        addGlowSprite(wg, wc, hx, p.y + 0.68, hz, 1.35, 0.55);
      }
      if (s % 3 === 1 && p.y - terrainHeight(p.x, p.z) > 0.35) {
        placeMesh(wg, new T.Mesh(pillarGeo, postMat), p.x, p.y - 1.15, p.z);
      }
    }

    // 3) Plans d'eau / lave GLSL + Portiques sculptés + Monuments + Décors par bande de monde
    for (let w = w0; w <= w1; w++) {
      const Wd = gmWorld(w), bc = biomeColors(Wd.k);
      const zA = -w * GM_PER * STEP_Z, zB = -(w + 1) * GM_PER * STEP_Z;
      if (["plaine", "glacier", "volcan", "desert", "jungle"].includes(Wd.k)) {
        const wMat = createWaterMaterial(bc, Wd.k === "volcan");
        const wm = new T.Mesh(new T.PlaneGeometry(62, Math.abs(zA - zB) - 0.5, 22, 18), wMat);
        wm.rotation.x = -Math.PI / 2;
        wm.position.set(0, -1.38, (zA + zB) / 2);
        wg.add(wm);
        S.waterMats.push(wMat);
      }

      if (w > w0) {
        const gp = pathPoint(w * GM_PER);
        const lock = w * GM_PER > d && !adm;
        const arch = new T.Group();
        arch.position.set(gp.x, gp.y, gp.z + STEP_Z * 0.5);
        const pillarM = mStd(lock ? "#232b40" : "#18243b", { r: 0.38, m: 0.6, fs: true });
        const trimM = mStd(lock ? "#414e6b" : Wd.wc, { r: 0.25, m: 0.4, em: Wd.wc, ei: lock ? 0.2 : 1.0 });
        [-2.35, 2.35].forEach(px => {
          placeMesh(arch, new T.Mesh(new T.BoxGeometry(0.68, 0.42, 0.68), pillarM), px, 0.21, 0);
          placeMesh(arch, new T.Mesh(new T.CylinderGeometry(0.22, 0.3, 3.6, 6), pillarM), px, 2.0, 0);
          placeMesh(arch, new T.Mesh(new T.BoxGeometry(0.14, 2.8, 0.34), trimM), px, 2.0, 0);
        });
        placeMesh(arch, new T.Mesh(new T.TorusGeometry(2.35, 0.16, 8, 28, Math.PI), trimM), 0, 3.8, 0);
        const orb = placeMesh(arch, new T.Mesh(new T.OctahedronGeometry(0.28, 0), trimM), 0, 6.2, 0);
        addGlowSprite(arch, Wd.wc, 0, 6.2, 0, 2.8, lock ? 0.25 : 0.72);
        S.animList.push(t => { orb.rotation.y = t * 1.6; });
        wg.add(makeShadow(arch, true, true));

        if (S.ui) {
          const lb = document.createElement("div");
          lb.className = "gm-3d-gate" + (lock ? " lock" : "");
          lb.style.setProperty("--wc", Wd.wc);
          lb.innerHTML = `<b>Monde ${w + 1}${typeof gmLap === "function" && gmLap(w) > 1 ? " · Tour " + gmLap(w) : ""}</b><span>${esc(Wd.n)}</span>${lock ? `<small>À ${w * GM_PER} séances</small>` : ""}`;
          S.ui.appendChild(lb);
          S.labels.push({ pos: new T.Vector3(gp.x, gp.y + 4.85, gp.z + STEP_Z * 0.5), el: lb, kind: "gate" });
        }
      }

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

      const rng = gmRng(gmHash("3d_props_v2_" + w));
      const count = Wd.k === "cite" ? 32 : 46;
      for (let p = 0; p < count; p++) {
        const st = w * GM_PER + rng() * GM_PER;
        const side = rng() < 0.5 ? -1 : 1;
        const distOut = 4.75 + rng() * 13.5;
        const px = pathX(st) + side * distOut;
        const pz = -st * STEP_Z;
        const py = terrainHeight(px, pz);
        if (py < -1.45) continue;
        const prop = buildProp3D(Wd.k, Wd.wc, rng);
        prop.position.set(px, py - 0.08, pz);
        prop.rotation.y = rng() * Math.PI * 2;
        wg.add(prop);
      }
    }

    // 4) Plateformes médaillons des pas (séances) + Coffres 3D
    const nGeo = new T.CylinderGeometry(1.06, 1.28, 0.36, 8);
    const inlayGeo = new T.CylinderGeometry(0.84, 0.88, 0.08, 8);
    const rGeo = new T.TorusGeometry(1.0, 0.06, 8, 24);
    for (let i = i0; i <= i1; i++) {
      const pt = pathPoint(i);
      const ng = new T.Group();
      ng.position.copy(pt);
      const topMat = new T.MeshStandardMaterial({ color: 0x162036, roughness: 0.38, metalness: 0.45, emissive: 0x000000, emissiveIntensity: 0, flatShading: true });
      const base = new T.Mesh(nGeo, topMat);
      base.position.y = 0.18;
      base.castShadow = true; base.receiveShadow = true;
      base.userData = { step: i };
      ng.add(base);
      const inlayMat = new T.MeshStandardMaterial({ color: 0x101829, roughness: 0.25, metalness: 0.55, emissive: 0x000000, emissiveIntensity: 0 });
      const inlay = new T.Mesh(inlayGeo, inlayMat);
      inlay.position.y = 0.36;
      ng.add(inlay);
      const ringMat = new T.MeshStandardMaterial({ color: 0x3b4b6e, emissive: 0x3b4b6e, emissiveIntensity: 0.25, roughness: 0.25 });
      const ring = new T.Mesh(rGeo, ringMat);
      ring.rotation.x = Math.PI / 2; ring.position.y = 0.38;
      ng.add(ring);
      wg.add(ng);

      let sBadge = null;
      if (S.ui && i > 0) {
        sBadge = document.createElement("div");
        sBadge.className = "gm-3d-step";
        sBadge.textContent = String(i);
        S.ui.appendChild(sBadge);
        S.labels.push({ pos: new T.Vector3(pt.x, pt.y + 0.48, pt.z), el: sBadge, kind: "step", stepN: i });
      }
      S.nodes.set(i, { group: ng, base, topMat, inlayMat, ring, ringMat, pos: pt, sBadge });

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
          S.labels.push({ pos: new T.Vector3(cx, cy + (k === "g" ? 2.45 : 1.95), cz), el: badge, kind: "chest", chestN: i });
        }
        S.chests.set(i, Object.assign(ch, { pos: new T.Vector3(cx, cy, cz), kind: k, big: k === "g", badge }));
      } else if ([1, 2, 4, 7, 9].includes(i % 10)) {
        // PNJ sportifs qui s'entraînent au bord du parcours
        const side = i % 2 === 1 ? -1 : 1;
        const nx = pt.x + side * 3.05;
        const nz = pt.z;
        const ny = Math.max(pt.y - 0.08, terrainHeight(nx, nz));
        const npc = buildWorkoutNpc3D(i, side, gmWorld(worldAt(i)).wc);
        if (npc) {
          npc.position.set(nx, ny, nz);
          wg.add(npc);
          S.npcs.push(npc);
        }
      }
    }

    // 5) Particules 3D douces (sprite radial au lieu de carrés bruts)
    const pCount = 240;
    const pArr = new Float32Array(pCount * 3);
    const pr = gmRng(gmHash("3d_part_" + wc));
    for (let i = 0; i < pCount; i++) {
      pArr[i * 3] = (pr() - 0.5) * 38;
      pArr[i * 3 + 1] = 0.8 + pr() * 14;
      pArr[i * 3 + 2] = zEnd + pr() * lenZ;
    }
    const pGeo = new T.BufferGeometry();
    pGeo.setAttribute("position", new T.BufferAttribute(pArr, 3));
    const ss = typeof gmSeason === "function" ? gmSeason() : "hiver";
    const pCol = ss === "hiver" ? "#eaf6ff" : (BIOME[gmWorld(wc).k] ? gmWorld(wc).wc : "#c8ff1e");
    S.partPoints = new T.Points(pGeo, new T.PointsMaterial({
      color: new T.Color(pCol),
      map: getGlowTex(),
      size: ss === "hiver" ? 0.42 : 0.36,
      transparent: true,
      opacity: 0.82,
      blending: T.AdditiveBlending,
      depthWrite: false,
    }));
    wg.add(S.partPoints);

    // 6) Atmosphère dôme ciel + brouillard lointain léger (garde les couleurs nettes et saturées)
    const bcCur = biomeColors(gmWorld(wc).k);
    S.scene.background = new T.Color(bcCur.skyTop);
    S.scene.fog = new T.FogExp2(bcCur.fog, 0.0062);
    if (S.skyMat) {
      S.skyMat.uniforms.uTop.value.set(bcCur.skyTop);
      S.skyMat.uniforms.uHor.value.set(bcCur.skyHor);
      S.skyMat.uniforms.uAur.value.set(bcCur.aurora);
    }

    mark(pos);
    place(pos, 0);
  }

  /* ---------- mise à jour progression, coffres et rail d'énergie ---------- */
  function mark(pos) {
    if (!S.worldGroup) return;
    const d = Math.floor(pos);
    S.pulseRings = [];
    S.nodes.forEach((n, i) => {
      const done = i <= d, next = i === d + 1;
      n.topMat.color.set(done ? "#243d12" : next ? "#162a4d" : "#162036");
      n.topMat.emissive.set(done ? "#c8ff1e" : next ? "#3fd8ff" : "#000000");
      n.topMat.emissiveIntensity = done ? 0.24 : next ? 0.26 : 0;
      if (n.inlayMat) {
        n.inlayMat.color.set(done ? "#386314" : next ? "#1c3b6b" : "#101829");
        n.inlayMat.emissive.set(done ? "#c8ff1e" : next ? "#3fd8ff" : "#000000");
        n.inlayMat.emissiveIntensity = done ? 0.42 : next ? 0.45 : 0;
      }
      n.ringMat.color.set(done ? "#c8ff1e" : next ? "#7fe3ff" : "#3a496b");
      n.ringMat.emissive.set(done ? "#c8ff1e" : next ? "#3fd8ff" : "#222e47");
      n.ringMat.emissiveIntensity = done ? 1.25 : next ? 1.05 : 0.18;
      if (next) S.pulseRings.push(n.ring);
      if (n.sBadge) { n.sBadge.classList.toggle("done", done); n.sBadge.classList.toggle("next", next); }
    });
    S.chests.forEach((ch, n) => {
      const op = Array.isArray(gmS.open) && gmS.open.includes(n);
      const rd = !op && n <= d;
      ch.ready = rd; ch.opened = op;
      ch.lid.rotation.x = op ? -1.05 : 0;
      ch.glowMat.emissiveIntensity = rd ? 1.55 : op ? 0.25 : 0.65;
      if (ch.innerGlow) ch.innerGlow.material.opacity = op ? 0.85 : 0;
      if (ch.beamMat) ch.beamMat.opacity = rd ? 0.16 : 0;
      if (ch.halo) ch.halo.material.opacity = rd ? 0.7 : op ? 0.12 : 0.24;
      if (ch.badge) ch.badge.hidden = !rd;
    });
    const clamped = Math.max(S.range.i0, Math.min(S.range.i1, pos));
    if (Math.abs(clamped - S.doneBuiltTo) > 0.02 || !S.doneMesh) {
      S.doneBuiltTo = clamped;
      if (S.doneMesh) { S.worldGroup.remove(S.doneMesh); S.doneMesh.geometry.dispose(); S.doneMesh = null; }
      const dPts = [];
      const whole = Math.floor(clamped);
      for (let i = S.range.i0; i <= whole; i++) dPts.push(pathPoint(i).add(new T.Vector3(0, 0.13, 0)));
      const frac = clamped - whole;
      if (frac > 0.01 && whole < S.range.i1) dPts.push(pathPoint(clamped).add(new T.Vector3(0, 0.13, 0)));
      if (dPts.length >= 2) {
        const dc = new T.CatmullRomCurve3(dPts);
        S.doneMesh = new T.Mesh(new T.TubeGeometry(dc, Math.max(16, dPts.length * 6), 0.17, 6, false), mStd("#c8ff1e", { r: 0.18, em: "#c8ff1e", ei: 1.45 }));
        S.worldGroup.add(S.doneMesh);
      }
    }
  }

  /* ---------- héros Chibi Volt sur socle 3D ---------- */
  function ensureHero() {
    if (S.heroGroup) return;
    const g = new T.Group();
    const ped = placeMesh(g, new T.Mesh(new T.CylinderGeometry(0.76, 0.94, 0.22, 16), mStd("#12192b", { r: 0.28, m: 0.65 })), 0, 0.11, 0);
    ped.receiveShadow = true;
    S.heroRing = placeMesh(g, new T.Mesh(new T.TorusGeometry(0.85, 0.055, 8, 28), mStd("#c8ff1e", { em: "#c8ff1e", ei: 1.55 })), 0, 0.23, 0, Math.PI / 2, 0, 0);
    S.heroAura = addGlowSprite(g, "#c8ff1e", 0, 0.28, 0, 3.0, 0.34);
    const mat = new T.SpriteMaterial({ transparent: true, depthWrite: false });
    S.heroSprite = new T.Sprite(mat);
    S.heroSprite.scale.set(2.45, 3.0, 1);
    S.heroSprite.position.set(0, 1.72, 0);
    g.add(S.heroSprite);
    S.heroLight = new T.PointLight(0xc8ff1e, 1.4, 12);
    S.heroLight.position.set(0, 2.2, 1.1);
    g.add(S.heroLight);
    S.heroGroup = g;
    S.scene.add(g);
  }
  function paintHero(cls) {
    if (!S.scene || typeof drawHero !== "function") return;
    ensureHero();
    const mood = cls || (typeof gmMood === "function" ? gmMood() : "idle");
    const fat = typeof heroFatLv === "function" ? heroFatLv() : 0;
    const key = mood + "|" + JSON.stringify(gmS.eq) + "|" + (W.HMG_HEROS_ETAT || "") + "|" + (typeof gDays === "function" ? gDays() : 0) + "|" + fat;
    if (S.heroKey === key) return;
    S.heroKey = key;
    S.heroMood = mood;
    if (S.heroEatFrames) {
      S.heroEatFrames.forEach(tx => { if (tx && tx !== S.heroTex) tx.dispose(); });
      S.heroEatFrames = null;
    }
    if (((fat >= 2.05 && !gmS.eq.hand) || fat >= 2.55) && mood !== "walk" && mood !== "sleep") {
      const frames = new Array(6).fill(null);
      S.heroEatFrames = frames;
      for (let f = 0; f < 6; f++) {
        const fSvg = drawHero(gmS.eq, { cls: mood, dyn: false, static: true, eatPose: f, w: 320, h: 392 });
        svgToCanvasTex(fSvg, 384, 470, tex => {
          frames[f] = tex;
          if (f === 0) {
            if (S.heroTex && S.heroTex !== tex) S.heroTex.dispose();
            S.heroTex = tex;
            S.heroSprite.material.map = tex;
            S.heroSprite.material.needsUpdate = true;
          }
        });
      }
      return;
    }
    const svg = drawHero(gmS.eq, { cls: mood, dyn: false, static: true, w: 320, h: 392 });
    svgToCanvasTex(svg, 384, 470, tex => {
      if (S.heroTex && S.heroTex !== tex) S.heroTex.dispose();
      S.heroTex = tex;
      S.heroSprite.material.map = tex;
      S.heroSprite.material.needsUpdate = true;
    });
  }
  function setHeroMood(cls) { paintHero(cls); }
  function jumpHero() { S.heroJumpT = performance.now(); }

  /* ---------- fantômes du classement & rivaux de groupe en 3D ---------- */
  function setGhosts(rows) {
    if (!S.scene) return;
    if (!S.ghostGroup) { S.ghostGroup = new T.Group(); S.scene.add(S.ghostGroup); }
    while (S.ghostGroup.children.length) {
      const c = S.ghostGroup.children.pop();
      c.traverse(o => { if (o.material && o.material.map) o.material.map.dispose(); if (o.material) o.material.dispose(); });
    }
    S.ghostMeshes = [];
    if (typeof drawHero !== "function") return;
    const amisMap = W.HMG_AMIS_MAP instanceof Map ? W.HMG_AMIS_MAP : null;
    const base = Array.isArray(rows) ? rows.slice() : [];
    const seenNos = new Set(base.map(r => r.no));
    if (amisMap) {
      amisMap.forEach((am, no) => {
        if (!seenNos.has(no)) base.unshift({ no, pseudo: am.pseudo, points: (am.total_sessions || 0) * 10, friend: true });
      });
      base.sort((a, b) => (amisMap.has(b.no) ? 1 : 0) - (amisMap.has(a.no) ? 1 : 0));
    }
    if (!base.length) return;
    const per = {}; let k = 0;
    const myD = typeof gDays === "function" ? gDays() : Math.floor(S.pos);
    for (const r of base) {
      if (r.me) continue;
      const ami = amisMap && amisMap.get(r.no);
      const d = ami && ami.total_sessions != null ? ami.total_sessions : Math.round((r.points || 0) / 10);
      if (d < S.range.i0 || d > S.range.i1 || (!ami && k >= 22)) continue;
      const j = per[d] = (per[d] || 0) + 1;
      if (j > (ami ? 3 : 2)) continue;
      k++;
      const pt = pathPoint(d), side = j === 1 ? -1.45 : j === 2 ? 1.45 : -2.25;
      const r2 = gmRng(gmHash(String(r.no)))();
      const eq = { hero: GM_HEROES[(r2 * 3) | 0].k, tone: ["clair", "hale", "brun", "fonce"][((r2 * 97) % 1 * 4) | 0], skin: d >= 3 ? ["blanc", "volt", "braise", "ocean"][(r2 * 4) | 0] : null, legs: d >= 6 ? (r2 > 0.7 ? "jogging" : "short_noir") : null, feet: d >= 13 ? "baskets" : null, hand: "haltere" };
      const ml = gmMusLv(d);
      const tex = svgToCanvasTex(drawHero(eq, { cls: "idle", mus: ml, lite: true, static: true, w: 200, h: 245 }), 200, 245);
      const sp = new T.Sprite(new T.SpriteMaterial({ map: tex, transparent: true, opacity: ami ? 0.98 : 0.88, depthWrite: false }));
      sp.scale.set(ami ? 1.72 : 1.5, ami ? 2.1 : 1.84, 1);
      const gy = Math.max(pt.y, terrainHeight(pt.x + side, pt.z - 0.6));
      sp.position.set(pt.x + side, gy + (ami ? 1.15 : 1.05), pt.z - 0.6);
      const nom = (ami && ami.pseudo) || r.pseudo || (typeof nameOf === "function" ? nameOf(r.no) : "Machine " + r.no);
      const diff = d - myD;
      const label = ami
        ? `⚔️ ${ami.emoji || "🔥"} ${nom} (${ami.group}) · ${d} séance${d > 1 ? "s" : ""} · ${diff > 0 ? diff + " d'avance sur toi !" : diff < 0 ? "Tu as " + (-diff) + " d'avance !" : "À égalité !"}`
        : `${nom} · ${d} séance${d > 1 ? "s" : ""} · ${GM_MUS[ml].n}`;
      sp.userData = { ghost: label, friend: !!ami };
      S.ghostGroup.add(sp);
      if (ami) {
        const ring = new T.Mesh(new T.TorusGeometry(0.62, 0.05, 8, 24), mStd("#ffd166", { em: "#ffd166", ei: 1.5 }));
        ring.rotation.x = Math.PI / 2;
        ring.position.set(pt.x + side, gy + 0.14, pt.z - 0.6);
        ring.userData = { ghost: label, friend: true };
        S.ghostGroup.add(ring);
      }
      S.ghostMeshes.push({ mesh: sp, label, baseY: gy + (ami ? 1.15 : 1.05), ph: r2 * 6.28 });
    }
  }

  /* ---------- placement & caméra ---------- */
  function place(pos, scroll) {
    S.pos = pos;
    if (S.heroGroup) {
      const pt = pathPoint(pos);
      S.heroGroup.position.set(pt.x, pt.y + 0.36, pt.z);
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

    S.camTargetPos = Math.max(S.range.i0 - 0.5, Math.min(S.range.i1 + 0.5, S.pos + S.panOffset));
    S.camPos += (S.camTargetPos - S.camPos) * 0.11;
    const heroPt = pathPoint(S.camPos);
    const ahead = pathPoint(S.camPos + 1.8);
    const camZ = -S.camPos * STEP_Z + 12.2 / S.zoom;
    const camY = heroPt.y + 6.9 / S.zoom;
    const camX = heroPt.x * 0.65 + ahead.x * 0.35 + S.latPan;
    S.cam.position.set(camX, camY, camZ);
    S.cam.lookAt(heroPt.x * 0.5 + ahead.x * 0.5 + S.latPan * 0.3, ahead.y + 1.2, -S.camPos * STEP_Z - 6.0);

    if (S.skyMesh) S.skyMesh.position.copy(S.cam.position);
    if (S.skyMat) S.skyMat.uniforms.uTime.value = t;
    for (let i = 0; i < S.waterMats.length; i++) S.waterMats[i].uniforms.uTime.value = t;

    if (S.sun) {
      S.sun.position.set(camX + 12, camY + 18, camZ - 6);
      S.sun.target.position.set(ahead.x, ahead.y, -S.camPos * STEP_Z - 3);
      S.sun.target.updateMatrixWorld();
    }

    if (S.heroGroup) {
      const basePt = pathPoint(S.pos);
      let jy = 0;
      if (S.heroJumpT) {
        const dt = (performance.now() - S.heroJumpT) / 520;
        if (dt >= 1) S.heroJumpT = 0; else jy = Math.sin(dt * Math.PI) * 1.15;
      }
      const walkBob = S.heroMood === "walk" ? Math.abs(Math.sin(t * 15)) * 0.26 : Math.sin(t * 2.6) * 0.05;
      S.heroGroup.position.set(basePt.x, basePt.y + 0.36 + jy, basePt.z);
      S.heroSprite.position.y = 1.72 + walkBob;
      S.heroSprite.material.rotation = S.heroMood === "walk" ? Math.sin(t * 15) * 0.08 : 0;
      if (S.heroEatFrames && S.heroMood !== "walk") {
        const idx = Math.floor(t * 3.6) % S.heroEatFrames.length;
        const ft = S.heroEatFrames[idx];
        if (ft && S.heroSprite.material.map !== ft) {
          S.heroSprite.material.map = ft;
          S.heroSprite.material.needsUpdate = true;
        }
      }
      if (S.heroRing) {
        const sc = 1 + Math.sin(t * 3) * 0.06;
        S.heroRing.scale.set(sc, sc, 1);
      }
      if (S.heroAura) S.heroAura.material.opacity = 0.28 + Math.sin(t * 3) * 0.08;
    }
    for (let i = 0; i < S.pulseRings.length; i++) {
      const sc = 1 + Math.sin(t * 3.5) * 0.055;
      S.pulseRings[i].scale.set(sc, sc, 1);
    }
    S.chests.forEach(ch => {
      if (ch.gem) ch.gem.rotation.y = t * 1.5;
      if (ch.ready) {
        ch.chestBody.position.y = 0.29 + Math.abs(Math.sin(t * 3.4)) * 0.22;
        ch.chestBody.rotation.z = Math.sin(t * 6.8) * 0.05;
        if (ch.beam) ch.beam.rotation.y = t * 0.8;
      } else {
        ch.chestBody.position.y = 0.29;
        ch.chestBody.rotation.z = 0;
      }
    });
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
    for (let i = 0; i < S.npcs.length; i++) targets.push(S.npcs[i]);
    if (S.ghostGroup) targets.push(S.ghostGroup);
    S.nodes.forEach(n => targets.push(n.base));

    const hits = S.ray.intersectObjects(targets, true);
    if (!hits.length) return;
    const obj = hits[0].object;

    if (obj === S.heroSprite) {
      jumpHero();
      if (typeof SND !== "undefined") { SND.want = true; SND.unlock(); }
      const eating = typeof heroFatLv === "function" && heroFatLv() >= 2.05;
      if (typeof gmSnd === "function") gmSnd(eating ? "chomp" : "pop");
      if (typeof gmSay === "function" && typeof gDays === "function") {
        const left = gmNextChest(gDays()) - gDays();
        gmSay(pickR(eating
          ? [`Mmmh… juste une dernière bouchée de tacos, <b>${esc(myName())}</b> ! 🌮`, `Promis, à la 9e séance je lâche aussi le burger ! 🍔`, `Encore <b>${left}</b> séance${left > 1 ? "s" : ""} avant le prochain coffre !`, "Emmène-moi à la salle avant que j'explose le short !"]
          : [`Prêt pour la séance, <b>${esc(myName())}</b> ?`, `Encore <b>${left}</b> séance${left > 1 ? "s" : ""} et on ouvre un coffre !`, "Cette vue 3D change tout, pas vrai ?", "Allez, on va soulever de la fonte !"]));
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
    if (obj.userData && obj.userData.npc) {
      if (typeof SND !== "undefined") { SND.want = true; SND.unlock(); }
      if (typeof gmSnd === "function") gmSnd(obj.userData.sfx || "pop");
      if (typeof toast === "function") toast(obj.userData.npc);
      return;
    }
    if (obj.userData && obj.userData.ghost) {
      if (typeof SND !== "undefined") { SND.want = true; SND.unlock(); }
      if (typeof gmSnd === "function") gmSnd(obj.userData.friend ? "clang" : "pop");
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
      S.renderer.toneMappingExposure = 1.18;
    } catch (e) {
      wrap.remove();
      if (sc) sc.style.display = "";
      S.ok = false;
      return false;
    }

    S.wrap = wrap; S.canvas = cv; S.ui = ui; S.recenterBtn = rec;
    S.scene = new T.Scene();
    S.cam = new T.PerspectiveCamera(44, 1, 0.4, 175);
    S.hemi = new T.HemisphereLight(0x88ccff, 0x0b1224, 0.85);
    S.scene.add(S.hemi);
    S.sun = new T.DirectionalLight(0xfff0d4, 1.45);
    S.sun.castShadow = true;
    S.sun.shadow.mapSize.set(1024, 1024);
    S.sun.shadow.camera.near = 2; S.sun.shadow.camera.far = 65;
    const sd = 18;
    S.sun.shadow.camera.left = -sd; S.sun.shadow.camera.right = sd;
    S.sun.shadow.camera.top = sd; S.sun.shadow.camera.bottom = -sd;
    S.sun.shadow.bias = -0.0005;
    S.scene.add(S.sun);
    S.scene.add(S.sun.target);

    S.rimLight = new T.DirectionalLight(0x45c4ff, 0.45);
    S.rimLight.position.set(-14, 10, -25);
    S.scene.add(S.rimLight);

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
