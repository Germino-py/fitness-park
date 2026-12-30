"""Donne aux fonds 3D leur couleur exacte et les passe en WebP, puis dessine trait.svg et plein.svg. À lancer après rendu.js, dans le même dossier."""
import numpy as np,glob,re,sys
from PIL import Image
T={'muscle':('#1a1410','#f8e6d3'),'gras':('#1d1210','#fae0d9'),'force':('#11171e','#dfe7ef')}
h=lambda s:np.array([int(s[i:i+2],16) for i in(1,3,5)],float)
for f in glob.glob('*-*-*.png'):
    n,g,t=f[:-4].split('-');a=np.asarray(Image.open(f).convert('RGB')).astype(float)
    v,c=np.unique(a.reshape(-1,3),axis=0,return_counts=True);sol=v[c.argmax()];but=h(T[g][t=='clair'])
    a=a*(but/np.maximum(sol,1))if n=='relief' else a+(but-sol)*np.clip(1-np.abs(a-sol).max(2,keepdims=True)/70,0,1)
    if n=='relief':d=a-but;a=but+np.where(d>0,d*(9 if t=='sombre' else 1.55),d*(2.2 if t=='sombre' else 1.55))
    if n=='vrai':a=but+(a-but)*(.72 if t=='sombre' else .8)
    im=Image.fromarray(np.clip(a,0,255).astype('uint8'));im.save(f'{n}-{g}-{t}.webp',quality=86);print(f,sol)
# au trait (Lucide, ISC) et plein (Phosphor, MIT)
L=''.join(re.findall(r'<path[^>]*/>',open(sys.argv[1]+'/icons/dumbbell.svg').read()))
P=re.search(r'<path[^>]*/>',open(sys.argv[2]+'/assets/fill/barbell-fill.svg').read())[0]
def pose(d,x,y,q,r,b,W,H):
    s=q/b;return ''.join(f'<g transform="translate({x+i:.1f} {y+j:.1f}) rotate({r}) scale({s:.4f}) translate({-b/2} {-b/2})">{d}</g>' for i in(-W,0,W) for j in(-H,0,H) if -q<x+i<W+q and -q<y+j<H+q)
W=H=72
open('trait.svg','w').write(f'<svg xmlns="http://www.w3.org/2000/svg" width="{W}" height="{H}" fill="none" stroke="#000" stroke-width="1.25" stroke-linecap="round" stroke-linejoin="round">'+pose(L,18,18,25,0,24,W,H)+pose(L,54,54,25,90,24,W,H)+'</svg>')
W,H=200,230
l=[(34,36,54,-28),(108,22,30,34),(160,66,58,22),(70,96,34,72),(24,150,46,38),(112,128,56,-52),(176,146,32,8),(64,200,58,-14),(140,196,36,64),(186,206,24,-30),(18,92,22,-60),(108,76,20,-10)]
c=''.join(pose(P,x,y,q,r,256,W,H) for x,y,q,r in l)
open('plein.svg','w').write(f'<svg xmlns="http://www.w3.org/2000/svg" width="{W}" height="{H}" fill="#000">{c}</svg>')
