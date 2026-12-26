/* Pure rules. A visit is self-declared. No cash, no location, no client-side anti-cheat claims. */
const CasierCore = (() => {
  const pattern=/^[A-F0-9]{12}$/, jeton=/^[A-F0-9]{32}$/;
  // v : le secret du lien envoyé à l'ami. l : la clé, gardée par le joueur, qui relève la réponse.
  const relais=r=>!!r&&[r.v,r.l].every(x=>typeof x==='string'&&jeton.test(x))&&r.v!==r.l;
  function day(d=new Date()) {
    return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
  }
  function shift(date,n){
    const d=new Date(date+'T12:00:00'); d.setDate(d.getDate()+n); return day(d);
  }
  function monday(date){return shift(date,-((new Date(date+'T12:00:00').getDay()+6)%7))}
  function earliest(log,today){
    const last=log.at(-1)?.date;
    if(log.length>=8) return null;
    if(!last) return today;
    const week=monday(last);
    const next=log.filter(e=>e.date>=week).length>=2?shift(week,7):shift(last,1);
    return next>today?next:today;
  }
  function empty(){return {log:[],ticket:null,plan:''}}
  function valid(s){
    const date=d=>typeof d==='string' && /^\d{4}-\d\d-\d\d$/.test(d) && shift(d,0)===d;
    return s && Array.isArray(s.log) && s.log.length<=8 &&
      s.log.every((x,i)=>x && date(x.date) && (!i||x.date>s.log[i-1].date) && (!i||earliest(s.log.slice(0,i),x.date)===x.date) &&
        (i===0?x.pick===null&&x.via==='start':[0,1].includes(x.pick)&&['solo','friend'].includes(x.via))) &&
      (!s.plan || date(s.plan)) &&
      (!s.ticket || (s.log.length>0&&s.log.length<8&&Array.isArray(s.ticket.keys)&&s.ticket.keys.length===2 &&
        s.ticket.keys.every(x=>typeof x==='string' && pattern.test(x)) && s.ticket.keys[0]!==s.ticket.keys[1] &&
        [null,0,1].includes(s.ticket.pick) && (!s.ticket.net||relais(s.ticket.net))));
  }
  function secret(){
    return Array.from(crypto.getRandomValues(new Uint8Array(6)),x=>x.toString(16).padStart(2,'0')).join('').toUpperCase();
  }
  function invite(s){
    if(!s.log.length||s.log.length>=8 || s.ticket) return s;
    return {...s,ticket:{keys:[secret(),secret()],pick:null}};
  }
  function connect(s,net){
    if(!s.ticket||s.ticket.pick!==null||(net&&!relais(net)))return s;
    const {keys,pick}=s.ticket;
    return {...s,ticket:net?{keys,pick,net:{v:net.v,l:net.l}}:{keys,pick}};
  }
  function link(s){
    const t=s.ticket;
    return '#choix='+[s.log.length,...t.keys,...(t.net?[t.net.v]:[])].join('-');
  }
  function decode(hash){
    const m=/^#choix=([1-7])-([0-9A-F]{12})-([0-9A-F]{12})(?:-([0-9A-F]{32}))?$/.exec(hash);
    if(!m||m[2]===m[3])return null;
    return {index:Number(m[1])-1,keys:m.slice(2,4),vote:m[4]||null};
  }
  // Une partie venue d'ailleurs (fichier ou autre téléphone) : on ne garde que ce qu'on connaît.
  function restore(raw,today){
    if(!valid(raw)||raw.log.some(x=>x.date>today))return null;
    const t=raw.ticket;
    return {log:raw.log.map(({date,pick,via})=>({date,pick,via})),plan:raw.plan||'',
      ticket:t?{keys:[...t.keys],pick:t.pick,...(t.net?{net:{v:t.net.v,l:t.net.l}}:{})}:null};
  }
  function accept(s,code){
    const pick=s.ticket?.keys.indexOf(code);
    if(!s.ticket||s.ticket.pick!==null||!pattern.test(code)||pick<0)return null;
    return {...s,ticket:{keys:s.ticket.keys,pick}};
  }
  function visit(s,date,random=Math.random){
    if(earliest(s.log,date)!==date)return null;
    const pick=s.ticket?.pick;
    const entry={date,pick:s.log.length?(pick??Number(random()>=0.5)):null,via:!s.log.length?'start':pick==null?'solo':'friend'};
    return {...s,log:[...s.log,entry],ticket:null,plan:''};
  }
  return {day,shift,monday,earliest,empty,valid,invite,connect,link,decode,restore,accept,visit};
})();
if(typeof module!=='undefined')module.exports=CasierCore;
