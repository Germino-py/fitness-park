# lit les corps de Talktofit 3D déjà dans le site (MIT) : ils prêtent leurs muscles et leur relief
import gzip,os,struct,numpy as np
CORPS=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../../img/corps/')
def lire(m):
    b=gzip.open(CORPS+f'corps-{m}.bin').read();n,t=struct.unpack('<HH',b[4:8]);o=8
    p=np.frombuffer(b,'<i2',3*n,o).reshape(3,n).T/30000;o+=6*n
    N=np.frombuffer(b,'i1',3*n,o).reshape(3,n).T/127;o+=3*n
    c=np.frombuffer(b,'u1',n,o)/255;o+=n
    w=np.frombuffer(b,'u1',8*n,o).reshape(8,n).T/255;o+=8*n
    i=np.frombuffer(b,'<u2',3*t,o).reshape(t,3).astype(int);o+=6*t
    s=np.frombuffer(b,'u1',10*n,o).reshape(10,n).T/255
    return p,N,c,np.hstack([w,s]),i     # 0..7 puis 8..17 ; 7 = bras
