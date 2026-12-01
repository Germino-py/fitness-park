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
    heroGroup: null,
    heroModel: null,
    heroRing: null,
    heroStructKey: "",
    heroMood: "",
    heroJumpT: 0,
    lastTime: 0,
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

  /* ---------- palettes de jour naturelles (style « jouet en pâte » mat, 4-5 couleurs par monde) ---------- */
  const BIOME = {
    plaine:  { ground: "#7e9670", hi: "#a0b58d", rock: "#878d94", path: "#6e747c", skyTop: "#7fb2d4", skyHor: "#dcebf2", fog: "#cfe0e8", water: "#5e9bb5", waterHi: "#8ec0d4" },
    cite:    { ground: "#cdc6b8", hi: "#dfd8c8", rock: "#8a8e94", path: "#82807a", skyTop: "#85b1d4", skyHor: "#e3e8ee", fog: "#d8e0e8", water: "#5d92a8", waterHi: "#8cb9cc" },
    desert:  { ground: "#d8d1c1", hi: "#ebe6da", rock: "#c4bcb0", path: "#c4ab87", skyTop: "#6caad4", skyHor: "#d9eef5", fog: "#cde5ed", water: "#3f9eab", waterHi: "#7ccbd4" },
    glacier: { ground: "#dde7f0", hi: "#f2f6fa", rock: "#7a8999", path: "#a6bac9", skyTop: "#7caed4", skyHor: "#e2eef7", fog: "#d7e7f2", water: "#5c94b5", waterHi: "#92c2de" },
    jungle:  { ground: "#658559", hi: "#89a876", rock: "#b5a692", path: "#9c8266", skyTop: "#84b4cc", skyHor: "#dceae4", fog: "#cfe0da", water: "#589199", waterHi: "#8abbc2" },
    volcan:  { ground: "#7a915d", hi: "#a1947c", rock: "#545861", path: "#786c60", skyTop: "#82a8c9", skyHor: "#dde3e8", fog: "#cfd8e0", water: "#ba5638", waterHi: "#db8c56" },
    cosmos:  { ground: "#cfd6de", hi: "#e6ebf0", rock: "#8a94a2", path: "#76808f", skyTop: "#8eb0cf", skyHor: "#e4ecf2", fog: "#d7e2eb", water: "#6b8fb0", waterHi: "#9cbcd6" },
  };
  function biomeColors(k) {
    const b = Object.assign({}, BIOME[k] || BIOME.plaine);
    if (k === "plaine" && typeof gmSeason === "function") {
      const ss = gmSeason();
      if (ss === "hiver") {
        b.ground = "#c2d0db"; b.hi = "#e5edf2"; b.path = "#7c8691";
        b.skyTop = "#89b2cf"; b.skyHor = "#e1ebf2"; b.fog = "#d4e2eb";
      } else if (ss === "automne") {
        b.ground = "#b58d5e"; b.hi = "#d4ad7d";
        b.skyTop = "#87aec9"; b.skyHor = "#ebe2d5"; b.fog = "#dfd7ca";
      } else if (ss === "printemps") {
        b.ground = "#7fa36d"; b.hi = "#a8c78f";
        b.skyTop = "#7ab2d6"; b.skyHor = "#e0eef2"; b.fog = "#d4e6eb";
      }
    }
    return b;
  }

  /* ---------- helpers matériaux & géométries (convertSRGBToLinear, 100 % mat, zéro emissive) ---------- */
  const matCache = new Map();
  function mStd(hex, o) {
    o = o || {};
    const key = hex + "|" + (o.r ?? 0.85) + "|" + (o.m ?? 0) + "|" + (o.op ?? 1) + "|" + (o.fs ? 1 : 0) + "|" + (o.ds ? 1 : 0);
    if (matCache.has(key)) return matCache.get(key);
    const m = new T.MeshStandardMaterial({
      color: new T.Color(hex).convertSRGBToLinear(),
      roughness: o.r ?? 0.85,
      metalness: o.m ?? 0,
      flatShading: !!o.fs,
      transparent: (o.op ?? 1) < 1,
      opacity: o.op ?? 1,
      side: o.ds ? T.DoubleSide : T.FrontSide,
    });
    m.userData.shared = true;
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

  /* ---------- textures procédurales mates (terrain, chaussée bitume/pierre, bois, panneaux) ---------- */
  let roadTex = null, woodTex = null, terrainTex = null;

  function getTerrainTex() {
    if (terrainTex) return terrainTex;
    const cv = document.createElement("canvas"); cv.width = 256; cv.height = 256;
    const x = cv.getContext("2d");
    x.fillStyle = "#ecebe6"; x.fillRect(0, 0, 256, 256);
    const rng = gmRng(4201);
    for (let i = 0; i < 900; i++) {
      const px = rng() * 256, py = rng() * 256, r = 1.2 + rng() * 3.2;
      const v = Math.round(218 + rng() * 32);
      x.fillStyle = `rgba(${v},${v},${v},0.28)`;
      x.beginPath(); x.arc(px, py, r, 0, Math.PI * 2); x.fill();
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
    // Bitume gris chaud mat + bordures trottoir claires + tirets de route discrets
    x.fillStyle = "#9fa3a8"; x.fillRect(0, 0, 256, 256);
    x.fillStyle = "#6d727a"; x.fillRect(22, 0, 212, 256);
    const rng = gmRng(9012);
    for (let i = 0; i < 700; i++) {
      const v = 96 + Math.floor(rng() * 32);
      x.fillStyle = `rgba(${v},${v + 2},${v + 5},0.35)`;
      x.fillRect(24 + rng() * 208, rng() * 256, 3, 3);
    }
    // Bordures trottoir pierre claire
    x.fillStyle = "#c9c4b8"; x.fillRect(0, 0, 22, 256); x.fillRect(234, 0, 22, 256);
    x.fillStyle = "rgba(0,0,0,0.12)"; x.fillRect(20, 0, 2, 256); x.fillRect(234, 0, 2, 256);
    // Pointillés blancs discrets au milieu
    x.fillStyle = "rgba(242,239,232,0.55)";
    for (let y = 16; y < 256; y += 64) x.fillRect(124, y, 8, 30);
    roadTex = new T.CanvasTexture(cv);
    roadTex.wrapS = roadTex.wrapT = T.RepeatWrapping;
    roadTex.encoding = T.sRGBEncoding;
    return roadTex;
  }

  function getWoodTex() {
    if (woodTex) return woodTex;
    const cv = document.createElement("canvas"); cv.width = 128; cv.height = 128;
    const x = cv.getContext("2d");
    x.fillStyle = "#8a5a36"; x.fillRect(0, 0, 128, 128);
    for (let i = 0; i < 4; i++) {
      x.fillStyle = i % 2 ? "#7a4d2c" : "#96653f";
      x.fillRect(0, i * 32 + 2, 128, 28);
      x.fillStyle = "rgba(0,0,0,0.22)"; x.fillRect(0, i * 32, 128, 2);
    }
    woodTex = new T.CanvasTexture(cv);
    woodTex.encoding = T.sRGBEncoding;
    return woodTex;
  }

  function makeSignTex(lines, bg, fg, accent) {
    const cv = document.createElement("canvas"); cv.width = 256; cv.height = 128;
    const x = cv.getContext("2d");
    x.fillStyle = bg || "#f2efe8"; x.fillRect(0, 0, 256, 128);
    x.strokeStyle = accent || "#2b323d"; x.lineWidth = 8; x.strokeRect(6, 6, 244, 116);
    x.fillStyle = fg || "#1b212c"; x.textAlign = "center"; x.textBaseline = "middle";
    if (lines.length === 1) {
      x.font = "700 42px 'Archivo Narrow',sans-serif";
      x.fillText(lines[0], 128, 66, 224);
    } else if (lines.length === 2) {
      x.font = "700 26px 'Archivo Narrow',sans-serif"; x.fillStyle = accent || "#4d596b";
      x.fillText(lines[0], 128, 42, 224);
      x.font = "700 34px 'Archivo Narrow',sans-serif"; x.fillStyle = fg || "#1b212c";
      x.fillText(lines[1], 128, 84, 224);
    } else {
      x.font = "700 22px 'Archivo Narrow',sans-serif"; x.fillStyle = accent || "#4d596b";
      x.fillText(lines[0], 128, 30, 224);
      x.font = "700 30px 'Archivo Narrow',sans-serif"; x.fillStyle = fg || "#1b212c";
      x.fillText(lines[1], 128, 66, 224);
      x.font = "600 20px 'Atkinson Hyperlegible',sans-serif"; x.fillStyle = "#5f6b7d";
      x.fillText(lines[2], 128, 100, 224);
    }
    const t = new T.CanvasTexture(cv);
    t.encoding = T.sRGBEncoding;
    return t;
  }

  /* ---------- ciel doux de jour (dégradé simple, sans aurore ni étoiles) + eau mate ---------- */
  function createSkyDome() {
    if (S.skyMesh) return;
    S.skyMat = new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      uniforms: {
        uTop: { value: new T.Color("#7fb2d4").convertSRGBToLinear() },
        uHor: { value: new T.Color("#dcebf2").convertSRGBToLinear() },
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
        varying vec3 vDir;
        void main() {
          float h = clamp(vDir.y * 1.35 + 0.05, 0.0, 1.0);
          vec3 col = mix(uHor, uTop, pow(h, 0.72));
          gl_FragColor = vec4(col, 1.0);
        }
      `,
    });
    S.skyMesh = new T.Mesh(new T.SphereGeometry(125, 24, 16), S.skyMat);
    S.scene.add(S.skyMesh);
  }

  function createWaterMaterial(bc, isLava) {
    return new T.ShaderMaterial({
      transparent: !isLava,
      uniforms: {
        uBase: { value: new T.Color(bc.water).convertSRGBToLinear() },
        uHi: { value: new T.Color(bc.waterHi || "#8ec0d4").convertSRGBToLinear() },
        uTime: { value: 0 },
      },
      vertexShader: `
        uniform float uTime;
        varying vec3 vWPos;
        void main() {
          vec3 p = position;
          p.z += sin(p.x * 0.4 + uTime * 1.1) * 0.06 + cos(p.y * 0.35 - uTime * 0.9) * 0.05;
          vec4 wp = modelMatrix * vec4(p, 1.0);
          vWPos = wp.xyz;
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: `
        uniform vec3 uBase;
        uniform vec3 uHi;
        uniform float uTime;
        varying vec3 vWPos;
        void main() {
          float w = sin(vWPos.x * 0.65 + uTime * 1.2) * cos(vWPos.z * 0.5 - uTime * 0.9);
          float crest = smoothstep(0.35, 0.9, w * 0.5 + 0.4);
          vec3 col = mix(uBase, uHi, crest * 0.45);
          gl_FragColor = vec4(col, 0.88);
        }
      `,
    });
  }

  /* ---------- chaussée continue sculptée ---------- */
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

  /* ---------- construction des monuments 3D mats (style jouet en pâte, zéro lueur) ---------- */
  function buildMonument3D(kind) {
    const g = new T.Group();
    if (kind === "eiffel") {
      const iron = mStd("#8d7358", { r: 0.82, m: 0.12 });
      [[-1.3, -1.3], [1.3, -1.3], [-1.3, 1.3], [1.3, 1.3]].forEach(([lx, lz]) => {
        const leg = new T.Mesh(new T.CylinderGeometry(0.18, 0.5, 3.8, 8), iron);
        leg.position.set(lx * 0.55, 1.75, lz * 0.55);
        leg.rotation.set(-lz * 0.22, 0, lx * 0.22);
        g.add(leg);
      });
      placeMesh(g, new T.Mesh(new T.BoxGeometry(2.2, 0.3, 2.2), iron), 0, 3.4, 0);
      placeMesh(g, new T.Mesh(new T.CylinderGeometry(0.45, 0.95, 3.0, 4), iron), 0, 4.9, 0, 0, Math.PI / 4, 0);
      placeMesh(g, new T.Mesh(new T.BoxGeometry(1.15, 0.26, 1.15), iron), 0, 6.4, 0);
      placeMesh(g, new T.Mesh(new T.ConeGeometry(0.48, 4.3, 4), iron), 0, 8.65, 0, 0, Math.PI / 4, 0);
      placeMesh(g, new T.Mesh(new T.SphereGeometry(0.22, 10, 10), mStd("#d9b45a", { r: 0.7 })), 0, 10.95, 0);
    } else if (kind === "louvre") {
      const glass = mStd("#95c7dc", { r: 0.45, op: 0.82 });
      const pal = mStd("#d8ccb4", { r: 0.86 });
      placeMesh(g, new T.Mesh(new T.BoxGeometry(8.8, 2.1, 1.8), pal), 0, 1.05, -2.6);
      placeMesh(g, new T.Mesh(new T.BoxGeometry(9.0, 0.45, 2.0), mStd("#6a7682", { r: 0.84 })), 0, 2.25, -2.6);
      placeMesh(g, new T.Mesh(new T.ConeGeometry(2.8, 3.2, 4), glass), 0, 1.6, 0.8, 0, Math.PI / 4, 0);
      placeMesh(g, new T.Mesh(new T.ConeGeometry(0.95, 1.1, 4), glass), -2.8, 0.55, 1.2, 0, Math.PI / 4, 0);
      placeMesh(g, new T.Mesh(new T.ConeGeometry(0.95, 1.1, 4), glass), 2.8, 0.55, 1.2, 0, Math.PI / 4, 0);
    } else if (kind === "arc") {
      const stone = mStd("#ddd0b4", { r: 0.86 });
      placeMesh(g, new T.Mesh(new T.BoxGeometry(1.25, 3.7, 1.85), stone), -1.35, 1.85, 0);
      placeMesh(g, new T.Mesh(new T.BoxGeometry(1.25, 3.7, 1.85), stone), 1.35, 1.85, 0);
      placeMesh(g, new T.Mesh(new T.BoxGeometry(4.2, 1.65, 1.95), stone), 0, 4.15, 0);
      placeMesh(g, new T.Mesh(new T.BoxGeometry(4.5, 0.34, 2.15), mStd("#c4b699", { r: 0.85 })), 0, 5.05, 0);
    } else if (kind === "sacre") {
      const wh = mStd("#ede7d9", { r: 0.84 });
      placeMesh(g, new T.Mesh(new T.BoxGeometry(3.9, 2.3, 2.5), wh), 0, 1.15, 0);
      placeMesh(g, new T.Mesh(new T.CylinderGeometry(0.88, 0.98, 1.2, 14), wh), 0, 2.65, 0);
      placeMesh(g, new T.Mesh(new T.SphereGeometry(0.88, 14, 10), wh), 0, 3.35, 0);
      placeMesh(g, new T.Mesh(new T.CylinderGeometry(0.25, 0.35, 1.25, 10), wh), 0, 4.45, 0);
      placeMesh(g, new T.Mesh(new T.SphereGeometry(0.56, 12, 8), wh), -1.3, 2.45, 0);
      placeMesh(g, new T.Mesh(new T.SphereGeometry(0.56, 12, 8), wh), 1.3, 2.45, 0);
    } else if (kind === "msm") {
      const rock = mStd("#7c827d", { r: 0.9 }), wall = mStd("#c7bfb0", { r: 0.86 });
      placeMesh(g, new T.Mesh(new T.ConeGeometry(4.0, 3.3, 10), rock), 0, 1.55, 0);
      placeMesh(g, new T.Mesh(new T.BoxGeometry(2.3, 1.65, 2.1), wall), 0, 3.25, 0);
      placeMesh(g, new T.Mesh(new T.ConeGeometry(1.15, 1.25, 4), mStd("#6a727c", { r: 0.86 })), 0, 4.55, 0, 0, Math.PI / 4, 0);
      placeMesh(g, new T.Mesh(new T.ConeGeometry(0.32, 2.9, 8), wall), 0, 6.3, 0);
      placeMesh(g, new T.Mesh(new T.SphereGeometry(0.22, 8, 8), mStd("#dfb44e", { r: 0.7 })), 0, 7.8, 0);
    } else if (kind === "gard") {
      const stone = mStd("#ded1b6", { r: 0.88 });
      for (let i = -3; i <= 3; i++) placeMesh(g, new T.Mesh(new T.BoxGeometry(0.56, 2.65, 0.88), stone), i * 1.15, 1.32, 0);
      placeMesh(g, new T.Mesh(new T.BoxGeometry(8.3, 0.48, 0.98), stone), 0, 2.78, 0);
      for (let i = -3; i <= 3; i++) placeMesh(g, new T.Mesh(new T.BoxGeometry(0.42, 1.55, 0.72), stone), i * 1.15, 3.68, 0);
      placeMesh(g, new T.Mesh(new T.BoxGeometry(8.3, 0.44, 0.82), stone), 0, 4.55, 0);
    } else if (kind === "blanc") {
      const ice = mStd("#95b8cf", { r: 0.82 }), snow = mStd("#f2f6fa", { r: 0.86 });
      placeMesh(g, new T.Mesh(new T.ConeGeometry(4.6, 7.0, 8), ice), 0, 3.4, 0);
      placeMesh(g, new T.Mesh(new T.ConeGeometry(2.2, 3.2, 8), snow), 0, 5.4, 0);
      placeMesh(g, new T.Mesh(new T.ConeGeometry(3.2, 4.7, 7), ice), -3.3, 2.2, 1.0);
      placeMesh(g, new T.Mesh(new T.ConeGeometry(2.9, 4.3, 7), ice), 3.5, 2.0, -0.8);
    } else if (kind === "puy") {
      const rock = mStd("#565b63", { r: 0.9 }), grass = mStd("#768f5c", { r: 0.88 });
      placeMesh(g, new T.Mesh(new T.CylinderGeometry(1.55, 5.4, 5.2, 10), rock), 0, 2.5, 0);
      placeMesh(g, new T.Mesh(new T.CylinderGeometry(1.65, 3.6, 2.2, 10), grass), 0, 1.1, 0);
      placeMesh(g, new T.Mesh(new T.CylinderGeometry(0.18, 0.25, 2.6, 8), mStd("#d4d8df", { r: 0.78 })), 0, 6.0, -0.3);
      placeMesh(g, new T.Mesh(new T.SphereGeometry(0.24, 10, 8), mStd("#c94c4c", { r: 0.8 })), 0, 7.35, -0.3);
    } else if (kind === "ariane") {
      const body = mStd("#f3efe7", { r: 0.78 }), band = mStd("#ed492c", { r: 0.82 });
      placeMesh(g, new T.Mesh(new T.CylinderGeometry(0.56, 0.62, 5.9, 14), body), 0, 3.1, 0);
      placeMesh(g, new T.Mesh(new T.ConeGeometry(0.58, 1.45, 14), body), 0, 6.75, 0);
      placeMesh(g, new T.Mesh(new T.CylinderGeometry(0.6, 0.6, 0.38, 14), band), 0, 4.35, 0);
      [-0.86, 0.86].forEach(bx => {
        placeMesh(g, new T.Mesh(new T.CylinderGeometry(0.28, 0.32, 3.25, 10), body), bx, 1.75, 0);
        placeMesh(g, new T.Mesh(new T.ConeGeometry(0.28, 0.75, 10), body), bx, 3.75, 0);
      });
      placeMesh(g, new T.Mesh(new T.BoxGeometry(0.45, 7.1, 0.45), mStd("#6a7485", { r: 0.82 })), -1.85, 3.55, -0.4);
    }
    return makeShadow(g, true, true);
  }

  /* ---------- lieux qui racontent l'histoire : Snack Tacos, Supermarché, Salle HMG, Panneau au sol ---------- */
  function buildSnackTacos3D() {
    const g = new T.Group();
    placeMesh(g, new T.Mesh(new T.BoxGeometry(3.4, 2.2, 2.3), mStd("#ebe2d1", { r: 0.88 })), 0, 1.1, 0);
    placeMesh(g, new T.Mesh(new T.BoxGeometry(3.6, 0.25, 2.5), mStd("#b85d46", { r: 0.86 })), 0, 2.3, 0);
    // Comptoir + vitrine
    placeMesh(g, new T.Mesh(new T.BoxGeometry(1.9, 0.85, 0.14), mStd("#3c4452", { r: 0.85 })), 0, 1.35, 1.12);
    placeMesh(g, new T.Mesh(new T.BoxGeometry(2.1, 0.14, 0.55), mStd("#d6c7ae", { r: 0.88 })), 0, 0.9, 1.3);
    // Auvent rayé rouge / crème
    for (let i = -3; i <= 3; i++) {
      const st = new T.Mesh(new T.BoxGeometry(0.42, 0.12, 1.05), mStd(i % 2 === 0 ? "#c74a3a" : "#f2ece1", { r: 0.86 }));
      placeMesh(g, st, i * 0.42, 2.02, 1.48, 0.28, 0, 0);
    }
    const signM = new T.MeshStandardMaterial({ map: makeSignTex(["SNACK", "TACOS XL"], "#f2ece1", "#b83e30", "#d49a38"), roughness: 0.85 });
    placeMesh(g, new T.Mesh(new T.BoxGeometry(2.3, 0.72, 0.12), signM), 0, 2.75, 1.18);
    return makeShadow(g, true, true);
  }

  function buildSupermarche3D() {
    const g = new T.Group();
    placeMesh(g, new T.Mesh(new T.BoxGeometry(5.8, 2.7, 3.8), mStd("#e6e3dc", { r: 0.88 })), 0, 1.35, 0);
    placeMesh(g, new T.Mesh(new T.BoxGeometry(6.0, 0.55, 4.0), mStd("#3c5e91", { r: 0.84 })), 0, 2.95, 0);
    placeMesh(g, new T.Mesh(new T.BoxGeometry(6.05, 0.16, 4.05), mStd("#e0ba43", { r: 0.82 })), 0, 2.66, 0);
    placeMesh(g, new T.Mesh(new T.BoxGeometry(2.0, 1.75, 0.12), mStd("#7daac2", { r: 0.65 })), 0, 0.9, 1.9);
    const signM = new T.MeshStandardMaterial({ map: makeSignTex(["SUPERMARCHÉ"], "#3c5e91", "#f2efe8", "#e0ba43"), roughness: 0.84 });
    placeMesh(g, new T.Mesh(new T.BoxGeometry(3.2, 0.78, 0.14), signM), 0, 3.05, 2.02);
    return makeShadow(g, true, true);
  }

  function buildGymHall3D() {
    const g = new T.Group();
    placeMesh(g, new T.Mesh(new T.BoxGeometry(5.6, 3.1, 3.6), mStd("#36312d", { r: 0.86 })), 0, 1.55, 0);
    placeMesh(g, new T.Mesh(new T.BoxGeometry(5.8, 0.34, 3.8), mStd("#24201d", { r: 0.88 })), 0, 3.25, 0);
    placeMesh(g, new T.Mesh(new T.BoxGeometry(5.72, 0.24, 3.72), mStd("#ed492c", { r: 0.82 })), 0, 2.86, 0);
    // Grande baie vitrée bleu-gris mate
    placeMesh(g, new T.Mesh(new T.BoxGeometry(3.8, 1.85, 0.14), mStd("#7ba8bf", { r: 0.62 })), 0, 1.05, 1.8);
    placeMesh(g, new T.Mesh(new T.BoxGeometry(0.14, 1.85, 0.18), mStd("#2a2521", { r: 0.85 })), -0.65, 1.05, 1.82);
    placeMesh(g, new T.Mesh(new T.BoxGeometry(0.14, 1.85, 0.18), mStd("#2a2521", { r: 0.85 })), 0.65, 1.05, 1.82);
    const signM = new T.MeshStandardMaterial({ map: makeSignTex(["LA SALLE HMG"], "#1c1916", "#f5efe6", "#ed492c"), roughness: 0.84 });
    placeMesh(g, new T.Mesh(new T.BoxGeometry(3.2, 0.72, 0.14), signM), 0, 3.68, 1.84);
    return makeShadow(g, true, true);
  }

  function buildWorldSign3D(wIdx, name, lock) {
    // Petit panneau posé au sol dans le décor (ne flotte jamais devant le chemin)
    const g = new T.Group();
    const postM = mStd("#6e5038", { r: 0.88 });
    [-0.72, 0.72].forEach(px => placeMesh(g, new T.Mesh(new T.CylinderGeometry(0.065, 0.08, 1.55, 8), postM), px, 0.77, 0));
    const lines = lock ? [`Monde ${wIdx + 1}`, name, `À ${wIdx * GM_PER} séances`] : [`Monde ${wIdx + 1}`, name];
    const faceM = new T.MeshStandardMaterial({
      map: makeSignTex(lines, lock ? "#e3dfd6" : "#f5f2eb", "#1b212c", lock ? "#7b8494" : "#b83820"),
      roughness: 0.86,
    });
    const backM = mStd("#d4cec2", { r: 0.88 });
    placeMesh(g, new T.Mesh(new T.BoxGeometry(1.95, 0.92, 0.12), [backM, backM, backM, backM, faceM, backM]), 0, 1.38, 0);
    return makeShadow(g, true, true);
  }

  /* ---------- décors 3D mats : moins d'objets, plus grands et lisibles ---------- */
  function buildProp3D(kind, r) {
    const g = new T.Group();
    if (kind === "plaine") {
      const ss = typeof gmSeason === "function" ? gmSeason() : "hiver";
      const roll = r();
      if (roll < 0.42) {
        // Arbres ronds « jouet en pâte »
        const trunk = mStd("#7d5638", { r: 0.9 });
        const leafHex = ss === "hiver" ? "#5d7d69" : ss === "automne" ? "#c97a3e" : "#5e8c58";
        const h = 1.6 + r() * 1.1;
        placeMesh(g, new T.Mesh(new T.CylinderGeometry(0.16, 0.24, h * 0.75, 8), trunk), 0, h * 0.36, 0);
        placeMesh(g, new T.Mesh(new T.SphereGeometry(0.95, 14, 12), mStd(leafHex, { r: 0.88 })), 0, h * 0.95, 0);
        placeMesh(g, new T.Mesh(new T.SphereGeometry(0.68, 12, 10), mStd(ss === "hiver" ? "#ebf2f7" : leafHex, { r: 0.88 })), 0.4, h * 1.28, 0.15);
      } else if (roll < 0.68) {
        // Bâtiment brique / entrepôt zone industrielle
        const bh = 1.9 + r() * 1.6, bw = 2.4 + r() * 1.3;
        placeMesh(g, new T.Mesh(new T.BoxGeometry(bw, bh, 2.2), mStd(r() < 0.5 ? "#b86b52" : "#c7bfb2", { r: 0.88 })), 0, bh / 2, 0);
        placeMesh(g, new T.Mesh(new T.BoxGeometry(bw + 0.18, 0.22, 2.38), mStd("#6a737d", { r: 0.86 })), 0, bh + 0.1, 0);
        placeMesh(g, new T.Mesh(new T.BoxGeometry(0.55, 0.52, 0.08), mStd("#8db3c7", { r: 0.65 })), -bw * 0.24, bh * 0.55, 1.11);
        placeMesh(g, new T.Mesh(new T.BoxGeometry(0.55, 0.52, 0.08), mStd("#8db3c7", { r: 0.65 })), bw * 0.24, bh * 0.55, 1.11);
      } else if (roll < 0.84) {
        // Banc public en bois + fonte mate
        const wood = mStd("#9c6d44", { r: 0.88 }), iron = mStd("#48505c", { r: 0.84 });
        placeMesh(g, new T.Mesh(new T.BoxGeometry(1.55, 0.1, 0.45), wood), 0, 0.48, 0);
        placeMesh(g, new T.Mesh(new T.BoxGeometry(1.55, 0.36, 0.09), wood), 0, 0.72, -0.2);
        [-0.58, 0.58].forEach(lx => placeMesh(g, new T.Mesh(new T.BoxGeometry(0.1, 0.48, 0.42), iron), lx, 0.24, 0));
      } else {
        // Panneau de rue français (poteau gris + plaque bleu marine)
        placeMesh(g, new T.Mesh(new T.CylinderGeometry(0.055, 0.065, 2.3, 8), mStd("#7c848f", { r: 0.82 })), 0, 1.15, 0);
        placeMesh(g, new T.Mesh(new T.BoxGeometry(0.95, 0.42, 0.08), mStd("#2d4e85", { r: 0.82 })), 0, 2.15, 0);
        placeMesh(g, new T.Mesh(new T.BoxGeometry(0.75, 0.08, 0.09), mStd("#f2efe8", { r: 0.85 })), 0, 2.15, 0.01);
      }
    } else if (kind === "cite") {
      // Immeuble haussmannien pierre de taille crème + toit zinc
      const bh = 2.8 + r() * 3.8, bw = 2.2 + r() * 1.4;
      placeMesh(g, new T.Mesh(new T.BoxGeometry(bw, bh, bw * 0.85), mStd("#e0d6c1", { r: 0.88 })), 0, bh / 2, 0);
      placeMesh(g, new T.Mesh(new T.ConeGeometry(bw * 0.78, 1.1, 4), mStd("#6a7987", { r: 0.84 })), 0, bh + 0.52, 0, 0, Math.PI / 4, 0);
      const rows = Math.min(3, Math.floor(bh / 1.2));
      for (let ry = 0; ry < rows; ry++) {
        [-bw * 0.24, bw * 0.24].forEach(wx => {
          placeMesh(g, new T.Mesh(new T.BoxGeometry(0.36, 0.56, 0.08), mStd("#5b748a", { r: 0.7 })), wx, 0.9 + ry * 1.1, bw * 0.43);
        });
      }
    } else if (kind === "desert") {
      // Calanques : rocher calcaire blanc ou pin parasol méditerranéen
      if (r() < 0.52) {
        const h = 2.1 + r() * 1.2;
        placeMesh(g, new T.Mesh(new T.CylinderGeometry(0.14, 0.22, h, 8), mStd("#8a6244", { r: 0.9 })), 0, h / 2, 0);
        placeMesh(g, new T.Mesh(new T.SphereGeometry(1.15, 14, 10), mStd("#4c7a52", { r: 0.88 })), 0, h + 0.2, 0).scale.set(1.25, 0.55, 1.25);
      } else {
        const s = 1.0 + r() * 1.1;
        placeMesh(g, new T.Mesh(new T.DodecahedronGeometry(s, 0), mStd("#e5dfd2", { r: 0.9, fs: true })), 0, s * 0.45, 0, r(), r(), r());
      }
    } else if (kind === "glacier") {
      // Mont-Blanc : sapin enneigé ou chalet bois mat
      if (r() < 0.72) {
        const h = 1.8 + r() * 1.5;
        placeMesh(g, new T.Mesh(new T.CylinderGeometry(0.14, 0.22, h * 0.5, 7), mStd("#6e4c34", { r: 0.9 })), 0, h * 0.25, 0);
        placeMesh(g, new T.Mesh(new T.ConeGeometry(1.05, h * 1.1, 8), mStd("#3c5e4e", { r: 0.88 })), 0, h * 0.85, 0);
        placeMesh(g, new T.Mesh(new T.ConeGeometry(0.68, h * 0.65, 8), mStd("#eef4f8", { r: 0.86 })), 0, h * 1.32, 0);
      } else {
        placeMesh(g, new T.Mesh(new T.BoxGeometry(2.3, 1.4, 1.9), mStd("#8c6244", { r: 0.88 })), 0, 0.7, 0);
        placeMesh(g, new T.Mesh(new T.ConeGeometry(1.85, 1.1, 4), mStd("#eef4f8", { r: 0.86 })), 0, 1.9, 0, 0, Math.PI / 4, 0);
      }
    } else if (kind === "jungle") {
      // Fontainebleau : gros blocs de grès ronds et feuillus
      if (r() < 0.55) {
        const s = 0.95 + r() * 0.95;
        placeMesh(g, new T.Mesh(new T.DodecahedronGeometry(s, 1), mStd("#bdb09b", { r: 0.9 })), 0, s * 0.5, 0, r(), r(), r()).scale.set(1.25, 0.75, 1.05);
      } else {
        const h = 1.9 + r() * 1.3;
        placeMesh(g, new T.Mesh(new T.CylinderGeometry(0.16, 0.24, h * 0.7, 8), mStd("#6e4f36", { r: 0.9 })), 0, h * 0.35, 0);
        placeMesh(g, new T.Mesh(new T.SphereGeometry(1.05, 14, 12), mStd("#487347", { r: 0.88 })), 0, h * 0.98, 0);
      }
    } else if (kind === "volcan") {
      // Auvergne : rocher basalte ou arbre des volcans
      const s = 0.95 + r() * 1.1;
      placeMesh(g, new T.Mesh(new T.DodecahedronGeometry(s, 0), mStd("#565b63", { r: 0.9, fs: true })), 0, s * 0.45, 0, r(), r(), r());
    } else {
      // La Salle du Futur : arche architecturale claire mate + haltère géant mat
      if (r() < 0.5) {
        placeMesh(g, new T.Mesh(new T.BoxGeometry(2.2, 2.8, 1.8), mStd("#e2e7ed", { r: 0.82 })), 0, 1.4, 0);
        placeMesh(g, new T.Mesh(new T.BoxGeometry(2.3, 0.2, 1.9), mStd("#ed492c", { r: 0.82 })), 0, 2.65, 0);
      } else {
        const bar = mStd("#95a0b0", { r: 0.65 }), disc = mStd("#39414f", { r: 0.84 });
        placeMesh(g, new T.Mesh(new T.CylinderGeometry(0.12, 0.12, 2.2, 10), bar), 0, 1.0, 0, 0, 0, 0.22);
        placeMesh(g, new T.Mesh(new T.CylinderGeometry(0.58, 0.58, 0.28, 14), disc), -0.22, 1.88, 0, 0, 0, 0.22);
        placeMesh(g, new T.Mesh(new T.CylinderGeometry(0.58, 0.58, 0.28, 14), disc), 0.2, 0.2, 0, 0, 0, 0.22);
      }
    }
    return makeShadow(g, true, true);
  }

  /* ---------- PNJ sportifs 100 % 3D « jouet en pâte » (même buildHero, zéro sprite SVG ni bras IK) ---------- */
  const NPC_ROSTER = [
    { name: "Max",       eq: { hero: "homme", tone: "hale",  skin: "volt",    legs: "short_noir", feet: "baskets_volt" }, mus: 3 },
    { name: "Léa",       eq: { hero: "femme", tone: "clair", skin: "ocean",   legs: "legging",    feet: "baskets_bl" },   mus: 3 },
    { name: "Karim",     eq: { hero: "homme", tone: "brun",  skin: "braise",  legs: "short_noir", feet: "montantes" },    mus: 4 },
    { name: "Titan-Bot", eq: { hero: "robot", tone: "hale",  skin: "volt",    legs: "short_volt", feet: "baskets" },      mus: 3 },
    { name: "Inès",      eq: { hero: "femme", tone: "fonce", skin: "or",      legs: "short_or",   feet: "baskets_or" },   mus: 3 },
    { name: "Yanis",     eq: { hero: "homme", tone: "clair", skin: "galaxie", legs: "jogging",    feet: "baskets" },      mus: 4 },
    { name: "Chloé",     eq: { hero: "femme", tone: "hale",  skin: "volt",    legs: "short_noir", feet: "baskets_volt" }, mus: 3 },
    { name: "Colosse",   eq: { hero: "homme", tone: "fonce", skin: "chrome",  legs: "short_volt", feet: "baskets_volt" }, mus: 5 },
  ];
  function makeBarbell3D() {
    const b = new T.Group();
    const steel = mStd("#9aa4b2", { r: 0.48, m: 0.28 });
    const plate = mStd("#2d3440", { r: 0.82, m: 0.05 });
    const rim = mStd("#ed492c", { r: 0.82, m: 0 });
    placeMesh(b, new T.Mesh(new T.CylinderGeometry(0.032, 0.032, 1.85, 8), steel), 0, 0, 0, 0, 0, Math.PI / 2);
    [-0.7, 0.7].forEach(px => {
      placeMesh(b, new T.Mesh(new T.CylinderGeometry(0.28, 0.28, 0.11, 14), plate), px, 0, 0, 0, 0, Math.PI / 2);
      placeMesh(b, new T.Mesh(new T.TorusGeometry(0.21, 0.022, 6, 16), rim), px + (px < 0 ? -0.058 : 0.058), 0, 0, 0, Math.PI / 2, 0);
      placeMesh(b, new T.Mesh(new T.CylinderGeometry(0.2, 0.2, 0.08, 12), plate), px + (px < 0 ? -0.11 : 0.11), 0, 0, 0, 0, Math.PI / 2);
    });
    return b;
  }
  const PNJ_HOMMES_GLB = ["pnj-debardeur.glb", "pnj-casual.glb", "pnj-ouvrier.glb"];
  function pnjGlbUrl(hero, idx) {
    if (hero === "femme" || hero === "elle") return "assets/characters/pnj-sportive.glb";
    return "assets/characters/" + PNJ_HOMMES_GLB[Math.abs(idx | 0) % PNJ_HOMMES_GLB.length];
  }
  const _npcV1 = new T.Vector3(), _npcV2 = new T.Vector3();

  function buildWorkoutNpc3D(stepIdx, side) {
    if (!W.HMGHero3D) return null;
    const g = new T.Group();
    const slot = { 1: 0, 2: 1, 4: 2, 7: 3, 9: 4 }[stepIdx % 10] ?? 0;
    const athlete = NPC_ROSTER[(stepIdx * 3 + slot) % NPC_ROSTER.length];
    const ph = stepIdx * 1.37;
    const isGlbPlaine = !!(W.HMGDecor && W.HMGDecor.on() && W.HMGAssets && typeof gmWorld === "function" && gmWorld(worldAt(stepIdx)).k === "plaine");
    const glb = { obj: null, act: null, wL: null, wR: null, neck: null, k: 1, benchTopY: 0.58 };

    // Tapis / plateforme mate au sol
    const isWide = slot === 0 || slot === 1;
    placeMesh(g, new T.Mesh(new T.CylinderGeometry(isWide ? 1.35 : 1.12, isWide ? 1.42 : 1.18, 0.12, 18), mStd("#3c4450", { r: 0.88, m: 0 })), 0, 0.06, 0);

    const npcHero = W.HMGHero3D.buildHero({
      hero: athlete.eq.hero,
      tone: athlete.eq.tone,
      stage: athlete.mus,
      fat: 0,
      eq: athlete.eq,
      mood: "happy idle",
    });
    npcHero.scale.set(0.95, 0.95, 0.95);
    npcHero.position.set(0, 0.12, 0);
    npcHero.userData.customPose = true;
    g.add(npcHero);
    const u = npcHero.userData, aL = u.arms[0], aR = u.arms[1];

    let quote = "";
    let benchPad = null, benchLegs = null, benchUprights = null, propBar = null, propBag = null, propRope = null, bagDir = 1;
    if (slot === 0) {
      // 1) Développé couché : figurine allongée sur banc mat + barre
      quote = `${athlete.name} · Développé couché : « Contrôle la descente sur les pecs et explose en haut ! »`;
      const benchM = mStd("#3d4654", { r: 0.78, m: 0.1 }), padM = mStd("#2c3340", { r: 0.88 });
      benchPad = placeMesh(g, new T.Mesh(new T.BoxGeometry(0.54, 0.12, 1.56), padM), 0, 0.52, 0.02);
      benchLegs = [
        placeMesh(g, new T.Mesh(new T.BoxGeometry(0.11, 0.4, 0.11), benchM), 0, 0.32, -0.52),
        placeMesh(g, new T.Mesh(new T.BoxGeometry(0.11, 0.4, 0.11), benchM), 0, 0.32, 0.56),
      ];
      benchUprights = [-0.56, 0.56].map(rx => placeMesh(g, new T.Mesh(new T.BoxGeometry(0.08, 1.25, 0.08), benchM), rx, 0.76, -0.32));

      npcHero.rotation.x = Math.PI / 2;
      npcHero.position.set(0, 0.82, 0.94);
      u.legs[0].rotation.x = 1.15; u.legs[1].rotation.x = 1.15;

      const bar = makeBarbell3D();
      bar.position.set(0, 1.2, -0.2);
      g.add(bar);
      propBar = bar;

      S.animList.push(t => {
        if (glb.obj) {
          if (glb.wL && glb.wR) {
            glb.obj.updateMatrixWorld(true);
            glb.wL.getWorldPosition(_npcV1);
            glb.wR.getWorldPosition(_npcV2);
            _npcV1.add(_npcV2).multiplyScalar(0.5);
            g.worldToLocal(_npcV1);
            bar.position.set(0, _npcV1.y + 0.03 * glb.k, _npcV1.z);
          } else {
            const s = 0.5 - 0.5 * Math.cos(t * 3.5 + ph);
            bar.position.set(0, glb.benchTopY + 0.34 * glb.k + s * 0.38 * glb.k, -0.15 * glb.k);
          }
          return;
        }
        const s = 0.5 - 0.5 * Math.cos(t * 3.0 + ph);
        const lift = s * s * (3 - 2 * s);
        bar.position.y = 1.12 + lift * 0.46;
        const armAng = -1.25 - lift * 0.3;
        aL.shPivot.rotation.set(armAng, 0, -0.35 + lift * 0.2);
        aR.shPivot.rotation.set(armAng, 0, 0.35 - lift * 0.2);
        aL.forePivot.rotation.set(-0.9 + lift * 0.75, 0, 0);
        aR.forePivot.rotation.set(-0.9 + lift * 0.75, 0, 0);
      });
    } else if (slot === 1) {
      // 2) Boxe au sac de frappe mat : vrais gants 3D sur les mains + sac qui oscille
      quote = `${athlete.name} · Sac de frappe : « Gauche-droite en pleine cible, garde haute ! »`;
      const dir = side > 0 ? -1 : 1;
      bagDir = dir;
      npcHero.position.set(-dir * 0.42, 0.12, 0);
      npcHero.rotation.y = dir * (Math.PI / 2);

      const gloveM = mStd("#c93b4b", { r: 0.78 });
      [aL, aR].forEach(ar => {
        const gl = new T.Mesh(new T.SphereGeometry(0.14, 12, 10), gloveM);
        gl.scale.set(0.95, 1.12, 1.15);
        ar.handPivot.add(gl);
      });

      const frameM = mStd("#3e4756", { r: 0.78, m: 0.1 });
      placeMesh(g, new T.Mesh(new T.CylinderGeometry(0.055, 0.075, 2.58, 8), frameM), dir * 0.78, 1.38, -0.1);
      placeMesh(g, new T.Mesh(new T.BoxGeometry(0.58, 0.08, 0.08), frameM), dir * 0.52, 2.64, -0.02);
      const bagPivot = new T.Group();
      bagPivot.position.set(dir * 0.3, 2.62, 0);
      placeMesh(bagPivot, new T.Mesh(new T.CylinderGeometry(0.022, 0.022, 0.58, 6), mStd("#8b94a3", { r: 0.65 })), 0, -0.28, 0);
      placeMesh(bagPivot, new T.Mesh(new T.CylinderGeometry(0.29, 0.31, 1.32, 14), mStd("#bf3947", { r: 0.84 })), 0, -1.2, 0);
      placeMesh(bagPivot, new T.Mesh(new T.CylinderGeometry(0.315, 0.315, 0.16, 14), mStd("#f2ece1", { r: 0.82 })), 0, -1.26, 0);
      g.add(bagPivot);
      propBag = bagPivot;

      S.animList.push(t => {
        if (glb.obj) {
          const dur = (glb.act && glb.act.getClip() && glb.act.getClip().duration) || 1.792;
          const cyc = glb.act ? ((glb.act.time % dur) / dur) * 2 : (t * 2.1 + ph) % 2;
          const beat = cyc % 1;
          const impT = beat >= 0.2 ? beat - 0.2 : beat + 0.8;
          const bagAng = Math.exp(-impT * 4.2) * Math.sin(Math.min(1, impT * 5.0) * Math.PI * 0.88) * 0.28;
          bagPivot.rotation.z = dir * bagAng;
          return;
        }
        const cyc = (t * 2.1 + ph) % 2;
        const isRight = cyc >= 1;
        const beat = cyc % 1;
        const ext = beat < 0.22 ? Math.sin((beat / 0.22) * (Math.PI / 2))
          : beat < 0.58 ? Math.cos(((beat - 0.22) / 0.36) * (Math.PI / 2)) : 0;
        const impT = beat >= 0.18 ? beat - 0.18 : beat + 0.82;
        const bagAng = Math.exp(-impT * 4.5) * Math.sin(Math.min(1, impT * 5.2) * Math.PI * 0.88) * 0.32;
        bagPivot.rotation.z = dir * bagAng;

        u.body.rotation.y = (isRight ? -1 : 1) * ext * 0.26;
        aL.shPivot.rotation.set(-1.1 - (!isRight ? ext * 0.5 : 0), 0, -0.25);
        aL.forePivot.rotation.set(-1.2 + (!isRight ? ext * 1.0 : 0), 0, 0);
        aR.shPivot.rotation.set(-1.1 - (isRight ? ext * 0.5 : 0), 0, 0.25);
        aR.forePivot.rotation.set(-1.2 + (isRight ? ext * 1.0 : 0), 0, 0);
      });
    } else if (slot === 2) {
      // 3) Squat lourd avec rack et barre mate sur les épaules
      quote = `${athlete.name} · Squat lourd : « Descends bien bas et remonte explosif ! »`;
      const rackM = mStd("#3e4756", { r: 0.78, m: 0.1 });
      [-0.66, 0.66].forEach(rx => {
        placeMesh(g, new T.Mesh(new T.BoxGeometry(0.09, 2.32, 0.09), rackM), rx, 1.24, -0.34);
        placeMesh(g, new T.Mesh(new T.BoxGeometry(0.09, 0.09, 0.72), rackM), rx, 0.16, -0.15);
      });
      placeMesh(g, new T.Mesh(new T.BoxGeometry(1.42, 0.09, 0.09), rackM), 0, 2.38, -0.34);
      const bar = makeBarbell3D();
      g.add(bar);
      propBar = bar;
      S.animList.push(t => {
        if (glb.obj) {
          if (glb.wL && glb.wR && glb.neck) {
            glb.obj.updateMatrixWorld(true);
            glb.wL.getWorldPosition(_npcV1);
            glb.wR.getWorldPosition(_npcV2);
            _npcV1.add(_npcV2).multiplyScalar(0.5);
            g.worldToLocal(_npcV1);
            glb.neck.getWorldPosition(_npcV2);
            g.worldToLocal(_npcV2);
            if (Math.abs(_npcV1.z - _npcV2.z) < 0.3 && _npcV1.y > _npcV2.y - 0.25) {
              bar.position.set(0, _npcV1.y + 0.03 * glb.k, _npcV1.z);
            } else {
              bar.position.set(0, _npcV2.y + 0.02 * glb.k, _npcV2.z - 0.09 * glb.k);
            }
          } else if (glb.neck) {
            glb.obj.updateMatrixWorld(true);
            glb.neck.getWorldPosition(_npcV2);
            g.worldToLocal(_npcV2);
            bar.position.set(0, _npcV2.y + 0.02 * glb.k, _npcV2.z - 0.09 * glb.k);
          }
          return;
        }
        const sq = Math.pow(0.5 - 0.5 * Math.cos(t * 2.8 + ph), 1.4);
        npcHero.position.y = 0.12 - sq * 0.28;
        u.body.scale.set(1 + sq * 0.06, 1 - sq * 0.16, 1 + sq * 0.06);
        bar.position.set(0, 1.48 - sq * 0.44, -0.12);
        aL.shPivot.rotation.set(-0.6, 0, -1.45);
        aR.shPivot.rotation.set(-0.6, 0, 1.45);
        aL.forePivot.rotation.set(-1.1, 0, 0);
        aR.forePivot.rotation.set(-1.1, 0, 0);
      });
    } else if (slot === 3) {
      // 4) Corde à sauter (GLB : Cheer)
      quote = `${athlete.name} · Corde à sauter : « Rythme cardio à fond, zéro pause ! »`;
      const ropePivot = new T.Group();
      ropePivot.position.set(0, 0.96, 0.06);
      const rope = new T.Mesh(new T.TorusGeometry(0.95, 0.032, 6, 26, Math.PI), mStd("#ed492c", { r: 0.82 }));
      rope.scale.set(0.52, 1.08, 1);
      ropePivot.add(rope);
      g.add(ropePivot);
      propRope = ropePivot;
      S.animList.push(t => {
        if (glb.obj) return;
        const ang = t * 6.2 + ph;
        const hop = Math.max(0, -Math.sin(ang)) * 0.3;
        npcHero.position.y = 0.12 + hop;
        ropePivot.position.y = 0.96 + hop;
        ropePivot.rotation.x = ang;
        aL.shPivot.rotation.set(-0.35, 0, -0.55);
        aR.shPivot.rotation.set(-0.35, 0, 0.55);
        aL.forePivot.rotation.set(-0.9 + Math.sin(ang) * 0.18, 0, 0);
        aR.forePivot.rotation.set(-0.9 + Math.sin(ang) * 0.18, 0, 0);
      });
    } else {
      // 5) Développé militaire (GLB : Curl)
      quote = `${athlete.name} · Développé militaire : « Bras verrouillés en haut à chaque rep ! »`;
      const bar = makeBarbell3D();
      g.add(bar);
      propBar = bar;
      S.animList.push(t => {
        if (glb.obj) {
          if (glb.wL && glb.wR) {
            glb.obj.updateMatrixWorld(true);
            glb.wL.getWorldPosition(_npcV1);
            glb.wR.getWorldPosition(_npcV2);
            _npcV1.add(_npcV2).multiplyScalar(0.5);
            g.worldToLocal(_npcV1);
            bar.position.copy(_npcV1);
            bar.rotation.y = glb.obj.rotation.y;
          } else {
            const s = 0.5 - 0.5 * Math.cos(t * 3.8 + ph);
            bar.position.set(0, 0.92 + s * 0.42, 0.24);
            bar.rotation.y = glb.obj.rotation.y;
          }
          return;
        }
        const s = 0.5 - 0.5 * Math.cos(t * 3.1 + ph);
        const lift = s * s * (3 - 2 * s);
        bar.position.set(0, 1.42 + lift * 0.62, 0.16);
        aL.shPivot.rotation.set(-0.3, 0, -1.65 - lift * 0.9);
        aR.shPivot.rotation.set(-0.3, 0, 1.65 + lift * 0.9);
        aL.forePivot.rotation.set(0, 0, 0.85 - lift * 0.72);
        aR.forePivot.rotation.set(0, 0, -0.85 + lift * 0.72);
      });
    }

    const sfx = slot === 1 ? "punch" : slot === 3 ? "whip" : "clang";
    g.traverse(o => { if (o.isMesh) { o.userData.npc = quote; o.userData.sfx = sfx; } });

    // Zone Industrielle avec ?decor=glb : remplace le personnage pâte par un PNJ GLB animé (l'ancien reste si chargement/échec)
    if (isGlbPlaine) {
      const wgRef = S.worldGroup;
      const altIdx = [0, 1, 2, 2, 0][slot] ?? (stepIdx % 3);
      const glbUrl = pnjGlbUrl(athlete.eq.hero, altIdx);
      const glbAnim = ["Bench_Press", "Bag_Punch", "Squat", "Cheer", "Curl"][slot] || "Idle";
      W.HMGAssets.instance(glbUrl).then(o => {
        if (S.worldGroup !== wgRef || !g.parent) return;
        const box = W.HMGAssets.boite(o);
        const taille = box.getSize(new T.Vector3());
        const k = taille.y > 0 ? 2.0 / taille.y : 1;
        const ySol = 0.12 - box.min.y * k;
        o.scale.setScalar(k);
        o.traverse(m => {
          if (!m.isMesh) return;
          m.frustumCulled = false;
          m.userData.npc = quote;
          m.userData.sfx = sfx;
        });

        glb.k = k;
        glb.wL = o.getObjectByName("WristL") || o.getObjectByName("Wrist.L");
        glb.wR = o.getObjectByName("WristR") || o.getObjectByName("Wrist.R");
        glb.neck = o.getObjectByName("Neck") || o.getObjectByName("Chest");

        if (slot === 0) {
          o.position.set(0, ySol, 0);
          o.rotation.set(0, 0, 0);
          const benchTopY = ySol + 0.46 * k;
          glb.benchTopY = benchTopY;
          if (benchPad) {
            benchPad.position.set(0, benchTopY - 0.06, 0.04);
            benchPad.scale.set(1, 1, Math.max(1, k * 0.96));
          }
          if (benchLegs) {
            const legH = Math.max(0.15, benchTopY - 0.12 - 0.12);
            benchLegs.forEach(lg => { lg.scale.y = legH / 0.4; lg.position.y = 0.12 + legH / 2; });
          }
          if (benchUprights) {
            const upH = Math.max(1.15, benchTopY + 0.62 - 0.12);
            benchUprights.forEach(up => { up.scale.y = upH / 1.25; up.position.y = 0.12 + upH / 2; });
          }
          if (propBar) propBar.scale.setScalar(0.92);
        } else if (slot === 1) {
          o.position.set(-bagDir * 0.54, ySol, 0);
          o.rotation.set(0, bagDir * (Math.PI / 2), 0);
          if (propBag) propBag.position.set(bagDir * 0.34, 2.66, 0);
        } else if (slot === 2) {
          o.position.set(0, ySol, 0.1);
          o.rotation.set(0, 0, 0);
          if (propBar) propBar.scale.setScalar(0.96);
        } else if (slot === 3) {
          o.position.set(0, ySol, 0);
          o.rotation.set(0, side < 0 ? 0.35 : -0.35, 0);
          if (propRope) propRope.visible = false;
        } else {
          o.position.set(0, ySol, 0);
          o.rotation.set(0, side < 0 ? 0.3 : -0.3, 0);
          if (propBar) propBar.scale.setScalar(0.84);
        }

        g.remove(npcHero);
        W.HMGHero3D.disposeHero(npcHero);
        g.add(o);
        glb.obj = o;
        const act = W.HMGAssets.play(o, glbAnim, { fade: 0.05 });
        if (act && act.getClip()) act.time = ph % (act.getClip().duration || 1);
        glb.act = act;
      }).catch(() => { /* secours silencieux : l'ancien personnage pâte reste affiché */ });
    }

    return makeShadow(g, true, true);
  }

  /* ---------- coffre 3D en bois mat (ou carton de livraison au départ, zéro faisceau ni gemme lumineuse) ---------- */
  function buildChest3D(kind, isBig, opened) {
    const g = new T.Group();
    const sc = isBig ? 1.28 : 1.05;
    g.scale.set(sc, sc, sc);
    const isParcel = kind === "w";
    const woodHex = isParcel ? "#c49a6c" : isBig ? "#6e462a" : "#8f5b34";
    const bandHex = isParcel ? "#d9c39e" : isBig ? "#dfb44e" : "#4a515c";

    placeMesh(g, new T.Mesh(new T.CylinderGeometry(1.06, 1.18, 0.14, 16), mStd("#666c75", { r: 0.88 })), 0, 0.07, 0);
    const woodMat = isParcel
      ? mStd(woodHex, { r: 0.92 })
      : new T.MeshStandardMaterial({ color: new T.Color(woodHex).convertSRGBToLinear(), map: getWoodTex(), roughness: 0.86, metalness: 0 });
    const bandMat = mStd(bandHex, { r: isBig ? 0.62 : 0.8, m: isBig ? 0.16 : 0.08 });

    const chestBody = new T.Group();
    chestBody.position.y = 0.14;
    placeMesh(chestBody, new T.Mesh(new T.BoxGeometry(1.32, 0.7, 0.92), woodMat), 0, 0.36, 0);
    placeMesh(chestBody, new T.Mesh(new T.BoxGeometry(1.38, 0.08, 0.96), bandMat), 0, 0.68, 0);
    placeMesh(chestBody, new T.Mesh(new T.BoxGeometry(1.36, 0.09, 0.95), bandMat), 0, 0.06, 0);
    [-0.4, 0.4].forEach(sx => placeMesh(chestBody, new T.Mesh(new T.BoxGeometry(0.11, 0.68, 0.98), bandMat), sx, 0.36, 0));
    placeMesh(chestBody, new T.Mesh(new T.BoxGeometry(0.26, 0.26, 0.09), mStd(isParcel ? "#ed492c" : bandHex, { r: 0.78 })), 0, 0.56, 0.47);

    const lidPivot = new T.Group();
    lidPivot.position.set(0, 0.72, -0.46);
    if (isParcel) {
      placeMesh(lidPivot, new T.Mesh(new T.BoxGeometry(1.36, 0.12, 0.96), woodMat), 0, 0.06, 0.46);
      placeMesh(lidPivot, new T.Mesh(new T.BoxGeometry(0.22, 0.14, 0.98), bandMat), 0, 0.06, 0.46);
    } else {
      const lidMesh = new T.Mesh(new T.CylinderGeometry(0.46, 0.46, 1.32, 16, 1, false, 0, Math.PI), woodMat);
      lidMesh.rotation.z = Math.PI / 2; lidMesh.position.set(0, 0, 0.46);
      lidPivot.add(lidMesh);
      [-0.66, 0.66].forEach(lx => {
        const cap = new T.Mesh(new T.CircleGeometry(0.46, 14, 0, Math.PI), woodMat);
        cap.rotation.y = lx < 0 ? -Math.PI / 2 : Math.PI / 2; cap.position.set(lx, 0, 0.46);
        lidPivot.add(cap);
      });
      [-0.4, 0.4].forEach(bx => {
        const band = new T.Mesh(new T.TorusGeometry(0.475, 0.04, 7, 16, Math.PI), bandMat);
        band.rotation.y = Math.PI / 2; band.position.set(bx, 0, 0.46);
        lidPivot.add(band);
      });
    }
    lidPivot.rotation.x = opened ? -1.05 : 0;
    chestBody.add(lidPivot);
    g.add(chestBody);

    makeShadow(g, true, true);
    return { group: g, chestBody, lid: lidPivot };
  }

  /* ---------- plateau terrain + route sculptée + mondes ---------- */
  function buildWorld(pos) {
    if (!S.scene) return;
    if (S.worldGroup) {
      S.scene.remove(S.worldGroup);
      S.worldGroup.traverse(o => {
        if (o.geometry && !o.geometry.userData?.shared) o.geometry.dispose();
        if (o.material) {
          const ms = Array.isArray(o.material) ? o.material : [o.material];
          ms.forEach(m => { if (m && !m.userData?.shared) m.dispose(); });
        }
      });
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
      c1.set(bA.ground).convertSRGBToLinear().lerp(c3.set(bB.ground).convertSRGBToLinear(), Math.min(1, frac));
      c2.set(bA.hi).convertSRGBToLinear().lerp(c3.set(bB.hi).convertSRGBToLinear(), Math.min(1, frac));
      const rx = Math.abs(vx - pathX(step));
      const hNorm = Math.max(0, Math.min(1, (vy + 1.4) / 5.5));
      c1.lerp(c2, hNorm * 0.72);
      if (rx < 2.6) c1.lerp(c3.set(bA.path).convertSRGBToLinear(), 0.72 * (1 - rx / 2.6));
      if (wi > wc && !adm) c1.multiplyScalar(0.84);
      colA[k * 3] = c1.r; colA[k * 3 + 1] = c1.g; colA[k * 3 + 2] = c1.b;
    }
    geo.setAttribute("color", new T.BufferAttribute(colA, 3));
    geo.computeVertexNormals();
    const tt = getTerrainTex();
    const terr = new T.Mesh(geo, new T.MeshStandardMaterial({
      vertexColors: true,
      map: tt,
      roughness: 0.92,
      metalness: 0,
      flatShading: true,
    }));
    terr.receiveShadow = true;
    wg.add(terr);

    // 2) Chaussée continue mate + lampadaires de rue mats (zéro halo ni rail néon)
    const pts = [];
    for (let i = i0; i <= i1; i++) pts.push(pathPoint(i).add(new T.Vector3(0, 0.04, 0)));
    S.curve = new T.CatmullRomCurve3(pts);

    const roadSegs = Math.min(420, Math.max(120, (i1 - i0) * 7));
    const rt = getRoadTex();
    rt.repeat.set(1, Math.max(24, Math.round((i1 - i0) * 1.4)));
    const roadMat = new T.MeshStandardMaterial({ color: 0xffffff, map: rt, roughness: 0.88, metalness: 0 });
    const roadMesh = new T.Mesh(buildCausewayGeometry(S.curve, roadSegs), roadMat);
    roadMesh.receiveShadow = true;
    roadMesh.castShadow = true;
    wg.add(roadMesh);

    const postMat = mStd("#4c545f", { r: 0.84 });
    const globeMat = mStd("#f5efe0", { r: 0.72 });
    const postGeo = new T.CylinderGeometry(0.055, 0.085, 2.2, 8);
    const armGeo = new T.BoxGeometry(0.36, 0.07, 0.07);
    const lampGeo = new T.SphereGeometry(0.14, 10, 8);
    const pillarGeo = new T.CylinderGeometry(0.22, 0.3, 2.2, 8);
    const subSteps = (i1 - i0) * 2;
    for (let s = 1; s < subSteps; s++) {
      const u = s / subSteps, p = S.curve.getPointAt(u), tg = S.curve.getTangentAt(u);
      const nx = -tg.z, nz = tg.x, nl = Math.hypot(nx, nz) || 1;
      const side = s % 2 === 0 ? 1 : -1;
      const lx = p.x + (nx / nl) * side * 1.65, lz = p.z + (nz / nl) * side * 1.65;

      if (s % 2 === 1) {
        placeMesh(wg, new T.Mesh(postGeo, postMat), lx, p.y + 1.1, lz);
        placeMesh(wg, new T.Mesh(armGeo, postMat), lx - (nx / nl) * side * 0.14, p.y + 2.18, lz - (nz / nl) * side * 0.14, 0, Math.atan2(tg.x, tg.z), 0);
        const hx = lx - (nx / nl) * side * 0.28, hz = lz - (nz / nl) * side * 0.28;
        placeMesh(wg, new T.Mesh(lampGeo, globeMat), hx, p.y + 2.08, hz);
      }
      if (s % 2 === 0 && p.y - terrainHeight(p.x, p.z) > 0.35) {
        placeMesh(wg, new T.Mesh(pillarGeo, postMat), p.x, p.y - 1.15, p.z);
      }
    }

    // 3) Plans d'eau mats + Panneaux de monde posés au sol + Lieux repères (Tacos, Supermarché, Salle HMG) + Monuments
    for (let w = w0; w <= w1; w++) {
      const Wd = gmWorld(w), bc = biomeColors(Wd.k);
      const zA = -w * GM_PER * STEP_Z, zB = -(w + 1) * GM_PER * STEP_Z;
      if (["plaine", "glacier", "volcan", "desert", "jungle"].includes(Wd.k)) {
        const wMat = createWaterMaterial(bc, Wd.k === "volcan");
        const wm = new T.Mesh(new T.PlaneGeometry(62, Math.abs(zA - zB) - 0.5, 18, 16), wMat);
        wm.rotation.x = -Math.PI / 2;
        wm.position.set(0, -1.38, (zA + zB) / 2);
        wg.add(wm);
        S.waterMats.push(wMat);
      }

      // Modèles GLB actifs (?decor=glb) : ils remplacent snack, supermarché et salle de la Zone Industrielle
      const glbIci = !!(W.HMGDecor && W.HMGDecor.on() && W.HMGDecor.PLACEMENTS[Wd.k] && W.HMGDecor.PLACEMENTS[Wd.k].length);

      // Départ Zone Industrielle : Snack Tacos + Supermarché pour raconter l'histoire dès le premier écran
      if (w === 0 && !glbIci) {
        const sx = pathX(0.35) - 5.4, sz = -0.35 * STEP_Z;
        const snack = buildSnackTacos3D();
        snack.position.set(sx, terrainHeight(sx, sz) - 0.05, sz);
        snack.rotation.y = 0.42;
        wg.add(snack);

        const mx = pathX(2.4) + 6.4, mz = -2.4 * STEP_Z;
        const market = buildSupermarche3D();
        market.position.set(mx, terrainHeight(mx, mz) - 0.05, mz);
        market.rotation.y = -0.38;
        wg.add(market);
      }

      // La Salle HMG au bout de chaque monde !
      const gymStep = w * GM_PER + 9.1;
      const gx = pathX(gymStep) + (w % 2 === 0 ? 5.8 : -5.8), gz = -gymStep * STEP_Z;
      if (!glbIci) {
        const gym = buildGymHall3D();
        gym.position.set(gx, terrainHeight(gx, gz) - 0.05, gz);
        gym.rotation.y = w % 2 === 0 ? -0.45 : 0.45;
        wg.add(gym);
      }

      // Panneau du monde suivant : petit, posé au sol dans le décor (ne flotte plus devant le chemin)
      if (w > w0) {
        const gp = pathPoint(w * GM_PER);
        const lock = w * GM_PER > d && !adm;
        const side = w % 2 === 1 ? -1 : 1;
        const px = gp.x + side * 3.15, pz = gp.z + STEP_Z * 0.48;
        const py = Math.max(gp.y - 0.05, terrainHeight(px, pz));
        const sign = buildWorldSign3D(w, Wd.n, lock);
        sign.position.set(px, py, pz);
        sign.rotation.y = side * -0.28;
        wg.add(sign);
      }

      (Wd.mon || []).forEach(([mk, yy, mx]) => {
        const step = w * GM_PER + yy * GM_PER;
        const sideX = pathX(step) + (mx < 0 ? -9.5 : 9.5);
        const mz = -step * STEP_Z;
        const my = terrainHeight(sideX, mz);
        const mon = buildMonument3D(mk);
        mon.position.set(sideX, my - 0.15, mz);
        mon.rotation.y = mx < 0 ? 0.35 : -0.35;
        wg.add(mon);
      });

      const rng = gmRng(gmHash("3d_props_clay_" + w));
      const count = Wd.k === "cite" ? 18 : 22;
      for (let p = 0; p < count; p++) {
        const st = w * GM_PER + rng() * GM_PER;
        const side = rng() < 0.5 ? -1 : 1;
        const distOut = 5.6 + rng() * 12.5;
        const px = pathX(st) + side * distOut;
        const pz = -st * STEP_Z;
        if (w === 0 && st < 3.6 && Math.abs(px) < 9.5) continue; // laisse respirer le Snack Tacos et le Supermarché
        if (glbIci && W.HMGDecor.occupe(Wd.k, st - w * GM_PER, side, distOut, STEP_Z)) continue; // place aux bâtiments GLB
        const py = terrainHeight(px, pz);
        if (py < -1.35) continue;
        const prop = buildProp3D(Wd.k, rng);
        prop.position.set(px, py - 0.06, pz);
        prop.rotation.y = rng() * Math.PI * 2;
        wg.add(prop);
      }
    }

    // 4) Plateformes médaillons mates des pas (séances) + Coffres bois 3D
    const nGeo = new T.CylinderGeometry(1.02, 1.18, 0.28, 16);
    const inlayGeo = new T.CylinderGeometry(0.82, 0.86, 0.06, 16);
    const rGeo = new T.TorusGeometry(0.96, 0.05, 8, 24);
    for (let i = i0; i <= i1; i++) {
      const pt = pathPoint(i);
      const ng = new T.Group();
      ng.position.copy(pt);
      const topMat = new T.MeshStandardMaterial({ color: new T.Color("#88909c").convertSRGBToLinear(), roughness: 0.86, metalness: 0 });
      const base = new T.Mesh(nGeo, topMat);
      base.position.y = 0.14;
      base.castShadow = true; base.receiveShadow = true;
      base.userData = { step: i };
      ng.add(base);
      const inlayMat = new T.MeshStandardMaterial({ color: new T.Color("#cfd5de").convertSRGBToLinear(), roughness: 0.88, metalness: 0 });
      const inlay = new T.Mesh(inlayGeo, inlayMat);
      inlay.position.y = 0.29;
      ng.add(inlay);
      const ringMat = new T.MeshStandardMaterial({ color: new T.Color("#697280").convertSRGBToLinear(), roughness: 0.84, metalness: 0 });
      const ring = new T.Mesh(rGeo, ringMat);
      ring.rotation.x = Math.PI / 2; ring.position.y = 0.31;
      ng.add(ring);
      wg.add(ng);

      let sBadge = null;
      if (S.ui && i > 0) {
        sBadge = document.createElement("div");
        sBadge.className = "gm-3d-step";
        sBadge.textContent = String(i);
        S.ui.appendChild(sBadge);
        S.labels.push({ pos: new T.Vector3(pt.x, pt.y + 0.44, pt.z), el: sBadge, kind: "step", stepN: i });
      }
      S.nodes.set(i, { group: ng, base, topMat, inlayMat, ring, ringMat, pos: pt, sBadge });

      const k = typeof gmKind === "function" ? gmKind(i) : null;
      if (k) {
        const side = pt.x > 0 ? -1 : pt.x < 0 ? 1 : (i === 0 ? 1 : -1);
        const cx = pt.x + side * (k === "g" ? 3.1 : 2.65);
        const cz = pt.z;
        const cy = Math.max(pt.y - 0.05, terrainHeight(cx, cz));
        const ch = buildChest3D(k, k === "g", false);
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
          S.labels.push({ pos: new T.Vector3(cx, cy + (k === "g" ? 2.2 : 1.75), cz), el: badge, kind: "chest", chestN: i });
        }
        S.chests.set(i, Object.assign(ch, { pos: new T.Vector3(cx, cy, cz), kind: k, big: k === "g", badge }));
      } else if ([1, 2, 4, 7, 9].includes(i % 10)) {
        const side = i % 2 === 1 ? -1 : 1;
        const nx = pt.x + side * 3.05;
        const nz = pt.z;
        const ny = Math.max(pt.y - 0.08, terrainHeight(nx, nz));
        const npc = buildWorkoutNpc3D(i, side);
        if (npc) {
          npc.position.set(nx, ny, nz);
          wg.add(npc);
          S.npcs.push(npc);
        }
      }
    }

    // 5) Flocons / feuilles mats discrets (hiver et automne uniquement, zéro additive glow)
    const ss = typeof gmSeason === "function" ? gmSeason() : "hiver";
    S.partPoints = null;
    if (ss === "hiver" || ss === "automne") {
      const pCount = 120;
      const pArr = new Float32Array(pCount * 3);
      const pr = gmRng(gmHash("3d_part_" + wc));
      for (let i = 0; i < pCount; i++) {
        pArr[i * 3] = (pr() - 0.5) * 34;
        pArr[i * 3 + 1] = 0.8 + pr() * 13;
        pArr[i * 3 + 2] = zEnd + pr() * lenZ;
      }
      const pGeo = new T.BufferGeometry();
      pGeo.setAttribute("position", new T.BufferAttribute(pArr, 3));
      S.partPoints = new T.Points(pGeo, new T.PointsMaterial({
        color: new T.Color(ss === "hiver" ? "#ffffff" : "#d47c3b").convertSRGBToLinear(),
        size: ss === "hiver" ? 0.16 : 0.2,
        transparent: true,
        opacity: 0.72,
      }));
      wg.add(S.partPoints);
    }

    // 6) Ciel doux de jour + brume lointaine cohérente
    const bcCur = biomeColors(gmWorld(wc).k);
    S.scene.background = new T.Color(bcCur.skyHor).convertSRGBToLinear();
    S.scene.fog = new T.FogExp2(new T.Color(bcCur.fog).convertSRGBToLinear().getHex(), 0.0085);
    if (S.skyMat) {
      S.skyMat.uniforms.uTop.value.set(bcCur.skyTop).convertSRGBToLinear();
      S.skyMat.uniforms.uHor.value.set(bcCur.skyHor).convertSRGBToLinear();
    }

    // 7) Décor en modèles GLB (js/assets3d.js) : seulement avec le drapeau ?decor=glb, sinon rien ne change
    if (W.HMGDecor && W.HMGDecor.on()) {
      W.HMGDecor.build({ group: wg, range: S.range, GM_PER, pathPoint, terrainHeight,
        worldKey: w => gmWorld(w).k, current: () => S.worldGroup === wg });
    }

    mark(pos);
    place(pos, 0);
  }

  /* ---------- mise à jour progression, coffres et ruban parcouru mat ---------- */
  function mark(pos) {
    if (!S.worldGroup) return;
    const d = Math.floor(pos);
    S.pulseRings = [];
    S.nodes.forEach((n, i) => {
      const done = i <= d, next = i === d + 1;
      n.topMat.color.set(done ? "#b53720" : next ? "#4b8cb5" : "#88837c").convertSRGBToLinear();
      if (n.inlayMat) {
        n.inlayMat.color.set(done ? "#ed492c" : next ? "#7bbbe0" : "#d4cfc6").convertSRGBToLinear();
      }
      n.ringMat.color.set(done ? "#ed492c" : next ? "#5ea8d6" : "#6e6963").convertSRGBToLinear();
      if (next) S.pulseRings.push(n.ring);
      if (n.sBadge) { n.sBadge.classList.toggle("done", done); n.sBadge.classList.toggle("next", next); }
    });
    S.chests.forEach((ch, n) => {
      const op = Array.isArray(gmS.open) && gmS.open.includes(n);
      const rd = !op && n <= d;
      ch.ready = rd; ch.opened = op;
      ch.lid.rotation.x = op ? -1.05 : 0;
      if (ch.badge) ch.badge.hidden = !rd;
    });
    const clamped = Math.max(S.range.i0, Math.min(S.range.i1, pos));
    if (Math.abs(clamped - S.doneBuiltTo) > 0.02 || !S.doneMesh) {
      S.doneBuiltTo = clamped;
      if (S.doneMesh) { S.worldGroup.remove(S.doneMesh); S.doneMesh.geometry.dispose(); S.doneMesh = null; }
      const dPts = [];
      const whole = Math.floor(clamped);
      for (let i = S.range.i0; i <= whole; i++) dPts.push(pathPoint(i).add(new T.Vector3(0, 0.11, 0)));
      const frac = clamped - whole;
      if (frac > 0.01 && whole < S.range.i1) dPts.push(pathPoint(clamped).add(new T.Vector3(0, 0.11, 0)));
      if (dPts.length >= 2) {
        const dc = new T.CatmullRomCurve3(dPts);
        S.doneMesh = new T.Mesh(new T.TubeGeometry(dc, Math.max(16, dPts.length * 6), 0.15, 6, false), mStd("#ed492c", { r: 0.82 }));
        S.worldGroup.add(S.doneMesh);
      }
    }
  }

  /* ---------- héros 3D « jouet en pâte » sur socle mat ---------- */
  function heroMorphParams() {
    const leg = typeof GM_LG !== "undefined" && gmS && gmS.eq ? GM_LG[gmS.eq.hero] : null;
    const lv = typeof heroLvAff === "function" ? heroLvAff() : (typeof gmHeroLv === "function" ? gmHeroLv() : 0);
    const st = (W.HMGHero3D && W.HMGHero3D.STAGES[lv]) || { fat: 1, mus: 0 };
    const rawFat = typeof heroFatLv === "function" ? heroFatLv() : (st.fat * 3);
    const fat = leg ? 0 : Math.max(0, Math.min(1, rawFat / 3));
    const mus = leg ? (lv >= 5 ? 1 : lv >= 4 ? 0.78 : 0.5) : Math.max(0, Math.min(1, st.mus));
    return { lv, fat, mus };
  }
  function ensureHero() {
    if (S.heroGroup) return;
    const g = new T.Group();
    const ped = placeMesh(g, new T.Mesh(new T.CylinderGeometry(0.76, 0.88, 0.16, 20), mStd("#332d28", { r: 0.86, m: 0 })), 0, 0.08, 0);
    ped.receiveShadow = true; ped.castShadow = true;
    S.heroRing = placeMesh(g, new T.Mesh(new T.TorusGeometry(0.8, 0.045, 8, 28), mStd("#ed492c", { r: 0.78, m: 0 })), 0, 0.165, 0, Math.PI / 2, 0, 0);
    S.heroGroup = g;
    S.scene.add(g);
  }
  function paintHero(cls) {
    if (!S.scene || !W.HMGHero3D) return;
    ensureHero();
    const mood = cls || (typeof gmMood === "function" ? gmMood() : "idle");
    const etat = W.HMG_HEROS_ETAT || "";
    const mp = heroMorphParams();
    const hasSnack = mp.fat >= 0.65 ? (mp.fat < 0.85 ? "b" : "t") : "";
    const structKey = JSON.stringify(gmS.eq) + "|" + etat + "|" + hasSnack;
    S.heroMood = mood;
    if (paintHeroGLB(mp)) return;

    if (S.heroModel && S.heroStructKey === structKey) {
      W.HMGHero3D.setTargetMorph(S.heroModel, mp.fat, mp.mus);
      W.HMGHero3D.setMood(S.heroModel, mood, etat);
      return;
    }

    const prevFat = S.heroModel && S.heroModel.userData ? S.heroModel.userData.fat : mp.fat;
    const prevMus = S.heroModel && S.heroModel.userData ? S.heroModel.userData.mus : mp.mus;
    if (S.heroModel) {
      S.heroGroup.remove(S.heroModel);
      W.HMGHero3D.disposeHero(S.heroModel);
      S.heroModel = null;
    }
    S.heroStructKey = structKey;
    const m = W.HMGHero3D.buildHero({
      hero: gmS.eq.hero || "homme",
      tone: gmS.eq.tone || "clair",
      stage: mp.lv,
      fat: prevFat,
      mus: prevMus,
      eq: gmS.eq,
      mood,
      etat,
    });
    W.HMGHero3D.setTargetMorph(m, mp.fat, mp.mus);
    m.scale.set(1.22, 1.22, 1.22);
    m.position.set(0, 0.16, 0);
    m.traverse(o => { if (o.isMesh) o.userData.isHero = true; });
    S.heroModel = m;
    S.heroGroup.add(m);
  }
  /* héros en modèle GLB (js/assets3d.js, drapeau ?decor=glb) : l'ancien héros reste affiché
     pendant le chargement et revient si le fichier échoue ; robot = ancien modèle */
  function paintHeroGLB(mp) {
    const H = W.HMGHeroGLB;
    if (!H || !H.on() || S.heroGlbEchec) return false;
    const url = H.url(gmS.eq.hero, mp.lv);
    if (!url) return false;
    S.heroGlbLv = mp.lv;
    const cur = S.heroModel && S.heroModel.userData && S.heroModel.userData.glb;
    if (cur === url) return true;
    if (S.heroGlbAttente === url) return !!cur;
    S.heroGlbAttente = url;
    H.load(url, mp.lv).then(m => {
      if (S.heroGlbAttente !== url || !S.heroGroup) return;
      S.heroGlbAttente = null;
      if (S.heroModel) {
        S.heroGroup.remove(S.heroModel);
        if (!(S.heroModel.userData && S.heroModel.userData.glb) && W.HMGHero3D) W.HMGHero3D.disposeHero(S.heroModel);
      }
      m.position.set(0, 0.16, 0);
      m.rotation.y = S.heroModel ? S.heroModel.rotation.y : 0.14;
      S.heroModel = m;
      S.heroStructKey = null;
      S.heroGroup.add(m);
    }).catch(() => { S.heroGlbAttente = null; S.heroGlbEchec = true; S.heroStructKey = null; paintHero(); });
    return !!cur;
  }
  function setHeroMood(cls) {
    if (!S.heroModel) { paintHero(cls); return; }
    S.heroMood = cls || (typeof gmMood === "function" ? gmMood() : "idle");
    if (S.heroModel.userData && S.heroModel.userData.glb) { if (/happy|win|joie|open/.test(S.heroMood) && W.HMGHeroGLB) W.HMGHeroGLB.wave(S.heroModel); return; }
    if (W.HMGHero3D) W.HMGHero3D.setMood(S.heroModel, S.heroMood, W.HMG_HEROS_ETAT || "");
  }
  function jumpHero() { S.heroJumpT = performance.now(); }

  /* ---------- fantômes du classement & rivaux de groupe en 3D (pâte ou GLB en Zone Industrielle, sans lueur) ---------- */
  function cloneGhostGlbMat(mat) {
    const cm = mat.clone();
    cm.userData = { shared: false };
    cm.map = null;
    cm.vertexColors = false;
    cm.color = new T.Color("#8da3ba").convertSRGBToLinear();
    cm.roughness = 0.88;
    cm.metalness = 0;
    cm.transparent = true;
    cm.opacity = 0.45;
    cm.depthWrite = false;
    if (cm.emissive) cm.emissive.setHex(0x000000);
    if ("emissiveIntensity" in cm) cm.emissiveIntensity = 0;
    cm.needsUpdate = true;
    return cm;
  }

  function setGhosts(rows) {
    if (!S.scene) return;
    S.ghostGen = (S.ghostGen || 0) + 1;
    const gen = S.ghostGen;
    if (!S.ghostGroup) { S.ghostGroup = new T.Group(); S.scene.add(S.ghostGroup); }
    while (S.ghostGroup.children.length) {
      const c = S.ghostGroup.children.pop();
      if (W.HMGHero3D) W.HMGHero3D.disposeHero(c);
    }
    S.ghostMeshes = [];
    if (!W.HMGHero3D) return;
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
    const glbOn = !!(W.HMGDecor && W.HMGDecor.on() && W.HMGAssets);
    for (const r of base) {
      if (r.me) continue;
      const ami = amisMap && amisMap.get(r.no);
      const d = ami && ami.total_sessions != null ? ami.total_sessions : Math.round((r.points || 0) / 10);
      if (d < S.range.i0 || d > S.range.i1 || (!ami && k >= 22)) continue;
      const j = per[d] = (per[d] || 0) + 1;
      if (j > (ami ? 3 : 2)) continue;
      k++;
      const pt = pathPoint(d), side = j === 1 ? -1.48 : j === 2 ? 1.48 : -2.25;
      const r2 = gmRng(gmHash(String(r.no)))();
      const eq = {
        hero: GM_HEROES[(r2 * 3) | 0].k,
        tone: ["clair", "hale", "brun", "fonce"][((r2 * 97) % 1 * 4) | 0],
        skin: d >= 3 ? ["blanc", "volt", "braise", "ocean"][(r2 * 4) | 0] : null,
        legs: d >= 6 ? (r2 > 0.7 ? "jogging" : "short_noir") : null,
        feet: d >= 13 ? "baskets" : null,
        hand: "haltere",
      };
      const ml = gmMusLv(d);
      const gh = W.HMGHero3D.buildHero({
        hero: eq.hero,
        tone: eq.tone,
        stage: ml,
        eq,
        mood: "idle",
        ghost: !ami,
      });
      const sc = ami ? 0.92 : 0.82;
      gh.scale.set(sc, sc, sc);
      const gy = Math.max(pt.y, terrainHeight(pt.x + side, pt.z - 0.6));
      gh.position.set(pt.x + side, gy + 0.06, pt.z - 0.6);
      gh.rotation.y = side < 0 ? 0.35 : -0.35;
      const nom = (ami && ami.pseudo) || r.pseudo || (typeof nameOf === "function" ? nameOf(r.no) : "Machine " + r.no);
      const diff = d - myD;
      const label = ami
        ? `${nom} (${ami.group}) · ${d} séance${d > 1 ? "s" : ""} · ${diff > 0 ? diff + " d'avance sur toi !" : diff < 0 ? "Tu as " + (-diff) + " d'avance !" : "À égalité !"}`
        : `${nom} · ${d} séance${d > 1 ? "s" : ""} · ${GM_MUS[ml].n}`;
      gh.traverse(o => { if (o.isMesh) { o.userData.ghost = label; o.userData.friend = !!ami; } });
      S.ghostGroup.add(gh);
      if (ami) {
        const ring = new T.Mesh(new T.TorusGeometry(0.56, 0.045, 8, 22), mStd("#dfb44e", { r: 0.72, m: 0.1 }));
        ring.rotation.x = Math.PI / 2;
        ring.position.set(pt.x + side, gy + 0.09, pt.z - 0.6);
        ring.userData = { ghost: label, friend: true };
        S.ghostGroup.add(ring);
      }
      const entry = { mesh: gh, label, baseY: gy + 0.06, ph: r2 * 6.28 };
      S.ghostMeshes.push(entry);

      if (glbOn && typeof gmWorld === "function" && gmWorld(worldAt(d)).k === "plaine") {
        const ghUrl = pnjGlbUrl(eq.hero, k);
        const hTarget = ami ? 1.95 : 1.75;
        W.HMGAssets.instance(ghUrl).then(o => {
          if (S.ghostGen !== gen || !S.ghostGroup || gh.parent !== S.ghostGroup) return;
          const box = W.HMGAssets.boite(o);
          const th = box.getSize(new T.Vector3()).y || 1;
          const scGlb = hTarget / th;
          o.scale.setScalar(scGlb);
          o.position.y = -box.min.y * scGlb;
          o.traverse(m => {
            if (!m.isMesh) return;
            m.frustumCulled = false;
            m.userData.ghost = label;
            m.userData.friend = !!ami;
            if (!ami && m.material) {
              m.material = Array.isArray(m.material) ? m.material.map(cloneGhostGlbMat) : cloneGhostGlbMat(m.material);
              m.castShadow = false;
              m.receiveShadow = false;
            }
          });
          const wrap = new T.Group();
          wrap.add(o);
          wrap.position.copy(gh.position);
          wrap.rotation.copy(gh.rotation);
          S.ghostGroup.remove(gh);
          if (W.HMGHero3D) W.HMGHero3D.disposeHero(gh);
          S.ghostGroup.add(wrap);
          entry.mesh = wrap;
          const act = W.HMGAssets.play(o, "Idle", { fade: 0.1 });
          if (act && act.getClip()) act.time = entry.ph % (act.getClip().duration || 1);
        }).catch(() => { /* secours silencieux : l'ancien fantôme pâte reste affiché */ });
      }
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
    const dt = S.lastTime ? Math.min(0.1, Math.max(0.001, t - S.lastTime)) : 0.016;
    S.lastTime = t;
    if (W.HMGAssets) W.HMGAssets.tick(dt);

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
    const visW = worldAt(Math.max(0, S.camPos));
    if (visW !== S.lastSkyW && typeof gmWorld === "function") {
      S.lastSkyW = visW;
      const bc = biomeColors(gmWorld(visW).k);
      if (S.skyMat) {
        S.skyMat.uniforms.uTop.value.set(bc.skyTop).convertSRGBToLinear();
        S.skyMat.uniforms.uHor.value.set(bc.skyHor).convertSRGBToLinear();
      }
      if (S.scene.fog) S.scene.fog.color.set(bc.fog).convertSRGBToLinear();
      if (S.scene.background) S.scene.background.set(bc.skyHor).convertSRGBToLinear();
    }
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
        const jdt = (performance.now() - S.heroJumpT) / 520;
        if (jdt >= 1) S.heroJumpT = 0; else jy = Math.sin(jdt * Math.PI) * 1.1;
      }
      S.heroGroup.position.set(basePt.x, basePt.y + 0.36 + jy, basePt.z);
      if (S.heroModel && W.HMGHero3D) {
        const walking = S.heroMood && S.heroMood.includes("walk");
        const targetRotY = walking ? Math.PI : 0.14;
        S.heroModel.rotation.y += (targetRotY - S.heroModel.rotation.y) * Math.min(1, dt * 8);
        const isCold = typeof gmSeason === "function" && gmSeason() === "hiver" && !gmS.eq.skin && !(typeof GM_LG !== "undefined" && GM_LG[gmS.eq.hero]);
        if (S.heroModel.userData && S.heroModel.userData.glb) { if (W.HMGHeroGLB) W.HMGHeroGLB.update(S.heroModel, S.heroGlbLv, walking, dt); }
        else W.HMGHero3D.animateHero(S.heroModel, t, dt, { cold: isCold });
      }
    }
    for (let i = 0; i < S.pulseRings.length; i++) {
      const sc = 1 + Math.sin(t * 3.5) * 0.055;
      S.pulseRings[i].scale.set(sc, sc, 1);
    }
    S.chests.forEach(ch => {
      if (ch.ready) {
        ch.chestBody.position.y = 0.14 + Math.abs(Math.sin(t * 3.4)) * 0.2;
        ch.chestBody.rotation.z = Math.sin(t * 6.8) * 0.045;
      } else {
        ch.chestBody.position.y = 0.14;
        ch.chestBody.rotation.z = 0;
      }
    });
    S.ghostMeshes.forEach(g => { g.mesh.position.y = g.baseY + Math.sin(t * 2 + g.ph) * 0.04; });
    S.animList.forEach(fn => fn(t));
    if (S.partPoints) {
      const a = S.partPoints.geometry.attributes.position;
      for (let i = 0; i < a.count; i++) {
        let y = a.getY(i) - 0.022;
        if (y < 0.2) y = 13.5;
        a.setY(i, y);
      }
      a.needsUpdate = true;
    }

    S.renderer.render(S.scene, S.cam);

    if (S.labels.length) {
      const pv = new T.Vector3();
      for (let i = 0; i < S.labels.length; i++) {
        const lb = S.labels[i];
        let op = 1;
        if (lb.kind === "chest") {
          const ch = S.chests.get(lb.chestN);
          if (!ch || !ch.ready) { lb.el.style.display = "none"; continue; }
        } else if (lb.kind === "step") {
          // N'afficher que les ~5 prochains pas devant la caméra (estomper puis masquer au-delà)
          const rel = lb.stepN - S.camPos;
          if (rel < -0.6 || rel > 5.4) { lb.el.style.display = "none"; continue; }
          if (rel > 3.2) op = Math.max(0, 1 - (rel - 3.2) / 2.2);
          else if (rel < 0) op = Math.max(0, 1 + rel / 0.6);
        }
        pv.copy(lb.pos).project(S.cam);
        if (pv.z > 1 || pv.z < -1 || Math.abs(pv.x) > 1.15 || Math.abs(pv.y) > 1.15) {
          lb.el.style.display = "none"; continue;
        }
        lb.el.style.display = "";
        lb.el.style.opacity = op.toFixed(2);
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
    if (S.heroModel) targets.push(S.heroModel);
    S.chests.forEach(ch => targets.push(ch.group));
    for (let i = 0; i < S.npcs.length; i++) targets.push(S.npcs[i]);
    if (S.ghostGroup) targets.push(S.ghostGroup);
    S.nodes.forEach(n => targets.push(n.base));

    const hits = S.ray.intersectObjects(targets, true);
    if (!hits.length) return;
    const obj = hits[0].object;

    if (obj.userData && obj.userData.isHero) {
      jumpHero();
      if (typeof SND !== "undefined") { SND.want = true; SND.unlock(); }
      const eating = typeof heroFatLv === "function" && heroFatLv() >= 2.05;
      if (typeof gmSnd === "function") gmSnd(eating ? "chomp" : "pop");
      if (typeof gmSay === "function" && typeof gDays === "function") {
        const left = gmNextChest(gDays()) - gDays();
        gmSay(pickR(eating
          ? [`Mmmh… juste une dernière bouchée de tacos, <b>${esc(myName())}</b> !`, `Promis, à la 9e séance je lâche aussi le burger !`, `Encore <b>${left}</b> séance${left > 1 ? "s" : ""} avant le prochain coffre !`, "Emmène-moi à la salle avant que j'explose le short !"]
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
      S.renderer.toneMappingExposure = 1.06;
    } catch (e) {
      wrap.remove();
      if (sc) sc.style.display = "";
      S.ok = false;
      return false;
    }

    S.wrap = wrap; S.canvas = cv; S.ui = ui; S.recenterBtn = rec;
    S.scene = new T.Scene();
    S.cam = new T.PerspectiveCamera(44, 1, 0.4, 165);
    S.hemi = new T.HemisphereLight(0xf3f7fc, 0xcabfa8, 0.96);
    S.scene.add(S.hemi);
    S.sun = new T.DirectionalLight(0xfff4e0, 1.32);
    S.sun.castShadow = true;
    S.sun.shadow.mapSize.set(1024, 1024);
    S.sun.shadow.camera.near = 2; S.sun.shadow.camera.far = 65;
    const sd = 18;
    S.sun.shadow.camera.left = -sd; S.sun.shadow.camera.right = sd;
    S.sun.shadow.camera.top = sd; S.sun.shadow.camera.bottom = -sd;
    S.sun.shadow.bias = -0.0005;
    S.scene.add(S.sun);
    S.scene.add(S.sun.target);

    S.rimLight = new T.DirectionalLight(0xdce8f5, 0.25);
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
