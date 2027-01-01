'use strict';
/* Les pièces sont construites une fois par style, en millièmes de stature.
   Un seul tampon par avatar, dans la vue WebGL du corps. Les points d'attache
   viennent du maillage déformé, y compris pour la silhouette d'une autre date. */
const avatarLampes = {
  studio: [[1,.53,.2],[.86,.89,1],.22],
  ambre: [[1,.31,.06],[1,.77,.42],.63],
  polaire: [[.22,.69,1],[1,.48,.23],.63],
  nuit: [[.72,.35,1],[.22,.79,1],.66]
};
// Le même chemin vectoriel que la marque en tête de l’application, deux
// moitiés séparées par une diagonale transparente. Une texture par contexte.
function avatarEmbleme(gl) {
  const toile=document.createElement('canvas');
  toile.width=toile.height=512;
  const c=toile.getContext('2d'),demi=new Path2D(moitie);
  c.setTransform(512/810,0,0,512/690,-222*512/810,-282*512/690);
  c.fillStyle='#fff'; c.fill(demi);
  c.transform(-1,0,0,-1,1254,1254); c.fill(demi);
  const texture=gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D,texture);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,toile);
  for(const cote of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,cote,gl.CLAMP_TO_EDGE);
  gl.generateMipmap(gl.TEXTURE_2D);
  // De trois quarts, sans cette option, le bord du H se lit en marches d'escalier.
  const net=gl.getExtension('EXT_texture_filter_anisotropic')||gl.getExtension('WEBKIT_EXT_texture_filter_anisotropic');
  if(net)gl.texParameterf(gl.TEXTURE_2D,net.TEXTURE_MAX_ANISOTROPY_EXT,Math.min(8,gl.getParameter(net.MAX_TEXTURE_MAX_ANISOTROPY_EXT)));
  return texture;
}
const avatarMotif = `uniform sampler2D embleme;
float logoHMG(vec2 centre,float largeur){
  vec2 uv=vec2(.5)+centre*vec2(1.,-1.173913)/largeur;
  float encre=texture2D(embleme,uv).a;
  vec2 dedans=step(vec2(0.),uv)*step(uv,vec2(1.));
  return smoothstep(.27,.75,encre)*dedans.x*dedans.y;
}
// Les couleurs de la marque (#ff7a1a et #1f0d00 une fois à l'écran) : orange sur un tissu sombre, brun sur l'orange et les teintes claires.
vec3 encreHMG(vec3 fond){return mix(vec3(1.,.35,.04),vec3(.05,.015,.001),max(step(.62,fond.r),step(.45,fond.g)));}`;
// Repérer les deux écussons sur le modèle de référence, puis récupérer leur
// centre après chaque déformation : au milieu du torse, et sur une cuisse. Le rapport 810/690 reste celui du logo.
function avatarEcussons(m) {
  function proche(cx,cy){
    let d=Infinity, ancre=0;
    for(let i=0;i<m.n;i++){
      const x=Math.abs(m.repos[3*i]),y=m.repos[3*i+1],z=m.repos[3*i+2];
      if(z<=0||m.muscles[m.n*7+i]!==0)continue;
      const e=(x-cx)**2+(y-cy)**2;
      if(e<d){ancre=i*6;d=e}
    }
    return ancre;
  }
  const cuisse=proche(.057,.468),torse=proche(.0,.718);
  return p=>[-Math.abs(p[cuisse]),p[cuisse+1],0,p[torse+1]];
}
function avatarAttaches(m) {
  const refs = [[],[],[]];
  for (let j=0;j<m.n;j++) {
    const x=Math.abs(m.repos[3*j]),y=m.repos[3*j+1],z=m.repos[3*j+2];
    if (y>.9 && z>-.076 && m.muscles[m.n*7+j]===0) refs[0].push(j*6);
    if (y<.075) refs[1].push(j*6);
    if (x>.13 && y>.532 && y<.555) refs[2].push(j*6);
  }
  return din => {
    const [t,p,b] = refs.map(ids=>{
      let x=1,X=0,y=1,Y=0,z=1,Z=-1;
      for(const i of ids){
        const a=Math.abs(din[i]),c=din[i+1],d=din[i+2];
        x=Math.min(x,a); X=Math.max(X,a); y=Math.min(y,c); Y=Math.max(Y,c); z=Math.min(z,d); Z=Math.max(Z,d);
      }
      return [(x+X)/2,(y+Y)/2,(z+Z)/2,X-x,Y-y,Z-z,Y,X];
    });
    return [[0,t[6]-.065,t[2],Math.max(.92,Math.min(1.13,t[5]/.119))],
      [p[0],.001,p[2],Math.max(.89,Math.min(1.22,p[5]/.151))],
      [b[0],b[1],b[2],Math.max(.78,Math.min(1.5,b[5]/.040))]];
  };
}
function avatarPieces(peint) {
  const points=[],indices=[],pi=Math.PI,cos=Math.cos,sin=Math.sin;
  const noir=[.095,.09,.092],ombre=[.18,.18,.20],alu=[.48,.5,.53],blanc=[.95,.927,.88],feu=[1,.38,.07];
  const teinte=c=>c.map(x=>Math.max(0,x)**(1/2.2));
  const ton=teinte(peint.tissu), crin=teinte(peint.crin);
  const {coiffure,casque,bracelet,baskets}=peint;
  const mult=(v,f)=>v.map(x=>x*f),add=(u,v)=>u.map((x,i)=>x+v[i]);
  const unit=v=>mult(v,1/(Math.hypot(...v)||1)),cross=([a,b,c],[x,y,z])=>[b*z-c*y,c*x-a*z,a*y-b*x];
  let groupe=0;
  // Réseau paramétrique. Les normales gardent l'arrondi sur la couture.
  function surface(l,h,c,position) {
    const base=points.length/10;
    for(let i=0;i<=h;i++)for(let j=0;j<=l;j++){
      const u=j/l,v=i/h;
      const p=position(u,v),d=(a,b)=>add(position(u+a,v+b),mult(position(u-a,v-b),-1));
      const n=unit(cross(d(.0005,0),d(0,.0005)));
      points.push(...mult(p,.001),...n,...c,groupe);
      if(i<h&&j<l){const k=base+i*(l+1)+j;indices.push(k,k+1,k+l+1,k+1,k+l+2,k+l+1)}
    }
  }
  const boule=(c,p,r,l=14,h=9,a=0)=>surface(l,h,c,(u,v)=>{
    const t=2*pi*u,f=pi*(v-.5)*.999,x=r[0]*cos(f)*cos(t),y=r[1]*sin(f),z=r[2]*cos(f)*sin(t);
    return add(p,[x,y*cos(a)-z*sin(a),y*sin(a)+z*cos(a)]);
  });
  const lien=(c,p,q,r,l=7)=>{
    const w=unit(add(q,mult(p,-1))),n=unit(cross(w,Math.abs(w[0])<.9?[1,0,0]:[0,1,0])),b=cross(n,w);
    surface(l,1,c,(u,v)=>add(add(mult(p,1-v),mult(q,v)),add(mult(n,r*cos(2*pi*u)),mult(b,r*sin(2*pi*u)))));
  };
  if(coiffure===3){ // boucles volumineuses
    boule(crin,[0,45,-4],[52,36,64],24,12);
    for(let r=0;r<=4;r++){
      const nb=[19,18,16,12,6][r],arc=.08+r*.337;
      for(let j=0;j<nb;j++){
        const a=(j+r*.34)*2*pi/nb,d=10+2*sin(j*4+r);
        boule(mult(crin,.79+.21*cos(j*2.7+r)),[49*cos(a)*cos(arc),39+38*sin(arc)-Math.max(0,-sin(a))*6,-6+59*sin(a)*cos(arc)],[d,d+1,d+2],8,5);
      }
    }
  }
  if(coiffure===4){ // chignon
    boule(crin,[0,58,-43],[23,16,21],16);
    boule(ton,[0,65,-51],[22,9,21],16);
    boule(crin,[0,76,-62],[31,25,30],24,14);
    for(let i=-2;i<=2;i++)boule(mult(crin,.85+i*.045),[9*i,78,-61],[12,24-Math.abs(i)*2,31-Math.abs(i)*3],10,10,.4*i);
  }
  if(coiffure===5){ // tresses sur le crâne
    for(let j=-3;j<=3;j++)for(let k=0;k<=15;k++){
      const u=j*.25,a=.38+k*.169,r=Math.sqrt(1-u*u);
      boule(mult(crin,.78+.17*(k%2)),[u*44+sin(k*3.1)*1.3,1+65*sin(a)*r,-2+58*cos(a)*r],[5,6.6,6.6],7,5);
    }
  }
  if(casque){
    const coque=casque==='clair'?blanc:casque==='accord'?ton:ombre;
    surface(12,26,noir,(u,v)=>{const a=v*pi,b=u*2*pi;return [(54+4*cos(b))*cos(a),-9+(82+5*cos(b))*sin(a),-2+11*sin(b)]});
    surface(10,22,coque,(u,v)=>{const a=v*pi,b=u*2*pi;return [(57+2*cos(b))*cos(a),-9+(87+2*cos(b))*sin(a),-2+10*sin(b)]});
    for(const s of [-1,1]){
      boule(noir,[s*49,-10,-1],[12,28,23],18,12);
      boule(coque,[s*56,-10,-1],[12,26,21],18,12);
      boule(alu,[s*64,-10,-1],[5,17,14]);
      boule(noir,[s*65,-10,-1],[5,15,12]);
    }
  }
  if(baskets)for(const s of [-1,1]){
    groupe=s;
    const c=baskets==='craie'?blanc:baskets==='accord'?ton:noir, accent=baskets==='accord'?blanc:baskets==='craie'?ombre:feu;
    const pied=(x,y,z)=>[s*(x+.035*z),y,z];
    const section=(c,liste)=>{
      const arr=x=>Math.sign(x)*Math.abs(x)**.69;
      surface(28,liste.length-1,c,(u,v)=>{
        const a=v*(liste.length-1),i=Math.min(liste.length-2,Math.max(0,Math.floor(a)));
        const [y,w,prof,z]=liste[i].map((x,j)=>x+(liste[i+1][j]-x)*(a-i));
        return pied(w*arr(cos(u*pi*2)),y,z+prof*arr(sin(u*pi*2)));
      });
    };
    section(noir,[[0,2,2,0],[0,33,83,0],[4,35,85,0],[6,33,83,0]]);
    section(blanc,[[4,34,84,0],[6,36,86,0],[14,36,86,0],[17,34,84,0]]);
    section(c,[[15,34,84,0],[22,34,83,0],[29,34,79,-1],[34,33,65,-13],[45,31,53,-24],[59,27,42,-30],[65,25,39,-30],[62,21,32,-30],[54,19,30,-30]]);
    section(accent,[[15,35,84,0],[19,35,84,0]]);
    for(let i=0;i<5;i++){
      const z=42-i*10,y=40+i*5.6,w=13-i;
      lien(accent,pied(-w,y,z),pied(w,y,z),1.6);
      if(i)lien(accent,pied(-w-1,y-5.6,z+10),pied(w,y,z),1.05);
    }
    for(let j=0;j<2;j++)lien(accent,pied(35,21,5+j*11),pied(33,41,-12+j*11),2.35);
    lien(accent,pied(0,42,-78),pied(0,66,-70),3.3);
  }
  if(bracelet)for(const s of [-1,1]){
    if(s===-1&&bracelet==='montre')continue;
    groupe=2*s;
    const bande=(c,y,h,k)=>surface(20,1,c,(u,v)=>[cos(u*2*pi)*k,(v-.5)*h+y,sin(u*2*pi)*k*1.25-(v-.5)*h*.33]);
    if(bracelet==='montre'){
      bande(noir,0,18,21);
      boule(alu,[11,0,22],[14,16,7]);boule(noir,[11,0,24],[13,15,7]);
      boule(feu,[11,0,30],[8,9,1.5]);boule(noir,[11,0,31],[5.5,6,1.5]);
    }else{
      bande(bracelet==='tissu'?ton:ombre,0,31,21);bande(blanc,-10,2.4,21.7);bande(feu,-6,2.4,21.7);
    }
  }
  return {points:new Float32Array(points),indices:new Uint16Array(indices)};
}

