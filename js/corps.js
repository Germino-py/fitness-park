'use strict';
/* Le corps en 3D de l'écran Progrès (demande de HMG du 30/12/2026 : « un endroit futuriste, avec un effet wao »). Il tourne, on le fait tourner du doigt,
   et les muscles travaillés s'allument en orange. Dessiné par le téléphone avec WebGL, sans bibliothèque : le corps vient de Talktofit 3D (licence MIT,
   img/gestes/LICENCE-Talktofit-3D.txt), allégé par outils/corps/. Sans WebGL, la page montre une image fixe, et la liste des muscles dit la même chose. */
const Corps = (() => {
  const GROUPES = ['Quadriceps', 'Ischios', 'Adducteurs', 'Mollets', 'Fessiers', 'Lombaires', 'Dorsaux', 'Haut du dos', 'Trapèzes', 'Pectoraux', 'Épaules', 'Biceps', 'Triceps', 'Avant-bras', 'Abdos'];   // le bas du corps et le dos séparés, et les avant-bras : demandes de HMG du 31/12/2026
  const RANG = [9, 10, 11, 12, 1, 17, 14, 15, 16, 3, 4, 5, 8, 13, 6], TOUR = 24;   // leur place dans les fichiers .bin : 0 est toute la jambe et 2 tout le dos (l'ancienne version de l'appli les lit encore), 7 dit ce qui est un bras, et ceux ajoutés après sont à la fin. TOUR : les nombres de chaque point
  const VUE = { Ischios: Math.PI + .3, Mollets: Math.PI + .45, Fessiers: Math.PI - .3, Dorsaux: Math.PI + .5, 'Haut du dos': Math.PI, Trapèzes: Math.PI - .25, Lombaires: Math.PI + .2, Triceps: 2.45, Biceps: .55, Épaules: .55, 'Avant-bras': .75, Quadriceps: .4 }, DEUX = ['Épaules', 'Biceps', 'Triceps', 'Avant-bras'], AIR = { Adducteurs: 1.25, Fessiers: 1.3, Pectoraux: 1.2, Abdos: 1.2 };   // de quel côté on tourne le corps pour montrer un muscle
  const adresse = m => `img/corps/corps-${m}.bin?v=4`;
  const gardes = {};
  async function lire(m) {   // les deux corps sont compressés : 160 Ko chacun
    const r = await fetch(adresse(m)); if (!r.ok) throw new Error('corps ' + r.status);
    const b = await new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(), d = new DataView(b), n = d.getUint16(4, true), t = d.getUint16(6, true);
    let o = 8; const part = (T, l) => { const a = new T(b.slice(o, o + l * T.BYTES_PER_ELEMENT)); o += l * T.BYTES_PER_ELEMENT; return a; };
    const p = part(Int16Array, 3 * n), nor = part(Int8Array, 3 * n), creux = part(Uint8Array, n), w = part(Uint8Array, 8 * n), i = part(Uint16Array, 3 * t), suite = part(Uint8Array, 10 * n), v = new Float32Array(TOUR * n);
    for (let k = 0; k < n; k++) { const o = TOUR * k; for (let c = 0; c < 3; c++) { v[o + c] = p[c * n + k] / 30000; v[o + 3 + c] = nor[c * n + k] / 127; } v[o + 6] = creux[k] / 255; v[o + 7] = w[7 * n + k] / 255; RANG.forEach((r, g) => { v[o + 8 + g] = (r < 8 ? w[r * n + k] : suite[(r - 8) * n + k]) / 255; }); }
    return { v, i };
  }
  const charger = m => gardes[m] ??= lire(m).catch(e => { delete gardes[m]; throw e; });

  const VS = `attribute vec3 p,n,q0;attribute vec2 c;attribute vec4 a;attribute vec4 b;attribute vec4 d;attribute vec4 g;uniform mat4 vp;uniform float tour,decale;uniform vec4 fa,fb,fd,fg,sa,sb,sd,sg;varying vec3 vn,vp3;varying float vc,vf,vs,vb,vj;varying vec3 vq;varying vec2 tissuXY;
void main(){tissuXY=p.xy;vq=q0;vb=c.y;vj=g.w;float s=sin(tour),k=cos(tour);mat3 r=mat3(k,0.,-s,0.,1.,0.,s,0.,k);vec3 q=r*p;q.x+=decale;vn=r*n;vp3=q;vc=c.x;vf=dot(a,fa)+dot(b,fb)+dot(d,fd)+dot(g,fg);vs=dot(a,sa)+dot(b,sb)+dot(d,sd)+dot(g,sg);gl_Position=vp*vec4(q,1.);}`;
  const FS = `precision highp float;varying vec3 vn,vp3;varying float vc,vf,vs,vb,vj;varying vec3 vq;varying vec2 tissuXY;uniform vec3 oeil,teint,crin,tissu,pantalon,gants;uniform float basLong;uniform float femme,reel,coupe,coiffure,barbe,intensite;uniform vec3 contre,reflet;uniform vec4 ecussons;uniform float temps,lever,choisi,pres,eclat,sec;uniform vec3 foyer;uniform float tour,abdos,pli;
${avatarMotif}
float bande(float x,float a,float b){return smoothstep(a-.0022,a+.0022,x)*(1.-smoothstep(b-.0022,b+.0022,x));}
/* Les abdos, en relief (demande de HMG du 01/01/2027 : « à quel point ils sont visibles »). Dessinés sur le corps au repos, donc ils suivent toutes les silhouettes : la ligne du milieu, trois lignes en travers, les deux bords du grand droit, le bas des côtes, puis les obliques. */
float creux(float d,float l){return exp(-d*d/(l*l));}
float coussin(vec2 d,vec2 l){d/=l;d*=d;return exp(-d.x*d.x-d.y*d.y*d.y);}
float muscleVentre(vec2 p){
  float x=abs(p.x),c=sign(p.x),y=p.y-c*.0012*smoothstep(.0,.006,x),l=mix(.0325,.0425,smoothstep(.590,.690,y))*mix(1.,.90,femme),m=.52*l,v=y+.9*(x-m)*(x-m)/l-.045*(x-m);
  // trois rangées de coussins qui s'arrondissent, puis le bas du ventre, long et plat
  float h=.92*coussin(vec2(x-m,v-.7005),vec2(.50*l,.0140))+coussin(vec2(x-m,v-.6705),vec2(.52*l,.0148))+.94*coussin(vec2(x-m,v-.6395),vec2(.51*l,.0148))+.50*coussin(vec2(x-.47*l,y-.6020),vec2(.50*l,.0200));
  h-=.30*creux(x,.0050)*smoothstep(.590,.620,y)*(1.-smoothstep(.712,.728,y));
  h-=.42*creux(x-1.07*l,.0078)*smoothstep(.590,.616,y)*(1.-smoothstep(.692,.712,y));
  // le bas des côtes, les doigts du dentelé et l'oblique, le pli de l'aine
  h-=.34*creux(y-(.7260-.62*x),.0070)*smoothstep(.012,.026,x)*(1.-smoothstep(.052,.068,x));
  float cotes=smoothstep(.054,.068,x)*(1.-smoothstep(.084,.096,x))*smoothstep(.652,.672,y)*(1.-smoothstep(.704,.722,y));
  h+=.25*cotes*sin((y-.62*x)*300.);
  h-=.34*creux((x-.060)*.72-(y-.620)*.69,.0066)*smoothstep(.040,.050,x)*(1.-smoothstep(.604,.630,y));
  return h;
}
// Le pli sous les pectoraux et le creux du sternum : ils se marquent avec le bas des pecs, et sur un corps sec.
float musclePecs(vec2 p){
  float x=abs(p.x),y=p.y,bord=.7225+5.2*(x-.046)*(x-.046);
  return -.8*creux(y-bord,.0042)*smoothstep(.010,.026,x)*(1.-smoothstep(.074,.090,x))-.45*creux(x,.0042)*smoothstep(.724,.742,y)*(1.-smoothstep(.79,.81,y));
}
// Les raies sur le crâne, entre les tresses ou les locks : les mêmes que dans js/coiffures.js.
float raies(vec3 q){
  if(coiffure<5.5){float h=q.y-.885-.51*(q.z+.01),a=atan(q.x,h)/${Coiffures.RANG.toFixed(3)},b=abs(fract(a)-.5);return mix(.08,.60,smoothstep(.05,.13,b));}
  float e=coiffure<6.5?${Coiffures.CASES.longues.toFixed(3)}:coiffure<7.5?${Coiffures.CASES.courtes.toFixed(3)}:coiffure<8.5?${Coiffures.CASES.locks.toFixed(3)}:${Coiffures.CASES.attachees.toFixed(3)};
  vec3 d=normalize(q-vec3(0.,.943,-.013)),s=vec3(0.,.9285,-.3714),f=vec3(0.,.3714,.9285);float a=acos(clamp(dot(d,s),-1.,1.)),i=floor(a/e),m=(i+.5)*e,nb=max(1.,floor(6.28318*sin(m)/e+.5)),z=atan(d.x,dot(d,f))/6.28318*nb-.5*mod(i,2.);
  float bord=min((.5-abs(fract(a/e)-.5))*e,(.5-abs(fract(z)-.5))*6.28318*sin(a)/nb);return mix(coiffure>8.5?.78:.90,1.,smoothstep(.004,.030,bord));
}
void main(){vec3 n=normalize(vn),e=normalize(oeil-vp3);if(dot(n,e)<0.)n=normalize(n-1.02*dot(n,e)*e);
float fond=0.;
if(vc<1.5&&reel>.5&&vb<.4&&vq.y>.58&&vq.y<.815&&vq.z>-.03){
  float devant=smoothstep(-.02,.012,vq.z)*(1.-smoothstep(.15,.4,vb))*(coupe>.5?.16:mix(1.,1.-.85*smoothstep(.671,.677,vq.y),femme));vec2 o=vec2(.0011,0.),q=vq.xy;
  float h=abdos*muscleVentre(q)+pli*musclePecs(q),hx=abdos*muscleVentre(q+o.xy)+pli*musclePecs(q+o.xy),hy=abdos*muscleVentre(q+o.yx)+pli*musclePecs(q+o.yx);
  vec3 pente=(hx-h)*vec3(cos(tour),0.,-sin(tour))+vec3(0.,hy-h,0.);
  pente-=n*dot(n,pente);n=normalize(n-devant*2.6*pente/(1.+.8*length(pente)));fond=devant*(max(0.,-h)+.55*abdos*smoothstep(.55,.0,h/max(abdos,.01))*coussin(vec2(q.x,q.y-.668),vec2(.040,.048)));
}
float face=max(dot(n,e),0.),bord=pow(1.-face,2.6);
if(vp3.y>lever)discard;
float haut=.5+.5*n.y,cle=max(dot(n,normalize(vec3(-.55,.65,.6))),0.),arriere=max(dot(n,normalize(vec3(.7,.35,-.65))),0.),autre=max(dot(n,normalize(vec3(-.8,.2,-.5))),0.);
float relief=mix(1.,mix(1.,.42,sec),smoothstep(.45,1.,vc)*(1.-step(1.5,vc)))*(1.-.34*min(1.,fond));
vec3 peau=vec3(.115,.105,.098)*(.45+.55*haut)+vec3(.40,.375,.35)*cle*.62;
float jour=mix(1.,mix(.34,1.,vj*vj),reel)*(1.-.30*min(1.,fond));
vec3 toile=vec3(0.);if(reel>.5){float nl=dot(n,normalize(vec3(-.48,.62,.62))),doux=clamp((nl+.35)/1.35,0.,1.),dur=max(nl,0.),fil=max(dot(n,normalize(vec3(.8,.15,.55))),0.),brille=max(dot(n,normalize(normalize(vec3(-.48,.62,.62))+e)),0.);
vec3 lum=vec3(.15,.155,.17)*(.3+.7*haut)*jour+vec3(1.,.965,.915)*(doux*doux*.36+dur*.60)*mix(jour,1.,.35)+vec3(.34,.38,.46)*fil*.22*jour;
float ombre=smoothstep(.0,.30,doux)*(1.-smoothstep(.30,.75,doux));
vec3 lin=teint*lum*mix(1.,smoothstep(0.,.95,relief),.30)+teint*vec3(.11,.03,.015)*ombre+vec3(.030*pow(brille,18.)+.020*pow(brille,60.))*jour+vec3(1.,.42,.10)*teint*max(-n.y,0.)*exp(-max(vp3.y,0.)*5.)*.9;
peau=pow(lin,vec3(.6455));toile=pow(vec3(.020,.0195,.021)*lum*1.5+vec3(.018)*pow(brille,9.)*jour+vec3(.05,.021,.005)*max(-n.y,0.)*exp(-max(vp3.y,0.)*5.),vec3(.6455));}
float corps=1.-step(.5,vb),ax=abs(vq.x);
if(reel>.5 && femme>.5 && coiffure>2.5 && vb>.18 && vb<.5 && vq.y>.8 && ax<.05)discard;
float ligne=mix(mix(.898,.938,smoothstep(-.034,-.026,vq.z)),.953,smoothstep(.012,.034,vq.z));
ligne+=reel*.0035*smoothstep(.011,.026,ax)*(1.-smoothstep(.028,.041,ax))*smoothstep(.010,.034,vq.z);
float cheveux=max(smoothstep(ligne-.0015,ligne+.0015,vq.y)*corps,femme*step(.80,vq.y)*step(.2,vb)*step(ax,.045));
cheveux*=step(0.,crin.x);
if(reel>.5 && ((coiffure>.5 && coiffure<1.5)||abs(coiffure-14.)<.1))cheveux*=mix(.12,1.,smoothstep(ligne,.977,vq.y));
peau=mix(peau,mix(vec3(.045,.038,.034)+vec3(.20,.17,.15)*pow(cle,3.),pow(max(crin,0.)*(.30+.55*haut+.95*pow(cle,2.))+vec3(.035)*pow(cle,10.),vec3(.6455))*(coiffure>2.5?.62:1.),reel),cheveux*(reel>.5&&coiffure>4.5&&coiffure<9.5?raies(vq):1.));
if(reel>.5 && femme<.5 && barbe>.5 && vq.y>.84 && vq.y<.94){
  // La barbe épouse le menton. Sa couleur reste indépendante du rasage du crâne.
  vec3 poil=crin.x<0.?vec3(.012,.008,.006):crin;
  float dense=step(1.5,barbe),bouc=step(2.5,barbe);
  float reliefBarbe=fract(sin(dot(floor(vq.xy*1750.+vq.z*234.),vec2(12.9898,78.233)))*4375.5453);
  float joue=.888+.006*dense+smoothstep(.008,.045,ax)*.022;
  float bordBarbe=(1.-smoothstep(joue-.002,joue+.002,vq.y))*smoothstep(.867,.881,vq.y)
    *smoothstep(-.013,.028,vq.z+.65*ax)*smoothstep(.012,.030,vq.z+.55*ax);
  float patte=smoothstep(.035,.045,ax)*bande(vq.y,.895,.937)*bande(vq.z,-.005,.014);
  float moustache=bande(vq.y+ax*.26,.895,.900)*(1.-smoothstep(.012,.020,ax))*step(.030,vq.z);
  float masque=max(max(bordBarbe,patte)*(1.-bouc*smoothstep(.011,.022,ax)),moustache*dense);
  peau=mix(peau,pow(poil*(.30+.7*cle)+.009*reliefBarbe,vec3(.6455)),masque*mix(.45,.95,dense)*(.78+.22*reliefBarbe));
}
float bas=bande(vq.y,.405,.590),haut2=femme*bande(vq.y,.675,.772+.55*max(0.,ax-.035))*(1.-smoothstep(.086,.090,ax)*step(.735,vq.y));
// La maille est attachée au patron, pas à l'écran. Les mêmes poids de muscles
// sont relus sur l'étoffe pour les écrans Progrès, bilan et partage.
if(reel>.5 && coiffure>1.5 && coiffure<2.5){
  float hautBandeau=vq.y-.12*vq.z;
  float bandeau=bande(hautBandeau,.939,.960)*corps;
  vec3 teinte=pow(tissu,vec3(.6455)),coton=mix(teinte*(.28+2.55*toile.r),toile,.45);
  peau=mix(peau,mix(coton,encreHMG(teinte),logoHMG(vec2(vq.x,hautBandeau-.9495),.021)*step(.018,vq.z)),bandeau);
}
if(reel>.5){
  float mainG=step(5.5,vc),maillot=step(3.5,vc)-mainG;
  bas=step(1.5,vc)-maillot-mainG;haut2=maillot+mainG;
  if(vc>1.5){
    float ourlet=mod(vc,2.)*.25;
    vec3 teintFil=mix(mix(pantalon,tissu,maillot),gants,mainG);
    vec3 fil=pow(teintFil,vec3(.6455));

    float jean=maillot*step(3.5,coupe);
    float y=vq.y,z=vq.z;
    float bordCote=max(maillot*step(4.5,coupe)*step(y,.583),bas*max(step(.567,y),step(y,.10)*step(1.5,basLong)));
    float nervure=.5+.5*cos((vq.x+vq.z*.72)*1990.);
    float maille=sin(1800.*(y+.6*ax+.35*z))*sin(1490.*(y-.55*ax+.22*z));
    float pli=sin(204.*y+2.*sin(25.*ax)+z*39.);
    float passepoil=exp(-pow(abs(z+.015+.012*sin(21.*y+ax*8.))/.0022,2.))*smoothstep(.064,.101,ax);
    float raglan=maillot*exp(-pow(abs(ax+.73*(y-.81)-.080)/.0025,2.))*smoothstep(.744,.771,y);
    float couture=exp(-pow(abs(ourlet-.006)/.0011,2.))+.55*exp(-pow(abs(ourlet-.0085)/.00095,2.));
    float point=sin((ax+z*.5+y*.68)*1130.);
    float fibre=.99+maille*.034+pli*(.022+.024*jean);
    float lisere=1.-smoothstep(.001,.0025,ourlet);
    float ligneFil=clamp(passepoil+raglan+couture,0.,1.);
    float poche=maillot*step(4.5,coupe)*bande(y,.579,.647)*step(ax,.053+.5*(.641-y));
    float biais=exp(-pow(abs(ax-.053-.5*(.641-y))/.0028,2.))*bande(y,.58,.645);
    vec3 eclairage=vec3(.24+.27*haut+.59*cle+.08*max(0.,n.z))*(.77+.23*vj);
    vec3 velours=fil*eclairage*(fibre+.04*poche)+vec3(.025,.025,.027)*(.20+.65*bord+.42*cle);
    velours*=1.-.28*lisere-.20*ligneFil-.22*bordCote+.14*bordCote*nervure;
    velours+=vec3(.026+.025*point)*ligneFil;
    float rebord=maillot*step(.793,y)*(1.-smoothstep(.007,.012,ourlet))*step(ax,.072);
    velours*=1.-.36*rebord-.17*step(.59,y)*maillot*step(ax,.105)*step(.094,ax);
    velours+=.032*exp(-pow(abs(ourlet-.0035)/.0017,2.));
    if(coupe>4.5 && maillot>.5 && z>0.)velours*=1.-biais*.38;
    if(mainG>.5)velours*=.7+.3*nervure;
    vec2 h=tissuXY-mix(ecussons.xy,ecussons.zw,maillot);
    h.y+=maillot*.009+(1.-maillot)*.010;
    float marque=logoHMG(h,mix(.043,coupe==1.?.058:.066,maillot));
    toile=mix(velours,encreHMG(fil)*(.90+.12*cle),marque*step(.0,z)*(1.-mainG));
  }
}
float tenue=reel>.5?max(bas,haut2):max(bas*max(corps,step(ax,.088)),haut2*corps);
peau=mix(mix(peau,peau*vec3(.30,.29,.28),tenue)*mix(relief,1.,tenue*.6),mix(peau,toile,tenue),reel);
float f=clamp(vf,0.,1.),ici=mix(1.,clamp(vs,0.,1.),choisi);
f*=mix(.22,1.,ici);
float souffle=.92+.08*sin(temps*1.7-vp3.y*5.);
vec3 orange=vec3(1.,.40,.055),clair=vec3(1.,.74,.42);
vec3 feu=orange*(.42+.75*cle+.35*haut)*relief+clair*pow(face,3.)*.16*cle;
vec3 col=mix(peau,feu*souffle,smoothstep(.02,.95,f)*mix(.96,mix(.50,.83,reel),tenue));
col=mix(col,mix(col*mix(.62,.36,pres),col+mix(vec3(.16,.13,.1),vec3(.24,.085,0.),reel)*clamp(vs,0.,1.),clamp(vs,0.,1.)),choisi);
float loin=distance(vq,foyer);col+=vec3(1.,.62,.26)*exp(-pow((loin-eclat*.55)*26.,2.))*exp(-eclat*2.4)*(.25+.75*clamp(vs,0.,1.))*choisi;
col+=vec3(1.,.80,.62)*(1.-tenue*mix(.97,.55,smoothstep(.05,.08,ax)))*(bord*.52*(.3+arriere+autre)+pow(arriere,3.)*.16+pow(autre,4.)*.10);
if(reel>.5){
  float bordD=pow(max(0.,dot(n,normalize(vec3(.92,.24,-.26)))),2.);
  float bordG=pow(max(0.,dot(n,normalize(vec3(-.92,.1,-.28)))),2.);
  col*=1.-intensite*.21;
  col+=intensite*(contre*bordD+reflet*bordG)*(.68+.48*bord);
}
float raie=.5+.5*sin(vp3.y*900.);col*=1.-.045*(1.-raie)*(1.-clamp(pres,0.,1.))*(1.-reel);
float front=lever-vp3.y;col+=vec3(1.,.55,.2)*exp(-front*26.)*step(lever,1.08)*1.5;
float onde=fract(temps*.11)*1.7-.2;col+=vec3(1.,.5,.18)*exp(-pow((vp3.y-onde)*46.,2.))*.20*(1.-.7*clamp(pres,0.,1.))*(1.-reel);
col*=smoothstep(-.02,.10,vp3.y)*.35+.65;
gl_FragColor=vec4(pow(col,vec3(.4545*1.55)),1.);}`;
  const VSOL = `attribute vec2 p;uniform mat4 vp;varying vec2 q;void main(){q=p;gl_Position=vp*vec4(p.x,0.,p.y,1.);}`;
  const FSOL = `precision highp float;varying vec2 q;uniform float temps,lever;uniform vec3 rampe;
float trait(float r,float a,float l){return smoothstep(l,0.,abs(r-a));}
void main(){float r=length(q),a=atan(q.y,q.x),k=clamp(lever,0.,1.);
float lueur=exp(-r*r*16.)*.95+exp(-r*r*3.2)*.22;
float anneaux=trait(r,.30*k,.004)*.95+trait(r,.42*k,.0022)*.45+trait(r,.62*k,.0018)*.28;
float crans=trait(r,.36*k,.016)*step(.55,fract(a*11.4592+temps*.05))*.34;
float balai=trait(r,.52*k,.006)*smoothstep(.55,1.,fract(a/6.28318-temps*.07))*.9;
float onde=fract(temps*.22);float vague=trait(r,.3+onde*.62,.012)*(1.-onde)*.30;
float g=(anneaux+crans+balai+vague)*smoothstep(.98,.55,r)+lueur*k;
vec3 c=mix(rampe,vec3(1.,.78,.5),clamp(anneaux*.35,0.,1.))*g;gl_FragColor=vec4(c,clamp(g,0.,1.));}`;
  const VPOU = `attribute vec4 p;uniform mat4 vp;uniform float temps,taille;varying float o;void main(){float y=fract(p.y+temps*p.w*.035);float a=p.x+temps*.05*p.w;gl_Position=vp*vec4(cos(a)*p.z,y*1.12,sin(a)*p.z,1.);gl_PointSize=taille*(1.+p.w)/gl_Position.w;o=smoothstep(0.,.15,y)*smoothstep(1.,.6,y)*(.25+.5*p.w);}`;
  const FPOU = `precision mediump float;varying float o;void main(){float d=length(gl_PointCoord-.5);float g=smoothstep(.5,.0,d)*o;gl_FragColor=vec4(vec3(1.,.66,.36)*g,g);}`;

  // le mètre de couturière : un ruban de lumière posé sur le corps
  const VRUB = `attribute vec4 p;uniform mat4 vp;uniform float tour;varying float u,h;void main(){float s=sin(tour),k=cos(tour);u=p.w;h=fract(p.w)*2.;vec3 q=vec3(k*p.x+s*p.z,p.y,k*p.z-s*p.x);gl_Position=vp*vec4(q,1.);}`;
  const FRUB = `precision highp float;varying float u,h;uniform float temps,force;void main(){float b=abs(h-.5)*2.;float c=smoothstep(1.,.15,b),f=exp(-b*b*14.);vec3 k=vec3(1.,.45,.08)*c*.75+vec3(1.,.9,.72)*f;float a=clamp(c*.75+f,0.,1.);gl_FragColor=vec4(k*force,a*force);}`;

  const ANGLE = .46, fois = (a, b) => { const r = new Float32Array(16); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { let s = 0; for (let k = 0; k < 4; k++) s += a[4 * k + j] * b[4 * i + k]; r[4 * i + j] = s; } return r; };
  const norme = v => { const l = Math.hypot(...v); return v.map(x => x / l); }, croix = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], point = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  /* On regarde le corps d'un peu plus haut que la taille ; dans un cadre étroit, on recule. « pres » (0 à 1) approche l'œil du point « c », à la distance « d » :
     la distance change par multiplication, donc le zoom avance d'un pas égal, et l'œil passe un peu au-dessus en chemin. */
  function camera(rapport, { pres = 0, c = [0, .505, 0], d = 1, arc = 0, deux = 0 } = {}) {
    const angle = ANGLE, large = Math.max(1, (.74 + .22 * deux) / rapport) * 2.638, loin = Math.pow(large, 1 - pres) * Math.pow(d, pres) + arc, vole = Math.sin(Math.PI * Math.max(0, Math.min(1, pres))), haut = .1121 + (.06 - .1121) * pres + .30 * vole, penche = .07 * vole;
    const vise = [c[0] * pres, .505 + (c[1] - .505) * pres, c[2] * pres], oeil = [vise[0], vise[1] + Math.sin(haut) * loin, vise[2] + Math.cos(haut) * loin], z = norme([oeil[0] - vise[0], oeil[1] - vise[1], oeil[2] - vise[2]]), x = norme(croix([Math.sin(penche), Math.cos(penche), 0], z)), y = croix(z, x), f = 1 / Math.tan(angle / 2), a = .05, b = 20;
    return { oeil, vp: fois([f / rapport, 0, 0, 0, 0, f, 0, 0, 0, 0, (a + b) / (a - b), -1, 0, 0, 2 * a * b / (a - b), 0], [x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -point(x, oeil), -point(y, oeil), -point(z, oeil), 1]) };
  }

  // le corps à ses mesures (js/forme.js), rangé comme l'autre : les mêmes muscles s'allument
function habiller(f) {
    const v = new Float32Array(TOUR * f.NF), r = Math.max(...f.relief.map(Math.abs)) || 1;
    for (let k = 0; k < f.N; k++) { const j = k < f.n ? k : k - f.nk, o = TOUR * k; v[o + 7] = f.muscles[7 * f.n + j] / 255; v[o + TOUR - 1] = f.jour[j] / 255; RANG.forEach((r, g) => { v[o + 8 + g] = f.muscles[r * f.n + j] / 255; }); }
    for (let k = f.N, e = 0; k < f.NF; k++, e += 2) for (let c = 7; c < TOUR; c++) v[TOUR * k + c] = (v[TOUR * f.aretes[e] + c] + v[TOUR * f.aretes[e + 1] + c]) / 2;
    for (let k = 0; k < f.NF; k++) v[TOUR * k + 6] = Math.max(0, Math.min(1, .40 - .55 * f.relief[k] / r)); return { v, i: f.fins };
  }

  /* Monte le corps dans ce canvas. « forces » : quinze nombres de 0 à 1, dans l'ordre de GROUPES. Rend de quoi changer les muscles, en montrer un seul, et tout arrêter.
     Le canvas parti de la page, le dessin s'arrête tout seul. */
  async function monter(cv, { modele = 'h', forces = [], immobile = false, depuis = 0, perdu = null, touche = null, rotation = null, mesures = null, histoire = false, couleurs = null } = {}) {
    if (typeof DecompressionStream === 'undefined') return null;
    const gl = cv.getContext('webgl', { alpha: true, antialias: true, premultipliedAlpha: true, powerPreference: 'low-power' }); if (!gl) return null;
    const forme = mesures ? await Forme.charger(modele).catch(() => null) : null, { v, i } = forme ? habiller(forme) : await charger(modele); if (!cv.isConnected) return null;
    const prog = (vs, fs) => { const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error('dessin 3D : ' + gl.getShaderInfoLog(o)); gl.attachShader(p, o); } gl.linkProgram(p);
      return { p, u: new Proxy({}, { get: (c, n) => c[n] ??= gl.getUniformLocation(p, n) }), a: n => gl.getAttribLocation(p, n) }; };
    const tampon = (sorte, d) => { const b = gl.createBuffer(); gl.bindBuffer(sorte, b); gl.bufferData(sorte, d, gl.STATIC_DRAW); return b; };
    const corps = prog(VS, FS), sol = prog(VSOL, FSOL), pou = prog(VPOU, FPOU), ruba = forme ? prog(VRUB, FRUB) : null, bv = tampon(gl.ARRAY_BUFFER, v), bi = tampon(gl.ELEMENT_ARRAY_BUFFER, i), bs = tampon(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]));
    const NP = 46, bp = tampon(gl.ARRAY_BUFFER, new Float32Array(Array.from({ length: NP }, (_, k) => { const h = n => { const x = Math.sin(k * 127.1 + n * 311.7) * 43758.5453; return x - Math.floor(x); }; return [h(1) * 6.283, h(2), .24 + h(3) * .5, h(4)]; }).flat()));
    let peint = { teint: [.30, .283, .268], crin: [.05, .042, .037], tissu: [.019, .018, .020], haut: modele==='f'?'sport':'', bas: 'court', coupe: 0, coiffure: 0, barbe: 0, lampe: [[1,.42,.08],[1,1,1],0], ...couleurs };   // la peau et les cheveux, en lumière vraie ; gris mannequin au départ
    /* Le corps à ses mesures : « ici » est la forme à l'écran, « la » celle où il va. Il glisse de l'une à l'autre. */
    const DIN = 6, din = forme ? new Float32Array(DIN * forme.NF) : null, bd = forme ? gl.createBuffer() : null, br = forme ? gl.createBuffer() : null; let ici = null, la = null, regle = null, socle = null, sec = 1, secVeut = 1, grandeur = 170, avant = null, din2 = null, bd2 = null, deux = 0, deuxVeut = 0, ruban = '', rubanN = 0, rubanF = 0, rubanVeut = 0;
    const embleme = avatarEmbleme(gl), ecussons = forme ? avatarEcussons(forme) : null;
    const equiper = forme ? avatarEquipement(gl, prog, forme) : null;
    const repos = forme ? (() => { const q = new Float32Array(3 * forme.NF); for (let j = 0; j < forme.N; j++) for (let c = 0; c < 3; c++) q[3 * j + c] = j < forme.n ? forme.repos[3 * j + c] : (c ? 1 : -1) * forme.repos[3 * (j - forme.nk) + c]; for (let j = forme.N, e = 0; j < forme.NF; j++, e += 2) for (let c = 0; c < 3; c++) q[3 * j + c] = (q[3 * forme.aretes[e] + c] + q[3 * forme.aretes[e + 1] + c]) / 2; return q; })() : null, bq = forme ? tampon(gl.ARRAY_BUFFER, repos) : null;
    const habits=[], coudre = forme ? avatarCouture(gl,forme,repos,v,habits) : null;
    const coiffer = forme ? Coiffures.monter(gl, prog, forme, repos, modele === 'f') : null; let version = 0, versionAvant = 0, calee = false;   // « calee » : la silhouette ne bouge plus, les mèches peuvent retomber dessus
    function poserForme() { version++;
      forme.poser(ici, din, DIN, sec); for (let k = 0, a = 0, o = 0; k < forme.NF; k++, a += DIN, o += TOUR) { v[o] = din[a]; v[o + 1] = din[a + 1]; v[o + 2] = din[a + 2]; } gl.bindBuffer(gl.ARRAY_BUFFER, bd); gl.bufferData(gl.ARRAY_BUFFER, din, gl.DYNAMIC_DRAW); for (const k in cadres) delete cadres[k];
      if (ruban === 'entrejambe') { const [y, z] = forme.fil(ici), t = []; for (let k = 0; k <= 24; k++) for (const h of [0, .499]) t.push(h ? .0062 : -.0062, y * k / 24, z, k + h); rubanN = t.length / 4; gl.bindBuffer(gl.ARRAY_BUFFER, br); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(t), gl.DYNAMIC_DRAW); }   // du sol jusqu'en haut des jambes
      else if (ruban) { const l = forme.ruban(ruban, ici), m = forme.metres.find(z => z.nom === ruban), c = l.reduce((a, p) => a.map((x, q) => x + p[q] / l.length), [0, 0, 0]), t = []; for (let k = 0; k <= l.length; k++) { const p = l[k % l.length], d = norme(p.map((x, q) => x - c[q])); for (const h of [0, .499]) t.push(...p.map((x, q) => x + d[q] * .0035 + m.w[q] * (h ? .0062 : -.0062)), k + h); } rubanN = t.length / 4; gl.bindBuffer(gl.ARRAY_BUFFER, br); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(t), gl.DYNAMIC_DRAW); }
    }
    // règle le corps sur ces mesures ; « vite » : sans glisser. Partir du réglage d'avant rend le calcul court, pendant qu'un doigt fait défiler les chiffres
    // histoire : les corps d'avant se calculent à partir de celui du jour, pour que seules les mesures fassent la différence entre deux dates
    function former(mes, vite, pas) { if (!forme) return; regle = pas ? forme.regler(mes, regle, pas) : forme.regler(mes, socle); if (histoire) socle ??= regle; grandeur = mes.grandeur || 170; la = Forme.melange(regle); secVeut = forme.dessin(regle, grandeur); if (vite || !ici || immobile) { ici = la.slice(); sec = secVeut; poserForme(); calee = true; } suite(); }
    function glisserForme(dt) { if (!forme || !ici) return false; let d = 0; const k = 1 - Math.exp(-dt * 7); for (let s = 0; s < la.length; s++) { const e = la[s] - ici[s]; ici[s] += Math.abs(e) < .0008 ? e : e * k; d = Math.max(d, Math.abs(e)); } { const e = secVeut - sec; sec += Math.abs(e) < .002 ? e : e * k; d = Math.max(d, Math.abs(e)); } if (d) poserForme(); calee = d < .0008; rubanF = immobile ? rubanVeut : rubanF + (rubanVeut - rubanF) * Math.min(1, dt * 6); const u = deuxVeut - deux; deux += Math.abs(u) < .002 || immobile ? u : u * (1 - Math.exp(-dt * 5)); return d > 0 || deux !== deuxVeut || Math.abs(rubanVeut - rubanF) > .01; }
    // deux corps côte à côte : à gauche celui de ces mesures, à droite celui de maintenant. Ils tournent ensemble ; sans mesures, il n'en reste qu'un
    function comparer(mes) {
      if (!forme) return; deuxVeut = mes ? 1 : 0; if (mes) { const x = forme.regler(mes, regle); din2 ??= new Float32Array(DIN * forme.NF); bd2 ??= gl.createBuffer(); avant = { sec: forme.dessin(x, mes.grandeur || grandeur) }; forme.poser(Forme.melange(x), din2, DIN, avant.sec); gl.bindBuffer(gl.ARRAY_BUFFER, bd2); gl.bufferData(gl.ARRAY_BUFFER, din2, gl.STATIC_DRAW); versionAvant++; cible.pres = 0; elan = 0; vers = .38 + Math.round((tour - .38) / (2 * Math.PI)) * 2 * Math.PI; } calme = !!mes; suite();
    }
    // l'œil se pose là où passe le mètre, et le corps se tourne pour qu'on le voie ; sans nom, on recule
    const tourner = veut => { elan = 0; vers = veut + Math.round((tour - veut) / (2 * Math.PI)) * 2 * Math.PI; calme = true; };
    // pour régler son allure : de profil, l'œil à la bonne hauteur
    const COTES = { bas: [.28,.34,1.58], ceinture:[.15,.62,1.02], gants:[-.74,.465,.68], sangles:[-.65,.465,.68], coiffe:[.65,.935,.82], lunettes:[.39,.917,.64], baskets: [.52,.072,.77], bracelet: [-.63,.504,.60], casque: [.43,.921,.66], barbe: [.12,.914,.52], tenue: [.18, .618, 1.52], ventre: [1.25, .62, 1.9], fesses: [1.8, .55, 1.9], dos: [1.57, .66, 2.2], peau: [.45, .74, 1.9], cheveux: [.75, .922, .65], pecs: [.62, .755, 1.12], abdos: [.2, .665, 1.12] };
    const tetes = { 3: [.938, .84], 6: [.885, 1.0], 7: [.932, .80], 8: [.885, 1.0], 9: [.915, .90], 10: [.938, .86], 11:[.935,.80], 12:[.882,1.02], 13:[.883,1.00], 14:[.938,.77], 15:[.937,.69], 16:[.918,.81], 17:[.843,1.25], 18:[.918,.93], 19:[.92,.80] };   // une coupe en volume tient dans le cadre : [la hauteur de l'œil, sa distance]
    function regarder(quoi, angle) {
      // Un angle choisi recentre la même caméra, même en mode sans animation.
      if (angle === null) angle = tour;   // garde l'angle choisi au doigt pendant le zoom
      if (quoi === 'entier') { entourer(''); tourner(angle ?? .18); return; }
      const main = ['gants','bracelet','sangles'].includes(quoi);
      if(main && angle===Math.PI/2)angle=-Math.PI/2;   // poignet de la montre au premier plan
      const [t, y, d] = quoi === 'cheveux' && tetes[peint.coiffure] ? [.75, ...tetes[peint.coiffure]] : COTES[quoi], rap = (cv.clientWidth || 1) / (cv.clientHeight || 1); rubanVeut = 0; cible.pres = 1; cible.c = main ? [.179,y,.041] : [0,y,0]; cible.d = d * Math.max(1, (quoi === 'baskets' ? 1.01 : main ? .74 : .62) / rap); if (foyer.pres < .03) { foyer.c = cible.c.slice(); foyer.d = cible.d; } tourner(angle ?? t); suite(); }
    const VERS = { taille: .35, hanches: .9, poitrine: .4, epaules: .3, cou: .5, bras: .55, avantbras: .55, cuisse: .45, mollet: .8 };
    function entourer(nom) {
      if (!forme) return; rubanVeut = nom ? 1 : 0; if (nom && nom !== ruban) { ruban = nom; rubanF = 0; if (ici) poserForme(); }
      if (nom === 'entrejambe' && ici) { cible.pres = 1; cible.c = [0, .27, 0]; cible.d = Math.max(1.5, .24 / Math.min(1, (cv.clientWidth || 1) / (cv.clientHeight || 1)) / Math.tan(ANGLE / 2)); if (foyer.pres < .03) { foyer.c = cible.c.slice(); foyer.d = cible.d; } tourner(0); }
      else if (nom && ici) { const l = forme.ruban(nom, la || ici), a = [0, 1, 2].map(c => Math.min(...l.map(p => p[c]))), b = [0, 1, 2].map(c => Math.max(...l.map(p => p[c]))), r = Math.max(b[0] - a[0], b[2] - a[2]) / 2, rap = (cv.clientWidth || 1) / (cv.clientHeight || 1); cible.pres = 1; cible.c = a.map((x, c) => (x + b[c]) / 2); cible.d = Math.max(1.15, (r + .12) / Math.min(1, rap) / Math.tan(ANGLE / 2)); if (foyer.pres < .03) { foyer.c = cible.c.slice(); foyer.d = cible.d; } tourner(VERS[nom] ?? .4); }
      else { cible.pres = 0; calme = false; } suite();
    }
    let but = GROUPES.map((_, g) => forces[g] || 0), vu = but.map(() => 0), seul = -1, montre = 0, tour = immobile ? .5 : -.75, vers = null, elan = 0, tenu = false, calme = false, tire = 0, dernier = 0, debut = 0, image = 0, visible = true;
    // le zoom sur un muscle (demande de HMG du 31/12/2026) : « foyer » est là où l'œil regarde, « cible » là où il va. Des ressorts, pour qu'on puisse changer de muscle en plein vol
    let cote = -1, choix = GROUPES.map(() => 0), touchee = -9, montreT = 0; const foyer = { pres: 0, c: [0, .505, 0], d: 1, v: [0, 0, 0, 0, 0] }, cible = { pres: 0, c: [0, .505, 0], d: 1 }, cadres = {};
    const cadre = (g, quel) => cadres[g + quel] ??= (() => { const a = [9, 9, 9], b = [-9, -9, -9], k = GROUPES.indexOf(g); for (let j = 0; j < v.length; j += TOUR) if (v[j + 8 + k] > .5 && (!quel || v[j] * quel > 0)) for (let c = 0; c < 3; c++) { a[c] = Math.min(a[c], v[j + c]); b[c] = Math.max(b[c], v[j + c]); }
      return { c: a.map((x, i) => (x + b[i]) / 2), r: a.map((x, i) => (b[i] - x) / 2) }; })();
    // les abdos : ce que les mesures laissent deviner, puis ce que la personne règle, de −1 (cachés) à 1 (très marqués)
    const marquer = (a, v = 0) => v < 0 ? a * (1 + v) : a + (1.9 - a) * v;
    // Une oscillation du modèle dans la même boucle WebGL. Elle ne modifie
    // ni le cadrage, ni l'angle que la personne a réglé au doigt.
    let pivot = null, ecartTour = 0;
    function pivoter(amplitude, duree) {
      if (fini || immobile || tenu) return;
      const mouvement = { debut: performance.now(), amplitude, duree };
      pivot = mouvement;
      suite();
      return () => {
        if (pivot !== mouvement) return;
        pivot = null; ecartTour = 0; suite();
      };
    }
    const balance = () => immobile ? tour : tour + ecartTour + .085 * foyer.pres * Math.sin(montreT * .7);   // de près, l'œil bouge un peu : le muscle garde son relief
    const oeilDe = rapport => { const a = balance(), s = Math.sin(a), k = Math.cos(a), [x, y, z] = foyer.c, reste = Math.hypot(...foyer.c.map((n, i) => n - cible.c[i])); return camera(rapport, { pres: foyer.pres, c: [k * x + s * z, y, k * z - s * x], d: foyer.d, arc: Math.min(1, reste) * 1.1 * foyer.pres, deux }); };
    function viser(g) {
      if (g) { rubanVeut = 0; deuxVeut = 0; } if (!g) { cible.pres = 0; return; }
      const { c, r } = cadre(g === 'Adducteurs' ? 'Quadriceps' : g, DEUX.includes(g) ? cote : 0), rap = fixe ? fixe.l / fixe.h : (cv.clientWidth || 1) / (cv.clientHeight || 1); cible.pres = 1; cible.c = c; cible.d = Math.max(.62, Math.max(r[1], Math.max(r[0], r[2]) / rap) * 1.55 / Math.tan(ANGLE / 2) + Math.max(r[0], r[2]) * .6) * (AIR[g] || 1);
      if (foyer.pres < .03) { foyer.c = c.slice(); foyer.d = cible.d; foyer.v = [foyer.v[0], 0, 0, 0, 0]; }
    }
    function avancer(dt) {   // rend vrai tant que l'œil bouge
      const l = [foyer.pres, ...foyer.c, foyer.d], b = [cible.pres, ...cible.c, cible.d]; let bouge = false;
      if (immobile) { l.splice(0, 5, ...b); foyer.v.fill(0); } else l.forEach((x, i) => { const e = b[i] - x; foyer.v[i] += (e * 34 - foyer.v[i] * 9.6) * dt; l[i] = x + foyer.v[i] * dt; if (Math.abs(e) > .0005 || Math.abs(foyer.v[i]) > .002) bouge = true; });
      foyer.pres = l[0]; foyer.c = l.slice(1, 4); foyer.d = l[4]; return bouge;
    }
    const rapport = () => Math.min(2.5, devicePixelRatio || 1);
    let fixe = null;   // la taille demandée pour une image (photographier), au lieu de celle de la page
    function dessiner(t) {
      const l = fixe ? fixe.l : Math.round(cv.clientWidth * rapport()), h = fixe ? fixe.h : Math.round(cv.clientHeight * rapport()); if (!l || !h) return; if (cv.width !== l || cv.height !== h) { cv.width = l; cv.height = h; }
      montreT = t; const { oeil, vp } = oeilDe(l / h), lever = immobile ? 2 : Math.min(2, .02 + Math.pow(Math.min(1, t / 1.5), 1.6) * 1.12 + (t > 1.5 ? 1 : 0));
      gl.viewport(0, 0, l, h); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.disable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      gl.useProgram(sol.p); gl.bindBuffer(gl.ARRAY_BUFFER, bs); let k = sol.a('p'); gl.enableVertexAttribArray(k); gl.vertexAttribPointer(k, 2, gl.FLOAT, false, 0, 0);
      gl.uniform3fv(sol.u.rampe, forme ? peint.lampe[0] : [1,.42,.08]); gl.uniformMatrix4fv(sol.u.vp, false, vp); gl.uniform1f(sol.u.temps, t); gl.uniform1f(sol.u.lever, Math.min(1, t / .8 + (immobile ? 1 : 0))); if (!fixe || fixe.sol) gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); gl.disableVertexAttribArray(k);
      gl.enable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.bindTexture(gl.TEXTURE_2D, embleme); gl.useProgram(corps.p); gl.bindBuffer(gl.ARRAY_BUFFER, bv); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, bi); const ouverts = [];
      gl.uniformMatrix4fv(corps.u.vp, false, vp); gl.uniform3fv(corps.u.oeil, oeil); gl.uniform1f(corps.u.tour, balance()); gl.uniform1f(corps.u.pres, foyer.pres); gl.uniform3fv(corps.u.foyer, cible.c); gl.uniform1f(corps.u.eclat, immobile ? 9 : Math.max(0, t - touchee)); gl.uniform1f(corps.u.temps, t); gl.uniform1f(corps.u.lever, lever); gl.uniform1f(corps.u.choisi, montre); gl.uniform1f(corps.u.femme, modele === 'f' ? 1 : 0); gl.uniform1f(corps.u.reel, forme ? 1 : 0); gl.uniform3fv(corps.u.teint, peint.teint); gl.uniform3fv(corps.u.crin, peint.crin); gl.uniform3fv(corps.u.tissu, peint.tissu); gl.uniform1f(corps.u.coupe, peint.coupe); gl.uniform1f(corps.u.coiffure, peint.coiffure);
      gl.uniform3fv(corps.u.pantalon,peint.pantalon || peint.tissu);
      gl.uniform3fv(corps.u.gants,peint.gants==='accord'?peint.tissu:[.016,.014,.015]);
      gl.uniform1f(corps.u.basLong,peint.bas==='jogging'?2:0);
      gl.uniform1f(corps.u.barbe, peint.barbe); gl.uniform1f(corps.u.intensite, peint.lampe[2]); gl.uniform3fv(corps.u.contre, peint.lampe[0]); gl.uniform3fv(corps.u.reflet, peint.lampe[1]);
      gl.uniform4fv(corps.u.fa, vu.slice(0, 4)); gl.uniform4fv(corps.u.fb, vu.slice(4, 8)); gl.uniform4fv(corps.u.fd, vu.slice(8, 12)); gl.uniform4fv(corps.u.fg, [...vu.slice(12), 0]); gl.uniform4fv(corps.u.sa, choix.slice(0, 4)); gl.uniform4fv(corps.u.sb, choix.slice(4, 8)); gl.uniform4fv(corps.u.sd, choix.slice(8, 12)); gl.uniform4fv(corps.u.sg, [...choix.slice(12), 0]);
      // « maintenant », et « avant » à sa gauche quand on compare
      for (const [d1, trait, decale] of [[bd, sec, .2 * deux], ...(deux > .004 && avant ? [[bd2, avant.sec, -.2 * deux]] : [])]) {
        if (ecussons) gl.uniform4fv(corps.u.ecussons, ecussons(d1 === bd ? din : din2));
        gl.uniform1f(corps.u.sec, trait); gl.uniform1f(corps.u.abdos, marquer(trait * .45, peint.abdos)); gl.uniform1f(corps.u.pli, modele === 'f' ? 0 : Math.min(1, trait * .5 + .45 * Math.max(0, peint.pecbas || 0))); gl.uniform1f(corps.u.decale, decale);
        const morceaux=forme ? coudre(peint,d1===bd?din:din2,d1===bd?0:1,d1===bd?version:versionAvant) : [[bi,i.length]];
        for(const [elements,total,points,fil] of morceaux){
          const xyz=points||d1,q0=fil||bq;
          gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,elements); ouverts.length=0;
          for(const [n,c,d,t=fil||bv,saut=TOUR] of [
            ['p',3,0,...(forme?[xyz,DIN]:[])],['n',3,3,...(forme?[xyz,DIN]:[])],
            ['q0',3,0,...(forme?[q0,fil?TOUR:3]:[])],['c',2,6],['a',4,8],['b',4,12],['d',4,16],['g',4,20]
          ]) {
            k=corps.a(n); if(k<0)continue;
            gl.bindBuffer(gl.ARRAY_BUFFER,t);gl.enableVertexAttribArray(k);
            gl.vertexAttribPointer(k,c,gl.FLOAT,false,4*saut,4*d);ouverts.push(k);
          }
          gl.drawElements(gl.TRIANGLES,total,gl.UNSIGNED_SHORT,0);
          for(const o of ouverts)gl.disableVertexAttribArray(o);
        }
      }
      if (equiper) {
        equiper(peint, din, vp, balance(), .2 * deux, lever,0,version,habits[0]);
        if (deux > .004 && avant) equiper(peint, din2, vp, balance(), -.2 * deux, lever,1,versionAvant,habits[1]);
        const vue = { vp, oeil, tour: balance(), lever };
        coiffer(peint, 0, din, version, calee, { ...vue, decale: .2 * deux }); if (deux > .004 && avant) coiffer(peint, 1, din2, versionAvant, true, { ...vue, decale: -.2 * deux });
      }
      if (rubanN && rubanF > .01) { gl.enable(gl.BLEND); gl.depthMask(false); if (ruban === 'entrejambe') gl.disable(gl.DEPTH_TEST); gl.useProgram(ruba.p); gl.bindBuffer(gl.ARRAY_BUFFER, br); k = ruba.a('p'); gl.enableVertexAttribArray(k); gl.vertexAttribPointer(k, 4, gl.FLOAT, false, 0, 0); gl.uniformMatrix4fv(ruba.u.vp, false, vp); gl.uniform1f(ruba.u.tour, balance()); gl.uniform1f(ruba.u.temps, t); gl.uniform1f(ruba.u.force, rubanF); gl.drawArrays(gl.TRIANGLE_STRIP, 0, rubanN); gl.disableVertexAttribArray(k); gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.disable(gl.BLEND); }
      if (!immobile) { gl.enable(gl.BLEND); gl.depthMask(false); gl.useProgram(pou.p); gl.bindBuffer(gl.ARRAY_BUFFER, bp); k = pou.a('p'); gl.enableVertexAttribArray(k); gl.vertexAttribPointer(k, 4, gl.FLOAT, false, 0, 0); gl.uniformMatrix4fv(pou.u.vp, false, vp); gl.uniform1f(pou.u.temps, t); gl.uniform1f(pou.u.taille, h * .011); gl.drawArrays(gl.POINTS, 0, NP); gl.disableVertexAttribArray(k); gl.depthMask(true); }
    }
    function pas(maintenant) {
      image = 0; if (!cv.isConnected) return arreter(); if (!visible || document.hidden || gl.isContextLost()) return;
      const dt = Math.min(.05, dernier ? (maintenant - dernier) / 1000 : 0); dernier = maintenant; if (!debut) debut = maintenant - depuis * 1000; const t = (maintenant - debut) / 1000;
      if (pivot) {
        const p = Math.max(0, Math.min(1, (maintenant - pivot.debut) / pivot.duree));
        ecartTour = pivot.amplitude * Math.sin(Math.PI * p) * (1 - p) * 1.7;
        if (p === 1 || immobile || tenu) { pivot = null; ecartTour = 0; }
      }
      if (vers != null) { const e = vers - tour; if (immobile) { tour = vers; vers = null; elan = 0; } else { elan += (e * 26 - elan * 9) * dt; tour += elan * dt; if (Math.abs(e) < .003 && Math.abs(elan) < .02) { vers = null; elan = 0; } } } else if (!tenu) { elan *= Math.exp(-dt * 2.4); tour += elan * dt + (immobile || seul >= 0 || calme ? 0 : .22 * dt); }
      let bouge = avancer(dt); if (glisserForme(dt)) bouge = true; const vite = immobile ? 1 : Math.min(1, dt * 7); montre += ((seul >= 0 ? 1 : 0) - montre) * vite; choix = choix.map((x, g) => seul < 0 ? x : x + ((g === seul ? 1 : 0) - x) * vite);
      vu = immobile ? but.slice() : vu.map((x, g) => { const n = x + (but[g] - x) * Math.min(1, t > 1 ? dt * 3.2 : 0); if (Math.abs(but[g] - n) > .002) bouge = true; return n; });
      dessiner(immobile ? 3 : t); if (!immobile || bouge || vers != null || tenu || Math.abs(elan) > .02) suite(); else dernier = 0;
    }
    const suite = () => { if (!image && visible && !fini) image = requestAnimationFrame(pas); };
    /* Le muscle sous le doigt (demande de HMG du 31/12/2026) : on pose le corps à plat comme à l'écran, et on garde le triangle le plus proche de l'œil.
       Un doigt est large : si le point touché n'est sur aucun muscle, on regarde juste autour. Rend le nom du muscle, ou rien. */
    function sous(cx, cy) {
      const r = cv.getBoundingClientRect(), { vp } = oeilDe(r.width / r.height), ou = balance(), s = Math.sin(ou), k = Math.cos(ou), n = v.length / TOUR; let gauche = 0; const X = new Float32Array(n), Y = new Float32Array(n), Z = new Float32Array(n);
      for (let j = 0; j < n; j++) { const a = v[TOUR * j], y = v[TOUR * j + 1], b = v[TOUR * j + 2], x = k * a + s * b, z = k * b - s * a, w = vp[3] * x + vp[7] * y + vp[11] * z + vp[15]; X[j] = ((vp[0] * x + vp[4] * y + vp[8] * z + vp[12]) / w + 1) / 2 * r.width; Y[j] = (1 - (vp[1] * x + vp[5] * y + vp[9] * z + vp[13]) / w) / 2 * r.height; Z[j] = w; }
      const au = (x, y) => { let pres = Infinity, poids = null;
        for (let q = 0; q < i.length; q += 3) { const a = i[q], b = i[q + 1], c = i[q + 2]; if (Math.max(Y[a], Y[b], Y[c]) < y || Math.min(Y[a], Y[b], Y[c]) > y || Math.max(X[a], X[b], X[c]) < x || Math.min(X[a], X[b], X[c]) > x) continue;
          const d = (X[b] - X[a]) * (Y[c] - Y[a]) - (X[c] - X[a]) * (Y[b] - Y[a]); if (!d) continue; const e = ((x - X[a]) * (Y[c] - Y[a]) - (X[c] - X[a]) * (y - Y[a])) / d, f = ((X[b] - X[a]) * (y - Y[a]) - (x - X[a]) * (Y[b] - Y[a])) / d; if (e < 0 || f < 0 || e + f > 1) continue;
          const z = Z[a] + e * (Z[b] - Z[a]) + f * (Z[c] - Z[a]); if (z < pres) { pres = z; poids = GROUPES.map((_, g) => (1 - e - f) * v[TOUR * a + 8 + g] + e * v[TOUR * b + 8 + g] + f * v[TOUR * c + 8 + g]); gauche = v[TOUR * a]; } }
        return poids; };
      const x = cx - r.left, y = cy - r.top;
      for (const rayon of [0, 9, 18]) { const somme = GROUPES.map(() => 0); for (let q = 0; q < (rayon ? 8 : 1); q++) { const l = au(x + rayon * Math.cos(q * Math.PI / 4), y + rayon * Math.sin(q * Math.PI / 4)); if (l) l.forEach((w, g) => { somme[g] += w; }); } const fort = Math.max(...somme); if (fort > .3) { cote = gauche < 0 ? -1 : 1; return GROUPES[somme.indexOf(fort)]; } }
      return '';
    }
    let x0 = 0, t0 = 0, pose = null; const bas = e => { pose = { x: e.clientX, y: e.clientY, t: e.timeStamp }; tenu = true; vers = null; elan = 0; x0 = e.clientX; t0 = e.timeStamp; }, glisse = e => { if (!tenu) return; if (pose && Math.hypot(e.clientX - pose.x, e.clientY - pose.y) > 8) { pose = null; rotation?.(); } const d = (e.clientX - x0) * .011, dt = Math.max(8, e.timeStamp - t0) / 1000; tour += d; tire += Math.abs(d); elan = .6 * elan + .4 * Math.max(-9, Math.min(9, d / dt)); x0 = e.clientX; t0 = e.timeStamp; suite(); }, haut = e => { const p = tenu && e.type === 'pointerup' && pose && e.timeStamp - pose.t < 500 ? pose : null; tenu = false; pose = null; if (immobile) elan = 0; if (p) { elan = 0; if (touche) touche(sous(p.x, p.y)); } suite(); };
    cv.addEventListener('pointerdown', bas); addEventListener('pointermove', glisse, { passive: true }); addEventListener('pointerup', haut); addEventListener('pointercancel', haut); document.addEventListener('visibilitychange', reprendre);
    function reprendre() { dernier = 0; suite(); }
    const oeilleton = new IntersectionObserver(l => { visible = l.at(-1).isIntersecting; if (!cv.isConnected) arreter(); else if (visible) reprendre(); }); oeilleton.observe(cv);
    const taille = new ResizeObserver(() => suite()); taille.observe(cv);
    let fini = false; cv.addEventListener('webglcontextlost', () => { if (fini) return; arreter(); if (perdu) perdu(); });   // un iPhone reprend parfois la 3D à une appli restée derrière : on la refait
    // Une préférence changée pendant l'essayage arrête aussi le rendu continu.
    // Les vues déjà fixes (photos, bilan) restent toujours fixes.
    const preference = matchMedia('(prefers-reduced-motion: reduce)');
    const suivrePreference = !!touche || !!rotation;
    function reglerMouvement() {
      immobile = preference.matches;
      if (immobile) { elan = ecartTour = 0; pivot = null; vu = but.slice(); }
      reprendre();
    }
    if (suivrePreference) {
      preference.addEventListener?.('change', reglerMouvement);
      if (immobile !== preference.matches) reglerMouvement();
    }
    function arreter() { if (fini) return; fini = true;
      preference.removeEventListener?.('change', reglerMouvement);
      cv.vivante = false; cancelAnimationFrame(image); image = 0; visible = false; oeilleton.disconnect(); taille.disconnect(); removeEventListener('pointermove', glisse); removeEventListener('pointerup', haut); removeEventListener('pointercancel', haut); document.removeEventListener('visibilitychange', reprendre); gl.getExtension('WEBGL_lose_context')?.loseContext(); }
    if (immobile) vu = but.slice(); if (forme) former(mesures, true); suite();
    /* Une image fixe du corps, sur fond transparent, pour la story (js/partage.js) : dessinée tout de suite, à recopier tout de suite, le canvas ne la garde pas. Seulement pour un corps « immobile ». */
    function photographier(l, h, { angle = .4, muscle = '', sol = false, recul = 1, zone = '' } = {}) { if (fini || gl.isContextLost()) return null; fixe = { l, h, sol }; if (zone) regarder(zone, angle); vers = null; tour = angle; cote = -1; if (!zone) { cible.pres = 0; viser(muscle); } cible.d *= recul; foyer.pres = cible.pres; foyer.c = cible.c.slice(); foyer.d = cible.d; vu = but.slice(); dessiner(3); fixe = null; return cv; }
    return { arreter, photographier, pivoter, sous, forme: !!forme, former, regarder, peindre(p) { Object.assign(peint, p); suite(); }, entourer, comparer, mesurer: () => regle ? forme.mesurer(regle, grandeur) : null, presenter() { entourer(''); tour = -5.6; elan = 0; vers = .3; if (immobile) tour = .3; touchee = montreT; suite(); },
      // pour le guide de Progrès (js/guide.js) : combien le doigt a fait tourner le corps, le tourner vers un muscle sans s'approcher, et où ce muscle se trouve à l'écran
      tire: () => tire, guider(g) { calme = !!g; if (g) { const veut = VUE[g] ?? .25; elan = 0; vers = veut + Math.round((tour - veut) / (2 * Math.PI)) * 2 * Math.PI; } suite(); },
      ou(g) { const r = cv.getBoundingClientRect(), { vp } = oeilDe(r.width / r.height), a = balance(), s = Math.sin(a), k = Math.cos(a), { c, r: rr } = cadre(g, 1), c0 = c[0] + rr[0] * .35, x = k * c0 + s * c[2], y = c[1], z = k * c[2] - s * c0, w = vp[3] * x + vp[7] * y + vp[11] * z + vp[15]; return [r.left + ((vp[0] * x + vp[4] * y + vp[8] * z + vp[12]) / w + 1) / 2 * r.width, r.top + (1 - (vp[1] * x + vp[5] * y + vp[9] * z + vp[13]) / w) / 2 * r.height]; },
      age: () => debut ? (performance.now() - debut) / 1000 : 0,
      allumer(f) { but = GROUPES.map((_, g) => f[g] || 0); suite(); },
      montrer(g, doigt = false) {   // le corps se tourne vers le muscle et l'œil s'en approche ; sans muscle, il recule. Touché du doigt, un bras reste celui qu'on a touché
        seul = GROUPES.indexOf(g); if (seul < 0) g = ''; else { if (!doigt) cote = -1; touchee = montreT + .12; if (montre < .05) choix = choix.map((_, k) => k === seul ? 1 : 0);
          const veut = (VUE[g] ?? .25) * (DEUX.includes(g) ? -cote : 1); vers = veut + Math.round((tour - veut) / (2 * Math.PI)) * 2 * Math.PI; } viser(g); suite(); } };
  }
  return { GROUPES, VUE, charger, monter };
})();
