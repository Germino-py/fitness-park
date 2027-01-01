# fabrique forme-h.bin et forme-f.bin : le corps moyen, ses 8 autres silhouettes, et un réglage par tour mesuré
# MPFB2=…/anny/src/anny/data/mpfb2 python3 outils/corps/forme/fabrique.py   (numpy et scipy, moins d'une minute). Quand un fichier change, augmente son ?v= dans js/forme.js
import gzip,struct,json
from tete import *
from tt import CORPS
TOURS=['epaules','poitrine','taille','hanches','bras','avantbras','cuisse','mollet','cou']
def loc(s):
    d=lambda a:(T(a+'-incr')-T(a+'-decr'))/2
    av=sum((T(f'arms/{c}-lowerarm-{k}-incr')-T(f'arms/{c}-lowerarm-{k}-decr'))/2 for c in'lr' for k in('scale-depth','scale-horiz'))
    return dict(epaules=d('torso/measure-shoulder-dist'),poitrine=d('torso/measure-bust-circ')+(.6*d('torso/measure-underbust-circ')),taille=d('torso/measure-waist-circ'),hanches=d('torso/measure-hips-circ'),bras=d('arms/measure-upperarm-circ'),avantbras=av,cuisse=d('legs/measure-thigh-circ'),mollet=d('legs/measure-calf-circ'),cou=d('neck/measure-neck-circ'))
def sym():
    import io
    r=np.arange(NV)
    for l in open(A+'mesh_metadata/hm08.mirror'):
        q=l.split()
        if len(q)>=2 and q[0].isdigit(): r[int(q[0])]=int(q[1])
    return r
def polyligne(o,n,P,t,garde):
    """l'endroit où passe le mètre : le plan (o, n) coupe ces arêtes ; on garde celles qui sont sur l'enveloppe, et un peu plus"""
    h=(P-o)@n;e=np.unique(np.sort(np.vstack([t[:,[0,1]],t[:,[1,2]],t[:,[2,0]]]),1),axis=0);e=e[(h[e[:,0]]*h[e[:,1]]<0)&garde[e].all(1)];f=h[e[:,0]]/(h[e[:,0]]-h[e[:,1]]);return e,f
def tour(P,e,f,n):
    from scipy.spatial import ConvexHull
    q=P[e[:,0]]*(1-f[:,None])+P[e[:,1]]*f[:,None];a=np.cross(n,[0,0,1.]) if abs(n[2])<.9 else np.cross(n,[0,1.,0]);a/=np.linalg.norm(a);b=np.cross(n,a);u=np.stack([q@a,q@b],1);return ConvexHull(u).area
def suivre(x,a,b): return np.interp(x,a,b)
def relief(p,N,t,w):
    """ce qui dépasse ou se creuse autour de chaque point, sans la forme d'ensemble : les lignes des muscles"""
    f=np.cross(p[t[:,1]]-p[t[:,0]],p[t[:,2]]-p[t[:,0]]);S=np.zeros(len(p));[np.add.at(S,t[:,i],np.linalg.norm(f,axis=1)) for i in range(3)];n=normales(p,t)
    def flou(v,sig):
        ar=cKDTree(p);o=np.zeros_like(v)
        for k,l in enumerate(ar.query_ball_point(p,2.6*sig)):
            l=np.array(l);l=l[(n[l]@n[k]>-.1)&(abs(w[l,7]-w[k,7])<.6)];g=S[l]*np.exp(-((p[l]-p[k])**2).sum(1)/(2*sig*sig));o[k]=(v[l]*(g[:,None] if v.ndim>1 else g)).sum(0)/g.sum()
        return o
    d=((p-flou(p,.0125))*n).sum(1);return flou(d-flou(d,.03),.0022)
