// Fabrique les fonds 3D du chat (relief et vrai), en PNG, dans le dossier courant.
// THREE=<dossier du paquet npm three> node outils/fonds/rendu.js, puis python3 outils/fonds/tuiles.py <dossier lucide-static> <dossier @phosphor-icons/core>
const{chromium}=require('playwright-core'),fs=require('fs'),T=process.env.THREE + '/';
const page=`<script type="importmap">{"imports":{"three":"http://t.test/build/three.module.js"}}</script><script type="module">
import * as THREE from 'three';import{RoomEnvironment}from'http://t.test/examples/jsm/environments/RoomEnvironment.js';
const R=new THREE.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});R.shadowMap.enabled=true;R.shadowMap.type=THREE.PCFSoftShadowMap;R.toneMapping=THREE.NeutralToneMapping;
const env=new THREE.PMREMGenerator(R).fromScene(new RoomEnvironment(),.04).texture;
function tete(l,r){const s=new THREE.Shape(),c=.2*r,p=[];for(let i=0;i<6;i++){const a=i*Math.PI/3;p.push([Math.cos(a)*r,Math.sin(a)*r])}
 p.forEach((q,i)=>{const n=p[(i+1)%6],o=p[(i+5)%6],m=(a,b,k)=>[a[0]+(b[0]-a[0])*k,a[1]+(b[1]-a[1])*k],A=m(q,o,.2),B=m(q,n,.2);i?s.lineTo(...A):s.moveTo(...A);s.quadraticCurveTo(...q,...B)});s.closePath();
 const g=new THREE.ExtrudeGeometry(s,{depth:l,bevelEnabled:true,bevelThickness:.09,bevelSize:.09,bevelSegments:6,curveSegments:8});g.translate(0,0,-l/2);g.rotateY(Math.PI/2);return g}
function haltere(mt,mb,z=1){const g=new THREE.Group();for(const s of[-1,1]){const a=new THREE.Mesh(tete(.62,.62),mt);a.position.x=s*1.05;g.add(a);const b=new THREE.Mesh(new THREE.CylinderGeometry(.33,.33,.12,40),mb);b.rotation.z=Math.PI/2;b.position.x=s*1.45;g.add(b)}
 const pts=[];for(let i=0;i<=20;i++){const t=i/20*2-1;pts.push(new THREE.Vector2(.17+.045*Math.cos(t*Math.PI/2),t*.8))}const h=new THREE.Mesh(new THREE.LatheGeometry(pts,32),mb);h.rotation.z=Math.PI/2;g.add(h);g.scale.z=z;g.traverse(o=>{o.castShadow=o.receiveShadow=true});return g}
window.tuile=o=>{const S=new THREE.Scene(),L=o.cote;S.background=new THREE.Color(o.sol);S.environment=env;S.environmentIntensity=o.env;
 const sol=new THREE.MeshStandardMaterial({color:o.sol,roughness:o.rs??.9,metalness:0});const P=new THREE.Mesh(new THREE.PlaneGeometry(L*4,L*4),sol);P.receiveShadow=true;S.add(P);
 for(const h of o.liste)for(const dx of[-1,0,1])for(const dy of[-1,0,1]){const mt=o.relief?sol:new THREE.MeshStandardMaterial({color:h.c,roughness:.42,metalness:.12}),mb=o.relief?sol:new THREE.MeshStandardMaterial({color:h.b||'#d9d9dc',roughness:.24,metalness:1});const g=haltere(mt,mb,o.relief?.55:1);const e=h.e||1;g.scale.multiplyScalar(e);g.rotation.set(0,0,h.r);const w=new THREE.Group();w.add(g);w.position.set((h.x+dx)*L,(h.y+dy)*L,o.relief?o.enfonce:.62*e);S.add(w)}
 const d=new THREE.DirectionalLight('#fff',o.lum);d.position.set(-7,9,o.haut||9);d.castShadow=true;d.shadow.mapSize.set(4096,4096);d.shadow.radius=o.flou||7;d.shadow.bias=-.0006;d.shadow.normalBias=.03;const q=d.shadow.camera;q.left=q.bottom=-L*1.5;q.right=q.top=L*1.5;S.add(d);S.add(new THREE.AmbientLight('#fff',o.amb||0));
 const C=new THREE.OrthographicCamera(-L/2,L/2,L/2,-L/2,.1,60);C.position.set(0,0,30);R.setPixelRatio(1);R.toneMappingExposure=o.expo||1;R.setSize(o.px,o.px);R.render(S,C);return R.domElement.toDataURL('image/png')};window.pret=1</script>`;
(async()=>{const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']}),p=await b.newPage();p.on('pageerror',e=>console.log('ERR',e.message));
await p.route('**/*',r=>{const u=new URL(r.request().url());if(u.pathname==='/')return r.fulfill({contentType:'text/html',body:page});const f=T+u.pathname;fs.existsSync(f)?r.fulfill({contentType:'text/javascript',body:fs.readFileSync(f)}):r.abort()});
await p.goto('http://t.test/');await p.waitForFunction('window.pret',null,{timeout:15000});
const quin=(a,b)=>[{x:-.25,y:.25,r:a},{x:.25,y:-.25,r:b}],pi=Math.PI;
const G={muscle:{s:'#1c1511',cl:'#f6e3cf',c:'#fb6900'},gras:{s:'#1d1210',cl:'#f8dcd4',c:'#d92a22'},force:{s:'#11161c',cl:'#dbe3ec',c:'#2a66a8'}};
const only=(process.argv[2]||'muscle,gras,force').split(',');
for(const g of only)for(const t of['sombre','clair']){const s=t==='sombre';
 const rel={cote:8.4,px:720,relief:1,enfonce:.06,sol:s?G[g].s:G[g].cl,env:s?.55:.5,lum:s?4.6:2.1,amb:s?.2:.55,haut:7,flou:9,liste:quin(pi/4,-pi/4)};
 const vrai={cote:15,px:1080,sol:s?G[g].s:G[g].cl,env:.6,lum:s?1.9:1.5,amb:s?.1:.4,flou:10,haut:14,liste:[{x:-.3,y:.31,r:.6,c:G[g].c},{x:.16,y:.36,r:-.75,c:s?'#5b5654':'#3a322d'},{x:.36,y:.03,r:1.25,c:G[g].c},{x:-.08,y:.02,r:-.25,c:s?'#5b5654':'#3a322d'},{x:-.38,y:-.12,r:-1.1,c:s?'#5b5654':'#3a322d'},{x:-.2,y:-.36,r:.35,c:G[g].c},{x:.2,y:-.3,r:.95,c:s?'#5b5654':'#3a322d'}].map(h=>({...h,e:.98}))};
 for(const[n,o]of[['relief',rel],['vrai',vrai]]){const u=await p.evaluate(o=>tuile(o),o);fs.writeFileSync(`${n}-${g}-${t}.png`,Buffer.from(u.split(',')[1],'base64'))}}
await b.close()})().catch(e=>{console.error(e.message);process.exit(1)})
