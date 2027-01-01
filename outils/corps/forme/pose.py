# bras le long du corps : rotation douce des bras avec les poids du squelette « default »
from mh import *
W0=json.load(open(A+'rigs/standard/weights.default.json'))['weights'];R0=json.load(open(A+'rigs/standard/rig.default.json'));R0=R0.get('bones',R0)
noms=list(W0);SK=np.zeros((NV,len(noms)))
for j,n in enumerate(noms):
    for i,w in W0[n]: SK[i,j]=w
SK/=np.maximum(SK.sum(1,keepdims=True),1e-9)
def rot(axe,a):
    axe=np.array(axe,float);axe/=np.linalg.norm(axe);K=np.array([[0,-axe[2],axe[1]],[axe[2],0,-axe[0]],[-axe[1],axe[0],0]]);return np.eye(3)+np.sin(a)*K+(1-np.cos(a))*K@K
def enfants(n):
    r=[n];k=0
    while k<len(r): r+= [b for b in R0 if R0[b].get('parent')==r[k]];k+=1
    return r
if __name__=='__main__':
    print(list(R0.items())[:2]); print({b:R0[b].get('parent') for b in R0 if b.endswith('.L') and ('arm' in b or 'shoulder' in b or 'clav' in b or 'wrist' in b or 'leg' in b)})
    P=body('male',1,1)
    for n in('l-clavicle','l-scapula','l-shoulder','l-elbow','l-hand','l-hand-2','l-hand-3','l-upper-leg','l-knee','l-ankle','l-finger-3-4'): 
        try: print(n,joint(P,'joint-'+n).round(2))
        except KeyError as e: print('absent',n)
def poser(P,ecart=23,avant=27):
    """bras rapprochés du corps ; linéaire en P"""
    Q=P.copy();
    for c,s in(('L',1),('R',-1)):
        l=c.lower()
        bras=[noms.index(n) for n in enfants('upperarm01.'+c) if n in noms]; av=[noms.index(n) for n in enfants('lowerarm01.'+c) if n in noms]; ep=noms.index('shoulder01.'+c)
        wa=SK[:,bras].sum(1)+.45*SK[:,ep]; wv=SK[:,av].sum(1)
        ja=joint(P,f'joint-{l}-shoulder'); jc=joint(P,f'joint-{l}-elbow')
        r1=rot([0,0,1],-s*np.radians(ecart)); r2=rot([1,0,0],np.radians(avant))
        D=(P-jc)@r2.T+jc-P; Q1=P+wv[:,None]*D
        Q+= (Q1-P) ; B=(Q1-ja)@r1.T+ja-Q1; Q+=wa[:,None]*B
    return Q
