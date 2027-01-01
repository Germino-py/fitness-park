# lit le corps de MakeHuman / MPFB2 (CC0) et ses réglages (cibles). Il se prend dans https://github.com/naver/anny (commit 8f35dc2), dossier src/anny/data/mpfb2
import gzip,numpy as np,json,os
A=os.path.join(os.environ.get('MPFB2') or exit('Donne le dossier des données : MPFB2=…/anny/src/anny/data/mpfb2 python3 outils/corps/forme/fabrique.py'),'')
L=open(A+'3dobjs/base.obj').read().split('\n')
V=np.array([list(map(float,l.split()[1:4])) for l in L if l.startswith('v ')]);NV=len(V)
F=[];g=''
for l in L:
    if l.startswith('g '): g=l[2:].strip()
    elif l.startswith('f ') and g=='body':
        q=[int(x.split('/')[0])-1 for x in l.split()[1:]]; F.append(q if len(q)==4 else q+[q[-1]])
F=np.array(F)
_c={}
def T(p):
    if p in _c: return _c[p]
    D=np.zeros((NV,3))
    for l in gzip.open(A+'targets/'+p+'.target.gz','rt'):
        q=l.split()
        if len(q)>=4 and q[0][0]!='#': D[int(q[0])]=[float(x) for x in q[1:4]]
    _c[p]=D; return D
def tri(a,lo,hi): # a 0..1 -> weights min avg max
    return {lo:max(0,1-2*a),'average':1-abs(2*a-1),hi:max(0,2*a-1)}
M=['minmuscle','averagemuscle','maxmuscle'];W=['minweight','averageweight','maxweight']
def macro(s,m,w,age='young'): return T(f'macrodetails/universal-{s}-{age}-{m}-{w}')
def race(s): return sum(T(f'macrodetails/{r}-{s}-young') for r in('african','asian','caucasian'))/3
def joint(P,n,G=json.load(open(A+'mesh_metadata/basemesh_vertex_groups.json'))):
    a=[i for r in G[n] for i in range(r[0],r[1]+1)]; return P[a].mean(0)
def body(s,im,iw): return V+race(s)+macro(s,M[im],W[iw])