function avatarEquipement(gl,programme,forme) {
  const repere=avatarAttaches(forme),v=gl.createBuffer(),i=gl.createBuffer();
  let moteur,taille=0,cle;
  function monter(style){
    const id=JSON.stringify([style.tissu,style.crin,style.coiffure,style.baskets,style.casque,style.bracelet]);
    if(cle===id)return;
    const geo=avatarPieces(style);cle=id;taille=geo.indices.length;if(!taille)return;
    gl.bindBuffer(gl.ARRAY_BUFFER,v);gl.bufferData(gl.ARRAY_BUFFER,geo.points,gl.STATIC_DRAW);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,i);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,geo.indices,gl.STATIC_DRAW);
  }
  function dessiner(style,din,vp,tour,decale,lever){
    if(!style.baskets&&!style.casque&&!style.bracelet&&style.coiffure<3)return;
    monter(style);if(!taille)return;
    moteur??=programme(`attribute vec3 p,n,c;attribute float groupe;uniform mat4 vp;uniform float tour,decale;uniform vec4 tete,pied,bras;varying vec3 normale,teinte,local;varying float y;
      void main(){float a=abs(groupe),s=sin(tour),k=cos(tour);mat3 r=mat3(k,0.,-s,0.,1.,0.,s,0.,k);
        vec4 rep=a<.5?tete:(a<1.5?pied:bras);rep.x*=sign(groupe);
        vec3 q=r*(rep.xyz+p*rep.w);q.x+=decale;y=q.y;normale=r*n;teinte=c;local=p;gl_Position=vp*vec4(q,1.);}`,
      `precision highp float;varying vec3 normale,teinte,local;varying float y;uniform float lever;uniform vec3 contre,reflet;
      ${avatarMotif}
      void main(){if(y>lever)discard;vec3 n=normalize(normale);if(n.z<0.)n=-n;
        float g=max(0.,dot(n,normalize(vec3(-.5,.76,.55))));
        float bord=pow(1.-clamp(n.z,0.,1.),2.);
        vec3 l=teinte*(.39+.65*g)+.11*pow(g,8.)+bord*(.08+.28*mix(reflet,contre,n.x*.5+.5));
        float h=logoHMG(vec2(-sign(local.x)*(local.z+.001),local.y+.010),.0185);
        l=mix(l,pow(encreHMG(pow(teinte,vec3(1.42))),vec3(.7045)),h*step(.066,abs(local.x)));
        gl_FragColor=vec4(l,1.);}`);
    const [t,p,b]=repere(din),u=moteur.u;
    gl.useProgram(moteur.p);gl.uniformMatrix4fv(u.vp,false,vp);
    gl.uniform4fv(u.tete,t);gl.uniform4fv(u.pied,p);gl.uniform4fv(u.bras,b);
    gl.uniform1f(u.tour,tour);gl.uniform1f(u.decale,decale);gl.uniform1f(u.lever,lever);
    gl.uniform3fv(u.contre,style.lampe[0]);gl.uniform3fv(u.reflet,style.lampe[1]);
    gl.bindBuffer(gl.ARRAY_BUFFER,v);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,i);
    const actives=[];
    for(const [nom,d,n] of [['p',0,3],['n',3,3],['c',6,3],['groupe',9,1]]){
      const k=moteur.a(nom);gl.enableVertexAttribArray(k);gl.vertexAttribPointer(k,n,gl.FLOAT,false,40,d*4);actives.push(k);
    }
    gl.drawElements(gl.TRIANGLES,taille,gl.UNSIGNED_SHORT,0);
    for(const k of actives)gl.disableVertexAttribArray(k);
  }
  return dessiner;
}