NT0=NT
def muscles(B,s,m,fin=None,fb=None):
    """les muscles du corps de Talktofit, reportés partie par partie : même hauteur, même côté de la partie du corps"""
    p,N,c,w,ti=lire(m);p=p.copy()
    if fin is None: W=np.hstack([w,c[:,None]])
    else: W=relief(p,N,ti,w)[:,None]
    ok=~((p[:,1]>.80)&(p[:,1]<.96)&(p[:,2]<-.066)&(abs(p[:,0])<.03)) if m=='f' else np.ones(len(p),bool)
    b=B-[0,Y0,0];b=b/H_;n=normales(B,T_ if fin is None else fin);NT=len(B);U=np.isin(np.arange(NT),T_ if fin is None else fin);SG_=1. if fin is None else .34
    J={k:(joint(B[:NV],'joint-l-'+k)-[0,Y0,0])/H_ for k in('shoulder','elbow','hand','knee','ankle','upper-leg')}
    brasT=w[:,7];brasM=np.r_[SK[:,[noms.index(x) for q in'LR' for x in enfants('upperarm01.'+q) if x in noms]].sum(1),np.zeros(NT0-NV)]
    if fb is not None: brasM=np.r_[brasM,(brasM[fb[:,0]]+brasM[fb[:,1]])/2] if len(brasM)+len(fb)==NT else brasM
    res=np.zeros((NT,W.shape[1]))
    def proche(a,na,t,nt,wt,k=8,sig=.05):
        d,i=cKDTree(t).query(a,k=24);al=np.clip((na[:,None]*nt[i]).sum(2),-1,1);g=np.exp(-d**2/(2*sig**2))*np.clip(al+.2,.02,1);g+=1e-9/(d+1e-3);g/=g.sum(1,keepdims=True);return (wt[i]*g[...,None]).sum(1)
    def unite(v): return v/np.maximum(np.linalg.norm(v,axis=1,keepdims=True),1e-6)
    # bras : le long de l'axe, puis autour
    yT={'h':(.80,.645,.487,.42),'f':(.795,.645,.50,.445)}[m]
    for sg in(1,-1):
        q=ok&(brasT>.25)&(p[:,0]*sg>0);a=p[q]*[sg,1,1];ys=np.linspace(.42,.83,30);cen=np.array([a[abs(a[:,1]-y)<.018][:,[0,2]].mean(0) if (abs(a[:,1]-y)<.018).sum()>3 else [np.nan]*2 for y in ys]);v=~np.isnan(cen[:,0])
        o=np.stack([np.interp(a[:,1],ys[v],cen[v,0]),np.interp(a[:,1],ys[v],cen[v,1])],1);o=np.where((a[:,1]>.72)[:,None],[.5*(.118 if m=='h' else .104)+.5*o[:,0:1].mean()*0+.5*(.118 if m=='h' else .104),-.045 if m=='h' else -.047],o)
        s_=suivre(a[:,1],yT[::-1],[2.4,2,1,0]);s_=np.where(a[:,1]>yT[0],-(a[:,1]-yT[0])/.155,s_);u=unite(np.stack([a[:,0]-o[:,0],a[:,2]-o[:,1]],1));ft=np.hstack([s_[:,None]*1.3,u*.55])
        k=(brasM>.02)&(b[:,0]*sg>0)&U;x=b[k]*[sg,1,1]
        e1=J['elbow']-J['shoulder'];e2=J['hand']-J['elbow'];l1,l2=np.linalg.norm(e1),np.linalg.norm(e2);d1,d2=e1/l1,e2/l2;t1=(x-J['shoulder'])@d1/l1;t2=(x-J['elbow'])@d2/l2;bas=np.clip((t2+.15)/.3,0,1)*(t1>.6)
        def loc_(x,o_,d):
            v=x-o_;v=v-(v@d)[:,None]*d;X=np.array([1,0,0])-d[0]*d;X/=np.linalg.norm(X);Z=np.cross(X,d)*1.;Z=Z if Z[2]>0 else -Z;return unite(np.stack([v@X,v@Z],1))
        u=unite(loc_(x,J['shoulder'],d1)*(1-bas)[:,None]+loc_(x,J['elbow'],d2)*bas[:,None]);sm=np.where(bas>.5,1+np.maximum(t2,0),np.minimum(t1,1));r=proche(np.hstack([sm[:,None]*1.3,u*.55]),n[k]*[sg,1,1]*0+[0,0,1],ft,np.tile([0,0,1.],(len(ft),1)),W[q],sig=.06*SG_)
        res[k]+=r*brasM[k][:,None]
    # jambes et buste
    LT=[0,.055,.275,.455,.60,.745,.80,.845,.875,1];cro=.468;LM=[0,J['ankle'][1]+.01,J['knee'][1],cro,(2.0-Y0)/H_,(4.4-Y0)/H_,J['shoulder'][1]+.003,.845,.875,1] if s=='male' else [0,J['ankle'][1]+.01,J['knee'][1],cro-.005,.595,.735,J['shoulder'][1]+.003,.845,.875,1]
    yM=suivre(b[:,1],LM,LT);H01=lambda v,a,c_:np.clip((v-a)/(c_-a),0,1)
    def axes(P,y,x):   # centre et demi-largeurs de chaque tranche
        ys=np.linspace(0,1,70);R=[]
        for yy in ys:
            q=abs(y-yy)<.012;R.append([P[q,x].min(0).min() if q.any() else np.nan]*1+[P[q,x].max() if q.any() else np.nan,P[q,2].min() if q.any() else np.nan,P[q,2].max() if q.any() else np.nan])
        R=np.array(R,float);return lambda v:np.stack([np.interp(v,ys[~np.isnan(R[:,0])],R[~np.isnan(R[:,0]),j]) for j in range(4)],1)
    dedT=ok&(brasT<.45);dedM=(brasM<.999)&U
    for jambe in(1,0):
        a=p.copy();a[:,0]=abs(a[:,0]);e=b.copy();e[:,0]=abs(e[:,0]);qt=dedT&((p[:,1]<.50) if jambe else (p[:,1]>.40));qm=dedM&((yM<.48) if jambe else (yM>.43))
        at=axes(a[qt],p[qt,1],0)(p[qt,1]);am=axes(e[qm&(brasM<.3)],yM[qm&(brasM<.3)],0)(yM[qm])
        if not jambe: at[:,0]=0;am[:,0]=0
        def f(v,ax_,y,j):
            X=(v[:,0]-(ax_[:,0]+ax_[:,1])/2)/np.maximum((ax_[:,1]-ax_[:,0])/2,.01) if j else v[:,0]/np.maximum(ax_[:,1],.02);Z=(v[:,2]-(ax_[:,2]+ax_[:,3])/2)/np.maximum((ax_[:,3]-ax_[:,2])/2,.01);return np.stack([y*5,np.clip(X,-1.2,1.2)*.5,np.clip(Z,-1.2,1.2)*.5],1)
        Nt=N.copy();Nt[:,0]*=np.sign(p[:,0]+1e-9);Nm=n.copy();Nm[:,0]*=np.sign(b[:,0]+1e-9)
        r=proche(f(e[qm],am,yM[qm],jambe),Nm[qm],f(a[qt],at,p[qt,1],jambe),Nt[qt],W[qt],sig=.05*SG_);part=H01(yM[qm],.48,.43) if jambe else 1-H01(yM[qm],.48,.43);res[qm]+=r*(part*(1-brasM[qm]))[:,None]
    if fin is not None: return res,yM
    G=G_
    for _ in range(3): res=res*.4+.6*(G@res)
    res[:,7]=brasM
    return res,yM
