/* Prototype héros 3D HMG — style « jouet en pâte » (mat, formes rondes, pas de lueur).
   buildHero({hero:"lui"|"elle"|"robot", tone:"clair"|"hale"|"brun"|"fonce", stage:0..5})
   stage suit GM_MUS : 0 Tacos XL, 1 Gros bidou, 2 Petit bidou, 3 Sec & Affûté, 4 Massif, 5 Colosse.
   Tout est en primitives Three.js : aucun fichier 3D à charger, la morphologie se règle en continu. */
(function (W) {
  const T = W.THREE;
  const TONES = { clair: "#f2c9a5", hale: "#dca67c", brun: "#b07a52", fonce: "#7a4b2f" };
  const HAIR = { clair: "#5a3a22", hale: "#3b2516", brun: "#22150d", fonce: "#141010" };
  // gras (0..1) et muscle (0..1) par palier
  const STAGES = [ { fat: 1, mus: 0 }, { fat: .7, mus: .05 }, { fat: .4, mus: .15 }, { fat: .05, mus: .4 }, { fat: 0, mus: .72 }, { fat: 0, mus: 1 } ];

  const mat = (hex, rough) => new T.MeshStandardMaterial({ color: new T.Color(hex).convertSRGBToLinear(), roughness: rough == null ? .82 : rough, metalness: 0 });
  function mesh(geo, m, x, y, z, sx, sy, sz) {
    const o = new T.Mesh(geo, m); o.position.set(x || 0, y || 0, z || 0);
    if (sx) o.scale.set(sx, sy == null ? sx : sy, sz == null ? sx : sz);
    o.castShadow = true; o.receiveShadow = true; return o;
  }
  const SPH = new T.SphereGeometry(1, 32, 24);
  const CAP = (r, l) => new T.CapsuleGeometry(r, l, 8, 20);

  function dotsTexture(base, dot) {
    const c = document.createElement("canvas"); c.width = c.height = 128; const x = c.getContext("2d");
    x.fillStyle = base; x.fillRect(0, 0, 128, 128); x.fillStyle = dot;
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { x.beginPath(); x.arc(16 + i * 32 + (j % 2) * 16, 16 + j * 32, 5, 0, 7); x.fill(); }
    const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(3, 1); t.encoding = T.sRGBEncoding; return t;
  }

  function limb(parent, r, len, m, x, y, z, rotZ) {
    const g = new T.Group(); g.position.set(x, y, z); g.rotation.z = rotZ || 0;
    const c = mesh(CAP(r, len), m, 0, -len / 2 - r * .5, 0); g.add(c); parent.add(g); return g;
  }

  function buildHero(o) {
    o = Object.assign({ hero: "lui", tone: "clair", stage: 0 }, o);
    const st = typeof o.stage === "number" && STAGES[o.stage] ? STAGES[o.stage] : STAGES[0];
    const fat = o.fat != null ? o.fat : st.fat, mus = o.mus != null ? o.mus : st.mus;
    const robot = o.hero === "robot", elle = o.hero === "elle";
    const skin = robot ? mat("#e9e6df", .55) : mat(TONES[o.tone] || TONES.clair);
    const joint = robot ? mat("#4a4f57", .6) : skin;
    const dark = mat("#1b1a18", .7);
    const g = new T.Group();

    // --- jambes
    const legR = .13 + fat * .05 + mus * .03;
    const hipW = .2 + fat * .06 + (elle ? .02 : 0);
    [-1, 1].forEach(s => {
      limb(g, legR, .42, joint === skin ? skin : joint, s * hipW * .75, .62, 0, 0);
      const shoe = mesh(new T.BoxGeometry(.24, .12, .36, 2, 2, 2), mat("#f4f1ea", .7), s * hipW * .75, .06, .05);
      shoe.geometry = roundBox(.24, .12, .36, .05); g.add(shoe);
    });

    // --- tronc : bassin + ventre + poitrine
    const torsoW = .34 + fat * .16 + mus * .12;
    const torso = mesh(SPH, skin, 0, 1.05, 0, torsoW, .42 + fat * .03, .26 + fat * .1 + mus * .04); g.add(torso);
    // ventre (Tacos XL) : une grosse sphère qui fond avec les séances
    if (fat > .02) g.add(mesh(SPH, skin, 0, .92 + fat * .02, .1 + fat * .08, .3 * fat + .12, .28 * fat + .1, .26 * fat + .1));
    // pectoraux + abdos quand il est sec
    if (!elle && mus > .1) [-1, 1].forEach(s => g.add(mesh(SPH, skin, s * .13 * (1 + mus * .4), 1.25, .14 + mus * .06, .15 + mus * .07, .1 + mus * .03, .08 + mus * .04)));
    if (!robot && fat < .1 && mus > .3) for (let i = 0; i < 3; i++) [-1, 1].forEach(s => g.add(mesh(SPH, skin, s * .055, .92 + i * .085, .2 + mus * .03, .05, .035, .03)));
    if (elle) g.add(mesh(SPH, mat("#2f5cff"), 0, 1.24, .1 + fat * .03, torsoW * .92, .12, .2 + fat * .06)); // brassière

    // --- caleçon / short à pois (départ)
    const shorts = mesh(new T.CylinderGeometry(torsoW * .98, torsoW * .92, .26, 32), new T.MeshStandardMaterial({ map: dotsTexture("#2f5cff", "#f4f1ea"), roughness: .85 }), 0, .76, 0, 1, 1, (.26 + fat * .1 + mus * .04) / torsoW * 1.02);
    g.add(shorts);

    // --- épaules + bras (biceps qui gonflent)
    const shY = 1.36, shX = torsoW * .92 + .04;
    const armR = .075 + fat * .035 + mus * .04;
    [-1, 1].forEach(s => {
      g.add(mesh(SPH, skin, s * shX, shY, 0, .11 + mus * .07 + fat * .03));  // deltoïde
      const up = limb(g, armR, .28, joint === skin ? skin : joint, s * (shX + .04), shY - .02, 0, s * (.18 + fat * .12));
      if (mus > .1) up.add(mesh(SPH, skin, 0, -.17, .04, armR * (1.1 + mus * .6), armR * (1.3 + mus * .5), armR * (1.1 + mus * .7)));
      up.add(mesh(SPH, joint === skin ? skin : joint, 0, -.42, 0, armR * .98));
      const fore = limb(up, armR * .92, .26, joint === skin ? skin : joint, 0, -.42, 0, -s * .1);
      fore.add(mesh(SPH, robot ? joint : skin, 0, -.42, 0, .085 + mus * .02)); // main
    });

    // --- cou + tête
    g.add(mesh(CAP(.08 + mus * .05, .06), skin, 0, 1.5, 0));
    const head = new T.Group(); head.position.set(0, 1.78, .02); g.add(head);
    if (robot) {
      const h = mesh(roundBox(.56, .46, .48, .14), skin, 0, 0, 0); head.add(h);
      head.add(mesh(roundBox(.44, .24, .05, .08), dark, 0, .01, .23));
      const eyeM = mat("#c8ff1a", .5);
      [-1, 1].forEach(s => head.add(mesh(CAP(.035, .06), eyeM, s * .09, .02, .26)));
      head.add(mesh(CAP(.02, .14), joint, 0, .32, 0)); head.add(mesh(SPH, mat("#c8ff1a", .6), 0, .44, 0, .045));
    } else {
      head.add(mesh(SPH, skin, 0, 0, 0, .3 + fat * .03, .31, .29 + fat * .02));
      [-1, 1].forEach(s => head.add(mesh(SPH, skin, s * (.3 + fat * .02), -.02, -.02, .06, .08, .04))); // oreilles
      head.add(mesh(SPH, skin, 0, -.04, .29, .045, .04, .04)); // nez
      [-1, 1].forEach(s => head.add(mesh(SPH, dark, s * .1, .05, .26, .032, .042, .02))); // yeux
      [-1, 1].forEach(s => { const b = mesh(CAP(.012, .07), mat(HAIR[o.tone]), s * .1, .13, .265); b.rotation.z = Math.PI / 2 + s * .12; head.add(b); }); // sourcils
      const mouth = mesh(new T.TorusGeometry(.06, .012, 8, 20, Math.PI), dark, 0, -.11, .265); mouth.rotation.z = Math.PI; head.add(mouth);
      const hairM = mat(HAIR[o.tone], .9);
      const cap = mesh(new T.SphereGeometry(1, 32, 16, 0, Math.PI * 2, 0, Math.PI * .45), hairM, 0, .02, -.01, .315, .33, .31); head.add(cap);
      head.add(mesh(SPH, hairM, .08, .2, .2, .17, .07, .09)); // mèche
      if (elle) { head.add(mesh(SPH, hairM, 0, .12, -.3, .11)); head.add(mesh(CAP(.08, .2), hairM, 0, -.08, -.36)); }
    }
    g.userData = { fat, mus, head };
    return g;
  }

  function roundBox(w, h, d, r) {
    const s = new T.Shape(); const x = -w / 2 + r, y = -h / 2 + r, ww = w - 2 * r, hh = h - 2 * r;
    s.moveTo(x, y - r); s.lineTo(x + ww, y - r); s.quadraticCurveTo(x + ww + r, y - r, x + ww + r, y);
    s.lineTo(x + ww + r, y + hh); s.quadraticCurveTo(x + ww + r, y + hh + r, x + ww, y + hh + r);
    s.lineTo(x, y + hh + r); s.quadraticCurveTo(x - r, y + hh + r, x - r, y + hh); s.lineTo(x - r, y); s.quadraticCurveTo(x - r, y - r, x, y - r);
    const geo = new T.ExtrudeGeometry(s, { depth: d - 2 * r, bevelEnabled: true, bevelSize: r, bevelThickness: r, bevelSegments: 4, curveSegments: 8 });
    geo.translate(0, 0, -(d - 2 * r) / 2); return geo;
  }

  // petite animation : respiration + clignement (à appeler à chaque image)
  function animateHero(g, t) {
    const b = Math.sin(t * 2.2) * .012; g.scale.y = 1 + b; g.position.y = 0;
    const h = g.userData.head; if (h) h.rotation.z = Math.sin(t * .9) * .03;
  }

  W.HMGHero3D = { buildHero, animateHero, STAGES };
})(window);
