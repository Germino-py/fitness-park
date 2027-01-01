# une tête de mannequin sans visage : on découpe le visage et on pose à la place une calotte régulière, qui suit la forme lisse de la tête de Talktofit
from pose import *
from tt import lire
import scipy.sparse as sp
from scipy.sparse.csgraph import connected_components as cc
TRI=np.vstack([F[:,[0,1,2]],F[:,[0,2,3]]]);TRI=TRI[(TRI[:,0]!=TRI[:,1])&(TRI[:,1]!=TRI[:,2])&(TRI[:,0]!=TRI[:,2])]
TETE=SK[:,[noms.index(n) for n in enfants('head') if n in noms]].sum(1)
def centre(P): return joint(P,'joint-head')+np.array([0,.42,-.05])
def rayon(o,D,P,t):   # distance jusqu'à la surface, la plus loin
    A0,e1,e2=P[t[:,0]],P[t[:,1]]-P[t[:,0]],P[t[:,2]]-P[t[:,0]];r=np.zeros(len(D));s=o-A0
    for k,d in enumerate(D):
        h=np.cross(d,e2);a=(e1*h).sum(1);i=1/np.where(abs(a)>1e-14,a,np.inf);u=(s*h).sum(1)*i;q=np.cross(s,e1);v=(q@d)*i;w=(e2*q).sum(1)*i
        ok=(u>=-1e-6)&(v>=-1e-6)&(u+v<=1+1e-6)&(w>0);r[k]=w[ok].max() if ok.any() else np.nan
    return r
RINGS=11
def decouper():
    P=poser(body('male',1,1));C=centre(P);d=P-C;az=np.arctan2(d[:,0],d[:,2]);el=np.arctan2(d[:,1],np.hypot(d[:,0],d[:,2]))
    dans=(TETE>.5)&(((az/np.radians(62))**2+((el+np.radians(14))/np.radians(46))**2)<1)
    t=TRI[~dans[TRI].any(1)]
    g=sp.coo_matrix((np.ones(3*len(t)),(t.ravel(),np.roll(t,1,1).ravel())),shape=(NV,NV));k,l=cc(g,directed=False);m=np.bincount(l[t[:,0]]).argmax();t=t[l[t[:,0]]==m]
    for _ in range(3):   # triangles accrochés par deux bords libres
        e=np.sort(np.vstack([t[:,[0,1]],t[:,[1,2]],t[:,[2,0]]]),1);c=e[:,0]*NV+e[:,1];u,n=np.unique(c,return_counts=True);seul=np.isin(c,u[n==1]).reshape(3,-1).sum(0);t=t[seul<2]
    e=np.vstack([t[:,[0,1]],t[:,[1,2]],t[:,[2,0]]]);S={tuple(x) for x in e};b={j:i for i,j in S if (j,i) not in S};B=[]
    while b:
        a=next(iter(b));l=[a];x=b.pop(a)
        while x!=a and x in b: l.append(x);x=b.pop(x)
        B.append(l)
    print('bords',[len(x) for x in B]);l=max(B,key=len);petits=[x for x in B if x is not l and len(x)>2]
    n=len(l);T=[];i0=lambda r,j:l[j%n] if r==0 else NV+(r-1)*n+j%n
    for r in range(RINGS-1):
        for j in range(n): T+=[[i0(r,j),i0(r,j+1),i0(r+1,j)],[i0(r,j+1),i0(r+1,j+1),i0(r+1,j)]]
    z=NV+(RINGS-1)*n
    for j in range(n): T.append([i0(RINGS-1,j),i0(RINGS-1,j+1),z])
    k=z+1
    for p in petits: T+=[[p[j],p[(j+1)%len(p)],k] for j in range(len(p))];k+=1
    return np.vstack([t,T]),l,petits
T_,BORD,PETITS=decouper();NB=len(BORD);NT=NV+(RINGS-1)*NB+1+len(PETITS)
def voisins(t,n):
    e=np.vstack([t[:,[0,1]],t[:,[1,2]],t[:,[2,0]]]);g=sp.coo_matrix((np.ones(2*len(e)),(np.r_[e[:,0],e[:,1]],np.r_[e[:,1],e[:,0]])),shape=(n,n)).tocsr();g.data[:]=1
    return sp.diags(1/np.maximum(np.asarray(g.sum(1)).ravel(),1))@g
G_=voisins(T_,NT)
MIR=np.arange(NT)
for _l in open(A+'mesh_metadata/hm08.mirror'):
    _q=_l.split()
    if len(_q)>=2 and _q[0].isdigit(): MIR[int(_q[0])]=int(_q[1])
_ou={v:j for j,v in enumerate(BORD)}
for _j,_v in enumerate(BORD):
    for _r in range(RINGS-1): MIR[NV+_r*NB+_j]=NV+_r*NB+_ou[MIR[_v]]
assert not PETITS
def pareil(Y): return (Y+Y[MIR]*[-1,1,1])/2
def base(P,m):
    """la tête complète d'un corps posé"""
    C=centre(P);p,_,_,_,i=lire(m);o=np.array([0,.925,-.008]);d=P[BORD]-C;r=np.linalg.norm(d,axis=1);d/=r[:,None];but=np.array([0,-.10,1.]);but/=np.linalg.norm(but)
    rt=rayon(o,d,p,i);q=r/rt;X=[];ch=p[:,1].max()
    for k in range(1,RINGS):
        f=k/RINGS;D=d*(1-f)+but*f;D/=np.linalg.norm(D,axis=1,keepdims=True);X.append((D,f))
    Ds=np.vstack([x[0] for x in X]+[but[None]]);R=rayon(o,Ds,p,i)
    w=np.exp(((Ds@d.T)-1)/.05);w/=w.sum(1,keepdims=True);Q=w@q
    Y=np.vstack([P,C+Ds*(R*Q)[:,None]]+[P[l].mean(0)[None] for l in PETITS])
    M=np.zeros(NT);M[NV:NV+(RINGS-1)*NB+1]=1;M[BORD]=1
    for _ in range(4): M=np.maximum(M,G_@M)
    C0=0
    M=M*np.r_[TETE,np.ones(NT-NV)]
    for _ in range(30): Y=Y+M[:,None]*.6*(G_@Y-Y)
    return pareil(Y)
from scipy.spatial import cKDTree
_g={}
def delta(D,P,cle):
    """le même changement, porté par la calotte : la moyenne de ce que fait le visage autour"""
    if cle not in _g:
        C=centre(P);tt=np.flatnonzero((TETE>.5)&(np.arange(NV)<13380));y=base(P,cle)[NV:NV+(RINGS-1)*NB+1];k=cKDTree(P[tt]);l=k.query(y,60);g=np.exp(-l[0]**2/(2*.16**2));g/=g.sum(1,keepdims=True);_g[cle]=(tt[l[1]],g)
    i,g=_g[cle];c=(D[i]*g[...,None]).sum(1);bord=D[BORD];a=np.vstack([np.repeat(np.maximum(0,1-np.arange(1,RINGS)/4),NB)[:,None],[[0]]]);b=np.vstack([np.tile(bord,(RINGS-1,1)),[[0,0,0]]])
    return pareil(np.vstack([D,c*(1-a)+b*a]))
