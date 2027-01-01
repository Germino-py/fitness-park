# de vraies personnes, pour deviner ce qui n'est pas mesuré : 4 082 hommes et 1 986 femmes (ANSUR II, armée américaine, 2012, données publiques)
# python3 outils/corps/forme/gens.py DOSSIER   où DOSSIER contient les deux fichiers ANSUR_II_MALE_Public.csv et ANSUR_II_FEMALE_Public.csv ; écrit la ligne GENS de js/forme.js
# on garde des moyennes et des liens entre les mesures (en logarithmes), jamais une personne. Une personne sur cinq est laissée de côté : elles servent à vérifier le corps en 3D (outils/corps/forme/juge.js)
import csv,sys,glob,os,re,json
import numpy as np
NOMS=dict(grandeur='stature',poids='weightkg',epaules='shouldercircumference',poitrine='chestcircumference',taille='waistcircumference',hanches='buttockcircumference',bras='bicepscircumferenceflexed',avantbras='forearmcircumferenceflexed',cuisse='thighcircumference',mollet='calfcircumference',cou='neckcircumference',entrejambe='crotchheight',carrure='bideltoidbreadth',pbuste='chestdepth',ptaille='waistdepth',pfesses='buttockdepth',ltaille='waistbreadth',lhanches='hipbreadth')
# mesurés bras plié et serré dans l'enquête, détendus chez nous
DETENDU=dict(bras=.94,avantbras=.975)
def lire(f):
    L=[{k.lower().strip():v for k,v in l.items()} for l in csv.DictReader(open(f,encoding='latin-1'))]
    return np.array([[float(l[v])/10*DETENDU.get(k,1) for k,v in NOMS.items()] for l in L])
if __name__=='__main__':
    T={}
    for m,g in(('h','*[_ ]MALE*'),('f','*FEMALE*')):
        X=np.log(lire([f for f in glob.glob(sys.argv[1]+'/*.csv') if re.search(r'(?<!FE)MALE' if m=='h' else 'FEMALE',os.path.basename(f).upper())][0]));X=X[np.arange(len(X))%5!=0]
        C=np.corrcoef(X.T);T[m]=dict(moy=[round(v,4) for v in X.mean(0)],et=[round(v,4) for v in X.std(0)],liens=[int(round(C[i,j]*1000)) for i in range(len(C)) for j in range(i)]);print(m,len(X),dict(zip(NOMS,np.exp(X.mean(0)).round(1))))
    p=os.path.join(os.path.dirname(__file__),'../../../js/forme.js');s=open(p).read();j=json.dumps(T,separators=(',',':')).replace('"','')
    s=re.sub(r'  const GENS = .*\n',lambda _:'  const GENS = '+j+';\n',s);open(p,'w').write(s)
