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
// Points du cou, du torse et des hanches. Les accessoires qui couvrent
// plusieurs zones utilisent leurs cotes réelles, en millièmes de stature.
function avatarReleves(m) {
  const buste=[];
  for(let j=0;j<m.n;j++){
    const y=m.repos[3*j+1]*1000;
    if(y>=490&&y<894&&m.muscles[m.n*7+j]<115)buste.push([j*6,y]);
  }
  return (din,habit)=>{
    const bande=(h,demi,x=200)=>{
      let min=1,max=-1,large=0,y=0,n=0;
      for(const [j,h0] of buste)if(Math.abs(h0-h)<demi && Math.abs(din[j])*1000<x) {
        min=Math.min(min,din[j+2]);max=Math.max(max,din[j+2]);large=Math.max(large,Math.abs(din[j]));
        y+=din[j+1];n++;
      }
      return n?[large*1000,y*1000/n,min*1000,max*1000]:[50,h,-60,42];
    };
    const taille=bande(629,11);
    function contour(marge) {
      // Appuis du cuir, relevés dans le plan de la ceinture une fois le
      // corps posé. Aux hanches, la déformation verticale compte aussi.
      const centre=(taille[2]+taille[3])*.5;
      const axes=Array.from({length:48},(_,k)=>[Math.sin(k*Math.PI/24),Math.cos(k*Math.PI/24)]);
      const plans=[-26,0,26].map(h=>{
        const rayon=new Float32Array(48);
        const appui=(p,j)=>{
          const dy=Math.abs(p[j+1]*1000-taille[1]-h);
          if(dy>28)return;
          const x=Math.abs(p[j])*1000, z=p[j+2]*1000-centre;
          for(let t=0;t<48;t++){
            const [a,b]=axes[t];
            rayon[t]=Math.max(rayon[t],Math.abs(a)*x+b*z-.62*Math.max(0,dy-9));
          }
        };
        for(const [j] of buste)appui(din,j);
        if(habit)for(let i=0;i<habit.p.length;i+=6)if(habit.couche[4*i+7]<.48)appui(habit.p,i);
        return rayon;
      });
      return (angle,v,e)=>{
        const x=Math.sin(angle),z=Math.cos(angle),u=Math.abs(v*2-1);
        let r=300;
        for(let t=0;t<48;t++){
          const [a,b]=axes[t],k=a*x+b*z;
          if(k>.25)r=Math.min(r,(plans[1][t]*(1-u)+plans[v<.5?0:2][t]*u+marge)/k);
        }
        return [(r+e)*x,taille[1]+(2*v-1)*(26-1.6*z),centre+(r+e)*z];
      };
    }
    return {col:bande(860,10,57),nuque:bande(876,9,65),dos:bande(800,22,63),torse:bande(763,27,64),taille,contour};
  };
}
const avatarHauteurBasket = type => type==='montante' ? 90 : type==='piste' ? 63 : type==='levee' ? 60 : 67;
function avatarPieces(peint,corps,retouche=false) {
  const points=[],indices=[],pi=Math.PI,cos=Math.cos,sin=Math.sin;
  const noir=[.095,.09,.092],ombre=[.18,.18,.20],alu=[.48,.5,.53],blanc=[.95,.927,.88],feu=[1,.38,.07];
  const teinte=c=>c.map(x=>Math.max(0,x)**(1/2.2));
  const ton=teinte(peint.tissu), crin=teinte(peint.crin);
  const {coiffure,casque,bracelet,baskets}=peint;
  const mult=(v,f)=>v.map(x=>x*f),add=(u,v,k=1)=>u.map((x,i)=>x+k*v[i]);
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
  // Un jonc cousu ou un cordon souple, avec une section ronde.
  function passepoil(c,rayon,nb,f){
    surface(nb,7,c,(u,v)=>{
      const p=f(u),a=unit(add(f(u+.001),f(u-.001),-1));
      const b=unit(cross(a,Math.abs(a[1])<.9?[0,1,0]:[0,0,1])),d=cross(a,b);
      return add(add(p,b,rayon*cos(v*2*pi)),d,rayon*sin(v*2*pi));
    });
  }
  if(peint.haut==='sweat'&&corps){
    groupe=3;
    const {col,nuque,dos,torse}=corps, y=col[1],larg=Math.max(60,nuque[0]+22);
    const fond=mult(ton,.62),liseret=mult(ton,1.14);
    // Capuche ouverte. Le panneau arrière vient se plier sous le bourrelet.
    const repli=(u,v)=>{
      const a=pi*(u*2-1),k=.5-.5*cos(a),l=sin(a);
      const x=l*(larg+10+15*v)*(1-.09*v);
      const devant=Math.max(col[3]+25,dos[3]+20);
      const z=devant+(dos[2]-devant-26)*k+(6+16*k)*v+1.5*sin(5*a+v*2);
      const h=y+3-27*Math.pow(1-k,4)+6*l*l-(25+91*k*k)*v;
      return [x,h+5*sin(pi*v)*cos(a*3),z-22*sin(pi*v)*k+4*cos(6*a)*v];
    };
    surface(46,14,ton,repli);
    surface(46,15,fond,(u,v)=>{const a=2*pi*u,b=2*pi*v;const p=repli(u,.035);return add(p,[13*sin(a)*-cos(b),13*sin(b),-14*cos(a)*cos(b)])});
    passepoil(liseret,2.1,50,u=>add(repli(u,.05),[0,11,0]));
    passepoil(fond,3.8,46,u=>repli(u,.99));
    for(const s of [-1,1]){
      const a=repli(.5+s*.044,.4),b=[s*31,torse[1]-7+(s+1)*6,torse[3]+23];
      a[2]+=12;
      const corde=u=>[a[0]*(1-u)+b[0]*u-3*s*sin(pi*u),a[1]+(b[1]-a[1])*u,a[2]+(b[2]-a[2])*u+9*sin(pi*u)];
      boule(alu,a,[4,4,2]);passepoil(blanc,2.1,14,corde);lien(alu,corde(.91),b,2.05);
    }
    groupe=0;
  }
  // Coupe de la ceinture sur trois sections mesurées du ventre.
  if(peint.ceinture&&corps){
    groupe=3;
    const c=peint.ceinture==='cuir'?[.17,.135,.11]:[.67,.51,.34], bord=mult(c,.49);
    const {taille}=corps;
    const contour=corps.contour(6.6);
    const sangle=(u,v,e=0)=>contour(pi*(u*2-1),v,e);
    surface(64,6,c,sangle);
    for(const bordure of [0,1]){
      surface(64,2,bord,(u,v)=>sangle(u,bordure,-6*v));
      passepoil(bord,1.5,64,u=>sangle(u,bordure));
      passepoil([.80,.65,.49],.65,64,u=>sangle(u,bordure?.924:.076,.4));
    }
    surface(32,5,mult(c,.78),(u,v)=>sangle(.486+.18*u,.21+.58*v,3));
    const devant=sangle(.5,.5,7)[2], boucle=(x,y,z=0)=>[x,taille[1]+y,devant+z];
    for(const d of [-1,1]){
      lien(alu,boucle(-22,19*d),boucle(22,19*d),3.1);
      lien(alu,boucle(22*d,-19),boucle(22*d,19),3.1);
      for(const b of [-1,1])boule(alu,boucle(22*b,19*d),[3.1,3.1,3.1],8,5);
      lien(alu,boucle(-18,6*d,1),boucle(11,6*d,1),1.8);
      for(let j=0;j<4;j++)boule(noir,sangle(.551+j*.014,.5+d*.115,3.6),[2.2,2.2,2.2],8,5);
    }
    surface(4,5,bord,(u,v)=>sangle(.533+.013*u,.12+.76*v,6));
  }

  // Ces deux pièces sont les seules à retailler pendant le déplacement
  // du mètre. Les chaussures et les accessoires restent dans le tampon.
  if(retouche)return new Float32Array(points);
  groupe=0;
  if(coiffure===4){ // chignon
    boule(crin,[0,58,-43],[23,16,21],16);
    boule(ton,[0,65,-51],[22,9,21],16);
    boule(crin,[0,76,-62],[31,25,30],24,14);
    for(let i=-2;i<=2;i++)boule(mult(crin,.85+i*.045),[9*i,78,-61],[12,24-Math.abs(i)*2,31-Math.abs(i)*3],10,10,.4*i);
  }
  // Coiffes. Le bord suit le front et descend à l'arrière du crâne.
  // Les six panneaux de la casquette se rejoignent sous le bouton.
  const {coiffe,lunettes}=peint;
  const bonnet=coiffe==='bonnet',ruban=coiffe==='ruban';
  if(coiffe){
    groupe=ruban?5:4;
    const c=ruban?ton:bonnet?mult(ton,.51):[.14,.135,.15],fond=mult(c,.69);
    const bord=(u,v,e=0)=>{
      const a=2*pi*u, hauteur=ruban?20:bonnet?25:7;
      const r=bonnet?56:ruban?52:53, q=e+(bonnet?1.5:1)*sin(pi*v);
      const h=(ruban?4:bonnet?6:11)+v*hauteur+(ruban?9:bonnet?8:9)*cos(a);
      return [(r+q-1.6*v)*sin(a),h,(r+12+q-2.0*v)*cos(a)+1];
    };
    if(!ruban){
      const pan=(u,v)=>{
        const a=2*pi*u,b=v*pi*.5,r=Math.pow(Math.max(.000001,cos(b)),.79);
        const [x,y,z]=bord(u,.75,-.3),p=bonnet?.8*cos(50*a):1.24*sin(3*a)**2;
        return [r*(x+p*sin(a)),y+(bonnet?90-y:77-y)*sin(b)+p*sin(2*b),r*(z+p*cos(a))-(bonnet?10:4)*sin(b)];
      };
      surface(bonnet?106:48,15,c,pan);
      if(!bonnet){
        for(let i=0;i<6;i++){
          passepoil(mult(c,1.53),.79,18,u=>pan((i+.5)/6,u*.99));
          const q=pan(i/6,.39);
          boule(noir,q,[2.1,2.1,2.1],8,5);
        }
        boule(fond,[0,77,-4],[5,3.8,5]);
        const visiere=(u,v)=>{
          const a=2*u-1;
          return [a*(45+3*v),21-9*a*a-7*v-4*v*v,60-32*a*a+v*(47+14*a*a)*Math.sqrt(1-.978*a*a)];
        };
        surface(36,8,c,visiere);
        surface(36,4,fond,(u,v)=>add(visiere(u,v),[0,-3.4,0]));
        surface(36,1,ton,(u,v)=>add(visiere(u,1),[0,-3.5*v,0]));
        for(const v of [.84,.92])passepoil(mult(c,1.62),.44,34,u=>visiere(u,v));
      }
    }
    const maille=(u,v)=>bord(u,v,bonnet?2+.55*sin(u*2*pi*60):.4);
    surface(bonnet?144:50,6,c,maille);
    for(const v of [0,1]){
      surface(50,1,fond,(u,k)=>bord(u,v,(bonnet?2:.4)-8*k));
      passepoil(fond,1.35,50,u=>maille(u,v));
    }
    groupe=0;
  }
  if(lunettes){
    const sport=lunettes==='soleil',c=sport?noir:[.31,.23,.17];
    const arr=x=>Math.sign(x)*Math.abs(x)**(sport?.64:.82);
    for(const s of [-1,1]){
      const verre=(u,v=1)=>{
        const a=2*pi*u,x=22+v*(sport?20:18)*arr(cos(a)),y=v*(sport?14:15)*arr(sin(a));
        return [s*x,y-1.5,65-.009*x*x-y*y*.009];
      };
      passepoil(c,sport?2.45:1.55,36,u=>verre(u));
      if(sport){
        surface(36,6,[.071,.102,.136],(u,v)=>verre(u,v));
        surface(7,1,[.28,.34,.39],(u,v)=>add(verre(.15+u*.14,.83+.037*v),[0,0,.4]));
      }
      const branche=u=>[s*(40+10*Math.sin(2.31*u)),1.8-11*Math.max(0,(u-.72)/.28)**2,49-u*64];
      passepoil(c,sport?2.6:1.6,17,branche);
      lien(alu,branche(.11),branche(.25),sport?2.87:1.77);
      boule(c,verre(0),[3,3,3],8,5);
    }
    passepoil(c,sport?2.2:1.55,10,u=>[10*u-5,3+1.6*sin(pi*u),65]);
  }
  if(casque==='sport'){
    for(const s of [-1,1]){
      boule(blanc,[s*53,-10,3],[6.8,8.5,6.8]);
      boule(ombre,[s*58,-10,4],[2.5,4,3.2],10,6);
      passepoil(blanc,2.95,7,u=>[s*(55+2*u),-14-14*u,5+3*u]);
    }
  }else if(casque){
    const studio=casque==='studio',coque=casque==='clair'?blanc:casque==='accord'?ton:studio?[.49,.46,.40]:ombre;
    const grand=coiffure===10||coiffure===3;
    const h=bonnet?104:grand?109:coiffe==='casquette'?91:[4,5,13,15,20].includes(coiffure)?83:coiffure>2?95:80;
    const larg=grand?83:bonnet||coiffure>2?68:59;
    const arceau=(u,v,e)=>{
      const a=v*pi,b=u*2*pi;
      return [(larg+e+4*cos(b))*cos(a),-9+(h+e+5*cos(b))*sin(a),2+(studio?15:10)*sin(b)+6*sin(a)];
    };
    surface(14,32,noir,(u,v)=>arceau(u,v,0));
    surface(14,32,coque,(u,v)=>arceau(u,v,4));
    for(const s of [-1,1]){
      const d=studio?6:0;
      lien(alu,[s*(larg+2),10,1],[s*62,-9,0],4.3);
      boule(noir,[s*52,-10,0],[12,26+d,21+d],20,14);
      boule(coque,[s*59,-10,0],[12,25+d,21+d],20,14);
      boule(alu,[s*67,-10,0],[5.3,18+d,15+d]);
      boule(studio?[.19,.18,.16]:noir,[s*69,-10,0],[4.4,16+d,13+d],20,12);
      if(studio)passepoil([.75,.58,.32],1.2,32,u=>[s*69,-10+23*cos(u*2*pi),20*sin(u*2*pi)]);
    }
  }

  // La semelle porte le talon et se relève à l'avant. Les lacets
  // suivent la pente de la languette, d'un œillet à l'autre.
  if(baskets)for(const s of [-1,1]){
    groupe=s;
    const piste=baskets==='piste',haute=baskets==='montante',force=baskets==='levee';
    const c=piste?[.25,.36,.48]:haute?[.69,.67,.61]:baskets==='craie'?blanc:baskets==='accord'?ton:noir;
    const accent=force?[.66,.25,.13]:piste?[.71,.89,.53]:haute?ombre:baskets==='accord'?blanc:baskets==='craie'?[.61,.55,.49]:feu;
    const arr=x=>Math.sign(x)*Math.abs(x)**.72,pied=(x,y,z)=>[s*(x+.022*z),y,z];
    const section=(c,liste,semelle=false)=>{
      surface(30,liste.length-1,c,(u,v)=>{
        const a=v*(liste.length-1),i=Math.min(liste.length-2,Math.max(0,Math.floor(a)));
        const [y,w,prof,z]=liste[i].map((x,j)=>x+(liste[i+1][j]-x)*(a-i));
        const zz=z+prof*arr(sin(u*pi*2));
        const e=semelle?(force?.095*Math.max(-zz,0):piste?4-zz*.034:0):0;
        return pied((w+.020*zz)*arr(cos(u*pi*2)),y+e+(piste?8:4)*Math.max(0,(zz-57)/30)**2,zz);
      });
    };
    section(noir,[[-3,1,1,0],[-3,32,82,0],[-.5,35,85,0],[2,35,85,0]]);
    section(haute?[.66,.5,.32]:blanc,[[1,35,84,0],[5,36,86,0],[12,36,86,0],[15,34,84,0]],true);
    section(accent,[[11,36,86,0],[14,36,86,0],[16,34.4,84,0]],true);
    const col=avatarHauteurBasket(baskets);
    section(c,[[13,34.5,84,0],[20,35,83,0],[26,34,81,0],[31,32,77,-3],[35,31,66,-12],[42,30,55,-22],[54,29,47,-30],[col-4,29,44,-37],[col,29,44,-37],[col-1,22,32,-37],[col-10,19,30,-37]]);
    // Empiècement avant et renfort arrière. Le col reste ouvert.
    section(haute?ombre:piste?c:mult(c,.79),[[18,35.6,84,0],[22,35.5,83,0],[26,34.4,81,0]]);
    section(haute?noir:mult(c,.7),[[col-7,30,45,-37],[col-1,30,45,-37],[col+1,26,40,-37],[col-2,19,29,-37]]);
    const patte=(u,v)=>{
      const z=53-v*48;
      return pied((u-.5)*(39-9*v),36+(col-29)*v-7*sin(v*pi)-3*(2*u-1)**2,z+4*v);
    };
    surface(12,12,mult(c,1.14),patte);
    surface(10,3,accent,(u,v)=>add(patte(.13+.74*u,.85+v*.112),[0,1.3,1.8]));
    const rangs=haute?7:5,fil=haute||piste||baskets==='craie'?blanc:baskets==='accord'?accent:[.56,.54,.52];
    for(let i=0;i<rangs;i++){
      const v=.12+.74*i/rangs;
      for(const d of [0,1]){
        const oeil=patte(d,v);
        boule(ombre,oeil,[3.2,2,3],8,5);
        passepoil(fil,1.36,6,u=>add(patte(d?1-u:u,v+u*.58/rangs),[0,2.4+d*1.65,1.3]));
      }
    }
    for(const d of [-1,1]){
      const flanc=(u,v)=>pied(d*(35.5-u*5+1.25*sin(u*pi)),19+v*(6+18*u),29-85*u+5*v);
      surface(14,3,haute?ombre:mult(c,.63),flanc);
      passepoil(accent,1.16,14,u=>flanc(u,.6+.26*sin(2*pi*u)));
    }
    if(force)surface(24,5,accent,(u,v)=>pied(33*cos(pi*u),26+(23+5*v)*sin(pi*u),8+15*v));
    if(piste)for(let k=0;k<6;k++)lien(ombre,pied(-36,3,-49+k*20),pied(36,3,-49+k*20),2.1);
    passepoil(accent,2.4,11,u=>pied(0,col-23+u*28,-77-6*sin(pi*u)+4*u));
  }

  // Des attaches distinctes pour le poignet et la paume. Le poignet de
  // l'avatar est incliné vers l'avant et les deux bras sont symétriques.
  if(bracelet||peint.gants||peint.sangles)for(const s of [-1,1]){
    groupe=2*s;
    const poignet=(a,y,r)=>[s*(cos(a)*r-y*.14),y,sin(a)*r*1.23-y*.46];
    const bande=(c,y,h,k)=>{
      const rayon=v=>k+.14*(v-.5)*h;
      surface(26,4,c,(u,v)=>poignet(u*2*pi,y+(v-.5)*h,rayon(v)+sin(v*pi)));
      if(h>3)for(const d of [0,1])surface(26,1,mult(c,.78),(u,v)=>poignet(u*2*pi,y+(d-.5)*h,rayon(d)-7*v));
    };
    if(peint.gants){
      bande(noir,-11,15,19);bande(peint.gants==='accord'?ton:ombre,-15,3.8,20.7);
      boule(ombre,[s*19,-11,6],[4,6,12]);
    }
    if(peint.sangles){
      const c=peint.sangles==='accord'?ton:noir;
      bande(c,-3,19,20.8);bande(alu,4,1.9,22.25);
      const ruban=(u,v)=>[s*(18+8*sin(5*v)+1.4*cos(2*pi*u)-12*v*v),-5-v*75,12+v*33+12*sin(pi*v)+17*(u-.5)];
      surface(6,15,c,ruban);
      for(const u of [.09,.91])passepoil(alu,.68,13,v=>ruban(u,v));
      surface(5,2,feu,(u,v)=>ruban(u,.91+v*.04));
    }
    if(!bracelet||(s===-1&&bracelet==='montre'))continue;
    const y=peint.sangles?19:peint.gants?10:0,k=18.7+.16*y;
    if(bracelet==='montre'){
      bande(noir,y,18,k);
      const cadran=(a,b,h)=>[s*(.55*(k+h)-y*.14+.837*a-.19*b),y+.92*b+.39*h,1.12*k+.84*h-.55*a-y*.46-.38*b];
      surface(28,2,alu,(u,v)=>cadran(14.5*cos(u*2*pi),14.5*sin(u*2*pi),-6+v*7));
      for(const [r,h,c] of [[15,0,alu],[13.4,2,noir],[9,3.6,ombre],[7.6,4.2,noir]]){
        surface(26,4,c,(u,v)=>cadran(r*cos(u*2*pi)*v,r*sin(u*2*pi)*v,h+.55*(1-v**6)));
      }
      passepoil(alu,2.1,23,u=>cadran(14.1*cos(u*2*pi),14.1*sin(u*2*pi),.8));
      passepoil(feu,1.25,22,u=>cadran(9*cos(u*5.2),9*sin(u*5.2),4.8));
      for(const [a,b] of [[-5,3],[2,7]])lien(blanc,cadran(0,0,6),cadran(a,b,6),.84);
      boule(alu,cadran(15,0,0),[3,3,2]);
    }else if(bracelet==='perles'){
      for(let j=0;j<18;j++)boule(j%6===0?[.8,.61,.36]:j%2?ombre:noir,poignet(2*pi*j/18,y,k),[4.4,4.4,4.4],8,5);
      bande(noir,y+8,4,k);
    }else{
      bande(bracelet==='tissu'?ton:ombre,y,24,k);
      for(let j=-1;j<=1;j++)bande(j?blanc:feu,y+j*6,1.9,k+1.25);
    }
  }

  return {points:new Float32Array(points),indices:new Uint16Array(indices)};
}

