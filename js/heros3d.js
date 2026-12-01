"use strict";
if (window.HMG_PRIVE) throw new Error("HMG : accès privé");
/* =====================================================================================
   HÉROS 3D HMG — style « jouet en pâte » (mat, formes rondes, lumière douce, zéro lueur).
   Évolution directe du prototype outils/heros3d-proto/heros3d.js.
   API :
     HMGHero3D.buildHero({ hero, tone, stage, fat, mus, eq, mood, etat, ghost })
     HMGHero3D.setTargetMorph(g, fat, mus)
     HMGHero3D.setMood(g, mood, etat)
     HMGHero3D.animateHero(g, t, dt, opts)
     HMGHero3D.disposeHero(g)
     HMGHero3D.STAGES
   ===================================================================================== */
(function (W) {
  const T = W.THREE;
  if (!T) return;

  const TONES = {
    human: { clair: "#f2c9a5", hale: "#dca67c", brun: "#b07a52", fonce: "#7a4b2f", bronze: "#cc8c5c" },
    robot: { clair: "#ebe8e1", hale: "#a3aebf", brun: "#cf8c64", fonce: "#444c5e", bronze: "#a3aebf" },
  };
  const ROBOT_JOINT = { clair: "#525864", hale: "#384050", brun: "#4f3629", fonce: "#232833", bronze: "#384050" };
  const HAIR = { clair: "#5a3a22", hale: "#3b2516", brun: "#22150d", fonce: "#141010", bronze: "#2d1c12", blond: "#d8b45c" };

  // gras (0..1) et muscle (0..1) par palier GM_MUS (0 Tacos XL -> 5 Colosse)
  const STAGES = [
    { fat: 1.0,  mus: 0.0 },
    { fat: 0.7,  mus: 0.06 },
    { fat: 0.4,  mus: 0.16 },
    { fat: 0.04, mus: 0.42 },
    { fat: 0.0,  mus: 0.72 },
    { fat: 0.0,  mus: 1.0 },
  ];

  // Couleurs mates des tenues (alignées sur GM_ITEMS)
  const TEE_COL = {
    blanc: { c: "#f2efe9", acc: "#c8ff1a" },
    volt: { c: "#bfe629", acc: "#1c240c" },
    braise: { c: "#de6d3f", acc: "#f5efe6" },
    ocean: { c: "#3f9ec2", acc: "#f2f6f8" },
    chrome: { c: "#343b48", acc: "#c8ff1a", m: 0.18, r: 0.52 },
    or: { c: "#dfb44e", acc: "#664810", m: 0.22, r: 0.48 },
    galaxie: { c: "#6c56b8", acc: "#e7e1f7" },
  };
  const BOT_COL = {
    short_noir: { c: "#2b313d", s: "#c8ff1a", long: false },
    jogging: { c: "#88919e", s: "#575f6e", long: true },
    short_volt: { c: "#bfe629", s: "#1c240c", long: false },
    legging: { c: "#9c52b8", s: "#e0b3f0", long: true },
    short_or: { c: "#dfb44e", s: "#755414", long: false },
  };
  const SHOE_COL = {
    baskets: { u: "#313845", so: "#edeae4", a: "#c8ff1a", hi: false },
    baskets_bl: { u: "#f2efe9", so: "#c9c4ba", a: "#2b313d", hi: false },
    baskets_volt: { u: "#bfe629", so: "#232a12", a: "#232a12", hi: false },
    montantes: { u: "#c93b4b", so: "#f2efe9", a: "#f2efe9", hi: true },
    baskets_or: { u: "#dfb44e", so: "#8c6618", a: "#f5efe6", hi: false },
  };
  const LEG_DEF = {
    l_masse:     { base: "homme", tone: "fonce",  hair: "chauve", beard: 1, mus: 1.0,  fat: 0, skin: "braise", legs: "short_noir" },
    l_classique: { base: "homme", tone: "bronze", hair: "court",  beard: 1, mus: 0.78, fat: 0, skin: "or",     legs: "short_or", aura: "etincelles" },
    l_coach:     { base: "homme", tone: "clair",  hair: "court",  beard: 1, mus: 0.52, fat: 0, skin: "ocean",  legs: "short_volt", hat: "bandeau" },
    l_reine:     { base: "femme", tone: "clair",  hair: "blond",  beard: 0, mus: 0.48, fat: 0, skin: "galaxie",legs: "legging", hat: "couronne", aura: "etincelles" },
  };

  /* ---------- caches géométries & matériaux partagés (60 fps iPhone) ---------- */
  const matCache = new Map();
  function mat(hex, rough, metal, op) {
    const r = rough == null ? 0.84 : rough;
    const m = metal == null ? 0 : metal;
    const o = op == null ? 1 : op;
    const k = hex + "|" + r + "|" + m + "|" + o;
    if (matCache.has(k)) return matCache.get(k);
    const col = new T.Color(hex).convertSRGBToLinear();
    const res = new T.MeshStandardMaterial({
      color: col,
      roughness: r,
      metalness: m,
      transparent: o < 1,
      opacity: o,
      depthWrite: o >= 0.99,
    });
    res.userData.shared = true;
    matCache.set(k, res);
    return res;
  }

  let ghostMat = null;
  function getGhostMat() {
    if (ghostMat) return ghostMat;
    ghostMat = new T.MeshStandardMaterial({
      color: new T.Color("#8da3ba").convertSRGBToLinear(),
      roughness: 0.86,
      metalness: 0,
      transparent: true,
      opacity: 0.62,
      depthWrite: false,
    });
    ghostMat.userData.shared = true;
    return ghostMat;
  }

  const SPH = new T.SphereGeometry(1, 24, 18); SPH.userData.shared = true;
  const SPH_LO = new T.SphereGeometry(1, 14, 10); SPH_LO.userData.shared = true;
  const CYL = new T.CylinderGeometry(1, 1, 1, 24); CYL.userData.shared = true;
  const CYL12 = new T.CylinderGeometry(1, 1, 1, 12); CYL12.userData.shared = true;
  const BOX = new T.BoxGeometry(1, 1, 1); BOX.userData.shared = true;
  const TOR = new T.TorusGeometry(1, 0.22, 8, 20); TOR.userData.shared = true;
  const HALF_TOR = new T.TorusGeometry(0.06, 0.013, 8, 18, Math.PI); HALF_TOR.userData.shared = true;
  const HAIR_CAP = new T.SphereGeometry(1, 24, 14, 0, Math.PI * 2, 0, Math.PI * 0.46); HAIR_CAP.userData.shared = true;

  const capCache = new Map();
  function CAP(r, l) {
    const kr = Math.round(r * 1000), kl = Math.round(l * 1000), k = kr + "_" + kl;
    if (capCache.has(k)) return capCache.get(k);
    const g = new T.CapsuleGeometry(r, l, 6, 16);
    g.userData.shared = true;
    capCache.set(k, g);
    return g;
  }

  const rboxCache = new Map();
  function roundBox(w, h, d, r) {
    const k = [w, h, d, r].map(v => Math.round(v * 1000)).join("_");
    if (rboxCache.has(k)) return rboxCache.get(k);
    const s = new T.Shape();
    const x = -w / 2 + r, y = -h / 2 + r, ww = w - 2 * r, hh = h - 2 * r;
    s.moveTo(x, y - r);
    s.lineTo(x + ww, y - r);
    s.quadraticCurveTo(x + ww + r, y - r, x + ww + r, y);
    s.lineTo(x + ww + r, y + hh);
    s.quadraticCurveTo(x + ww + r, y + hh + r, x + ww, y + hh + r);
    s.lineTo(x, y + hh + r);
    s.quadraticCurveTo(x - r, y + hh + r, x - r, y + hh);
    s.lineTo(x - r, y);
    s.quadraticCurveTo(x - r, y - r, x, y - r);
    const geo = new T.ExtrudeGeometry(s, {
      depth: Math.max(0.01, d - 2 * r),
      bevelEnabled: true,
      bevelSize: r,
      bevelThickness: r,
      bevelSegments: 3,
      curveSegments: 6,
    });
    geo.translate(0, 0, -Math.max(0.01, d - 2 * r) / 2);
    geo.userData.shared = true;
    rboxCache.set(k, geo);
    return geo;
  }

  let dotsMat = null;
  function getDotsMat() {
    if (dotsMat) return dotsMat;
    const c = document.createElement("canvas"); c.width = c.height = 128;
    const x = c.getContext("2d");
    x.fillStyle = "#3558b8"; x.fillRect(0, 0, 128, 128);
    x.fillStyle = "#f2efe9";
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
      x.beginPath(); x.arc(16 + i * 32 + (j % 2) * 16, 16 + j * 32, 5.2, 0, Math.PI * 2); x.fill();
    }
    const t = new T.CanvasTexture(c);
    t.wrapS = t.wrapT = T.RepeatWrapping;
    t.repeat.set(3, 1);
    t.encoding = T.sRGBEncoding;
    dotsMat = new T.MeshStandardMaterial({ map: t, roughness: 0.88, metalness: 0 });
    dotsMat.userData.shared = true;
    return dotsMat;
  }

  function mesh(geo, m, x, y, z, sx, sy, sz) {
    const o = new T.Mesh(geo, m);
    o.position.set(x || 0, y || 0, z || 0);
    if (sx != null) o.scale.set(sx, sy == null ? sx : sy, sz == null ? sx : sz);
    o.castShadow = true;
    o.receiveShadow = true;
    return o;
  }

  /* ---------- accessoires 3D (main, snack tacos/burger, tête, dos, cou, visage, aura mate) ---------- */
  function buildHandItem(id, M) {
    const g = new T.Group();
    if (id === "haltere" || id === "haltereor") {
      const gold = id === "haltereor";
      const barM = M(gold ? "#e2b955" : "#aeb6c2", gold ? 0.45 : 0.5, gold ? 0.25 : 0.2);
      const plM = M(gold ? "#c99a32" : "#303642", gold ? 0.5 : 0.78, gold ? 0.2 : 0.08);
      const bar = mesh(CYL12, barM, 0, 0, 0, 0.026, 0.34, 0.026); bar.rotation.x = Math.PI / 2; g.add(bar);
      [-0.14, 0.14].forEach(z => {
        const p = mesh(CYL12, plM, 0, 0, z, 0.095, 0.065, 0.095); p.rotation.x = Math.PI / 2; g.add(p);
      });
    } else if (id === "kettle") {
      const kM = M("#2e3542", 0.78, 0.1);
      g.add(mesh(SPH_LO, kM, 0, -0.1, 0, 0.125, 0.115, 0.125));
      const h = mesh(TOR, kM, 0, 0.02, 0, 0.085, 0.085, 0.085); g.add(h);
    } else if (id === "shaker") {
      g.add(mesh(CYL12, M("#e6e9ef", 0.65), 0, 0.02, 0, 0.068, 0.22, 0.068));
      g.add(mesh(CYL12, M("#262d38", 0.75), 0, 0.14, 0, 0.072, 0.045, 0.072));
      g.add(mesh(CYL12, M("#bfe629", 0.8), 0, 0.04, 0, 0.07, 0.04, 0.07));
    }
    return g;
  }

  function buildSnackProp(isBurger, M) {
    const g = new T.Group();
    if (isBurger) {
      g.add(mesh(CYL12, M("#d99a4e", 0.85), 0, -0.02, 0, 0.095, 0.038, 0.095));
      g.add(mesh(CYL12, M("#6a3b25", 0.9), 0, 0.015, 0, 0.092, 0.032, 0.092));
      g.add(mesh(CYL12, M("#e5b83b", 0.8), 0, 0.036, 0, 0.096, 0.014, 0.096));
      g.add(mesh(CYL12, M("#639e48", 0.85), 0, 0.048, 0, 0.098, 0.014, 0.098));
      g.add(mesh(SPH_LO, M("#d99a4e", 0.85), 0, 0.062, 0, 0.095, 0.055, 0.095));
    } else {
      // Tacos français plié en pâte mate + emballage papier
      g.add(mesh(roundBox(0.22, 0.09, 0.12, 0.03), M("#dfbf82", 0.88), 0, 0.02, 0));
      g.add(mesh(roundBox(0.14, 0.095, 0.126, 0.025), M("#e8e2d5", 0.9), -0.04, 0.015, 0));
      g.add(mesh(SPH_LO, M("#c74636", 0.88), 0.08, 0.04, 0, 0.035, 0.03, 0.04));
      g.add(mesh(SPH_LO, M("#e2b940", 0.88), 0.09, 0.02, 0.02, 0.03, 0.025, 0.03));
    }
    return g;
  }

  function buildHat(id, robot, M) {
    const g = new T.Group();
    const yBase = robot ? 0.23 : 0.25;
    if (id === "bandeau") {
      const b = mesh(TOR, M("#bfe629", 0.86), 0, robot ? 0.13 : 0.12, 0, robot ? 0.29 : 0.305, robot ? 0.27 : 0.305, 0.22);
      b.rotation.x = Math.PI / 2; g.add(b);
    } else if (id === "casquette") {
      g.add(mesh(HAIR_CAP, M("#2c3442", 0.85), 0, yBase - 0.18, 0, 0.335, 0.29, 0.335));
      g.add(mesh(roundBox(0.32, 0.035, 0.22, 0.015), M("#232934", 0.85), 0, yBase - 0.12, 0.24));
      g.add(mesh(SPH_LO, M("#bfe629", 0.82), 0, yBase + 0.07, 0, 0.04));
    } else if (id === "bonnet" || id === "bonnet_hmg" || id === "bonnet_volt") {
      const c = id === "bonnet_volt" ? "#bfe629" : id === "bonnet_hmg" ? "#2e3545" : "#c7534a";
      const band = id === "bonnet_volt" ? "#1c240c" : id === "bonnet_hmg" ? "#bfe629" : "#9c3b34";
      g.add(mesh(HAIR_CAP, M(c, 0.92), 0, yBase - 0.16, 0, 0.34, 0.34, 0.33));
      const rib = mesh(TOR, M(band, 0.9), 0, yBase - 0.14, 0, 0.31, 0.31, 0.24); rib.rotation.x = Math.PI / 2; g.add(rib);
      g.add(mesh(SPH_LO, M(band, 0.9), 0, yBase + 0.16, 0, 0.07));
    } else if (id === "casque") {
      const arc = mesh(new T.TorusGeometry(0.34, 0.036, 8, 22, Math.PI), M("#2c3340", 0.72), 0, yBase - 0.18, 0);
      g.add(arc);
      [-1, 1].forEach(s => {
        const cup = mesh(CYL12, M("#2c3340", 0.75), s * 0.34, 0.02, 0, 0.09, 0.06, 0.09); cup.rotation.z = Math.PI / 2; g.add(cup);
        const pad = mesh(CYL12, M("#bfe629", 0.84), s * 0.365, 0.02, 0, 0.055, 0.02, 0.055); pad.rotation.z = Math.PI / 2; g.add(pad);
      });
    } else if (id === "crete") {
      for (let i = 0; i < 4; i++) {
        const sp = mesh(new T.ConeGeometry(0.065, 0.22, 6), M("#d64b68", 0.86), 0, yBase + 0.09 - i * 0.02, 0.14 - i * 0.11);
        sp.rotation.x = -0.35 + i * 0.22; g.add(sp);
      }
    } else if (id === "aureole") {
      const ring = mesh(TOR, M("#e6be58", 0.55, 0.18), 0, yBase + 0.24, 0, 0.22, 0.22, 0.12);
      ring.rotation.x = Math.PI / 2; g.add(ring);
    } else if (id === "couronne") {
      const crM = M("#e2b446", 0.52, 0.22);
      g.add(mesh(CYL12, crM, 0, yBase + 0.05, 0, 0.2, 0.12, 0.2));
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2;
        g.add(mesh(new T.ConeGeometry(0.055, 0.13, 5), crM, Math.cos(a) * 0.17, yBase + 0.15, Math.sin(a) * 0.17));
      }
    }
    return g;
  }

  function buildFaceItem(id, faceZ, M) {
    const g = new T.Group();
    if (id === "soleil" || id === "coeur") {
      const col = id === "coeur" ? "#d65278" : "#222732";
      const fM = M(col, 0.65);
      [-0.1, 0.1].forEach(lx => {
        g.add(mesh(roundBox(0.14, 0.095, 0.03, 0.025), fM, lx, 0.045, faceZ + 0.02));
      });
      g.add(mesh(BOX, fM, 0, 0.055, faceZ + 0.02, 0.09, 0.02, 0.02));
    } else if (id === "cyber") {
      g.add(mesh(roundBox(0.42, 0.11, 0.05, 0.025), M("#3b9cc2", 0.55, 0.12), 0, 0.045, faceZ + 0.02));
    }
    return g;
  }

  function buildBackItem(id, M) {
    const g = new T.Group();
    if (id === "sac") {
      g.add(mesh(roundBox(0.38, 0.44, 0.2, 0.06), M("#3d4a5e", 0.88), 0, 0, -0.06));
      g.add(mesh(roundBox(0.28, 0.18, 0.08, 0.03), M("#2b3444", 0.88), 0, -0.08, -0.15));
      g.add(mesh(BOX, M("#bfe629", 0.85), 0, 0.08, -0.165, 0.24, 0.035, 0.02));
    } else if (id === "cape") {
      const c = mesh(roundBox(0.54, 0.82, 0.06, 0.02), M("#b83939", 0.9), 0, -0.22, -0.08);
      c.rotation.x = 0.18; g.add(c);
    } else if (id === "ailes") {
      const wM = M("#f0ede6", 0.86);
      [-1, 1].forEach(s => {
        const w1 = mesh(roundBox(0.46, 0.26, 0.06, 0.03), wM, s * 0.34, 0.1, -0.06);
        w1.rotation.set(0.1, -s * 0.3, s * 0.28); g.add(w1);
        const w2 = mesh(roundBox(0.34, 0.18, 0.05, 0.025), wM, s * 0.28, -0.08, -0.05);
        w2.rotation.set(0.1, -s * 0.28, s * 0.12); g.add(w2);
      });
    } else if (id === "jetpack") {
      const jM = M("#9ba4b2", 0.65, 0.18), capM = M("#d9593b", 0.82);
      [-0.12, 0.12].forEach(jx => {
        g.add(mesh(CAP(0.085, 0.26), jM, jx, 0.02, -0.08));
        g.add(mesh(CYL12, capM, jx, -0.18, -0.08, 0.065, 0.07, 0.065));
      });
      g.add(mesh(BOX, M("#48505e", 0.78), 0, 0.02, -0.05, 0.24, 0.18, 0.06));
    }
    return g;
  }

  function buildAuraDecor(id, M) {
    // Aucune lueur : des petites pièces mates (socle / particules géométriques) qui tournent doucement
    const g = new T.Group();
    const col = id === "flammes" ? "#de6b3b" : id === "eclairs" ? "#bfe629" : "#e2ba52";
    const m = M(col, 0.82);
    const ring = mesh(TOR, m, 0, 0.03, 0, 0.56, 0.56, 0.08);
    ring.rotation.x = Math.PI / 2;
    g.add(ring);
    const bits = [];
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const b = mesh(SPH_LO, m, Math.cos(a) * 0.55, 0.28 + (i % 3) * 0.34, Math.sin(a) * 0.55, 0.042);
      b.castShadow = false;
      g.add(b);
      bits.push({ m: b, a, y0: 0.24 + (i % 3) * 0.36 });
    }
    g.userData.bits = bits;
    return g;
  }

  /* ---------- construction principale du héros 3D ---------- */
  function normalizeHero(o) {
    const eq = Object.assign({}, o.eq || {});
    let rawHero = o.hero || eq.hero || "homme";
    const leg = LEG_DEF[rawHero] || null;
    if (leg) {
      rawHero = leg.base;
      if (!eq.skin && leg.skin) eq.skin = leg.skin;
      if (!eq.legs && leg.legs) eq.legs = leg.legs;
      if (!eq.hat && leg.hat) eq.hat = leg.hat;
      if (!eq.aura && leg.aura) eq.aura = leg.aura;
    }
    const hero = (rawHero === "femme" || rawHero === "elle") ? "elle" : rawHero === "robot" ? "robot" : "lui";
    const tone = (leg && !o.tone && !eq.tone) ? leg.tone : (o.tone || eq.tone || "clair");
    const st = typeof o.stage === "number" && STAGES[o.stage] ? STAGES[o.stage] : STAGES[0];
    let fat = o.fat != null ? Math.max(0, Math.min(1, +o.fat)) : (leg ? leg.fat : st.fat);
    let mus = o.mus != null ? Math.max(0, Math.min(1, +o.mus)) : (leg ? leg.mus : st.mus);
    return { hero, tone, fat, mus, eq, leg, mood: o.mood || "idle", etat: o.etat || "", ghost: !!o.ghost };
  }

  function buildHero(opts) {
    const cfg = normalizeHero(opts || {});
    const { hero, tone, fat, mus, eq, leg, mood, etat, ghost } = cfg;
    const robot = hero === "robot", elle = hero === "elle";
    const M = (hex, r, me, op) => ghost ? getGhostMat() : mat(hex, r, me, op);

    const skinHex = (robot ? TONES.robot : TONES.human)[tone] || (robot ? TONES.robot.clair : TONES.human.clair);
    const skin = M(skinHex, robot ? 0.62 : 0.84, robot ? 0.12 : 0);
    const joint = robot ? M(ROBOT_JOINT[tone] || ROBOT_JOINT.clair, 0.72, 0.12) : skin;
    const dark = M("#201e1c", 0.76);
    const hairKey = (leg && leg.hair === "blond") ? "blond" : tone;
    const hairM = M(HAIR[hairKey] || HAIR.clair, 0.9);

    const tee = eq.skin && TEE_COL[eq.skin] ? TEE_COL[eq.skin] : null;
    const teeM = tee ? M(tee.c, tee.r ?? 0.85, tee.m ?? 0) : null;
    const bot = eq.legs && BOT_COL[eq.legs] ? BOT_COL[eq.legs] : null;
    const botM = bot ? M(bot.c, 0.86) : (ghost ? getGhostMat() : getDotsMat());
    const shoe = eq.feet && SHOE_COL[eq.feet] ? SHOE_COL[eq.feet] : null;

    const root = new T.Group();
    const body = new T.Group();
    root.add(body);

    // --- jambes (pivots pour la marche)
    const legL = new T.Group(), legR = new T.Group();
    const legMat = (bot && bot.long) ? botM : (robot ? joint : skin);
    const legMeshL = mesh(CAP(0.13, 0.4), legMat, 0, -0.26, 0);
    const legMeshR = mesh(CAP(0.13, 0.4), legMat, 0, -0.26, 0);
    legL.add(legMeshL); legR.add(legMeshR);

    // pieds / baskets
    function makeFoot(side) {
      const fg = new T.Group();
      fg.position.set(0, -0.56, 0.04);
      if (shoe) {
        fg.add(mesh(roundBox(0.24, 0.11, 0.36, 0.045), M(shoe.u, 0.82), 0, 0.03, 0.01));
        fg.add(mesh(roundBox(0.25, 0.04, 0.37, 0.018), M(shoe.so, 0.86), 0, -0.02, 0.01));
        fg.add(mesh(BOX, M(shoe.a, 0.82), side * 0.118, 0.03, 0.01, 0.016, 0.035, 0.16));
        if (shoe.hi) fg.add(mesh(CYL12, M(shoe.u, 0.84), 0, 0.12, -0.03, 0.11, 0.12, 0.11));
      } else {
        fg.add(mesh(roundBox(0.2, 0.09, 0.29, 0.04), robot ? joint : skin, 0, 0.015, 0));
      }
      return fg;
    }
    legL.add(makeFoot(-1)); legR.add(makeFoot(1));
    body.add(legL, legR);

    // --- tronc, ventre, pecs, abdos, brassière / t-shirt
    const torsoMat = teeM || skin;
    const torso = mesh(SPH, torsoMat, 0, 1.05, 0);
    body.add(torso);

    const belly = mesh(SPH, teeM || skin, 0, 0.93, 0.14);
    body.add(belly);

    let teeBadge = null;
    if (tee) {
      teeBadge = mesh(roundBox(0.14, 0.055, 0.03, 0.012), M(tee.acc, 0.82), 0, 1.21, 0.26);
      body.add(teeBadge);
    }

    const pecs = [];
    if (!elle) {
      [-1, 1].forEach(s => {
        const p = mesh(SPH, torsoMat, s * 0.14, 1.24, 0.15);
        body.add(p); pecs.push({ m: p, s });
      });
    }
    const abs = [];
    if (!robot && !tee) {
      for (let i = 0; i < 3; i++) [-1, 1].forEach(s => {
        const a = mesh(SPH_LO, skin, s * 0.055, 0.92 + i * 0.085, 0.21, 0.05, 0.035, 0.028);
        body.add(a); abs.push({ m: a, s, i });
      });
    }
    let bra = null;
    if (elle && !tee) {
      bra = mesh(SPH, M("#3558b8", 0.86), 0, 1.23, 0.1);
      body.add(bra);
    }

    // --- caleçon / short / bas
    const shorts = mesh(CYL, botM, 0, 0.76, 0);
    body.add(shorts);
    let shortStripe = null;
    if (bot && bot.s) {
      shortStripe = mesh(TOR, M(bot.s, 0.86), 0, 0.87, 0);
      shortStripe.rotation.x = Math.PI / 2;
      body.add(shortStripe);
    }

    // --- écharpe (objet neck ou état convalescent)
    let neckGroup = null;
    const scarfId = eq.neck || (etat === "convalescent" ? "echarpe_hmg" : null);
    if (scarfId) {
      neckGroup = new T.Group();
      neckGroup.position.set(0, 1.48, 0.02);
      const scCol = scarfId === "echarpe_or" ? "#dfb44e" : "#2e3a4e";
      const scAcc = scarfId === "echarpe_or" ? "#f5efe6" : "#bfe629";
      const wrap = mesh(TOR, M(scCol, 0.92), 0, 0, 0, 0.22, 0.22, 0.24);
      wrap.rotation.x = Math.PI / 2;
      neckGroup.add(wrap);
      neckGroup.add(mesh(roundBox(0.11, 0.28, 0.05, 0.02), M(scCol, 0.92), 0.14, -0.14, 0.19));
      neckGroup.add(mesh(BOX, M(scAcc, 0.88), 0.14, -0.22, 0.21, 0.115, 0.035, 0.02));
      body.add(neckGroup);
    }

    // --- couverture douce si malade (0 cœur)
    let blanket = null;
    if (etat === "malade") {
      blanket = mesh(roundBox(0.76, 0.52, 0.1, 0.04), M("#6c88a6", 0.92), 0, 1.12, -0.22);
      body.add(blanket);
    }

    // --- objet dans le dos
    let backGroup = null;
    if (eq.back) {
      backGroup = buildBackItem(eq.back, M);
      backGroup.position.set(0, 1.12, -0.26);
      body.add(backGroup);
    }

    // --- épaules + bras articulés (deltoïde, bras, biceps, coude, avant-bras, main)
    const arms = [];
    const armMat = robot ? joint : skin;
    const sleeveMat = teeM || skin;
    [-1, 1].forEach(s => {
      const shPivot = new T.Group();
      const delt = mesh(SPH, sleeveMat, 0, 0, 0);
      shPivot.add(delt);
      const upper = mesh(CAP(0.08, 0.28), armMat, 0, -0.18, 0);
      shPivot.add(upper);
      const sleeve = teeM ? mesh(CAP(0.095, 0.12), teeM, 0, -0.07, 0) : null;
      if (sleeve) shPivot.add(sleeve);
      const bicep = mesh(SPH_LO, armMat, 0, -0.17, 0.04);
      shPivot.add(bicep);
      const forePivot = new T.Group();
      forePivot.position.set(0, -0.36, 0);
      const elbow = mesh(SPH_LO, armMat, 0, 0, 0);
      const fore = mesh(CAP(0.072, 0.25), armMat, 0, -0.17, 0);
      const handPivot = new T.Group();
      handPivot.position.set(0, -0.34, 0);
      const hand = mesh(SPH_LO, robot ? joint : skin, 0, 0, 0);
      handPivot.add(hand);
      forePivot.add(elbow, fore, handPivot);
      shPivot.add(forePivot);
      body.add(shPivot);
      arms.push({ s, shPivot, delt, upper, sleeve, bicep, forePivot, elbow, fore, handPivot, hand });
    });

    // Objet tenu en main droite (+ snack tacos/burger si Mode Tacos XL)
    let handProp = null, snackProp = null;
    if (eq.hand) {
      handProp = buildHandItem(eq.hand, M);
      handProp.position.set(0, -0.04, 0.08);
      arms[1].handPivot.add(handProp);
    }
    if (!ghost && fat >= 0.65) {
      snackProp = buildSnackProp(fat < 0.85, M);
      snackProp.position.set(0, -0.02, 0.11);
      // Si la main droite a déjà un objet (ex: haltère), on met le snack dans la main gauche !
      (eq.hand ? arms[0] : arms[1]).handPivot.add(snackProp);
    }

    // --- cou + tête + visage expressif
    const neckMesh = mesh(CAP(0.08, 0.06), skin, 0, 1.5, 0);
    body.add(neckMesh);

    const head = new T.Group();
    head.position.set(0, 1.78, 0.02);
    body.add(head);

    const face = { robot, eyes: [], brows: [], mouthSmile: null, mouthCheer: null, mouthFlat: null, sickNose: null, thermo: null };
    if (robot) {
      head.add(mesh(roundBox(0.56, 0.46, 0.48, 0.14), skin, 0, 0, 0));
      head.add(mesh(roundBox(0.44, 0.24, 0.05, 0.08), dark, 0, 0.01, 0.23));
      const eyeM = M("#c8ff1a", 0.55);
      [-1, 1].forEach(s => {
        const ey = mesh(CAP(0.036, 0.065), eyeM, s * 0.095, 0.02, 0.265);
        ey.userData.baseSy = 1;
        head.add(ey); face.eyes.push(ey);
      });
      head.add(mesh(CAP(0.02, 0.14), joint, 0, 0.31, 0));
      head.add(mesh(SPH_LO, M("#c8ff1a", 0.65), 0, 0.42, 0, 0.046));
    } else {
      const skull = mesh(SPH, skin, 0, 0, 0);
      head.add(skull);
      face.skull = skull;
      const earL = mesh(SPH_LO, skin, -0.31, -0.02, -0.02, 0.06, 0.08, 0.04);
      const earR = mesh(SPH_LO, skin, 0.31, -0.02, -0.02, 0.06, 0.08, 0.04);
      head.add(earL, earR);
      face.earL = earL; face.earR = earR;

      const faceGrp = new T.Group();
      head.add(faceGrp);
      face.grp = faceGrp;

      const nose = mesh(SPH_LO, etat === "malade" ? M("#d65b5b", 0.85) : skin, 0, -0.03, 0.02, 0.044, 0.038, 0.04);
      faceGrp.add(nose);
      [-1, 1].forEach(s => {
        const ey = mesh(SPH_LO, dark, s * 0.1, 0.055, 0.0, 0.033, 0.044, 0.022);
        ey.userData.baseSy = 0.044;
        faceGrp.add(ey); face.eyes.push(ey);
        const br = mesh(CAP(0.013, 0.068), hairM, s * 0.1, 0.135, 0.004);
        br.rotation.z = Math.PI / 2 + s * 0.1;
        faceGrp.add(br); face.brows.push({ m: br, s });
      });
      // 3 bouches pour les humeurs
      const mSmile = mesh(HALF_TOR, dark, 0, -0.095, 0.002); mSmile.rotation.z = Math.PI;
      const mCheer = mesh(SPH_LO, dark, 0, -0.115, 0.004, 0.065, 0.052, 0.02); mCheer.visible = false;
      const mFlat = mesh(CAP(0.012, 0.08), dark, 0, -0.11, 0.004); mFlat.rotation.z = Math.PI / 2; mFlat.visible = false;
      faceGrp.add(mSmile, mCheer, mFlat);
      face.mouthSmile = mSmile; face.mouthCheer = mCheer; face.mouthFlat = mFlat;

      if (etat === "malade") {
        const th = mesh(CAP(0.01, 0.14), M("#f2efe9", 0.7), 0.09, -0.12, 0.06);
        th.rotation.z = -1.1; th.rotation.x = 0.35;
        faceGrp.add(th);
      }

      // Cheveux (sauf chauve / bonnet)
      const hideHair = (leg && leg.hair === "chauve");
      if (!hideHair) {
        const cap = mesh(HAIR_CAP, hairM, 0, 0.02, -0.01, 0.318, 0.33, 0.315);
        head.add(cap);
        head.add(mesh(SPH_LO, hairM, 0.075, 0.205, 0.21, 0.16, 0.068, 0.088));
        if (elle) {
          head.add(mesh(SPH_LO, hairM, 0, 0.11, -0.3, 0.115));
          head.add(mesh(CAP(0.078, 0.22), hairM, 0, -0.08, -0.35));
        }
      }
      if (leg && leg.beard) {
        head.add(mesh(SPH_LO, hairM, 0, -0.14, 0.18, 0.21, 0.14, 0.16));
      }
    }

    // Chapeau (ou bonnet HMG automatique en pause si pas de chapeau)
    const hatId = eq.hat || (etat === "pause" ? "bonnet_hmg" : null);
    if (hatId) head.add(buildHat(hatId, robot, M));
    if (eq.face) {
      const fg = buildFaceItem(eq.face, robot ? 0.26 : 0.31, M);
      head.add(fg);
    }

    // Aura mate (aucune lueur) ou socle givré en pause
    let auraObj = null;
    if (eq.aura && !ghost) {
      auraObj = buildAuraDecor(eq.aura, M);
      root.add(auraObj);
    } else if (etat === "pause" && !ghost) {
      const ice = mesh(CYL12, M("#bcd8e8", 0.65), 0, 0.025, 0, 0.58, 0.05, 0.58);
      root.add(ice);
    }

    root.userData = {
      cfg,
      body, head, legs: [legL, legR], legMeshes: [legMeshL, legMeshR],
      torso, belly, teeBadge, pecs, abs, bra, shorts, shortStripe,
      neckMesh, neckGroup, backGroup, blanket, arms, face, auraObj, snackProp,
      fat, mus, targetFat: fat, targetMus: mus,
      mood, etat, ghost, blinkT: 2.2 + Math.random() * 2.5,
      customPose: false,
    };

    applyMorph(root, fat, mus);
    setMood(root, mood, etat);
    return root;
  }

  /* ---------- mise à jour continue de la morphologie (Tacos XL <-> Colosse) ---------- */
  function applyMorph(root, fat, mus) {
    const u = root && root.userData; if (!u) return;
    u.fat = fat; u.mus = mus;
    const elle = u.cfg.hero === "elle";
    const torsoW = (0.34 + fat * 0.16 + mus * 0.13) * (elle ? 0.92 : 1);
    const torsoD = 0.26 + fat * 0.105 + mus * 0.045;
    const hipW = 0.2 + fat * 0.065 + (elle ? 0.02 : 0);

    // Jambes
    const legScaleR = (0.13 + fat * 0.048 + mus * 0.032) / 0.13;
    u.legs[0].position.set(-hipW * 0.76, 0.62, 0);
    u.legs[1].position.set(hipW * 0.76, 0.62, 0);
    u.legMeshes[0].scale.set(legScaleR, 1, legScaleR);
    u.legMeshes[1].scale.set(legScaleR, 1, legScaleR);

    // Tronc & ventre
    u.torso.scale.set(torsoW, 0.42 + fat * 0.035, torsoD);
    if (fat > 0.015) {
      u.belly.visible = true;
      u.belly.position.set(0, 0.92 + fat * 0.02, 0.11 + fat * 0.085);
      u.belly.scale.set(0.32 * fat + 0.11, 0.29 * fat + 0.095, 0.27 * fat + 0.095);
    } else {
      u.belly.visible = false;
    }
    if (u.teeBadge) u.teeBadge.position.z = torsoD + 0.01;

    // Pectoraux & abdos
    u.pecs.forEach(p => {
      if (mus > 0.08) {
        p.m.visible = true;
        p.m.position.set(p.s * 0.13 * (1 + mus * 0.42), 1.24, 0.145 + mus * 0.06);
        p.m.scale.set(0.145 + mus * 0.072, 0.1 + mus * 0.032, 0.08 + mus * 0.042);
      } else { p.m.visible = false; }
    });
    u.abs.forEach(a => {
      a.m.visible = fat < 0.12 && mus > 0.28;
      a.m.position.z = torsoD - 0.02 + mus * 0.02;
    });
    if (u.bra) {
      u.bra.position.set(0, 1.24, 0.095 + fat * 0.03);
      u.bra.scale.set(torsoW * 0.93, 0.12, 0.21 + fat * 0.06);
    }

    // Short / caleçon
    u.shorts.scale.set(torsoW * 0.98, 0.27, torsoD * 1.03);
    if (u.shortStripe) u.shortStripe.scale.set(torsoW * 0.96, torsoD * 1.01, 0.16);
    if (u.backGroup) u.backGroup.position.z = -torsoD - 0.02;
    if (u.blanket) u.blanket.position.z = -torsoD - 0.01;

    // Épaules & bras
    const shY = 1.36, shX = torsoW * 0.92 + 0.045;
    const armScale = (0.075 + fat * 0.032 + mus * 0.042) / 0.08;
    const deltR = 0.11 + mus * 0.072 + fat * 0.03;
    u.arms.forEach(a => {
      a.shPivot.position.set(a.s * shX, shY, 0);
      a.baseRotZ = a.s * (0.18 + fat * 0.14);
      if (!u.customPose) a.shPivot.rotation.z = a.baseRotZ;
      a.delt.scale.set(deltR, deltR, deltR);
      a.upper.scale.set(armScale, 1, armScale);
      if (a.sleeve) a.sleeve.scale.set(armScale * 1.04, 1, armScale * 1.04);
      if (mus > 0.08) {
        a.bicep.visible = true;
        const r = 0.075 + mus * 0.04;
        a.bicep.scale.set(r * (1.1 + mus * 0.55), r * (1.28 + mus * 0.48), r * (1.1 + mus * 0.65));
      } else { a.bicep.visible = false; }
      a.elbow.scale.set(armScale * 0.08, armScale * 0.08, armScale * 0.08);
      a.fore.scale.set(armScale * 0.92, 1, armScale * 0.92);
      const hr = 0.084 + mus * 0.02;
      a.hand.scale.set(hr, hr, hr);
    });

    // Cou & tête (le visage reste TOUJOURS devant la sphère crâne quel que soit fat !)
    const nk = (0.08 + mus * 0.05) / 0.08;
    u.neckMesh.scale.set(nk, 1, nk);
    if (!u.face.robot && u.face.skull) {
      const rx = 0.3 + fat * 0.03, rz = 0.29 + fat * 0.022;
      u.face.skull.scale.set(rx, 0.31, rz);
      u.face.earL.position.x = -rx - 0.01;
      u.face.earR.position.x = rx + 0.01;
      u.face.grp.position.z = rz + 0.005;
    }
    if (u.snackProp) u.snackProp.visible = fat >= 0.62;
  }

  function setTargetMorph(root, fat, mus) {
    const u = root && root.userData; if (!u) return;
    u.targetFat = Math.max(0, Math.min(1, fat));
    u.targetMus = Math.max(0, Math.min(1, mus));
  }

  /* ---------- humeurs & états (expressions visage + posture, sans filtre de couleur) ---------- */
  function setMood(root, mood, etat) {
    const u = root && root.userData; if (!u) return;
    u.mood = mood || "idle";
    if (etat !== undefined) u.etat = etat;
    const f = u.face;
    const m = u.mood;
    const tired = u.etat === "malade" || m === "sleep";
    const cheer = m.includes("cheer");
    const cold = m.includes("cold");

    if (!f.robot) {
      if (f.mouthSmile) f.mouthSmile.visible = !tired && !cheer && !cold;
      if (f.mouthCheer) f.mouthCheer.visible = cheer && !tired;
      if (f.mouthFlat) f.mouthFlat.visible = tired || cold;
      f.brows.forEach(b => {
        b.m.rotation.z = Math.PI / 2 + (tired ? -b.s * 0.16 : cheer ? b.s * 0.18 : b.s * 0.1);
        b.m.position.y = cheer ? 0.148 : tired ? 0.125 : 0.135;
      });
    }
    f.eyes.forEach(e => {
      const bsy = e.userData.baseSy || 1;
      e.scale.y = bsy * (tired ? (m === "sleep" ? 0.18 : 0.45) : 1);
    });
  }

  /* ---------- animations procédurales (60 fps : respiration, clignement, marche, saut, poing en l'air) ---------- */
  function animateHero(root, t, dt, opts) {
    const u = root && root.userData; if (!u) return;
    const stepDt = Math.min(0.1, Math.max(0.001, dt || 0.016));

    // Transition douce de morphologie sur ~0.8 s
    if (Math.abs(u.targetFat - u.fat) > 0.002 || Math.abs(u.targetMus - u.mus) > 0.002) {
      const k = 1 - Math.exp(-stepDt / 0.26); // ~95% en 0.8s
      const nf = u.fat + (u.targetFat - u.fat) * k;
      const nm = u.mus + (u.targetMus - u.mus) * k;
      applyMorph(root, nf, nm);
    }

    const m = u.mood || "idle";
    const walking = m.includes("walk");
    const cheer = m.includes("cheer");
    const cold = m.includes("cold") || (opts && opts.cold);
    const sick = u.etat === "malade" || m === "sleep";

    // Respiration & posture
    const breath = Math.sin(t * 2.4) * 0.014;
    u.body.scale.set(1 - breath * 0.4, 1 + breath, 1 - breath * 0.4);
    u.body.position.y = walking ? Math.abs(Math.sin(t * 11)) * 0.1 : 0;
    u.body.position.x = cold ? Math.sin(t * 44) * 0.015 : 0;
    u.body.rotation.x = sick ? 0.09 : walking ? 0.06 : 0;

    // Tête & clignement des yeux
    if (u.head) {
      u.head.rotation.z = Math.sin(t * 1.1) * 0.035 + (cheer ? Math.sin(t * 8) * 0.05 : 0);
      u.head.rotation.x = sick ? 0.16 : cheer ? -0.1 : 0;
    }
    if (!sick) {
      u.blinkT -= stepDt;
      const blinking = u.blinkT < 0 && u.blinkT > -0.12;
      if (u.blinkT <= -0.12) u.blinkT = 2.8 + Math.random() * 2.4;
      const sy = blinking ? 0.12 : 1;
      for (let i = 0; i < u.face.eyes.length; i++) {
        const e = u.face.eyes[i];
        e.scale.y = (e.userData.baseSy || 1) * sy;
      }
    }

    // Jambes & bras (sauf si pilotés par un atelier PNJ)
    if (!u.customPose) {
      const sw = walking ? Math.sin(t * 11) * 0.55 : 0;
      u.legs[0].rotation.x = sw;
      u.legs[1].rotation.x = -sw;

      const aL = u.arms[0], aR = u.arms[1];
      if (cheer) {
        // Coup de poing en l'air joyeux !
        const pump = Math.sin(t * 10) * 0.18;
        aL.shPivot.rotation.set(0, 0, -2.55 + pump);
        aR.shPivot.rotation.set(0, 0, 2.55 - pump);
        aL.forePivot.rotation.set(0, 0, 0.25);
        aR.forePivot.rotation.set(0, 0, -0.25);
      } else if (walking) {
        aL.shPivot.rotation.set(-sw * 0.85, 0, aL.baseRotZ);
        aR.shPivot.rotation.set(sw * 0.85, 0, aR.baseRotZ);
        aL.forePivot.rotation.set(-0.35, 0, 0);
        aR.forePivot.rotation.set(-0.35, 0, 0);
      } else if (u.snackProp && u.snackProp.visible && !sick) {
        // Grignote tranquillement son tacos / burger
        const munch = 0.5 + 0.5 * Math.sin(t * 3.4);
        const eatArm = u.cfg.eq.hand ? aL : aR;
        const otherArm = u.cfg.eq.hand ? aR : aL;
        eatArm.shPivot.rotation.set(-0.75 - munch * 0.35, 0, eatArm.baseRotZ * 0.4);
        eatArm.forePivot.rotation.set(-0.9 - munch * 0.3, 0, 0);
        otherArm.shPivot.rotation.set(-0.1, 0, otherArm.baseRotZ);
        otherArm.forePivot.rotation.set(-0.15, 0, 0);
      } else {
        const idle = Math.sin(t * 2.1) * 0.04;
        const slump = sick ? 0.16 : 0;
        aL.shPivot.rotation.set(slump, 0, aL.baseRotZ - idle);
        aR.shPivot.rotation.set(slump, 0, aR.baseRotZ + idle);
        aL.forePivot.rotation.set(u.cfg.eq.hand ? -0.18 : -0.1, 0, -aL.s * 0.08);
        aR.forePivot.rotation.set(u.cfg.eq.hand ? -0.55 : -0.1, 0, -aR.s * 0.08);
      }
    }

    // Aura mate (rotation douce des petits points mats)
    if (u.auraObj && u.auraObj.userData.bits) {
      u.auraObj.rotation.y = t * 0.7;
      const bits = u.auraObj.userData.bits;
      for (let i = 0; i < bits.length; i++) {
        bits[i].m.position.y = bits[i].y0 + Math.sin(t * 2.2 + i * 1.1) * 0.09;
      }
    }
  }

  function disposeHero(root) {
    if (!root) return;
    root.traverse(o => {
      if (o.geometry && !o.geometry.userData?.shared) o.geometry.dispose();
      if (o.material) {
        const ms = Array.isArray(o.material) ? o.material : [o.material];
        ms.forEach(m => { if (m && !m.userData?.shared) m.dispose(); });
      }
    });
  }

  /* ---------- rendu hors-écran 3D -> image PNG mise en cache (accueil, choix, coffre, Vestiaire, Moi, story) ---------- */
  const PR = { ok: null, rdr: null, scene: null, cam: null, slot: null, cache: new Map(), max: 64 };

  function ensurePortrait() {
    if (PR.ok === false) return false;
    if (PR.rdr) return true;
    try {
      const cv = document.createElement("canvas");
      const rdr = new T.WebGLRenderer({ canvas: cv, alpha: true, antialias: true, preserveDrawingBuffer: true, powerPreference: "high-performance" });
      rdr.setPixelRatio(1);
      rdr.setClearColor(0x000000, 0);
      rdr.outputEncoding = T.sRGBEncoding;
      rdr.toneMapping = T.ACESFilmicToneMapping;
      rdr.toneMappingExposure = 1.06;
      const scene = new T.Scene();
      const cam = new T.PerspectiveCamera(32, 320 / 380, 0.2, 30);
      cam.position.set(0.34, 1.38, 4.9);
      cam.lookAt(0, 1.06, 0);
      scene.add(new T.HemisphereLight(0xf6f9ff, 0xcabfa8, 1.05));
      const key = new T.DirectionalLight(0xfff4e0, 1.32);
      key.position.set(3.2, 5.2, 4.4);
      scene.add(key);
      const fill = new T.DirectionalLight(0xdbe7f5, 0.35);
      fill.position.set(-3.4, 2.4, 2.2);
      scene.add(fill);
      const slot = new T.Group();
      scene.add(slot);
      PR.rdr = rdr; PR.scene = scene; PR.cam = cam; PR.slot = slot; PR.ok = true;
      return true;
    } catch (e) {
      PR.ok = false;
      return false;
    }
  }

  function portraitUrl(eq, opt) {
    if (!ensurePortrait()) return null;
    eq = eq || {}; opt = opt || {};
    const w = Math.max(120, Math.min(640, opt.w || 300));
    const h = Math.max(140, Math.min(760, opt.h || 360));
    const lv = opt.mus != null ? Math.max(0, Math.min(5, opt.mus | 0)) : 0;
    const rawFat = opt.fat != null ? Math.max(0, Math.min(3, +opt.fat)) : null;
    const fat = rawFat != null ? Math.round((rawFat / 3) * 20) / 20 : (STAGES[lv] ? STAGES[lv].fat : 0);
    const mood = String(opt.cls || opt.mood || "idle").trim();
    const etat = String(opt.etat || "");
    const ghost = !!opt.lite;
    const pad = !!opt.pad;
    const key = [
      eq.hero || "homme", eq.tone || "clair", eq.skin || "", eq.legs || "", eq.feet || "",
      eq.hat || "", eq.neck || "", eq.face || "", eq.back || "", eq.hand || "", eq.aura || "",
      lv, fat, mood, etat, ghost ? 1 : 0, pad ? 1 : 0, w, h,
    ].join("|");

    if (PR.cache.has(key)) {
      const hit = PR.cache.get(key);
      PR.cache.delete(key); PR.cache.set(key, hit);
      return hit;
    }

    while (PR.slot.children.length) {
      const old = PR.slot.children.pop();
      disposeHero(old);
    }

    const hero = buildHero({
      hero: eq.hero || "homme",
      tone: eq.tone || "clair",
      stage: lv,
      fat,
      eq,
      mood,
      etat,
      ghost,
    });
    // Pose fixe expressive pour le portrait (bras levés si cheer, léger 3/4)
    hero.rotation.y = 0.2;
    animateHero(hero, mood.includes("cheer") ? 0.15 : 0.4, 0.016);
    PR.slot.add(hero);

    if (pad) {
      const base = mesh(CYL, mat("#252d3c", 0.86), 0, -0.05, 0, 0.68, 0.1, 0.68);
      const rim = mesh(TOR, mat("#bfe629", 0.8), 0, 0.01, 0, 0.66, 0.66, 0.07);
      rim.rotation.x = Math.PI / 2;
      PR.slot.add(base, rim);
    }

    PR.cam.aspect = w / h;
    PR.cam.updateProjectionMatrix();
    PR.rdr.setSize(w, h, false);
    PR.rdr.render(PR.scene, PR.cam);
    let url = null;
    try { url = PR.rdr.domElement.toDataURL("image/png"); } catch (e) { url = null; }

    while (PR.slot.children.length) {
      const old = PR.slot.children.pop();
      disposeHero(old);
    }

    if (url) {
      PR.cache.set(key, url);
      if (PR.cache.size > PR.max) PR.cache.delete(PR.cache.keys().next().value);
    }
    return url;
  }

  function portraitHtml(eq, opt) {
    const url = portraitUrl(eq, opt);
    if (!url) return null;
    const cls = String((opt && (opt.cls || opt.mood)) || "idle").trim();
    const etat = opt && opt.etat ? " hv-" + opt.etat : "";
    const lite = opt && opt.lite ? " hv-lite" : "";
    return `<img class="hh hh3d ${cls}${etat}${lite}" src="${url}" alt="" draggable="false">`;
  }

  W.HMGHero3D = {
    buildHero,
    applyMorph,
    setTargetMorph,
    setMood,
    animateHero,
    disposeHero,
    portraitUrl,
    portraitHtml,
    STAGES,
    mat,
  };
})(window);
