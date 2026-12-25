'use strict';
(() => {
  const C=CasierCore, $=id=>document.getElementById(id);
  const stage=$('stage'), key='hmg-casier-s1', portable=location.protocol==='file:';
  const base=window.HMG_CIBLE==='appli'||portable?'https://hmgfitness.fr/':location.origin+location.pathname;
  let s=C.empty(),view='home',current=0,link=null,reply='',notice,reading=false;
  const n=()=>s.log.length, two=v=>String(v).padStart(2,'0'), today=()=>C.day(), next=()=>C.earliest(s.log,today());
  const fmt=d=>new Date(d+'T12:00:00').toLocaleDateString('fr-FR',{weekday:'long',day:'numeric',month:'long'});
  const esc=v=>String(v).replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
  const btn=(id,label,style='')=>'<button class="act '+style+'" data-go="'+id+'">'+label+'<i aria-hidden="true">→</i></button>';
  const text=(id,label)=>'<button class="text" data-go="'+id+'">'+label+'</button>';
  const panel=(name,title,content,back=true)=>'<section class="panel"><div class="kicker">'+name+'</div><h1>'+title+'</h1>'+content+(back?text('home','Retour à l’accueil'):'')+'</section>';
  const progress=()=>'<div class="steps" aria-hidden="true">'+episodes.map((_,i)=>'<span class="'+(i<n()?'ok':i===n()?'next':'')+'"></span>').join('')+'</div><div class="row"><span>'+n()+' / 8 épisodes</span><span>'+s.log.filter(e=>e.date>=C.monday(today())).length+' / 2 cette semaine</span></div>';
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
    stop();stage.innerHTML=html;stage.focus({preventScroll:true});window.scrollTo(0,0);
  }
  function home(){
    const wait=next()!==today(),ready=s.ticket?.pick!=null;
    const planned=s.plan&&s.plan>=today()&&s.plan>=next()?s.plan:'';
    const art='<div class="art"><img src="img/casier-07.webp" alt="Un casque orange suspendu à la porte entrouverte du casier 07"><span class="badge">'+(n()===8?'Saison terminée':n()?'Prochain épisode · '+two(n()+1):'Saison 01 · Le lundi qui recommence')+'</span></div>';
    let body;
    if(!n()){
      body='<div class="kicker">La série qui se joue à la salle</div><h1 class="poster">CASIER <em>07</em></h1><p class="lead">À chaque séance, ouvre un épisode. Un ami peut choisir la suite en secret. Tu découvriras sa décision à ton prochain passage.</p><div class="meta"><span>8 épisodes</span><span>Solo ou duo</span><span>Gratuit</span></div>'+
        btn('check','Je suis à la salle')+btn('preview','Découvrir la série','alt')+text('plan','Planifier ma première séance');
    }else if(n()===8){
      body='<div class="kicker">Casier 07 · Épilogue</div><h1>Enfin mardi.</h1><p class="lead">Huit séances. Deux signatures sur la porte. Une boucle refermée.</p>'+progress()+btn('finish','Voir mon bilan')+btn('log','Revivre la saison','alt');
    }else{
      body='<div class="kicker">Casier 07 · Épisode '+two(n()+1)+'</div><h1>'+(ready?'Ton complice a choisi.':wait?'La suite est sous clé.':'Le casier t’attend.')+'</h1><p class="lead">'+(wait?'Prochaine ouverture possible le '+fmt(next())+'. Tes épisodes restent acquis.':ready?'Déclare ta séance pour découvrir son choix.':'Une nouvelle visite, un nouvel indice.')+'</p>'+progress()+
        (planned?'<p class="mini">Rendez-vous prévu le '+fmt(planned)+'.</p>':'')+
        (wait?btn('plan',planned?'Déplacer ma séance':'Planifier ma séance'):btn('check','Je suis à la salle'))+
        (ready?'':s.ticket?btn('answer','J’ai reçu une réponse','alt')+text('share','Retrouver mon invitation'):btn('invite','Confier la suite à un ami','alt'))+
        '<div class="tabs"><button data-go="log">Mes épisodes</button>'+(!wait?'<button data-go="plan">Décaler ma séance</button>':'')+'<button data-go="recap">Bilan</button></div>';
    }
    if(!n()&&planned)body+='<p class="mini">Séance prévue le '+fmt(planned)+'.</p>';
    return '<section class="hero">'+art+'<div class="main">'+body+'</div></section>';
  }
  function check(){
    if(next()!==today())return home();
    return panel('Séance '+two(n()+1)+' / 08','Tu es sur place ?',
      '<p class="lead">Cette visite débloque un épisode. Pas de GPS ni de photo. Une seule ouverture par jour et deux par semaine, du lundi au dimanche.</p>'+
      (s.ticket&&s.ticket.pick==null?'<div class="card"><h3>Invitation en attente</h3><p>Si tu continues en solo, le hasard décidera et la réponse de ton ami ne sera plus acceptée.</p>'+btn('answer','Entrer sa réponse','alt')+'</div>':'')+
      btn('visit',s.ticket&&s.ticket.pick==null?'Continuer sans réponse':'Valider ma séance')+text('plan','Pas encore, je planifie'));
  }
  function player(){
    return '<button class="sound" data-go="listen" aria-label="Écouter l’épisode"><svg viewBox="0 0 24 24" aria-hidden="true"><path id="playIcon" d="M5 2L22 12L5 22Z"/></svg><span class="wave">'+Array.from({length:39},(_,i)=>'<i style="height:'+(20+Math.abs(Math.sin(i*31.23+1)*Math.cos(i*.51))*80)+'%"></i>').join('')+'</span><time id="stamp">Écouter</time></button>';
  }
  function episode(i){
    const e=episodes[i],visit=s.log[i];
    if(!e||!visit)return home();
    const lines=i?[e.paths[visit.pick],...e.lines]:e.lines;
    return panel('Épisode '+two(i+1)+' / 08 · '+(visit.via==='friend'?'Choix du complice':i?'Tirage solo':'Premier passage'),e.title,
      (i===5?'<div class="note">La ligne se coupe. Un message écrit apparaît.</div>':player())+
      '<article class="scene">'+lines.map(l=>'<p>'+l+'</p>').join('')+'</article>'+
      (i===7?'<p class="note">'+(s.log[6].pick===0?'C’est toi qui as passé le dernier appel.':'Ton binôme a tenu parole et passé le dernier appel.')+'</p>'+btn('finish','Voir ma fin et mon bilan'):i===n()-1&&!s.ticket?btn('invite','Un ami choisit la suite')+text('home','Continuer en solo au prochain passage'):btn('log','Mes épisodes')),i!==n()-1||!!s.ticket);
  }
  function prepare(){
    if(!n()||n()===8)return home();
    if(s.ticket)return share();
    return panel('Mode duo','À qui fais-tu confiance ?',
      '<p>Envoie un lien privé. Ton ami choisit entre deux pistes sans créer de compte et te renvoie un code. Ouvre sa réponse ici avant ta prochaine séance.</p><p class="note">Seule la première réponse reçue sur cet appareil compte. Le lien révèle le numéro de l’épisode, jamais ta salle ou tes horaires.</p>'+
      btn('create','Créer mon invitation')+text('local','Mon ami est à côté de moi'));
  }
  function share(){
    if(!s.ticket||s.ticket.pick!=null)return home();
    const url=base+'#choix='+n()+'-'+s.ticket.keys.join('-');
    return panel('Invitation · Épisode '+two(n()+1),'À ton complice de jouer.',
      '<p>Partage ce lien avec un seul ami. Demande-lui de te renvoyer sa réponse par message. Garde ce navigateur pour la recevoir.</p>'+
      box(url,'Choisis la suite de mon histoire sur HMG Fitness, puis renvoie-moi le code.')+btn('answer','Entrer sa réponse','alt')+text('revoke','Annuler cette invitation'));
  }
  function box(url,msg){
    return '<div class="card"><label>Lien privé<input id="url" type="text" readonly value="'+esc(url)+'"></label><input id="msg" type="hidden" value="'+esc(msg)+'"><div class="controls"><button class="act" data-go="copy">Copier le lien</button>'+(navigator.share?'<button class="act alt" data-go="send">Partager</button>':'')+'</div></div>';
  }
  function choose(local){
    if(!link)return invalid();
    const e=episodes[link.index];
    return panel('Rôle · Complice',e.question,
      '<p>'+esc(e.lines.at(-1))+'</p><p class="mini">'+(local?'Le joueur doit détourner le regard.':'Choisis en secret, puis renvoie le code au joueur. Aucun compte nécessaire.')+'</p>'+
      e.options.map((o,i)=>btn((local?'localPick':'pick')+i,o,i?'alt':'')).join(''),false);
  }
  function answer(){
    return panel('Réponse privée','Sceller le choix',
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
    if(save(data))go('sealed');
  }
  function invalid(){return panel('Lien privé','Lien incomplet','<p>Demande à ton ami de renvoyer le lien entier, y compris la partie après le signe #.</p>')}
  function plan(){
    if(!next())return home();
    const d=s.plan>=next()?s.plan:next();
    return panel('Mon rythme','Prochaine séance',
      '<p>Un imprévu ? Change la date quand tu veux. Tes épisodes restent disponibles.</p><form id="planForm"><label>Date de passage<input id="date" type="date" min="'+next()+'" value="'+d+'" required></label><button class="act">Enregistrer la date</button></form>'+
      (s.plan&&s.plan>=next()?btn('calendar','Ajouter au calendrier','alt')+text('removePlan','Retirer la date prévue'):'')+
      '<p class="mini">La date est conservée sur cet appareil. Si tu importes un rappel, toute modification se fait aussi dans ton calendrier.</p>');
  }
  function historyView(){
    return panel('Journal','Mes épisodes',progress()+'<section class="list">'+episodes.map((e,i)=>{
      const x=s.log[i];
      return '<button class="line" '+(x?'data-go="ep'+i+'"':'disabled')+'><b>'+two(i+1)+'</b>'+(x?e.title:'Sous clé')+'<span>'+(x?fmt(x.date):'Verrouillé')+'</span></button>';
    }).join('')+'</section>');
  }
  function stats(finish){
    const count=s.log.filter(e=>e.via==='friend').length;
    return panel('Bilan · Saison 01',finish?(s.log.at(-1).pick?'La porte de mardi':'Le dimanche retrouvé'):'Ta progression',
      '<div class="card"><h2>'+n()+' / 8 séances</h2><p>'+count+' choix de complice · '+new Set(s.log.map(e=>C.monday(e.date))).size+' semaine(s) active(s)</p>'+progress()+'</div>'+
      (finish?'<p>La boucle est refermée. À qui confieras-tu le prochain mystère ?</p>'+btn('result','Partager mon bilan')+btn('survey','Donner mon avis sur une saison 2','alt'):'')+
      btn('log','Revoir mes épisodes','alt')+text('backup','Sauvegarder ma progression'));
  }
  function privacy(){
    return panel('HMG Fitness','Mes données','<p>Ta progression, les dates déclarées, tes préférences et tes codes sont enregistrés dans ce navigateur. Aucun compte, GPS, pixel publicitaire ni accès à tes contacts. Effacer les données du navigateur peut effacer ta partie.</p><p>Les codes circulent dans la partie du lien après # et dans la messagerie que tu choisis. Toute personne avec le lien peut répondre. Les choix sont masqués dans l’interface, sans protection contre l’inspection du téléphone.</p><p>GitHub Pages héberge les fichiers publics et peut traiter les données techniques de connexion. HMG ne reçoit aucun bilan automatiquement.</p><a href="mailto:contact@hmgfitness.fr">contact@hmgfitness.fr</a>'+
      btn('backup','Exporter ma partie','alt')+'<label>Restaurer une sauvegarde JSON<input type="file" id="restore" accept="application/json,.json"></label>'+text('erase','Effacer ma partie sur cet appareil'));
  }
  const pages={
    home,check,preview:()=>panel('Prologue · Dimanche','Ton numéro t’appelle.',
      '<article class="scene"><p>Ta salle ferme à 22 heures. À 22 h 03, ton téléphone vibre. Un message vocal. L’expéditeur, c’est toi.</p><p class="note">« Quand tu arriveras demain, le casier 07 va sonner. Décroche. Et surtout, ne me crois pas. »</p><p>Le fichier est daté de lundi. Lundi prochain.</p></article><p class="mini">Extrait du premier épisode · 14 secondes</p>'+player()+btn('check','Je suis à la salle')+btn('plan','Choisir une date','alt')),
    invite:prepare,share,answer,plan,log:historyView,privacy,recap:()=>stats(false),finish:()=>stats(true),
    sealed:()=>panel('Choix scellé','Le secret est gardé.','<p>Rendez le téléphone au joueur. La réponse sera révélée à la prochaine séance, même si elle est décalée.</p>'+btn('home','Revenir au casier'),false),
    revoke:()=>panel('Invitation','Annuler le lien ?','<p>Les codes déjà envoyés ne pourront plus être utilisés pour cette partie.</p>'+btn('cancelTicket','Oui, annuler le lien')),
    survey:()=>panel('Avis facultatif','Une deuxième saison à 3,99 € ?','<p>Prix envisagé pour huit nouveaux épisodes. Aucun paiement. Tu peux envoyer ton avis par e-mail à HMG. Ton adresse sera visible si tu décides d’envoyer le message.</p>'+
      ['Oui, ce prix me convient','Je préfère une saison gratuite','Je ne continuerais pas'].map((l,i)=>'<a class="act '+(i?'alt':'')+'" href="mailto:contact@hmgfitness.fr?subject=Casier%2007%20-%20saison%202&body='+encodeURIComponent(l)+'">'+l+'</a>').join('')),
    help:()=>panel('Saison 01','Comment jouer ?','<h2>1. Passe à la salle</h2><p>Déclare ta présence à ton arrivée. Le casier est fictif. Tu n’as rien à ouvrir sur place. Lis ou écoute l’épisode avant de t’entraîner.</p><h2>2. Choisis ton rythme</h2><p>Un épisode par jour, deux par semaine au maximum. Le compteur hebdomadaire repart le lundi. Une absence n’efface rien.</p><h2>3. Invite un complice</h2><p>Partage un lien et récupère sa réponse dans ton navigateur habituel. Vous pouvez aussi jouer sur un seul écran. En solo, le hasard choisit.</p><h2>Garde ta partie</h2><p>Ajoute ce site à ton écran d’accueil avant de commencer. Pour changer de navigateur, exporte puis restaure ta partie dans « Mes données ».</p>'+btn('privacy','Gérer mes données','alt')),
    erase:()=>panel('Mon appareil','Effacer cette partie ?','<p>Les épisodes, le planning et les réponses locales seront supprimés. Une sauvegarde exportée restera utilisable.</p>'+btn('confirmErase','Effacer sur cet appareil')),
    invalid
  };
  function go(page){
    if(page==='home'&&location.hash){try{history.replaceState(null,'',location.pathname+location.search)}catch{}}
    if(page==='home'&&unavailable){show(panel('Stockage local','Ta sauvegarde est indisponible.','<p>Utilise un navigateur autorisant le stockage ou restaure une copie depuis Mes données.</p>'+btn('privacy','Mes données'),false));return}
    view=page;show(pages[page]());
  }
  function download(name,content,type){
    const a=document.createElement('a');a.download=name;
    const url=URL.createObjectURL(new Blob([content],{type}));a.href=url;
    document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);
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
      $('playIcon').setAttribute('d',paused?'M5 2L22 12L5 22Z':'M4 3H10V21H4ZM14 3H20V21H14Z');
      $('playIcon').closest('button').setAttribute('aria-label',paused?'Écouter l’épisode':'Pause');
    };
    const failure=()=>{stop();mark(true);toast('Audio indisponible. Le texte reste accessible.')};
    if(!sound.paused&&reading){sound.pause();mark(true);return}
    const start=()=>{mark(false);sound.play().catch(e=>{if(e.name!=='AbortError')failure()})};
    if(reading){start();return}
    const teaser=view==='preview',id=current+1,record=s.log[current];
    if(!record&&!teaser)return;
    const files=teaser?['extrait']:current?[id+(record.pick?'b':'a'),id]:[id];
    let elapsed=0;
    sound.pause();reading=true;
    function run(){
      const file=files.shift();
      if(!file){
        stop();mark(true);$('stamp').textContent='Réécouter';return;
      }
      sound.src=(window.hmgAudio||{})[file]||'js/voix/'+file+'.mp3';
      sound.ontimeupdate=()=>{
        if(!$('stamp')||!sound.duration)return;
        const t=Math.floor(sound.currentTime+elapsed);
        $('stamp').textContent=Math.floor(t/60)+':'+two(t%60);
        const ratio=(sound.currentTime/sound.duration+(files.length?0:2))/3;
        document.querySelectorAll('.wave i').forEach((el,j)=>el.classList.toggle('lit',j/39<(current&&!teaser?ratio:sound.currentTime/sound.duration)));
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
    show(panel('Mode duo','Passe ton téléphone.',
      '<p>Détourne le regard. Ton complice peut lire le dilemme et choisir une piste. La décision sera cachée dès la validation.</p>'+btn('localVote','Je suis le complice')));
  }
  function sendReply(i){
    if(!link||view!=='pick')return;
    reply=link.keys[i];view='sent';
    show(panel('Complice · Dernière étape','Renvoie ce code.',
      '<p>Ton choix reste caché. Envoie le code ou le lien de réponse au joueur. Seule sa première réponse enregistrée comptera.</p><div class="code">'+reply+'</div>'+
      box(base+'#retour='+reply,'J’ai choisi ! Ouvre ce lien dans ton navigateur de jeu, ou saisis le code '+reply+'.')+btn('home','Commencer ma propre partie','alt'),false));
  }
  let pendingRestore;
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
      catch{$('url').focus();$('url').select();toast('Sélectionne Copier dans le menu.')}},
    send:async()=>{try{await navigator.share({text:$('msg').value,url:$('url').value})}
      catch(e){if(e.name!=='AbortError')toast('Copie plutôt le lien.')}},
    result(){
      show(panel('Mon bilan','Huit séances plus tard…',box(base,'J’ai terminé les 8 épisodes de Casier 07 en '+new Set(s.log.map(e=>C.monday(e.date))).size+' semaines actives. À toi de jouer !')));},
    calendar,removePlan(){if(save({...s,plan:''}))go('home')},
    backup(){download('hmg-casier-07.json',JSON.stringify(s),'application/json');toast('Garde ce fichier privé, il contient ta partie.')},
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