function avatarEquipement(gl,programme,forme) {
  const repere=avatarAttaches(forme), relever=avatarReleves(forme);
  const copies=[{},{}];let moteur;
  function dessiner(style,din,vp,tour,decale,lever,place,version,habit){
    const mesure=style.haut==='sweat'||style.ceinture;
    if(!mesure&&!style.baskets&&!style.casque&&!style.bracelet&&style.coiffure!==4&&!style.lunettes&&!style.coiffe&&!style.sangles&&!style.gants)return;
    const c=copies[place],id=JSON.stringify([style.tissu,style.crin,style.coiffure,style.baskets,style.casque,style.bracelet,
      style.haut,style.bas,style.ceinture,style.gants,style.sangles,style.coiffe,style.lunettes]);
    if(c.id!==id){
      const geo=avatarPieces(style,mesure?relever(din,habit):null);c.id=id;c.taille=geo.indices.length;c.version=version;
      c.v??=gl.createBuffer();c.i??=gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER,c.v);gl.bufferData(gl.ARRAY_BUFFER,geo.points,gl.DYNAMIC_DRAW);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,c.i);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,geo.indices,gl.STATIC_DRAW);
    }else if(mesure&&c.version!==version){
      gl.bindBuffer(gl.ARRAY_BUFFER,c.v);
      gl.bufferSubData(gl.ARRAY_BUFFER,0,avatarPieces(style,relever(din,habit),true));
      c.version=version;
    }
    const {v,i,taille}=c;if(!taille)return;
    moteur??=programme(`attribute vec3 p,n,c;attribute float groupe;uniform mat4 vp;uniform float tour,decale;uniform vec4 tete,pied,bras;varying vec3 normale,teinte,local;varying float y,piece;
      void main(){float a=abs(groupe),s=sin(tour),k=cos(tour);mat3 r=mat3(k,0.,-s,0.,1.,0.,s,0.,k);
        piece=a;vec4 rep=(a<.5||a>3.5)?tete:(a<1.5?pied:(a<2.5?bras:vec4(0.,0.,0.,1.)));rep.x*=sign(groupe);
        vec3 q=r*(rep.xyz+p*rep.w);q.x+=decale;y=q.y;normale=r*n;teinte=c;local=p;gl_Position=vp*vec4(q,1.);}`,
      `precision highp float;varying vec3 normale,teinte,local;varying float y,piece;uniform float lever;uniform vec3 contre,reflet;
      ${avatarMotif}
      void main(){if(y>lever)discard;vec3 n=normalize(normale);if(n.z<0.)n=-n;
        float g=max(0.,dot(n,normalize(vec3(-.5,.76,.55))));
        float bord=pow(1.-clamp(n.z,0.,1.),2.);
        vec3 l=teinte*(.39+.65*g)+.11*pow(g,8.)+bord*(.08+.28*mix(reflet,contre,n.x*.5+.5));
        float h=logoHMG(vec2(-sign(local.x)*(local.z+.001),local.y+.010),.0185)*step(.069,abs(local.x))*(1.-step(.5,piece));
        float bandeau=step(4.5,piece);
        h+=logoHMG(vec2(local.x,local.y-mix(.034,.023,bandeau)),mix(.024,.017,bandeau))*step(.050,local.z)*step(3.5,piece);
        l=mix(l,pow(encreHMG(pow(teinte,vec3(1.42))),vec3(.7045)),h);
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

// Patron pris sur le corps de référence. Une arête à cheval sur un ourlet
// donne deux sommets superposés : l'un sur la peau, l'autre sur l'étoffe.
// Ils gardent les mêmes coordonnées barycentriques après chaque mesure.
function avatarCouper(f,ref,v,style) {
  const N=f.NF, haut=style.haut, bas=style.bas, main=style.gants;
  const grand=haut==='ample', sweat=haut==='sweat', manches=grand||sweat||haut==='ajuste';
  const sport=haut==='sport', large=grand||sweat, leg=bas==='legging', jog=bas==='jogging';
  const ourlet=grand?.518:sweat?.54:sport?.653:haut==='long'?.526:.558;
  const jambe=leg?.067:jog?.143:bas==='bermuda'?.305:.404;
  const {min,max,sin,abs}=Math, doux=(a,b,x)=>{const t=max(0,min(1,(x-a)/(b-a)));return t*t*(3-2*t)};
  // Le bas du jogging se termine par des rangs horizontaux indépendants
  // des triangles de la cheville. Du bas de la jambe au revers intérieur,
  // chaque rang indique la hauteur sur la chaussure et les deux rayons.
  const rangs = [
    [.037, .039, .043], [.031, .037, .041], [.026, .029, .034],
    [.024, .028, .033], [.003, .027, .032], [.001, .026, .031], [.001, .020, .025]
  ];
  const bordCote = new Map(), attaches = jog && avatarAttaches(f);
  const mollet = [], cuisse = [], femme = f.sexe==='f';
  const pli=(a,b)=>doux(b,0,abs(a));

  const nu=[], tissu=[], A=[],B=[],P=[],bord=[],epais=[],genre=[], E=new Map();
  // Signé en unités du mannequin, positif dans le patron. Le masque du bras
  // sépare le dessous des manches du flanc, même sur des épaules larges.
  function distance(g,x,y,z,bras) {
    const ax=abs(x), cote=(bras-.53)*.070;
    if(g===3) return min(cote,y-.468-.018*doux(.167,.146,ax),.539-y);
    if(g===1) return min(-cote,y-jambe-(jog?0:.003*sin(61*x+9*z)), (haut&&!sport?ourlet+.032:.597)-y);
    if(!haut)return -1;
    const encolure=doux(-.052,.014,z),ouverture=haut==='echancre';
    if(manches){
      const col=(sweat?.856:.851)-(sweat?.018:.033)*encolure +.036*doux(.003,.051,ax);
      const longueur=(sweat?((style.bracelet||style.sangles) ? .593 : .552):grand?.682:.725)-.25*(ax-(sweat?.179:.128));
      return min(col-y,max(min(-cote,y-ourlet-.004*sin(x*32+z*13)), min(cote,y-longueur),y-.765));
    }
    const a=ouverture?.051:.040,b=ouverture?.067:.072;
    const col=(ouverture?.775:sport?.768:.783)+(.815-(ouverture?.775:sport?.768:.783))*(1-encolure)+.046*doux(.006,a+.007,ax);
    const courbe=(ouverture?.725:.749)+.068*(1-doux(b-.003,.096,ax));
    const bretelles=min(ax-a,b-ax,y-(ouverture?.722:.733),.864-y);
    return min(-cote,y-ourlet,max(min(col-y,courbe-y),bretelles));
  }
  function ajouter(g,a,b,t,d,interieur) {
    const j=A.length;
    A.push(a);B.push(b);P.push(t);bord.push(d);genre.push(g);
    if(interieur){epais.push(0);return j}
    const lire=k=>ref[3*a+k]*(1-t)+ref[3*b+k]*t;
    const x=lire(0),y=lire(1),z=lire(2),ax=abs(x);
    const bras=v[24*a+7]>.55;
    let e=.0024;
    if(g===2){
      const ample=large?1:haut==='ajuste'?.05:sport?0:.28;
      const ventre=doux(.77,.655,y)*doux(.49,.57,y);
      const flanc=doux(.036,.086,ax),jonction=doux(.07,.093,ax)*doux(.145,.108,ax)*doux(.68,.752,y)*doux(.82,.77,y);
      const plis=sin(187*y+1.6*sin(37*x)+z*43)+.42*sin(y*315-47*ax+sin(62*z));
      e+=(bras?.002:.001)+ample*(.009+.009*ventre)+(bras?0:.0015+ample*.001)*doux(.05,.01,y-ourlet);
      e+=(.0012+ample*.0016)*plis*(.15+.6*flanc+.4*ventre)+ample*.0025*sin(119*x+57*z+7*sin(y*11))*ventre;
      if(style.ceinture&&!bras&&large)e*=1-.65*doux(.052,.026,abs(y-.63));
      if(sweat)e*=.46+.54*doux(.012,.036,d);
      if(bras)e*=.60+.40*doux(.004,.038,d);
      e*=1-.76*jonction;
    }else if(g===1 && jog){
      e=.006+.013*doux(.551,.40,y)*doux(.003,.043,ax);
      if(haut&&!sport)e*=1-.89*doux(ourlet-.060,ourlet-.002,y);
    }else if(g===1){
      const fourche=doux(.042,.006,ax);
      const plis=sin(y*177+4*sin(27*x)+z*36)+.52*sin(296*y-32*ax+42*z);
      e+=(leg?.0003:.0045)+plis*(leg?.00038:.0012);
      if(!leg)e+=.001*doux(.045,0,y-jambe);
      e*=1-fourche*.66*doux(.515,.445,y);
      if(style.baskets)e*=.19+.81*doux(.095,.127,y);
      if(haut&&!sport)e*=1-.89*doux(ourlet-.043,ourlet+.011,y);
    }
    const dedans=g===1&&haut&&!sport&&y>ourlet+.006;
    epais.push(dedans?.0006:max(.001,e)+.00155*(1-doux(.001,.008,d)));
    return j;
  }
  const affectes=new Uint8Array(N);
  for(const g of [1,2,3]){
    if((g===2&&!haut)||(g===3&&!main))continue;
    const dist=new Float32Array(N), index=new Int32Array(N).fill(-1);
    E.clear();
    for(let i=0;i<N;i++) {
      const o=i*3;
      if(jog && g===1){
        const y=ref[o+1];
        if(abs(y-.366)<.014)cuisse.push(i*6);
        if(abs(y-.198)<.016)mollet.push(i*6);
        // La peau recouverte par le revers ne doit pas ressortir à travers le tissu.
        if(y>(style.baskets ? .055 : .062) && y<=jambe)affectes[i]=1;
      }
      dist[i]=distance(g,ref[o],ref[o+1],ref[o+2],v[i*24+7]);
      if(dist[i]>0){index[i]=ajouter(g,i,i,0,dist[i],false);affectes[i]=g}
    }
    for(let i=0;i<f.fins.length;i+=3){
      const r=f.fins[i],s=f.fins[i+1],t=f.fins[i+2];
      if(index[r]<0&&index[s]<0&&index[t]<0)continue;
      if(index[r]>=0&&index[s]>=0&&index[t]>=0){tissu.push(index[r],index[s],index[t]);continue}
      const tri=[r,s,t],face=[],coupe=[];
      for(let j=0;j<3;j++){
        const a=tri[j],b=tri[(j+1)%3];
        if(index[a]>=0)face.push(index[a]);
        if((index[a]>=0)===(index[b]>=0))continue;
        const cle=min(a,b)*65536+max(a,b);
        let id=E.get(cle);
        if(id===undefined){
          const p=dist[a]/(dist[a]-dist[b]);
          id=ajouter(g,a,b,p,0,false);
          if(jog && g===1 && ref[a*3+1]<.2){
            for(let r=0;r<rangs.length;r++)bordCote.set(ajouter(g,a,b,p,0,true),r);
          }else ajouter(g,a,b,p,0,true);
          E.set(cle,id);
        }
        face.push(id);coupe.push(id);
      }
      for(let j=2;j<face.length;j++)tissu.push(face[0],face[j-1],face[j]);
      const [a,b]=coupe, nombre=bordCote.has(a+1)?rangs.length:1;
      for(let k=0;k<nombre;k++)tissu.push(a+k,b+k,a+k+1,b+k,b+k+1,a+k+1);
    }
  }
  for(let i=0;i<f.fins.length;i+=3){
    const a=f.fins[i],b=f.fins[i+1],c=f.fins[i+2];
    if(!affectes[a]||affectes[a]!==affectes[b]||affectes[b]!==affectes[c])nu.push(a,b,c);
  }
  const n=A.length, couche=new Float32Array(n*24), tissuXYZ=[];
  const drape=jog ? new Float32Array(n*4) : null;
  for(let j=0;j<n;j++){
    const a=A[j],b=B[j],t=P[j],o=j*24;
    for(let k=0;k<3;k++)couche[o+k]=ref[3*a+k]*(1-t)+ref[3*b+k]*t;
    for(let k=7;k<24;k++)couche[o+k]=v[24*a+k]*(1-t)+v[24*b+k]*t;
    // Le canal de relief porte maintenant la distance à la couture et le panneau.
    couche[o+6]=2*genre[j]+min(.90,bord[j]*4);
    if(jog && genre[j]===1 && couche[o+1]<.45){
      // Conserver l'angle de chaque point autour de sa jambe, du patron
      // jusqu'au revers. Les plis se calculent une seule fois par coupe.
      const k=j*4,x=abs(couche[o]),signe=Math.sign(couche[o]),y=couche[o+1],z=couche[o+2];
      const axeX=(femme ? .078 : .081)-.12*(y-jambe);
      const axeZ=(femme ? -.024 : -.034)+(femme ? .027 : .018)*doux(.205,.325,y);
      const angle=Math.atan2((z-axeZ)*.90,x-axeX),u=Math.cos(angle),devant=sin(angle);
      drape[k]=u;drape[k+1]=devant;
      // Deux plis obliques décalés entre gauche et droite, fondus avant les côtés.
      drape[k+2]=doux(.18,.95,devant)*(
        .0034*pli(y-.288-(.016+.006*signe)*u-.005*signe,.018)
        +.0031*pli(y-.251+.019*u+.006*signe,.017)*doux(.95,-.18,u));
      drape[k+3]=.0023*pli(y-jambe-.012-.006*sin(3*angle+signe),.015)
        +.0014*sin(5*angle+8*y+signe)*doux(0,.034,y-jambe);
      // Redresser la couture latérale et poser la maille côtelée sur les derniers rangs.
      const rang=bordCote.get(j);
      if(rang!==undefined)couche[o+1]=.075+rangs[rang][0];
      if(y<.2)couche[o+6]=2+4*(bord[j]+(rang===undefined ? .044 : rangs[rang][0]));
      const couture=.042*devant-.015-.012*sin(21*couche[o+1]+8*x);
      couche[o+2]+=doux(.435,.34,y)*(couture-z);
    }
  }
  // Les indices ne changent pas pendant une rotation, ni quand le corps
  // change de taille. Seuls les points et les normales suivent les mesures.
  const triangles=new Uint16Array(tissu), peau=new Uint16Array(nu);
  // Repères symétriques du drapé, relevés dans l'espace du patron.
  const colonnes=new Int16Array(n),dehors=new Int8Array(n),plis=new Float32Array(n);
  const escaliers=40, largeur=32, table=new Float32Array(2*escaliers*largeur);
  for(let j=0;j<n;j++){
    const o=j*24,y=couche[o+1],x=couche[o],z=couche[o+2],bras=couche[o+7]>.53;
    if(!epais[j]||bras||y<.406||y>.81)continue;
    const dx=Math.abs(x),rang=Math.min(31,Math.floor(dx/.005)),h=Math.min(39,Math.floor((y-.4)*94));
    const sens=z>-.013?1:-1;
    dehors[j]=sens;colonnes[j]=(sens>0?0:largeur*escaliers)+h*largeur+rang;
    const ample=genre[j]===2?large?1:sport?.14:.50:leg?.10:.38;
    plis[j]=(style.ceinture?1-.89*doux(.07,.025,abs(y-.63)):1)*ample*doux(.81,.758,y)*doux(.415,.475,y)*doux(.101,.060,dx)*doux(-.004,.022,(z+.013)*sens);
  }
  const a0=new Uint16Array(A),a1=new Uint16Array(B),alpha=new Float32Array(P),ecart=new Float32Array(epais);
  const voisin=new Float32Array(n*3),poids=new Uint16Array(n);
  const raccord=new Uint8Array(triangles.length/3);
  for(let k=0;k<triangles.length;k+=3){
    const i=triangles[k],j=triangles[k+1],l=triangles[k+2];
    if(!ecart[i]||!ecart[j]||!ecart[l])raccord[k/3]=1;
    else {poids[i]+=2;poids[j]+=2;poids[l]+=2}
  }
  // Les deux largeurs suivent les mesures, mais la ligne qui les relie
  // ne rentre pas dans le creux du genou. Le col suit la même échelle que la basket.
  function tomber(p,din){
    const [cx,sol,cz,echelle]=attaches(din)[1];
    const col=sol+(style.baskets ? avatarHauteurBasket(style.baskets)*.001*echelle : .056);
    const talon=cz-(femme ? .042 : .040)*echelle;
    function section(indices){
      let gauche=1,droite=0,avant=-1,arriere=1,y=0;
      for(const i of indices){
        const x=abs(din[i]),z=din[i+2];
        gauche=min(gauche,x);droite=max(droite,x);avant=max(avant,z);arriere=min(arriere,z);y+=din[i+1];
      }
      return {x:(gauche+droite)/2,z:(avant+arriere)/2,y:y/indices.length,rx:(droite-gauche)/2,rz:(avant-arriere)/2};
    }
    const haut=section(cuisse),bas=section(mollet);
    const largeur=max(haut.rx+.013,bas.rx+.019),profondeur=max(haut.rz+.014,bas.rz+.017);
    const ourlet=col+.044*echelle;
    for(let i=0;i<n;i++){
      const k=i*24,y=couche[k+1];
      if(genre[i]!==1||y>=.45)continue;
      const o=i*6,signe=Math.sign(couche[k]),u=drape[i*4],v=drape[i*4+1];
      const rang=bordCote.get(i);
      if(rang!==undefined){
        const [h,a,b]=rangs[rang];
        p[o]=signe*(cx+a*echelle*u);
        p[o+1]=col+h*echelle;
        p[o+2]=talon+b*echelle*v;
        continue;
      }
      const t=(y-jambe)/(.366-jambe),fondu=doux(.42,.335,y);
      const milieu=cx+(haut.x-cx)*t,centre=talon+(haut.z-talon)*t;
      const rx=.039*echelle+(largeur-.039*echelle)*t;
      const rz=.043*echelle+(profondeur-.043*echelle)*t;
      const plis=drape[i*4+2],jeu=drape[i*4+3];
      // Arrondir l'intérieur des cuisses sans souder les deux jambes.
      const a=milieu+(rx+jeu)*u;
      p[o]+=fondu*(signe*(a>.015 ? a : .001+.014*Math.exp((a-.015)/.014))-p[o]);
      p[o+1]+=doux(.421,.31,y)*(ourlet+(haut.y-ourlet)*t-p[o+1]);
      p[o+2]+=fondu*(centre+(rz+jeu)*v+plis-p[o+2]);
    }
  }

  function ajuster(din,place){
    const p=tissuXYZ[place]??=new Float32Array(n*6);
    for(let j=0;j<n;j++){
      const a=a0[j]*6,b=a1[j]*6,t=alpha[j],e=ecart[j],o=j*6;
      for(let k=0;k<3;k++){
        p[o+k]=din[a+k]*(1-t)+din[b+k]*t+e*(din[a+3+k]*(1-t)+din[b+3+k]*t);
      }
    }
    // Entre deux appuis du vêtement, un panneau tombe droit devant le
    // nombril et le creux du dos. Ni pincement central ni empreinte du torse.
    table.fill(-1);
    for(let i=0;i<n;i++)if(dehors[i]){
      const k=colonnes[i],z=dehors[i]*p[i*6+2];
      if(z>table[k])table[k]=z;
    }
    for(let i=0;i<n;i++)if(plis[i]){
      const k=colonnes[i],o=i*6+2,s=dehors[i],h=Math.floor(k/largeur)%escaliers;
      let z=p[o]*s;
      const flou=large&&genre[i]===2?7:3;
      for(let y=-Math.min(flou,h);y<=Math.min(flou,escaliers-h-1);y++){
        const a=k+y*largeur;
        const t=max(table[a],table[a+1],table[a+2],table[a+3],table[a+4]);
        z=max(z,t-(large?.0007:.0015)*abs(y));
      }
      p[o]+=s*plis[i]*Math.min(.035,z-s*p[o]);
    }
    // Tendre le jersey aux creux du corps, et laisser du jeu aux plis du coton.
    for(let passe=0;passe<(large?8:4);passe++){
      voisin.fill(0);
      for(let j=0;j<triangles.length;j+=3){
        if(raccord[j/3])continue;
        const a=triangles[j]*3,b=triangles[j+1]*3,c=triangles[j+2]*3;
        for(let k=0;k<3;k++){
          const x=p[a*2+k],y=p[b*2+k],z=p[c*2+k];
          voisin[a+k]+=y+z;voisin[b+k]+=x+z;voisin[c+k]+=x+y;
        }
      }
      for(let j=0;j<n;j++){
        if(!poids[j]||a0[j]!==a1[j])continue;
        const o=j*6,s=a0[j]*6;
        const x=voisin[3*j]/poids[j]-p[o],y=voisin[3*j+1]/poids[j]-p[o+1],z=voisin[3*j+2]/poids[j]-p[o+2];
        const e=(din[s+3]*x+din[s+4]*y+din[s+5]*z);
        const gain=(e>0?.82:large?.42:.28);
        for(let k=0;k<3;k++)p[o+k]+=gain*e*din[s+3+k];
      }
    }
    if(jog)tomber(p,din);
    for(let i=0;i<n;i++){
      const o=i*6;
      p[o+3]=p[o+4]=p[o+5]=0;
      // Ni les deux cuisses ni le dessous des bras ne doivent se souder.
      const x=couche[i*24];
      if(x*p[o]<0)p[o]=0;
    }
    for(let j=0;j<triangles.length;j+=3){
      if(raccord[j/3])continue;
      const a=6*triangles[j],b=6*triangles[j+1],c=6*triangles[j+2];
      const x=p[b]-p[a],y=p[b+1]-p[a+1],z=p[b+2]-p[a+2],X=p[c]-p[a],Y=p[c+1]-p[a+1],Z=p[c+2]-p[a+2];
      const u=y*Z-z*Y,w=z*X-x*Z,r=x*Y-y*X;
      p[a+3]+=u;p[b+3]+=u;p[c+3]+=u;p[a+4]+=w;p[b+4]+=w;p[c+4]+=w;p[a+5]+=r;p[b+5]+=r;p[c+5]+=r;
    }
    for(let j=0;j<n;j++){
      const o=j*6,s=a0[j]*6;
      const m=Math.sqrt(p[o+3]**2+p[o+4]**2+p[o+5]**2)||1;
      const sign=p[o+3]*din[s+3]+p[o+4]*din[s+4]+p[o+5]*din[s+5]<0?-1:1;
      const reliefPeau=jog && genre[j]===1 ? doux(.335,.42,couche[j*24+1]) : 1;
      for(let k=3;k<6;k++)p[o+k]=p[o+k]*sign/m+.27*reliefPeau*din[s+k];
      if(jog && bordCote.has(j)){
        const rang=bordCote.get(j);
        p[o+3]=Math.sign(couche[j*24])*drape[j*4];
        p[o+4]=rang<3 ? -.45 : 0;
        p[o+5]=drape[j*4+1];
      }
    }
    return p;
  }
  return {peau,triangles,couche,ajuster};
}
function avatarCouture(gl,forme,ref,v,habits) {
  const tissu=gl.createBuffer(), dessin=gl.createBuffer(), peau=gl.createBuffer(), formes=[{},{}];
  let patron,cle;
  return (style,din,place,version)=>{
    const code=[style.haut,style.bas,style.gants,!!style.ceinture,!!style.sangles,!!style.bracelet,style.baskets].join('/');
    if(code!==cle){
      patron=avatarCouper(forme,ref,v,style);cle=code;
      for(const [b,t] of [[dessin,patron.triangles],[peau,patron.peau],[tissu,patron.couche]]){
        const cible=b===tissu?gl.ARRAY_BUFFER:gl.ELEMENT_ARRAY_BUFFER;
        gl.bindBuffer(cible,b);gl.bufferData(cible,t,gl.STATIC_DRAW);
      }
      for(const x of formes)x.version=null;
    }
    const c=formes[place];c.b??=gl.createBuffer();
    if(c.version!==version){
      gl.bindBuffer(gl.ARRAY_BUFFER,c.b);
      const p=patron.ajuster(din,place);
      habits[place]=style.ceinture?{p,couche:patron.couche}:null;
      gl.bufferData(gl.ARRAY_BUFFER,p,gl.DYNAMIC_DRAW);
      c.version=version;
    }
    return [[peau,patron.peau.length],[dessin,patron.triangles.length,c.b,tissu]];
  };
}
