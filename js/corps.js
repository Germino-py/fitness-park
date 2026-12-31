'use strict';
/* Le corps en 3D de l'écran Progrès (demande de HMG du 30/12/2026 : « un endroit futuriste, avec un effet wao »). Il tourne, on le fait tourner du doigt,
   et les muscles travaillés s'allument en orange. Dessiné par le téléphone avec WebGL, sans bibliothèque : le corps vient de Talktofit 3D (licence MIT,
   img/gestes/LICENCE-Talktofit-3D.txt), allégé par outils/corps/. Sans WebGL, la page montre une image fixe, et la liste des muscles dit la même chose. */
const Corps = (() => {
  const GROUPES = ['Jambes', 'Fessiers', 'Dos', 'Pectoraux', 'Épaules', 'Biceps', 'Triceps', 'Abdos'];
  const RANG = [0, 1, 2, 3, 4, 5, 8, 6];   // leur place dans les fichiers .bin : 7 dit ce qui est un bras, et les triceps, séparés des biceps le 31/12/2026, sont à la fin
  const VUE = { Fessiers: Math.PI, Dos: Math.PI, Triceps: 2.45, Biceps: .55, Épaules: .55 };   // de quel côté on tourne le corps pour montrer un muscle
  const adresse = m => `img/corps/corps-${m}.bin?v=2`;
  const gardes = {};
  async function lire(m) {   // les deux corps sont compressés : 160 Ko chacun
    const r = await fetch(adresse(m)); if (!r.ok) throw new Error('corps ' + r.status);
    const b = await new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(), d = new DataView(b), n = d.getUint16(4, true), t = d.getUint16(6, true);
    let o = 8; const part = (T, l) => { const a = new T(b.slice(o, o + l * T.BYTES_PER_ELEMENT)); o += l * T.BYTES_PER_ELEMENT; return a; };
    const p = part(Int16Array, 3 * n), nor = part(Int8Array, 3 * n), creux = part(Uint8Array, n), w = part(Uint8Array, 8 * n), i = part(Uint16Array, 3 * t), tri = part(Uint8Array, n), v = new Float32Array(16 * n);
    for (let k = 0; k < n; k++) { for (let c = 0; c < 3; c++) { v[16 * k + c] = p[c * n + k] / 30000; v[16 * k + 3 + c] = nor[c * n + k] / 127; } v[16 * k + 6] = creux[k] / 255; v[16 * k + 7] = w[7 * n + k] / 255; RANG.forEach((r, g) => { v[16 * k + 8 + g] = (r < 8 ? w[r * n + k] : tri[k]) / 255; }); }
    return { v, i };
  }
  const charger = m => gardes[m] ??= lire(m).catch(e => { delete gardes[m]; throw e; });

  const VS = `attribute vec3 p,n;attribute vec2 c;attribute vec4 a;attribute vec4 b;uniform mat4 vp;uniform float tour;uniform vec4 fa,fb,sa,sb;varying vec3 vn,vp3;varying float vc,vf,vs,vb;varying vec3 vq;
void main(){vq=p;vb=c.y;float s=sin(tour),k=cos(tour);mat3 r=mat3(k,0.,-s,0.,1.,0.,s,0.,k);vec3 q=r*p;vn=r*n;vp3=q;vc=c.x;vf=dot(a,fa)+dot(b,fb);vs=dot(a,sa)+dot(b,sb);gl_Position=vp*vec4(q,1.);}`;
  const FS = `precision highp float;varying vec3 vn,vp3;varying float vc,vf,vs,vb;varying vec3 vq;uniform vec3 oeil;uniform float femme;uniform float temps,lever,choisi;
float bande(float x,float a,float b){return smoothstep(a-.0022,a+.0022,x)*(1.-smoothstep(b-.0022,b+.0022,x));}
void main(){vec3 n=normalize(vn),e=normalize(oeil-vp3);if(dot(n,e)<0.)n=normalize(n-1.02*dot(n,e)*e);float face=max(dot(n,e),0.),bord=pow(1.-face,2.6);
if(vp3.y>lever)discard;
float haut=.5+.5*n.y,cle=max(dot(n,normalize(vec3(-.55,.65,.6))),0.),arriere=max(dot(n,normalize(vec3(.7,.35,-.65))),0.),autre=max(dot(n,normalize(vec3(-.8,.2,-.5))),0.);
float relief=mix(1.,.42,smoothstep(.45,1.,vc));
vec3 peau=vec3(.115,.105,.098)*(.45+.55*haut)+vec3(.40,.375,.35)*cle*.62;
float corps=1.-step(.5,vb),ax=abs(vq.x);
float ligne=mix(mix(.898,.938,smoothstep(-.034,-.026,vq.z)),.953,smoothstep(.012,.034,vq.z));
float cheveux=max(smoothstep(ligne-.0015,ligne+.0015,vq.y)*corps,femme*step(.80,vq.y)*step(.2,vb)*step(ax,.045));
peau=mix(peau,vec3(.045,.038,.034)+vec3(.20,.17,.15)*pow(cle,3.),cheveux);
float bas=bande(vq.y,.405,.590),haut2=femme*bande(vq.y,.675,.772+.55*max(0.,ax-.035))*(1.-smoothstep(.086,.090,ax)*step(.735,vq.y));
float tenue=max(bas*max(corps,step(ax,.088)),haut2*corps);
peau=mix(peau,peau*vec3(.30,.29,.28),tenue)*mix(relief,1.,tenue*.6);
float f=clamp(vf,0.,1.),ici=choisi>.5?clamp(vs,0.,1.):1.;
f*=mix(.22,1.,ici);
float souffle=.92+.08*sin(temps*1.7-vp3.y*5.);
vec3 orange=vec3(1.,.40,.055),clair=vec3(1.,.74,.42);
vec3 feu=orange*(.42+.75*cle+.35*haut)*relief+clair*pow(face,3.)*.16*cle;
vec3 col=mix(peau,feu*souffle,smoothstep(.02,.95,f)*mix(.96,.50,tenue));
if(choisi>.5)col=mix(col*.62,col+vec3(.16,.13,.1)*clamp(vs,0.,1.),clamp(vs,0.,1.));
col+=vec3(1.,.80,.62)*(1.-tenue*mix(.97,.55,smoothstep(.05,.08,ax)))*(bord*.52*(.3+arriere+autre)+pow(arriere,3.)*.16+pow(autre,4.)*.10);
float raie=.5+.5*sin(vp3.y*900.);col*=.955+.045*raie;
float front=lever-vp3.y;col+=vec3(1.,.55,.2)*exp(-front*26.)*step(lever,1.08)*1.5;
float onde=fract(temps*.11)*1.7-.2;col+=vec3(1.,.5,.18)*exp(-pow((vp3.y-onde)*46.,2.))*.20;
col*=smoothstep(-.02,.10,vp3.y)*.35+.65;
gl_FragColor=vec4(pow(col,vec3(.4545*1.55)),1.);}`;
  const VSOL = `attribute vec2 p;uniform mat4 vp;varying vec2 q;void main(){q=p;gl_Position=vp*vec4(p.x,0.,p.y,1.);}`;
  const FSOL = `precision highp float;varying vec2 q;uniform float temps,lever;
float trait(float r,float a,float l){return smoothstep(l,0.,abs(r-a));}
void main(){float r=length(q),a=atan(q.y,q.x),k=clamp(lever,0.,1.);
float lueur=exp(-r*r*16.)*.95+exp(-r*r*3.2)*.22;
float anneaux=trait(r,.30*k,.004)*.95+trait(r,.42*k,.0022)*.45+trait(r,.62*k,.0018)*.28;
float crans=trait(r,.36*k,.016)*step(.55,fract(a*11.4592+temps*.05))*.34;
float balai=trait(r,.52*k,.006)*smoothstep(.55,1.,fract(a/6.28318-temps*.07))*.9;
float onde=fract(temps*.22);float vague=trait(r,.3+onde*.62,.012)*(1.-onde)*.30;
float g=(anneaux+crans+balai+vague)*smoothstep(.98,.55,r)+lueur*k;
vec3 c=mix(vec3(1.,.42,.08),vec3(1.,.78,.5),clamp(anneaux*.35,0.,1.))*g;gl_FragColor=vec4(c,clamp(g,0.,1.));}`;
  const VPOU = `attribute vec4 p;uniform mat4 vp;uniform float temps,taille;varying float o;void main(){float y=fract(p.y+temps*p.w*.035);float a=p.x+temps*.05*p.w;gl_Position=vp*vec4(cos(a)*p.z,y*1.12,sin(a)*p.z,1.);gl_PointSize=taille*(1.+p.w)/gl_Position.w;o=smoothstep(0.,.15,y)*smoothstep(1.,.6,y)*(.25+.5*p.w);}`;
  const FPOU = `precision mediump float;varying float o;void main(){float d=length(gl_PointCoord-.5);float g=smoothstep(.5,.0,d)*o;gl_FragColor=vec4(vec3(1.,.66,.36)*g,g);}`;

  const fois = (a, b) => { const r = new Float32Array(16); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { let s = 0; for (let k = 0; k < 4; k++) s += a[4 * k + j] * b[4 * i + k]; r[4 * i + j] = s; } return r; };
  const norme = v => { const l = Math.hypot(...v); return v.map(x => x / l); }, croix = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], point = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  function camera(rapport) {   // on regarde le corps d'un peu plus haut que la taille ; dans un cadre étroit, on recule
    const angle = .46, recul = Math.max(1, .74 / rapport) * 2.62, oeil = [0, .80, recul], vise = [0, .505, 0], z = norme([oeil[0] - vise[0], oeil[1] - vise[1], oeil[2] - vise[2]]), x = norme(croix([0, 1, 0], z)), y = croix(z, x), f = 1 / Math.tan(angle / 2), a = .1, b = 20;
    return { oeil, vp: fois([f / rapport, 0, 0, 0, 0, f, 0, 0, 0, 0, (a + b) / (a - b), -1, 0, 0, 2 * a * b / (a - b), 0], [x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -point(x, oeil), -point(y, oeil), -point(z, oeil), 1]) };
  }

  /* Monte le corps dans ce canvas. « forces » : huit nombres de 0 à 1, dans l'ordre de GROUPES. Rend de quoi changer les muscles, en montrer un seul, et tout arrêter.
     Le canvas parti de la page, le dessin s'arrête tout seul. */
  async function monter(cv, { modele = 'h', forces = [], immobile = false, depuis = 0, perdu = null, touche = null } = {}) {
    if (typeof DecompressionStream === 'undefined') return null;
    const gl = cv.getContext('webgl', { alpha: true, antialias: true, premultipliedAlpha: true, powerPreference: 'low-power' }); if (!gl) return null;
    const { v, i } = await charger(modele); if (!cv.isConnected) return null;
    const prog = (vs, fs) => { const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error('dessin 3D : ' + gl.getShaderInfoLog(o)); gl.attachShader(p, o); } gl.linkProgram(p);
      return { p, u: new Proxy({}, { get: (c, n) => c[n] ??= gl.getUniformLocation(p, n) }), a: n => gl.getAttribLocation(p, n) }; };
    const tampon = (sorte, d) => { const b = gl.createBuffer(); gl.bindBuffer(sorte, b); gl.bufferData(sorte, d, gl.STATIC_DRAW); return b; };
    const corps = prog(VS, FS), sol = prog(VSOL, FSOL), pou = prog(VPOU, FPOU), bv = tampon(gl.ARRAY_BUFFER, v), bi = tampon(gl.ELEMENT_ARRAY_BUFFER, i), bs = tampon(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]));
    const NP = 46, bp = tampon(gl.ARRAY_BUFFER, new Float32Array(Array.from({ length: NP }, (_, k) => { const h = n => { const x = Math.sin(k * 127.1 + n * 311.7) * 43758.5453; return x - Math.floor(x); }; return [h(1) * 6.283, h(2), .24 + h(3) * .5, h(4)]; }).flat()));
    let but = GROUPES.map((_, g) => forces[g] || 0), vu = but.map(() => 0), seul = -1, montre = 0, tour = immobile ? .5 : -.75, vers = null, elan = 0, tenu = false, dernier = 0, debut = 0, image = 0, visible = true, reste = 0;
    const rapport = () => Math.min(2.5, devicePixelRatio || 1);
    function dessiner(t) {
      const l = Math.round(cv.clientWidth * rapport()), h = Math.round(cv.clientHeight * rapport()); if (!l || !h) return; if (cv.width !== l || cv.height !== h) { cv.width = l; cv.height = h; }
      const { oeil, vp } = camera(l / h), lever = immobile ? 2 : Math.min(2, .02 + Math.pow(Math.min(1, t / 1.5), 1.6) * 1.12 + (t > 1.5 ? 1 : 0));
      gl.viewport(0, 0, l, h); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.disable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      gl.useProgram(sol.p); gl.bindBuffer(gl.ARRAY_BUFFER, bs); let k = sol.a('p'); gl.enableVertexAttribArray(k); gl.vertexAttribPointer(k, 2, gl.FLOAT, false, 0, 0);
      gl.uniformMatrix4fv(sol.u.vp, false, vp); gl.uniform1f(sol.u.temps, t); gl.uniform1f(sol.u.lever, Math.min(1, t / .8 + (immobile ? 1 : 0))); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); gl.disableVertexAttribArray(k);
      gl.enable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.useProgram(corps.p); gl.bindBuffer(gl.ARRAY_BUFFER, bv); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, bi); const ouverts = [];
      for (const [n, c, d] of [['p', 3, 0], ['n', 3, 3], ['c', 2, 6], ['a', 4, 8], ['b', 4, 12]]) { k = corps.a(n); if (k < 0) continue; gl.enableVertexAttribArray(k); gl.vertexAttribPointer(k, c, gl.FLOAT, false, 64, 4 * d); ouverts.push(k); }
      gl.uniformMatrix4fv(corps.u.vp, false, vp); gl.uniform3fv(corps.u.oeil, oeil); gl.uniform1f(corps.u.tour, tour); gl.uniform1f(corps.u.temps, t); gl.uniform1f(corps.u.lever, lever); gl.uniform1f(corps.u.choisi, montre); gl.uniform1f(corps.u.femme, modele === 'f' ? 1 : 0);
      gl.uniform4fv(corps.u.fa, vu.slice(0, 4)); gl.uniform4fv(corps.u.fb, vu.slice(4)); const s = GROUPES.map((_, g) => g === seul ? 1 : 0); gl.uniform4fv(corps.u.sa, s.slice(0, 4)); gl.uniform4fv(corps.u.sb, s.slice(4));
      gl.drawElements(gl.TRIANGLES, i.length, gl.UNSIGNED_SHORT, 0); for (const o of ouverts) gl.disableVertexAttribArray(o);
      if (!immobile) { gl.enable(gl.BLEND); gl.depthMask(false); gl.useProgram(pou.p); gl.bindBuffer(gl.ARRAY_BUFFER, bp); k = pou.a('p'); gl.enableVertexAttribArray(k); gl.vertexAttribPointer(k, 4, gl.FLOAT, false, 0, 0); gl.uniformMatrix4fv(pou.u.vp, false, vp); gl.uniform1f(pou.u.temps, t); gl.uniform1f(pou.u.taille, h * .011); gl.drawArrays(gl.POINTS, 0, NP); gl.disableVertexAttribArray(k); gl.depthMask(true); }
    }
    function pas(maintenant) {
      image = 0; if (!cv.isConnected) return arreter(); if (!visible || document.hidden || gl.isContextLost()) return;
      const dt = Math.min(.05, dernier ? (maintenant - dernier) / 1000 : 0); dernier = maintenant; if (!debut) debut = maintenant - depuis * 1000; const t = (maintenant - debut) / 1000;
      if (vers != null) { const e = vers - tour; tour += e * Math.min(1, dt * 5); if (Math.abs(e) < .004) { tour = vers; vers = null; } } else if (!tenu) { elan *= Math.exp(-dt * 2.4); tour += elan * dt + (immobile || seul >= 0 ? 0 : .22 * dt); }
      let bouge = false; vu = vu.map((x, g) => { const n = x + (but[g] - x) * Math.min(1, t > 1 || immobile ? dt * 3.2 : 0); if (Math.abs(but[g] - n) > .002) bouge = true; return n; });
      dessiner(t); if (!immobile || bouge || vers != null || tenu || Math.abs(elan) > .02) suite(); else dernier = 0;
    }
    const suite = () => { if (!image && visible && !fini) image = requestAnimationFrame(pas); };
    /* Le muscle sous le doigt (demande de HMG du 31/12/2026) : on pose le corps à plat comme à l'écran, et on garde le triangle le plus proche de l'œil.
       Un doigt est large : si le point touché n'est sur aucun muscle, on regarde juste autour. Rend le nom du muscle, ou rien. */
    function sous(cx, cy) {
      const r = cv.getBoundingClientRect(), { vp } = camera(r.width / r.height), s = Math.sin(tour), k = Math.cos(tour), n = v.length / 16, X = new Float32Array(n), Y = new Float32Array(n), Z = new Float32Array(n);
      for (let j = 0; j < n; j++) { const a = v[16 * j], y = v[16 * j + 1], b = v[16 * j + 2], x = k * a + s * b, z = k * b - s * a, w = vp[3] * x + vp[7] * y + vp[11] * z + vp[15]; X[j] = ((vp[0] * x + vp[4] * y + vp[8] * z + vp[12]) / w + 1) / 2 * r.width; Y[j] = (1 - (vp[1] * x + vp[5] * y + vp[9] * z + vp[13]) / w) / 2 * r.height; Z[j] = w; }
      const au = (x, y) => { let pres = Infinity, poids = null;
        for (let q = 0; q < i.length; q += 3) { const a = i[q], b = i[q + 1], c = i[q + 2]; if (Math.max(Y[a], Y[b], Y[c]) < y || Math.min(Y[a], Y[b], Y[c]) > y || Math.max(X[a], X[b], X[c]) < x || Math.min(X[a], X[b], X[c]) > x) continue;
          const d = (X[b] - X[a]) * (Y[c] - Y[a]) - (X[c] - X[a]) * (Y[b] - Y[a]); if (!d) continue; const e = ((x - X[a]) * (Y[c] - Y[a]) - (X[c] - X[a]) * (y - Y[a])) / d, f = ((X[b] - X[a]) * (y - Y[a]) - (x - X[a]) * (Y[b] - Y[a])) / d; if (e < 0 || f < 0 || e + f > 1) continue;
          const z = Z[a] + e * (Z[b] - Z[a]) + f * (Z[c] - Z[a]); if (z < pres) { pres = z; poids = GROUPES.map((_, g) => (1 - e - f) * v[16 * a + 8 + g] + e * v[16 * b + 8 + g] + f * v[16 * c + 8 + g]); } }
        return poids; };
      const x = cx - r.left, y = cy - r.top;
      for (const rayon of [0, 9, 18]) { const somme = GROUPES.map(() => 0); for (let q = 0; q < (rayon ? 8 : 1); q++) { const l = au(x + rayon * Math.cos(q * Math.PI / 4), y + rayon * Math.sin(q * Math.PI / 4)); if (l) l.forEach((w, g) => { somme[g] += w; }); } const fort = Math.max(...somme); if (fort > .3) return GROUPES[somme.indexOf(fort)]; }
      return '';
    }
    let x0 = 0, t0 = 0, pose = null; const bas = e => { pose = { x: e.clientX, y: e.clientY, t: e.timeStamp }; tenu = true; vers = null; elan = 0; x0 = e.clientX; t0 = e.timeStamp; }, glisse = e => { if (!tenu) return; if (pose && Math.hypot(e.clientX - pose.x, e.clientY - pose.y) > 8) pose = null; const d = (e.clientX - x0) * .011, dt = Math.max(8, e.timeStamp - t0) / 1000; tour += d; elan = .6 * elan + .4 * Math.max(-9, Math.min(9, d / dt)); x0 = e.clientX; t0 = e.timeStamp; suite(); }, haut = e => { const p = tenu && e.type === 'pointerup' && pose && e.timeStamp - pose.t < 500 ? pose : null; tenu = false; pose = null; if (p) { elan = 0; if (touche) touche(sous(p.x, p.y)); } suite(); };
    cv.addEventListener('pointerdown', bas); addEventListener('pointermove', glisse, { passive: true }); addEventListener('pointerup', haut); addEventListener('pointercancel', haut); document.addEventListener('visibilitychange', reprendre);
    function reprendre() { dernier = 0; suite(); }
    const oeilleton = new IntersectionObserver(l => { visible = l.at(-1).isIntersecting; if (!cv.isConnected) arreter(); else if (visible) reprendre(); }); oeilleton.observe(cv);
    const taille = new ResizeObserver(() => suite()); taille.observe(cv);
    let fini = false; cv.addEventListener('webglcontextlost', () => { if (fini) return; arreter(); if (perdu) perdu(); });   // un iPhone reprend parfois la 3D à une appli restée derrière : on la refait
    function arreter() { if (fini) return; fini = true; cv.vivante = false; cancelAnimationFrame(image); image = 0; visible = false; oeilleton.disconnect(); taille.disconnect(); removeEventListener('pointermove', glisse); removeEventListener('pointerup', haut); removeEventListener('pointercancel', haut); document.removeEventListener('visibilitychange', reprendre); gl.getExtension('WEBGL_lose_context')?.loseContext(); }
    if (immobile) vu = but.slice(); suite();
    return { arreter, sous, age: () => debut ? (performance.now() - debut) / 1000 : 0,
      allumer(f) { but = GROUPES.map((_, g) => f[g] || 0); suite(); },
      montrer(g, tourner = true) { seul = GROUPES.indexOf(g); montre = seul >= 0 ? 1 : 0; if (seul >= 0 && tourner) {   // touché du doigt, le muscle est déjà devant : le corps ne tourne pas
        const veut = VUE[g] ?? .25; vers = veut + Math.round((tour - veut) / (2 * Math.PI)) * 2 * Math.PI; elan = 0; } suite(); } };
  }
  return { GROUPES, charger, monter };
})();