def normales(P,t):
    f=np.cross(P[t[:,1]]-P[t[:,0]],P[t[:,2]]-P[t[:,0]]);n=np.zeros_like(P)
    for i in range(3): np.add.at(n,t[:,i],f)
    return n/np.maximum(np.linalg.norm(n,axis=1,keepdims=True),1e-12)
def queue(B,y0,h):
    """la queue de cheval de la femme, comme sur l'autre corps"""
    Az,Bz=14,12;u=np.linspace(0,1,Az);hd=B[(np.r_[TETE,np.zeros(NT-NV)]>.5)];haut=hd[:,1].max();ar=hd[abs(hd[:,1]-(haut-.065*h))<.02*h][:,2].min()/h
    axe=np.stack([0*u,(haut-y0)/h-.055-.02*u-.125*u**1.5,ar+.004-.050*np.sin(np.pi*np.minimum(1,u*.9))**.8],1);ray=.0185*np.sin(np.pi*(.10+.88*u)**.8)**.7
    dz=np.gradient(axe,axis=0);dz/=np.linalg.norm(dz,axis=1,keepdims=True);cx=np.tile([1.,0,0],(Az,1));cy=np.cross(dz,cx);th=np.linspace(0,2*np.pi,Bz,endpoint=False);hn=np.stack([np.cos(a)*cx+np.sin(a)*cy for a in th],1);q=np.vstack([(axe[:,None]+hn*ray[:,None,None]).reshape(-1,3),axe[:1],axe[-1:]])
    t=[[i*Bz+j,i*Bz+(j+1)%Bz,(i+1)*Bz+j] for i in range(Az-1) for j in range(Bz)]+[[i*Bz+(j+1)%Bz,(i+1)*Bz+(j+1)%Bz,(i+1)*Bz+j] for i in range(Az-1) for j in range(Bz)]+[[Az*Bz,(j+1)%Bz,j] for j in range(Bz)]+[[Az*Bz+1,(Az-1)*Bz+j,(Az-1)*Bz+(j+1)%Bz] for j in range(Bz)]
    return q,np.array(t)
