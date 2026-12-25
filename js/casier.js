'use strict';
(() => {
  const C=CasierCore, $=id=>document.getElementById(id);
  const stage=$('stage'), key='hmg-casier-s1', portable=location.protocol==='file:';
  const base=window.HMG_CIBLE==='appli'||portable?'https://hmgfitness.fr/':location.origin+location.pathname;
  let s=C.empty(),view='home',current=0,link=null,reply='',notice,reading=false;
  const n=()=>s.log.length, two=v=>String(v).padStart(2,'0'), today=()=>C.day(), next=()=>C.earliest(s.log,today());
  const fmt=d=>new Date(d+'T12:00:00').toLocaleDateString('fr-FR',{weekday:'long',day:'numeric',month:'long'});
  const esc=v=>String(v).replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
  // Une enseigne dessinée au pochoir, comme le numéro peint sur le casier.
  const title='<h1 class="poster"><span class="sr">Casier 07</span><svg aria-hidden="true" viewBox="0 0 432 106" fill="currentColor" fill-rule="evenodd">'+
    '<path d="M50 41H30V24Q30 18 25 18T20 24V82Q20 88 25 88T30 82V64H50V82Q50 105 25 105T0 82V24Q0 1 25 1T50 24Z"/>'+
    '<path d="M51 104L64 2H94L107 104H86L84 86H72L70 104ZM74 70H83L79 25Z"/>'+
    '<path d="M158 36H139V24Q139 18 134 18T129 24V29C129 44 159 50 159 74V82Q159 105 134 105T109 82V68H129V82Q129 88 134 88T139 82V77C139 62 109 55 109 32V24Q109 1 134 1T158 24Z"/>'+
    '<path d="M164 2H185V104H164Z M192 2H233V20H213V42H231V60H213V86H233V104H192Z"/>'+
    '<path d="M238 2H265Q288 2 288 23V38Q288 51 277 54Q288 57 288 70V104H267V71Q267 62 261 62H259V104H238ZM259 19V45H262Q268 45 268 38V26Q268 19 262 19Z"/>'+
    '<path d="M342 1V18Q337 19 337 25V81Q337 87 342 88V105Q316 105 316 81V25Q316 1 342 1ZM346 1Q372 1 372 25V81Q372 105 346 105V88Q351 87 351 81V25Q351 19 346 18Z M377 2H432V19L408 104H386L410 20H377Z"/></svg></h1>';
  const paths={
    plan:'M5 5h14a2 2 0 012 2v12a2 2 0 01-2 2H5a2 2 0 01-2-2V7a2 2 0 012-2M7 3v4m10-4v4M3 10h18m-13 5h4',
    check:'M5 10h14v11H5zM8 10V7a4 4 0 018 0m-4 8v2',
    invite:'M14 20v-1a6 6 0 00-12 0v1M12 7a4 4 0 11-8 0 4 4 0 118 0Zm6 1v8m-4-4h8',
    send:'M3 10l18-7-7 18-3-8-8-3Zm8 3L21 3',
    copy:'M9 9h12v12H9zM5 15H3V3h12v2',
    home:'M20 12H4m7-7-7 7 7 7',
    visit:'M3 12l6 6L21 5',
    play:'M8 4l12 8-12 8Z'
  };
  const icon=id=>paths[id]?'<svg aria-hidden="true" width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="'+paths[id]+'"/></svg>':'';
  const btn=(id,label,style='')=>'<button class="act '+style+'" data-go="'+id+'">'+icon(id)+label+'</button>';
  const text=(id,label)=>'<button class="text" data-go="'+id+'">'+(id==='home'&&!label.startsWith('Retour')?'':icon(id))+label+'</button>';
  const panel=(name,heading,content,back=true)=>'<section class="panel">'+(name?'<div class="kicker">'+name+'</div>':'')+'<h1>'+heading+'</h1>'+content+(back?text('home','Retour au casier'):'')+'</section>';
  // L'horloge avance à rebours pendant la lecture de la septième scène.
  function clockFace(){
    const ticks=Array.from({length:60},(_,i)=>'<path d="M0 -88v'+(i%5?5:13)+'" stroke-width="'+(i%5?1.5:4)+'" transform="rotate('+i*6+')"/>').join('');
    return '<svg class="dial" viewBox="-110 -110 220 220">'+
      '<circle r="109" fill="#121918"/><circle r="105" fill="none" stroke="#675f4b" stroke-width="2"/>'+
      '<circle r="98" stroke="#251f16" stroke-width="3" fill="#908471"/><circle r="94" fill="#cabb9b"/>'+
      '<g stroke="#191d19">'+ticks+'<path d="M0 9V-54" stroke-width="7" transform="rotate(-59)"/>'+
      '<path d="M0 12V-79" stroke-width="4" transform="rotate(12)"/></g>'+
      '<g class="second"><path d="M0 19V-84" stroke="#af3017" stroke-width="1.6"/><circle cy="-70" r="4" fill="#af3017"/></g>'+
      '<circle r="5" fill="#b13a22"/><circle r="2" fill="#382c22"/></svg>';
  }
  const photo=(i,small=false)=>'<div aria-hidden="true" class="still'+(small?' thumb':'')+(i===6?' horloge':'')+'" style="--col:'+(i%2)+';--row:'+Math.floor(i/2)+'">'+(i===6?clockFace():'')+'</div>';
  const progress=()=>'<div class="steps" aria-hidden="true">'+episodes.map((_,i)=>'<span class="'+(i<n()?'ok':i===n()?'next':'')+'"></span>').join('')+'</div><div class="row"><span>Épisodes &nbsp;'+n()+' / 8</span><span>'+s.log.filter(e=>e.date>=C.monday(today())).length+' / 2 cette semaine</span></div>';
  function toast(msg){
    $('toast').hidden=false;$('toast').textContent=msg;clearTimeout(notice);
    notice=setTimeout(()=>$('toast').hidden=true,3800);
  }
  let saved=null,unavailable=false;
  function load(){
    try{
      saved=localStorage.getItem(key);
      const data=saved?JSON.parse(saved):C.empty();
      if(!C.valid(data))throw Error();
      s=data;unavailable=false;
    }catch{unavailable=true}
  }
  function save(d){
    try{
      if(!C.valid(d))throw Error();
      if(localStorage.getItem(key)!==saved){load();go('home');toast('Progression mise à jour dans une autre fenêtre.');return false}
      const value=JSON.stringify(d);
      localStorage.setItem(key,value);saved=value;s=d;return true;
    }catch{toast('Sauvegarde impossible. Vérifie le stockage de ce navigateur.');return false}
  }
  function show(html){
    stop();$('toast').hidden=true;stage.innerHTML=html;
    document.body.classList.toggle('cover',!!stage.querySelector('.hero'));
    document.body.classList.toggle('started',n()>0);
    stage.focus({preventScroll:true});window.scrollTo(0,0);
  }
  function home(){
    const wait=next()!==today(),ready=s.ticket?.pick!=null;
    const planned=s.plan&&s.plan>=today()&&s.plan>=next()?s.plan:'';
    const art='<div class="art"><img src="img/casier-07.webp" width="1122" height="1402" fetchpriority="high" alt="Un casque orange suspendu à la porte entrouverte du casier 07"></div>';
    let body;
    if(!n()){
      body=title+'<p class="lead">À chaque séance, un épisode. En duo, ton ami choisit la suite en secret.</p>'+
        player(true)+btn('check','Je suis à la salle')+
        text('plan',planned?'Séance prévue le '+fmt(planned):'Planifier ma première séance')+
        '<div class="info">8 épisodes gratuits, sans inscription</div>';
    }else if(n()===8){
      body='<div class="kicker">Casier 07</div><h1>Enfin mardi.</h1><p class="lead">Huit séances plus tard, la porte est enfin ouverte.</p>'+progress()+btn('finish','Voir mon bilan')+btn('log','Revivre la saison','alt');
    }else{
      body='<div class="kicker">Casier 07 &nbsp; / &nbsp; Épisode '+(n()+1)+'</div><h1>'+(ready?'Ton ami a choisi.':wait?(s.log.at(-1).date===today()?'Bonne séance !':'La suite t’attend.'):'Le casier t’attend.')+'</h1><p class="lead">'+(wait?'Prochaine ouverture le '+fmt(next())+'.':ready?'Ouvre le casier pour découvrir sa décision.':'La suite est prête. Tu es à la salle ?')+'</p>'+progress()+
        (planned?'<p class="mini">Rendez-vous prévu le '+fmt(planned)+'.</p>':'')+
        (wait?btn('plan',planned?'Déplacer ma séance':'Planifier ma séance'):btn('check','Je suis à la salle'))+
        (ready?'':s.ticket?btn('answer','J’ai reçu une réponse','alt')+text('share','Retrouver mon invitation'):btn('invite','Inviter un ami à choisir','alt'))+
        '<div class="tabs"><button data-go="log">Mes épisodes</button>'+(!wait?'<button data-go="plan">'+(planned?'Changer la date':'Planifier')+'</button>':'')+'<button data-go="recap">Bilan</button></div>';
    }
    return '<section class="hero'+(n()?' returning':'')+'">'+art+'<div class="main">'+body+'</div></section>';
  }
  function check(){
    if(next()!==today())return home();
    return panel('Séance '+(n()+1)+' sur 8','Tu es à la salle ?',
      '<p class="lead">Valide ta séance pour ouvrir le casier. On te fait confiance.</p><p class="mini">Un épisode par jour, deux par semaine au maximum. Une absence n’efface rien.</p>'+
      (s.ticket&&s.ticket.pick==null?'<div class="card"><h3>Tu attends une réponse</h3><p>Si tu continues, le hasard choisira à la place de ton ami. Son lien ne fonctionnera plus.</p>'+btn('answer','Entrer sa réponse','alt')+'</div>':'')+
      btn('visit',s.ticket&&s.ticket.pick==null?'Continuer sans réponse':'Valider ma séance')+text('plan','Choisir une autre date'));
  }
  // Durées et niveaux calculés sur les enregistrements (48 intervalles par piste).
  const tracks={"extrait":[14.0,[20,100,88,52,45,19,26,29,60,41,52,48,9,32,89,94,33,22,6,5,5,5,5,60,42,5,98,77,58,49,56,47,41,5,5,5,34,92,63,33,5,5,52,67,48,25,5,5]],"1":[33.0,[80,62,27,51,46,31,87,20,5,33,40,83,56,49,5,61,58,15,62,20,44,60,40,74,71,47,19,11,63,64,56,15,26,43,17,35,64,42,100,52,88,36,9,47,51,44,60,9]],"2a":[32.8,[100,80,30,48,5,69,84,54,67,46,59,61,86,71,71,41,52,77,67,31,85,73,31,62,31,49,5,67,54,24,5,69,57,42,13,40,85,59,33,54,14,47,58,66,54,69,52,5]],"2b":[35.0,[80,68,100,5,67,87,78,67,5,96,36,67,91,5,96,71,81,42,56,84,61,19,95,67,16,67,37,38,55,61,41,5,70,60,41,5,65,78,51,51,41,5,72,57,66,69,54,5]],"3a":[35.0,[78,68,49,56,8,32,57,40,31,98,50,14,57,85,56,31,36,63,45,19,16,88,28,62,34,34,33,50,44,33,40,41,5,67,81,30,48,63,84,33,100,79,61,31,82,71,51,5]],"3b":[36.0,[85,78,50,23,5,5,73,44,14,58,59,63,30,63,95,60,28,49,65,50,9,48,90,58,55,43,23,38,57,50,32,52,17,66,84,60,5,83,87,49,100,97,66,30,88,84,56,5]],"4a":[35.0,[80,34,92,48,5,47,54,57,28,30,57,60,26,5,77,79,70,29,62,62,5,55,87,42,73,26,28,88,52,10,64,100,84,14,40,87,69,26,5,77,64,52,37,52,52,40,32,16]],"4b":[35.0,[80,54,57,73,54,5,56,49,5,82,76,62,41,5,77,79,70,29,62,62,5,55,87,42,73,26,28,88,52,10,64,100,84,14,40,87,69,26,5,77,64,52,37,52,52,40,32,16]],"5a":[30.0,[67,100,43,22,8,11,53,51,64,66,50,31,5,62,61,84,60,57,54,78,48,34,34,73,49,74,50,39,5,75,38,79,64,34,73,73,97,72,46,11,92,65,55,15,53,39,43,5]],"5b":[32.0,[78,77,33,37,41,30,48,54,45,32,5,27,63,52,6,48,56,84,56,54,58,73,37,16,63,57,63,48,46,19,67,41,74,61,28,73,61,100,58,17,63,72,66,23,49,24,47,6]],"7a":[32.0,[65,56,14,74,80,39,5,5,100,59,76,5,78,71,10,80,57,5,84,39,20,5,59,31,36,75,87,38,19,79,74,58,59,64,42,5,67,41,6,91,48,89,5,75,76,81,52,8]],"7b":[32.0,[96,92,56,5,40,91,34,5,5,68,60,28,5,100,28,86,61,5,92,43,21,5,64,34,39,81,94,42,21,85,80,63,64,69,46,5,73,44,7,98,52,96,5,82,82,87,56,9]],"8a":[36.71,[90,99,83,29,98,72,88,47,71,25,49,9,83,85,23,70,71,30,64,100,74,67,79,21,80,91,42,84,5,83,64,37,65,5,81,62,10,63,15,82,21,92,44,5,65,64,48,5]],"8b":[34.49,[100,78,35,43,56,58,57,82,5,92,76,63,55,26,29,17,47,84,77,49,74,31,49,84,56,64,49,8,78,49,39,54,5,65,62,15,44,40,67,37,60,67,26,5,66,47,40,5]]};
  const timecode=t=>Math.floor(t/60)+':'+two(t%60);
  function player(teaser=false){
    const id=teaser?'extrait':!current?'1':(current+1)+(s.log[current].pick?'b':'a');
    const [duration,levels]=tracks[id],label=teaser?'Écouter l’extrait':'Écouter l’épisode';
    return '<div class="audio"><button class="sound" data-go="listen" data-label="'+label+'" data-duration="'+duration+'">'+
      '<span class="disc"><svg viewBox="0 0 24 24" aria-hidden="true"><path id="playIcon" d="M6 3L21 12L6 21Z"/></svg></span>'+
      '<span class="track"><span class="timing"><span id="audioLabel">'+label+'</span><time id="stamp">'+timecode(Math.round(duration))+'</time></span>'+
      '<span aria-hidden="true" class="wave">'+levels.map(h=>'<i style="height:'+h+'%"></i>').join('')+'</span></span></button>'+
      (teaser&&view!=='preview'?'<button data-go="preview" class="transcript" aria-label="Lire l’extrait" title="Lire l’extrait"><svg width="22" height="22" viewBox="0 0 24 24" stroke="currentColor" stroke-linejoin="round" stroke-linecap="round" fill="none" stroke-width="1.7" aria-hidden="true"><rect x="2" y="4" width="20" height="16" rx="3"/><path d="M6 10h4m4 0h4M6 14h12"/></svg></button>':'')+'</div>';
  }
  function episode(i){
    const e=episodes[i],visit=s.log[i];
    if(!e||!visit)return home();
    const lines=i?[e.paths[visit.pick],...e.lines]:e.lines;
    const end=i===7?'<p class="note">'+(s.log[6].pick===0?'C’est toi qui as passé le dernier appel.':'Ton binôme a tenu parole et passé le dernier appel.')+'</p>'+btn('finish','Découvrir ma fin et mon bilan'):
      i===n()-1&&!s.ticket?btn('invite','Laisser un ami choisir la suite')+text('home','Continuer en solo'):btn('log','Mes épisodes');
    return '<section class="chapter"><div class="music">'+photo(i)+'<div class="kicker">Épisode '+(i+1)+' sur 8'+(visit.via==='friend'?' &nbsp; / &nbsp; Ton ami a choisi':'')+'</div><h1>'+e.title+'</h1>'+
      (i===5?'<p class="note">La ligne se coupe. Un message s’affiche.</p>':player())+'</div>'+
      '<div class="story"><article class="scene">'+lines.map(l=>'<p'+(l.startsWith('«')?' class="quote"':'')+'>'+l+'</p>').join('')+'</article>'+
      '<p class="signed">'+icon('visit')+'Séance du '+fmt(visit.date)+' validée</p>'+end+
      (i!==n()-1||s.ticket?text('home','Retour au casier'):'')+'</div></section>';
  }
  function prepare(){
    if(!n()||n()===8)return home();
    if(s.ticket)return share();
    return panel('','Qui va choisir la suite ?',
      '<p class="lead">Envoie un lien à un ami. Il choisira entre deux pistes et te renverra sa réponse. Tu découvriras ce qu’il a décidé à ta prochaine séance.</p>'+
      btn('create','Créer mon invitation')+text('local','Mon ami est à côté de moi')+
      '<p class="mini">Ton ami n’a pas besoin de compte. Il ne voit ni ta salle ni tes horaires.</p>');
  }
  function share(){
    if(!s.ticket||s.ticket.pick!=null)return home();
    const url=base+'#choix='+n()+'-'+s.ticket.keys.join('-');
    return panel('','Invite un ami.',
      '<p>Envoie-lui ton lien. Quand il te répondra, ouvre le sien dans ce navigateur ou recopie son code ici. Seule la première réponse compte.</p>'+
      box(url,'Choisis la suite de mon histoire sur HMG Fitness, puis renvoie-moi le code.')+btn('answer','Entrer sa réponse','alt')+text('revoke','Annuler cette invitation'));
  }
  function box(url,msg){
    const back=view==='sent';
    const label=back?'Envoyer ma réponse':view==='share'?'Envoyer mon invitation':'Partager';
    const copy=back?'Copier ma réponse':'Copier le lien';
    return '<div class="share"><input id="url" type="hidden" value="'+esc(url)+'"><input id="msg" type="hidden" value="'+esc(msg)+'">'+
      (navigator.share?btn('send',label)+text('copy',copy):btn('copy',copy))+'</div>';
  }
  function choose(local){
    if(!link)return invalid();
    const e=episodes[link.index];
    return '<section class="panel vote">'+photo(link.index)+'<p class="kicker">Ton ami te laisse choisir la suite.</p><h1>'+e.question.replaceAll('-', '‑')+'</h1>'+
      '<p>'+esc(e.lines.at(-1))+'</p>'+
      e.options.map((o,i)=>btn((local?'localPick':'pick')+i,o,'alt')).join('')+
      '<p class="mini">'+(local?'Fais ton choix à l’abri des regards.':'Choisis en secret, puis renvoie ta réponse à ton ami. Il la découvrira à sa prochaine séance.')+'</p></section>';
  }
  function answer(){
    return panel('','Tu as sa réponse ?',
      '<p>Colle le lien de réponse ou recopie ses 12 caractères. La décision restera secrète jusqu’à ta prochaine séance.</p><form id="codeForm"><label>Code ou lien<input id="code" required maxlength="500" spellcheck="false" autocomplete="off" placeholder="XXXX XXXX XXXX"></label><p class="error" id="err" role="alert"></p><button class="act">Enregistrer la réponse</button></form>');
  }
  function receive(token){
    const data=C.accept(s,token);
    if(!data){
      if($('err'))$('err').textContent='Réponse invalide, déjà reçue ou destinée à une autre invitation.';
      else show(panel('Réponse privée','Invitation introuvable',
        '<p>Cette réponse est déjà enregistrée, expirée ou ouverte dans un autre navigateur. Si tu as utilisé une messagerie, copie ce code sur ton appareil de départ.</p><div class="card code">'+esc(token)+'</div>'));
      return;
    }
    replyLocal=view==='local';if(save(data))go('sealed');
  }
  function invalid(){return panel('Lien privé','Lien incomplet','<p>Demande à ton ami de renvoyer le lien entier, y compris la partie après le signe #.</p>')}
  function plan(){
    if(!next())return home();
    const d=s.plan>=next()?s.plan:next();
    return panel('','Prochaine séance',
      '<p>Un imprévu ? Change la date quand tu veux. Tes épisodes restent disponibles.</p><form id="planForm"><label>Date de passage<input id="date" type="date" min="'+next()+'" value="'+d+'" required></label><button class="act">Enregistrer la date</button></form>'+
      (s.plan&&s.plan>=next()?btn('calendar','Ajouter au calendrier','alt')+text('removePlan','Retirer la date prévue'):'')+
      '<p class="mini">La date est conservée sur cet appareil. Si tu importes un rappel, toute modification se fait aussi dans ton calendrier.</p>');
  }
  function historyView(){
    return panel('','Mes épisodes',progress()+'<section class="list">'+episodes.map((e,i)=>{
      const x=s.log[i];
      return '<button class="line" '+(x?'data-go="ep'+i+'"':'disabled')+'><b>'+two(i+1)+'</b>'+(x?photo(i,true)+e.title:'À venir')+'<span>'+(x?fmt(x.date).split(' ').slice(1).join(' '):'Verrouillé')+'</span></button>';
    }).join('')+'</section>');
  }
  function stats(finish){
    const count=s.log.filter(e=>e.via==='friend').length, weeks=new Set(s.log.map(e=>C.monday(e.date))).size;
    return panel('',finish?(s.log.at(-1).pick?'La porte de mardi':'Le dimanche retrouvé'):'Ta progression',
      '<div class="card"><h2>'+n()+' / 8 séances</h2><p>'+weeks+' semaine'+(weeks>1?'s actives':' active')+(count?' et '+count+' choix confié'+(count>1?'s':'')+' à un ami':' en solo')+'</p>'+progress()+'</div>'+
      (finish?'<p>La boucle est refermée. Tu as fait le chemin du retour.</p>'+btn('result','Partager mon bilan')+btn('survey','Donner mon avis sur une saison 2','alt'):'')+
      btn('log','Revoir mes épisodes','alt')+text('backup','Sauvegarder ma progression'));
  }
  function privacy(){
    return panel('','Mes données','<p>Ta progression, les dates déclarées, tes préférences et tes codes sont enregistrés dans ce navigateur. Aucun compte, GPS, pixel publicitaire ni accès à tes contacts. Effacer les données du navigateur peut effacer ta partie.</p><p>Les codes circulent dans la partie du lien après # et dans la messagerie que tu choisis. Toute personne avec le lien peut répondre. Les choix sont masqués dans l’interface, sans protection contre l’inspection du téléphone.</p><p>GitHub Pages héberge les fichiers publics et peut traiter les données techniques de connexion. HMG ne reçoit aucun bilan automatiquement.</p><a href="mailto:contact@hmgfitness.fr">contact@hmgfitness.fr</a>'+
      btn('backup','Exporter ma partie','alt')+'<label>Restaurer une sauvegarde JSON<input type="file" id="restore" accept="application/json,.json"></label>'+text('erase','Effacer ma partie sur cet appareil'));
  }
  const pages={
    home,check,preview:()=>panel('Extrait du premier épisode','L’appel de 22 h 03',
      '<article class="scene"><p>'+episodes[0].lines[0]+'</p></article>'+player(true)+btn('check','Je suis à la salle')+text('plan','Choisir une date')),
    invite:prepare,share,answer,plan,log:historyView,privacy,recap:()=>stats(false),finish:()=>stats(true),
    sealed:()=>panel('','Le secret est gardé.','<p>'+(replyLocal?'Tu peux rendre le téléphone. ':'')+'La réponse s’ouvrira à la prochaine séance.</p>'+btn('home','Revenir au casier'),false),
    revoke:()=>panel('Invitation','Annuler le lien ?','<p>Les codes déjà envoyés ne pourront plus être utilisés pour cette partie.</p>'+btn('cancelTicket','Oui, annuler le lien')),
    survey:()=>panel('Avis facultatif','Une deuxième saison à 3,99 € ?','<p>Prix envisagé pour huit nouveaux épisodes. Aucun paiement. Tu peux envoyer ton avis par e-mail à HMG. Ton adresse sera visible si tu décides d’envoyer le message.</p>'+
      ['Oui, ce prix me convient','Je préfère une saison gratuite','Je ne continuerais pas'].map((l,i)=>'<a class="act '+(i?'alt':'')+'" href="mailto:contact@hmgfitness.fr?subject=Casier%2007%20-%20saison%202&body='+encodeURIComponent(l)+'">'+l+'</a>').join('')),
    help:()=>panel('','Comment jouer ?','<h2>1. Passe à la salle</h2><p>Déclare ta présence à ton arrivée. Le casier est fictif. Tu n’as rien à ouvrir sur place. Lis ou écoute l’épisode avant de t’entraîner.</p><h2>2. Choisis ton rythme</h2><p>Un épisode par jour, deux par semaine au maximum. Le compteur hebdomadaire repart le lundi. Une absence n’efface rien.</p><h2>3. Invite un ami</h2><p>Partage un lien et récupère sa réponse dans ton navigateur habituel. Vous pouvez aussi jouer sur un seul écran. En solo, le hasard choisit.</p><h2>Garde ta partie</h2><p>Ajoute ce site à ton écran d’accueil avant de commencer. Pour changer de navigateur, exporte puis restaure ta partie dans « Mes données ».</p>'+btn('privacy','Gérer mes données','alt')),
    erase:()=>panel('Mon appareil','Effacer cette partie ?','<p>Les épisodes, le planning et les réponses locales seront supprimés. Une sauvegarde exportée restera utilisable.</p>'+btn('confirmErase','Effacer sur cet appareil')),
    invalid
  };
  function go(page){
    if(page==='home'&&location.hash){try{history.replaceState(null,'',location.pathname+location.search)}catch{}}
    if(page==='home'&&unavailable){show(panel('Stockage local','Ta sauvegarde est indisponible.','<p>Utilise un navigateur autorisant le stockage ou restaure une copie depuis Mes données.</p>'+btn('privacy','Mes données'),false));return}
    view=page;show(pages[page]());
  }
  async function download(name,content,type){
    if(window.HMGN?.natif){
      const backup=type==='application/json';
      try{
        const file=new File([content],name,{type});
        await window.HMGN.partager({files:[file],title:backup?'Enregistrer ma partie':'Enregistrer ma séance'});
        return true;
      }catch(error){
        if(error.name!=='AbortError')toast('Impossible d’ouvrir le partage. Réessaie depuis ton téléphone.');
        return false;
      }
    }
    const a=document.createElement('a');a.download=name;
    const url=URL.createObjectURL(new Blob([content],{type}));a.href=url;
    document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);
    return true;
  }
  function calendar(){
    const d=s.plan.replaceAll('-',''),end=C.shift(s.plan,1).replaceAll('-','');
    const stamp=new Date().toISOString().replaceAll(/[-:]/g,'').slice(0,15)+'Z';
    download('hmg-seance.ics',['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//HMG Fitness//Casier//FR','BEGIN:VEVENT','UID:casier07-'+n()+'-'+d+'@hmgfitness.fr','DTSTAMP:'+stamp,'DTSTART;VALUE=DATE:'+d,'DTEND;VALUE=DATE:'+end,'SUMMARY:HMG Fitness – Ma séance','URL:https://hmgfitness.fr/','END:VEVENT','END:VCALENDAR',''].join('\r\n'),'text/calendar');
  }
  function stop(){
    const sound=$('sound');sound.onended=null;sound.ontimeupdate=null;sound.onerror=null;sound.pause();
    reading=false;
  }
  function play(){
    const sound=$('sound');
    const mark=paused=>{
      if(!$('playIcon'))return;
      $('playIcon').setAttribute('d',paused?'M6 3L21 12L6 21Z':'M4 3H10V21H4ZM14 3H20V21H14Z');
      const button=$('playIcon').closest('button');
      const label=paused?(reading?'Reprendre':button.dataset.label):'Pause';
      $('audioLabel').textContent=label;
    };
    const failure=()=>{stop();mark(true);toast('Audio indisponible. Le texte reste accessible.')};
    if(!sound.paused&&reading){sound.pause();mark(true);return}
    const start=()=>{mark(false);sound.play().catch(e=>{if(e.name!=='AbortError')failure()})};
    if(reading){start();return}
    const teaser=view==='preview'||view==='home',id=current+1,record=s.log[current];
    if(!record&&!teaser)return;
    const files=teaser?['extrait']:current?[id+(record.pick?'b':'a'),id]:[id];
    let elapsed=0;
    sound.pause();reading=true;
    function run(){
      const file=files.shift();
      if(!file){
        stop();mark(true);$('audioLabel').textContent='Réécouter';
        document.querySelectorAll('.wave i').forEach(el=>el.classList.remove('lit'));return;
      }
      sound.src=(window.hmgAudio||{})[file]||'js/voix/'+file+'.mp3';
      sound.ontimeupdate=()=>{
        if(!$('stamp')||!sound.duration)return;
        const t=sound.currentTime+elapsed, total=Number($('playIcon').closest('button').dataset.duration);
        $('stamp').textContent=timecode(Math.floor(t))+' / '+timecode(Math.round(total));
        const bars=document.querySelectorAll('.wave i');
        bars.forEach((el,j)=>el.classList.toggle('lit',j/bars.length<t/total));
      };
      sound.onended=()=>{elapsed+=sound.duration;run()};
      sound.onerror=failure;start();
    }
    run();
  }
  function openEpisode(i){
    current=i;view='episode';show(episode(i));
  }
  function route(){
    const hash=location.hash;
    if(hash.startsWith('#choix=')){
      link=C.decode(hash);view='pick';show(choose(false));return;
    }
    if(hash.startsWith('#retour=')){
      const token=hash.slice(8);
      try{history.replaceState(null,'',location.pathname+location.search)}catch{}
      if(!/^[A-F0-9]{12}$/.test(token)){go('invalid');return}
      receive(token);return;
    }
    if(!window.HMG_CIBLE&&!portable&&(hash.startsWith('#compte=')||/^#[a-z0-9-]{1,80}$/.test(hash)||new URLSearchParams(location.search).has('invite'))){
      location.replace('ancien.html'+location.search+hash);return;
    }
    go('home');
  }
  function local(){
    const data=C.invite(s);if(!data.ticket||!save(data))return;
    link={index:n()-1,keys:s.ticket.keys};view='local';
    show(panel('','Passe ton téléphone.',
      '<p>Laisse ton ami choisir sans regarder. La réponse disparaîtra dès qu’il aura fait son choix.</p>'+btn('localVote','À moi de choisir')));
  }
  function sendReply(i){
    if(!link||view!=='pick')return;
    reply=link.keys[i];view='sent';
    show(panel('','Envoie ta réponse.',
      '<p>Ton ami a besoin de ton lien pour découvrir ton choix à sa prochaine séance.</p>'+
      box(base+'#retour='+reply,'J’ai choisi ! Ouvre ce lien dans ton navigateur de jeu, ou saisis le code '+reply+'.')+'<p class="mini">Tu peux aussi lui donner ce code</p><div class="code">'+reply+'</div>'+text('home','Commencer ma propre partie'),false));
  }
  let pendingRestore,replyLocal=false;
  const actions={
    visit(){
      if(view!=='check')return;
      const updated=C.visit(s,today());
      if(!updated){go('home');return}
      if(!save(updated))return;
      openEpisode(n()-1);
      const sound=$('sound');sound.src=window.hmgFx||'js/casier.mp3';sound.volume=.42;sound.play().catch(()=>{});
    },
    listen(){ $('sound').volume=1;play() },
    create(){if(save(C.invite(s)))go('share')},
    local,localVote(){show(choose(true))},
    cancelTicket(){if(save({...s,ticket:null}))go('home')},
    copy:async()=>{
      try{await navigator.clipboard.writeText($('url').value);toast('Lien copié.')}
      catch{
        const field=document.createElement('textarea');
        field.id='url';field.value=$('url').value;field.readOnly=true;
        field.setAttribute('aria-label','Lien à copier');$('url').replaceWith(field);
        field.focus();field.select();toast('Sélectionne Copier dans le menu.');
      }},
    send:async()=>{try{await navigator.share({text:$('msg').value,url:$('url').value})}
      catch(e){if(e.name!=='AbortError')toast('Copie plutôt le lien.')}},
    result(){
      show(panel('Mon bilan','Huit séances plus tard…',box(base,'J’ai terminé les 8 épisodes de Casier 07 en '+new Set(s.log.map(e=>C.monday(e.date))).size+' semaines actives. À toi de jouer !')));},
    calendar,removePlan(){if(save({...s,plan:''}))go('home')},
    async backup(){if(await download('hmg-casier-07.json',JSON.stringify(s),'application/json'))toast('Garde ce fichier privé, il contient ta partie.')},
    confirmErase(){
      try{localStorage.removeItem(key);pendingRestore=null;link=null;load();go('home')}catch{toast('Suppression impossible dans ce navigateur.')}
    },
    restoreNow(){
      if(pendingRestore&&save(pendingRestore)){pendingRestore=null;go('home');toast('Partie restaurée.')}
    }
  };
  document.addEventListener('click',e=>{
    const button=e.target.closest('button[data-go]');
    if(!button)return;
    const id=button.dataset.go;
    if(/^ep[0-7]$/.test(id)){openEpisode(+id.slice(2));return}
    if(/^pick[01]$/.test(id)){sendReply(+id.at(-1));return}
    if(/^localPick[01]$/.test(id)&&view==='local'){receive(link.keys[+id.at(-1)]);return}
    if(Object.hasOwn(actions,id))actions[id]();
    else if(Object.hasOwn(pages,id))go(id);
  });
  document.addEventListener('submit',e=>{
    e.preventDefault();
    if(e.target.id==='planForm'){
      const d=$('date').value;
      if(d<next())return toast('Choisis une date disponible.');
      if(save({...s,plan:d})){go('plan');toast('Séance prévue le '+fmt(d)+'.')}
    }else if(e.target.id==='codeForm'){
      receive($('code').value.trim().split('#retour=').pop().replace(/[\s-]/g,'').toUpperCase());
    }
  });
  document.addEventListener('change',async e=>{
    if(e.target.id!=='restore')return;
    const file=e.target.files[0];if(!file)return;
    try{
      if(file.size>16000)throw Error();
      const raw=JSON.parse(await file.text());
      if(!C.valid(raw)||raw.log.some(x=>x.date>today()))throw Error();
      pendingRestore={...C.empty(),log:raw.log.map(({date,pick,via})=>({date,pick,via})),plan:raw.plan||'',ticket:raw.ticket?{keys:raw.ticket.keys,pick:raw.ticket.pick}:null};
      show(panel('Import','Remplacer la partie locale ?','<p>Cette sauvegarde contient '+raw.log.length+' séance(s). Ton historique actuel sera remplacé.</p>'+btn('restoreNow','Restaurer cette partie')));
    }catch{toast('Ce fichier ne contient pas une partie valide.')}
  });
  window.addEventListener('storage',e=>{if(e.key===key||e.key===null){load();if(!['pick','sent'].includes(view))go('home')}});
  window.addEventListener('hashchange',route);
  window.addEventListener('pageshow',e=>{if(e.persisted){load();route()}});
  window.addEventListener('hmg:retour-arriere',e=>{if(view!=='home'){e.preventDefault();go('home')}});
  let lastDay=today();
  document.addEventListener('visibilitychange',()=>{
    if(!document.hidden&&lastDay!==today()){lastDay=today();if(['home','check','plan'].includes(view))go('home')}
  });
  load();route();
  if(!portable&&!window.HMG_CIBLE&&'serviceWorker' in navigator)navigator.serviceWorker.register('./sw.js').catch(()=>{});
})();
