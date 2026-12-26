/* Le lien avec la base Casier 07 (Supabase, Paris). Rien ici n'est indispensable au jeu : à la moindre panne,
   chaque fonction répond null ou 'panne' et l'écran propose le code à recopier.
   La clé ci-dessous est publique par nature. Elle n'ouvre que deux fonctions (serveur-casier/casier07.sql). */
const CasierServeur=(()=>{
  const adresse='https://yxkudultggrcsphxguud.supabase.co/rest/v1/rpc/';
  const cle='sb_publishable_b6NTouZNiIeD4S0DF5nLlQ_TK2kJZt5';
  const alphabet='0123456789ABCDEFGHJKMNPQRSTVWXYZ';   // sans I, L, O ni U, trop faciles à confondre
  const hexa=octets=>Array.from(octets,x=>x.toString(16).padStart(2,'0')).join('').toUpperCase();
  const jeton=()=>hexa(crypto.getRandomValues(new Uint8Array(16)));

  async function appel(nom,corps,delai=4000){
    if(typeof navigator!=='undefined'&&navigator.onLine===false)return 'panne';
    const arret=new AbortController(),minuteur=setTimeout(()=>arret.abort(),delai);
    try{
      const reponse=await fetch(adresse+nom,{method:'POST',signal:arret.signal,cache:'no-store',credentials:'omit',referrerPolicy:'no-referrer',
        headers:{apikey:cle,'content-type':'application/json'},body:JSON.stringify(corps)});
      const texte=reponse.ok?await reponse.json():null;
      return typeof texte==='string'?texte:'panne';
    }catch{return 'panne'}
    finally{clearTimeout(minuteur)}
  }
  const duo=(op,token,suite={},delai)=>appel('c07_duo',{op,token,...suite},delai);

  // Chaque essai tire de nouveaux secrets : une réponse perdue en route ne laisse qu'une invitation vide, effacée plus tard.
  async function ouvrir(){
    const v=jeton(),l=jeton();
    return await duo('create',v,{owner_key:l})==='created'?{v,l}:null;
  }

  // Changer de téléphone. Le code tire 140 bits au hasard ; il donne l'adresse du paquet et la clé, et ne quitte pas l'écran.
  const propre=code=>String(code).toUpperCase().replace(/[\s-]/g,'').replace(/O/g,'0').replace(/[IL]/g,'1');
  const codeValide=code=>new RegExp('^['+alphabet+']{28}$').test(propre(code));
  async function serrure(code){
    const texte=t=>new TextEncoder().encode(t),sel=texte('hmg-casier-07');
    const base=await crypto.subtle.importKey('raw',texte(propre(code)),'HKDF',false,['deriveBits','deriveKey']);
    const pour=info=>({name:'HKDF',hash:'SHA-256',salt:sel,info:texte(info)});
    return {address:hexa(new Uint8Array(await crypto.subtle.deriveBits(pour('adresse'),base,256))),
      cle:await crypto.subtle.deriveKey(pour('chiffre'),base,{name:'AES-GCM',length:256},false,['encrypt','decrypt'])};
  }
  async function deposer(partie){
    const code=Array.from(crypto.getRandomValues(new Uint8Array(28)),x=>alphabet[x&31]).join('');
    const {address,cle:k}=await serrure(code),iv=crypto.getRandomValues(new Uint8Array(12));
    // Complété par des espaces : la taille du paquet ne dit pas combien de séances il contient.
    const clair=new TextEncoder().encode(partie.padEnd(Math.ceil(partie.length/1024)*1024));
    const secret=new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv},k,clair));
    const payload=btoa(String.fromCharCode(...iv,...secret));
    return await appel('c07_transfer',{op:'save',address,payload},8000)==='saved'?code:null;
  }
  // Rend la partie, 'gone' (code inconnu ou trop vieux) ou 'panne'.
  async function reprendre(code){
    const {address,cle:k}=await serrure(code),paquet=await appel('c07_transfer',{op:'read',address},8000);
    if(paquet==='panne'||paquet==='gone'||paquet==='invalid')return paquet==='panne'?'panne':'gone';
    try{
      const octets=Uint8Array.from(atob(paquet),x=>x.charCodeAt(0));
      return new TextDecoder().decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:octets.slice(0,12)},k,octets.slice(12))).trimEnd();
    }catch{return 'gone'}
  }

  return {
    ouvrir,
    voter:(v,pick)=>duo('vote',v,{pick}),          // sent, taken, gone, panne
    lire:l=>duo('read',l),                         // 0, 1, waiting, gone, panne
    fermer:l=>duo('close',l,{},3000),              // 0, 1, closed, gone, panne
    retirer:l=>duo('remove',l),                    // closed, panne
    transfert:typeof crypto!=='undefined'&&!!crypto.subtle,
    codeValide,deposer,reprendre,
    oublier:async code=>appel('c07_transfer',{op:'remove',address:(await serrure(code)).address})
  };
})();
if(typeof module!=='undefined')module.exports=CasierServeur;