if __name__=='__main__':
  for s,m in(('male','h'),('female','f')):
    P0=poser(body(s,1,1));B=base(P0,m);u=np.unique(T_);Y0=B[u,1].min();H_=B[u,1].max()-Y0
    import builtins;globals().update(Y0=Y0,H_=H_)
    sole=u[B[u,1]<Y0+.25]
    L=loc(s);cibles=[body(s,a,b) for a in range(3) for b in range(3) if (a,b)!=(1,1)];D=[delta(poser(c)-P0,P0,m) for c in cibles]+[delta(poser(body(s,1,1)+L[k])-P0,P0,m) for k in TOURS]
    # sous la tenue le tissu lisse ; et le cou des corps lourds, très plissé dans le modèle
    yn=(B[:,1]-Y0)/H_;brasM=np.r_[SK[:,[noms.index(x) for q in'LR' for x in enfants('upperarm01.'+q) if x in noms]].sum(1),np.zeros(NT-NV)]
    c01=lambda v,a,b:np.clip((v-a)/(b-a),0,1)
    tissu=c01(yn,.40,.43)*c01(yn,.56,.53)*(brasM<.2)*c01(abs(B[:,0])/H_,.075,.045);cou=c01(yn,.80,.83)*c01(yn,.90,.87)*(1-brasM)
    sein=c01(yn,.68,.70)*c01(yn,.78,.76)*(brasM<.2)*c01(B[:,2]/H_,.02,.04) if m=='f' else 0*yn
    def adoucir(X,a,b,c):
        X=lisser(X,tissu*.8,a);X=lisser(X,cou*.7,b);return lisser(X,sein*.7,c)
    def lisser(X,k,fois):
        for _ in range(fois): X=X+k[:,None]*(G_@X-X)
        return X
    B=adoucir(B,10,2,5);D=[adoucir(d,10,8,5) for d in D]
    D=[d-[0,d[sole,1].mean(),0] for d in D]
    W,yM=muscles(B,s,m)
    zoff=-.035;Bn=(B-[0,Y0,0])/H_+[0,0,zoff];D=[d/H_ for d in D]
    # repos : ce que lit la couleur de la tenue et des cheveux (mêmes repères que l'autre corps)
    R=Bn.copy();R[:,1]=yM;hz=R[:,1]>.86;zz=Bn[hz&np.isin(np.arange(NT),T_)];k=np.isin(np.arange(NT),T_)&(Bn[:,1]>.90)&(Bn[:,1]<.94);za,zb=Bn[k,2].min(),Bn[k,2].max();R[:,2]=np.where(yM>.85,(Bn[:,2]-za)/(zb-za)*(.049+.07)-.07,Bn[:,2])
    u=np.unique(T_);X=Bn;t=T_
    # les tours
    brT=np.r_[SK[:,[noms.index(n) for c in'LR' for n in enfants('clavicle.'+c) if n in noms]].sum(1),np.zeros(NT-NV)]
    f=lambda y:(y+8.25)/17.3
    Jj={k:(joint(B,'joint-l-'+k)-[0,Y0,0])/H_+[0,0,zoff] for k in('shoulder','elbow','hand')};A1=Jj['elbow']-Jj['shoulder'];A2=Jj['hand']-Jj['elbow'];un=lambda v:v/np.linalg.norm(v)
    hY=dict(h=dict(taille=.595,hanches=.525,poitrine=.733,epaules=.775,cuisse=.448,mollet=.215),f=dict(taille=.60,hanches=.515,poitrine=.728,epaules=.778,cuisse=.435,mollet=.212))[m]
    g={'epaules':X[:,1]>.6,'poitrine':brT<.5,'taille':brasM<.3,'hanches':brasM<.3,'cou':brasM<.1,'bras':(brasM>.3)&(X[:,0]>0),'avantbras':(brasM>.3)&(X[:,0]>0),'cuisse':(X[:,0]>.004)&(brasM<.1),'mollet':X[:,0]>0}
    vu=np.zeros(NT,bool);vu[u]=1;an={}
    for k in TOURS:
        n,o=np.array([0,1.,0]),np.array([0,hY.get(k,0),0])
        if k=='bras': n,o=un(A1),Jj['shoulder']+A1*.56
        if k=='avantbras': n,o=un(A2),Jj['elbow']+A2*.24
        if k=='cou': n,o=un(np.array([0,1,.42])),np.array([0,.866 if m=='h' else .856,-.02])
        e,ff=polyligne(o,n,X,t,g[k]&vu);an[k]=(e,ff,n);print(s,k,len(e),round(tour(X,e,ff,n)*(178 if m=='h' else 165),1))
    if m=='f':
        q,tq=queue(B,Y0,H_);q=q+[0,0,zoff];ref=np.argmin(((X[u]-(q[:1]))**2).sum(1));ref=u[ref];z=len(X);X=np.vstack([X,q]);t=np.vstack([t,tq+z]);D=[np.vstack([d,np.tile(d[ref]*[0,1,1],(len(q),1))]) for d in D];R=np.vstack([R,np.stack([q[:,0],np.full(len(q),.97),q[:,2]],1)]);W=np.vstack([W,np.tile([0]*7+[.3]+[0]*10+[.5],(len(q),1))])
    # ordre : le milieu, un côté, l'autre côté dans le même ordre
    u=np.unique(t);X2=X[u];mi=np.r_[MIR,np.arange(NT,len(X))]
    if m=='f':
        zq=NT;mi[zq:zq+168]=[zq+a*12+(6-b_)%12 for a in range(14) for b_ in range(12)]
    pos=np.full(len(X),-1);pos[u]=np.arange(len(u));i=pos[mi[u]];d=np.linalg.norm(X2*[-1,1,1]-X2[i],axis=1);mil=u[(i==np.arange(len(u)))];cote=u[(i!=np.arange(len(u)))&((X2[:,0]>X2[i,0])|((X2[:,0]==X2[i,0])&(np.arange(len(u))<i)))];autre=u[i[np.searchsorted(u,cote)]]
    assert len(np.unique(autre))==len(cote) and len(mil)+2*len(cote)==len(u),(len(mil),len(cote),len(np.unique(autre)),len(u),d.max())
    tri_=lambda l:l[np.lexsort((np.arctan2(X[l,0],X[l,2]+.02),np.round(X[l,1]*130)))];o=np.argsort(np.round(X[cote,1]*130)*10+np.arctan2(X[cote,0],X[cote,2]+.02));cote,autre=cote[o],autre[o];mil=tri_(mil)
    ordre=np.r_[mil,cote,autre];inv=np.full(len(X),-1);inv[ordre]=np.arange(len(ordre));nc,nk=len(mil),len(cote);SG=np.array([-1,1,1.])
    demi=lambda Y,sg=SG:np.vstack([Y[mil]*(np.array([0,1,1]) if Y.shape[1]==3 else 1),(Y[cote]+Y[autre]*(sg if Y.shape[1]==3 else 1))/2])
    t=inv[t];t=t[np.argsort(t.min(1))];t=np.array([np.roll(x,-x.argmin()) for x in t])
    # les endroits qui portent des muscles ont quatre fois plus de points : le téléphone ajoute le milieu de chaque arête (js/forme.js, même ordre)
    nul=np.zeros(len(X)-NT);mains=np.r_[SK[:,[noms.index(x) for q_ in'LR' for x in enfants('wrist.'+q_) if x in noms]].sum(1),np.zeros(NT-NV),nul];pieds=np.r_[SK[:,[noms.index(x) for q_ in'LR' for x in enfants('foot.'+q_) if x in noms]].sum(1),np.zeros(NT-NV),nul];tet=np.r_[TETE,np.ones(NT-NV),nul+1]
    fl=((mains<.35)&(pieds<.5)&(tet<.6))[ordre];fl=fl&fl[np.r_[np.arange(nc),np.arange(nc+nk,nc+2*nk),np.arange(nc,nc+nk)]]
    num={};Ar=[];fin=[]
    for a,b_,c_ in t.tolist():
        k3=[]
        for x,y in((a,b_),(b_,c_),(c_,a)):
            if fl[x] and fl[y]:
                k=(min(x,y),max(x,y))
                if k not in num: num[k]=len(ordre)+len(Ar);Ar.append(k)
                k3.append(num[k])
            else: k3.append(-1)
        u_,v_,w_=k3
        if min(k3)>=0: fin+=[[a,u_,w_],[u_,b_,v_],[w_,v_,c_],[u_,v_,w_]]
        elif max(k3)<0: fin.append([a,b_,c_])
        elif sum(x>=0 for x in k3)==1:
            if u_>=0: fin+=[[a,u_,c_],[u_,b_,c_]]
            elif v_>=0: fin+=[[a,b_,v_],[a,v_,c_]]
            else: fin+=[[a,b_,w_],[w_,b_,c_]]
        else: raise SystemExit('deux arêtes')
    Ar=np.array(Ar);fin=np.array(fin)
    # dans les numéros du modèle, pour reprendre le même report que les muscles
    X0=(B-0);Xo=np.vstack([X,np.zeros((0,3))]);no=normales(Xo,np.array(ordre)[t]);mi2=lambda a,b_:(Xo[a]+Xo[b_])/2-(((Xo[b_]-Xo[a])*no[a]).sum(1)[:,None]*no[a]+((Xo[a]-Xo[b_])*no[b_]).sum(1)[:,None]*no[b_])/8
    eo=ordre[Ar];Xf=np.vstack([Xo[:NT],mi2(eo[:,0],eo[:,1])]);vers=np.r_[np.where(ordre<NT,ordre,-1),NT+np.arange(len(eo))]
    tf=vers[fin];tf=tf[(tf>=0).all(1)];REL,yf=muscles((Xf-[0,0,zoff])*H_+[0,Y0,0],s,m,tf,eo)
    REL=REL[:,0];bf=np.r_[SK[:,[noms.index(x) for q_ in'LR' for x in enfants('upperarm01.'+q_) if x in noms]].sum(1),np.zeros(NT-NV)];bf=np.r_[bf,(bf[np.minimum(eo[:,0],NT-1)]+bf[np.minimum(eo[:,1],NT-1)])/2];tf_=np.r_[tet[:NT],(tet[eo[:,0]]+tet[eo[:,1]])/2]
    sous=c01(yf,.395,.41)*c01(yf,.60,.585)*(bf<.5)
    if m=='f': sous=np.maximum(sous,c01(yf,.665,.68)*c01(yf,.79,.77)*(bf<.3))
    Gf=voisins(tf,len(Xf))
    for _ in range(2): REL=.5*REL+.5*(Gf@REL)
    ventre=c01(yf,.58,.60)*c01(yf,.74,.70)*(bf<.1)*c01(abs(Xf[:,0]),.075,.05)*c01(Xf[:,2],-.01,.01);dosh=c01(yf,.72,.76)*(bf<.1)*c01(Xf[:,2],.0,-.02)*c01(abs(Xf[:,0]),.04,.02);genou=c01(yf,.235,.26)*c01(yf,.345,.32)
    REL=REL*(1+1.3*ventre)*(1-.8*dosh)*(1-.55*genou);a0=.0030;REL=REL/(1+abs(REL)/a0)*1.35
    REL=REL*(1-sous)*c01(tf_,.5,.1)*c01(yf,.05,.08)
    FR=np.zeros(len(ordre)+len(Ar));ok_=vers>=0;FR[ok_]=REL[vers[ok_]]
    # pareil des deux côtés
    Xg=np.vstack([Xo[ordre],mi2(eo[:,0],eo[:,1])]);mm=cKDTree(Xg).query(Xg*[-1,1,1])[1];FR=(FR+FR[mm])/2
    amp=np.percentile(abs(FR[abs(FR)>0]),99.3);FR8=np.round((FR/amp).clip(-1,1)*127).astype('i1');print('relief',len(FR),len(fin),'amplitude en mm pour 1,78 m',round(amp*1780,1))
    q16=lambda Y,k:np.round(Y*k).astype('<i2').T;pl=lambda a:(lambda z:np.frombuffer(z,'u1').reshape(-1,2).T.tobytes())(a.tobytes());diff=lambda a:np.diff(a,axis=1,prepend=0).astype('<i2')
    b=struct.pack('<4s5H',b'HMF1',nc,nk,len(t),len(D),len(TOURS))
    b+=pl(diff(q16(demi(X),20000)))+pl(diff(q16(demi(R),20000)));
    for d in D: b+=pl(diff(q16(demi(d),8000)))
    w=(demi(W).clip(0,1)*255).round().astype('u1').T;b+=w.tobytes()
    b+=pl(np.diff(t.T,axis=1,prepend=0).astype('<i2'))
    for k in TOURS: e,ff,n=an[k];b+=struct.pack('<H3h',len(e),*np.round(n*30000).astype(int))+inv[e].T.astype('<u2').tobytes()+np.round(ff*65535).astype('<u2').tobytes()
    b+=fl[:nc+nk].astype('u1').tobytes()+struct.pack('<f',amp)+FR8.tobytes()
    z=gzip.compress(b,9,mtime=0);open(CORPS+f'forme-{m}.bin','wb').write(z);print(m,'points',nc+2*nk,'triangles',len(t),'brut',len(b),'gz',len(z))
