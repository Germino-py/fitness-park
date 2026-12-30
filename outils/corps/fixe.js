// l'image fixe de chaque corps, pour un téléphone sans 3D : même cadre que la vue 3D, fond transparent
const{chromium}=require('/tmp/shot/node_modules/playwright-core'),fs=require('fs');
(async()=>{const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium',args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']}),p=await b.newPage({viewport:{width:440,height:420},deviceScaleFactor:2});
 p.on('pageerror',e=>console.log(e.message));
 await p.goto(process.env.BASE+'/donnees/');await p.setContent('<style>body{margin:0;background:transparent}canvas{width:440px;height:398px;display:block}</style><base href="'+process.env.BASE+'/"><canvas></canvas>');
 await p.addScriptTag({url:process.env.BASE+'/js/corps.js'});
 for(const m of['h','f']){const d=await p.evaluate(async m=>{const v=document.querySelector('canvas'),c=v.cloneNode();v.replaceWith(c);const g=c.getContext('webgl',{alpha:true,antialias:true,premultipliedAlpha:true,preserveDrawingBuffer:true});const x=await Corps.monter(c,{modele:m,immobile:true});await new Promise(r=>setTimeout(r,2500));const u=c.toDataURL('image/webp',.86);x.arreter();return u},m);fs.writeFileSync('/home/claude/fitness-park/img/corps/corps-'+m+'.webp',Buffer.from(d.split(',')[1],'base64'));console.log(m,d.length)}
 await b.close()})().catch(e=>{console.error(e.message.slice(0,600));process.exit(1)});
