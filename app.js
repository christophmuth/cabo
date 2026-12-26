{
/*CALC*/
const ED={e1:{pen:5,low:true,once:false,kami:true,last:false,deck:false},e2:{pen:10,low:false,once:true,kami:true,last:true,deck:true}};
// Eine Runde: r={s:{id:Summe}, c:id|null, k:id|null}
function points(ids,r,R){
  const out={};
  if(R.kami&&r.k){for(const i of ids)out[i]=i===r.k?0:50;return out}
  const min=Math.min(...ids.map(i=>r.s[i])),hit=r.c&&r.s[r.c]===min;
  for(const i of ids){const v=r.s[i];
    out[i]=i===r.c?(hit?0:v+R.pen):(R.low&&!hit&&v===min?0:v)}
  return out;
}
function replay(ids,rounds,R){
  const tot={},used={},log=[];let end=-1;
  for(const i of ids){tot[i]=0;used[i]=false}
  rounds.forEach((r,n)=>{
    if(end>=0)return;
    const p=points(ids,r,R),reset=[];
    for(const i of ids){tot[i]+=p[i];if(tot[i]===100&&!(R.once&&used[i])){tot[i]=50;used[i]=true;reset.push(i)}}
    log.push({p,reset,tot:{...tot}});
    if(ids.some(i=>tot[i]>100))end=n;
  });
  let win=[];
  if(end>=0){const m=Math.min(...ids.map(i=>tot[i]));win=ids.filter(i=>tot[i]===m);
    if(R.last&&win.length>1){const p=log[end].p,l=Math.min(...win.map(i=>p[i]));win=win.filter(i=>p[i]===l)}}
  let next=[];
  if(log.length&&end<0){const r=rounds[log.length-1],L=log[log.length-1];
    if(R.kami&&r.k)next=[r.k];
    else{const m=Math.min(...ids.map(i=>L.p[i]));next=ids.filter(i=>L.p[i]===m);
      if(next.length>1&&!R.last){const t=Math.min(...next.map(i=>tot[i]));next=next.filter(i=>tot[i]===t)}}}
  return{tot,used,log,end,win,next};
}
/*END*/
const $=i=>document.getElementById(i),esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';'),clone=o=>JSON.parse(JSON.stringify(o));
const KEY='cabo-spiel-v1',KD='cabo-entwurf-v1',load=k=>{try{return JSON.parse(localStorage.getItem(k))}catch{return null}},store=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch{sync('Achtung: Dieser Browser speichert nichts. Beim Schließen geht der Spielstand verloren.')}};
const empty=()=>({t:0,players:[],rules:{...ED.e1},rounds:[],wins:{}}),blank=()=>({s:{},c:undefined,k:null,edit:-1});
let S=empty(),D=blank(),F=null,timer,undo;
// D.c: undefined = noch nicht gewählt, null = niemand
const fix=s=>{if(s.rules.deck===undefined)s.rules.deck=!!s.rules.last;return s};
const ids=()=>S.players.map(p=>p.id),nm=i=>S.players.find(p=>p.id===i)?.name??'?',list=a=>a.length<2?a.join(''):a.slice(0,-1).join(', ')+' und '+a.at(-1);
const calc=()=>replay(ids(),S.rounds,S.rules);
const keep=()=>store(KD,{...D,none:D.c===null});

function toast(t,fn){const b=$('toast');b.hidden=false;b.firstElementChild.textContent=t;b.lastElementChild.hidden=!fn;undo=fn;clearTimeout(timer);timer=setTimeout(()=>b.hidden=true,fn?9000:5000)}
$('toast').lastElementChild.onclick=()=>{$('toast').hidden=true;undo?.()};
function ask(t,y,fn){$('atext').textContent=t;$('yes').textContent=y;$('yes').onclick=()=>{$('ask').close();fn()};$('ask').showModal()}
$('no').onclick=()=>$('ask').close();

function commit(){S.t=Math.max(Date.now(),S.t+1);store(KEY,{S})}
const sync=t=>$('sync').textContent=t;

function render(){
  const on=S.players.length>1,setup=!!F||!on;
  if(setup&&!F)F={players:[0,1,2].map(()=>({id:uid(),name:''})),rules:{...S.rules},fresh:true};
  $('head').className=setup&&F.fresh?'start':'';
  $('setup').hidden=!setup;$('play').hidden=$('log').hidden=setup;$('openset').hidden=setup;
  if(setup){$('board').innerHTML='';$('lead').innerHTML=F.fresh?'<h1>Neues Spiel</h1><p>Ausgabe wählen, Namen in Sitzreihenfolge eintragen, losspielen.</p>':'<h1>Einstellungen</h1><p>Geänderte Regeln gelten auch für schon gespielte Runden.</p>';drawSetup();return}
  drawBoard();drawEntry();drawLog();
}
const uid=()=>'p'+Math.random().toString(36).slice(2,8);

/* Einrichten */
const OPT=[['low','Die niedrigste Summe zählt 0, auch ohne Cabo-Ruf'],['kami','Kamikaze: zweimal 12 und zweimal 13 ergibt 0, alle anderen bekommen 50'],['once','Genau 100 auf 50: nur einmal pro Person'],['last','Gleichstand am Ende: die letzte Runde entscheidet'],['deck','Runde endet auch ohne Cabo-Ruf, wenn der Stapel leer ist']];
function drawSetup(){
  const can=F.fresh||!S.rounds.length;
  $('names').innerHTML=F.players.map((p,i)=>`<div class="pl"><input type="text" id="n${i}" maxlength="16" autocomplete="off" aria-label="Name ${i+1}" placeholder="Name ${i+1}" value="${esc(p.name)}">${can&&F.players.length>2?`<button data-rm="${i}" aria-label="Zeile ${i+1} entfernen" style="padding:0;font-size:22px">×</button>`:''}</div>`).join('');
  $('addp').hidden=!can||F.players.length>=8;$('setmore').hidden=F.fresh&&!S.players.length;$('fresh').hidden=F.fresh;
  $('begin').textContent=F.fresh?'Spiel starten':'Speichern';drawRules();
}
function drawRules(){
  for(const e in ED)$(e).setAttribute('aria-pressed',Object.keys(ED[e]).every(k=>ED[e][k]===F.rules[k]));
  $('opts').innerHTML=`<div class="opt" style="cursor:default"><span>Strafpunkte bei falschem Cabo</span>${[5,10].map(n=>`<button id="pen${n}" data-pen="${n}" aria-pressed="${F.rules.pen===n}">${n}</button>`).join('')}</div>`+OPT.map(([k,t])=>`<label class="opt"><input type="checkbox" id="o-${k}" data-o="${k}" ${F.rules[k]?'checked':''}><span>${t}</span></label>`).join('');
}
$('names').oninput=e=>{F.players[+e.target.id.slice(1)].name=e.target.value;$('smsg').textContent=''};
$('names').onkeydown=e=>{if(e.key==='Enter'){const n=$('n'+(+e.target.id.slice(1)+1));n?n.focus():$('begin').focus()}};
$('names').onclick=e=>{const b=e.target.closest('[data-rm]');if(b){F.players.splice(+b.dataset.rm,1);drawSetup()}};
$('addp').onclick=()=>{F.players.push({id:uid(),name:''});drawSetup();$('n'+(F.players.length-1)).focus()};
for(const e in ED)$(e).onclick=()=>{F.rules={...ED[e]};drawRules()};
$('opts').onclick=e=>{const p=e.target.dataset.pen;if(p){F.rules.pen=+p;drawRules()}};
$('opts').onchange=e=>{F.rules[e.target.dataset.o]=e.target.checked;for(const x in ED)$(x).setAttribute('aria-pressed',Object.keys(ED[x]).every(k=>ED[x][k]===F.rules[k]))};
$('begin').onclick=()=>{
  let pl=F.players.map(p=>({id:p.id,name:p.name.trim()}));
  if(F.fresh||!S.rounds.length)pl=pl.filter(p=>p.name);
  const low=pl.map(p=>p.name.toLowerCase());
  const m=pl.length<2?'Bitte mindestens zwei Namen eintragen.':low.includes('')?'Bitte alle Namen ausfüllen.':new Set(low).size<low.length?'Zwei Namen sind gleich. Bitte unterscheidbar machen.':'';
  $('smsg').textContent=m;if(m)return;
  if(F.fresh){S={...empty(),t:S.t,players:pl,rules:F.rules};D=blank()}else{S.players=pl;S.rules=F.rules;if(!S.rules.kami)D.k=null}
  F=null;keep();
  commit();render();scrollTo(0,0);
};
$('back').onclick=()=>{F=null;render()};
$('openset').onclick=()=>{F={players:clone(S.players),rules:{...S.rules},fresh:false};render();scrollTo(0,0)};
const freshen=()=>{F={players:clone(S.players),rules:{...S.rules},fresh:true};render();scrollTo(0,0)};
$('fresh').onclick=()=>S.rounds.length?ask('Laufendes Spiel abbrechen? Der Spielstand wird gelöscht, sobald du das neue Spiel startest.','Ja, neu beginnen',freshen):freshen();

/* Rangliste */
function story(C){
  const n=C.log.length-1,r=S.rounds[n],L=C.log[n],a=[];
  if(S.rules.kami&&r.k)a.push(`Kamikaze von ${nm(r.k)}! Alle anderen bekommen 50 Punkte.`);
  else if(r.c)a.push(L.p[r.c]===0&&r.s[r.c]===Math.min(...ids().map(i=>r.s[i]))?`${nm(r.c)} rief Cabo und lag richtig: 0 Punkte.`:`${nm(r.c)} rief Cabo und lag daneben: ${r.s[r.c]} + ${S.rules.pen} Punkte.`);
  if(L.reset.length)a.push(`Genau 100: ${list(L.reset.map(nm))} zurück auf 50!`);
  return a.join(' ');
}
function drawBoard(){
  const C=calc(),n=C.log.length,o=ids().sort((a,b)=>C.tot[a]-C.tot[b]),best=C.tot[o[0]];
  let h,t;
  if(C.end>=0){h=C.win.length>1?`${list(C.win.map(nm))} teilen sich den Sieg`:`${nm(C.win[0])} gewinnt!`;t=story(C)}
  else if(!n){h='Los geht’s';t='Wer Runde 1 beginnt, entscheidet ihr selbst.'}
  else{h=C.next.length>1?`${C.next.map(nm).join(' oder ')} beginnt`:`${nm(C.next[0])} beginnt`;
    t=story(C)+(C.next.length>1?(S.rules.last?' Gleichstand: Es beginnt, wer näher am letzten Startspieler sitzt.':' Gleichstand: Das Los entscheidet.'):'')}
  $('lead').innerHTML=`<h1>${esc(h)}</h1><p>${esc(t)}</p>`;
  $('board').innerHTML=o.map(i=>{const v=C.tot[i],w=S.wins[i]||0,x=[];
    if(w)x.push(w+(w>1?' Siege':' Sieg'));if(C.end<0&&v<100&&n&&!(S.rules.once&&C.used[i])&&v>=50)x.push(`noch ${100-v} bis genau 100`);if(S.rules.once&&C.used[i])x.push('100er-Regel verbraucht');if(v>100)x.push('über 100');
    return`<div class="p ${n&&(C.end>=0?C.win.includes(i):v===best)?'first':''}"><b>${esc(nm(i))}</b><span class="big">${v}</span><div class="bar"><i style="width:${Math.min(100,v)}%"></i></div>${x.length?`<small>${x.join(', ')}</small>`:''}</div>`}).join('');
}

/* Eingabe */
function drawEntry(){
  const C=calc(),ed=D.edit>=0,over=C.end>=0&&!ed;
  $('entry').hidden=over;$('win').hidden=!over;
  if(over){$('wtitle').textContent=`Spiel zu Ende nach ${C.end+1} ${C.end?'Runden':'Runde'}`;const x=ids().filter(i=>C.tot[i]>100).map(nm);$('wtext').textContent=`${list(x)} ${x.length>1?'haben':'hat'} die 100 überschritten. Vertippt? Unten lässt sich jede Runde korrigieren.`;return}
  title();$('edbtns').hidden=!ed;$('score').textContent=ed?'Korrektur speichern':'Runde werten';
  $('rows').innerHTML=S.players.map((p,i)=>`<div class="e"><label for="s${i}">${esc(p.name)}<span class="res" id="r${i}"></span></label><input type="text" inputmode="numeric" pattern="[0-9]*" maxlength="3" autocomplete="off" id="s${i}" placeholder="–" value="${D.s[p.id]??''}"><div class="row"><button data-c="${i}">Rief Cabo</button><button data-k="${i}" ${S.rules.kami?'':'hidden'}>Kamikaze</button><button data-z="${i}">Karten …</button></div></div>`).join('');
  live();
}
function title(){const ed=D.edit>=0;$('etitle').textContent=ed?`Runde ${D.edit+1} korrigieren`:`Runde ${S.rounds.length+1}`;$('ehint').textContent='Summe der offenen Karten eintragen, ohne Strafpunkte. Den Rest rechnet die App.'}
const full=()=>ids().every(i=>Number.isInteger(D.s[i]));
function live(){
  $('nobody').hidden=!S.rules.deck;if(!S.rules.deck&&D.c===null)D.c=undefined;
  const I=ids(),k=S.rules.kami&&D.k,ok=!!k||(full()&&D.c!==undefined),p=ok?points(I,D,S.rules):null;
  S.players.forEach((q,i)=>{
    document.querySelector(`[data-c="${i}"]`).setAttribute('aria-pressed',D.c===q.id);
    document.querySelector(`[data-k="${i}"]`).setAttribute('aria-pressed',D.k===q.id);
    const r=$('r'+i),bad=p&&!k&&D.c===q.id&&p[q.id]>0;
    r.className='res'+(bad?' bad':'');
    r.textContent=!p?(D.s[q.id]===50&&S.rules.kami?'50: Kamikaze?':''):bad?`${D.s[q.id]} + ${S.rules.pen} = ${p[q.id]} Punkte`:p[q.id]+(p[q.id]===1?' Punkt':' Punkte')});
  $('nobody').setAttribute('aria-pressed',D.c===null);
  $('score').disabled=!ok;
  const miss=I.filter(i=>!Number.isInteger(D.s[i])).map(nm);
  $('emsg').textContent=ok?'':miss.length?`Es fehlt noch: ${list(miss)}`:'Wer hat Cabo gerufen?';
}
$('rows').oninput=e=>{const i=+e.target.id.slice(1),v=e.target.value.replace(/\D/g,'');e.target.value=v;const id=S.players[i].id;if(v==='')delete D.s[id];else D.s[id]=+v;keep();live()};
$('rows').onkeydown=e=>{if(e.key==='Enter'){const n=$('s'+(+e.target.id.slice(1)+1));n?n.focus():e.target.blur()}};
$('rows').onclick=e=>{const d=e.target.dataset;if(d.c!==undefined){const id=S.players[d.c].id;D.c=D.c===id?undefined:id}else if(d.k!==undefined){const id=S.players[d.k].id;D.k=D.k===id?null:id;if(D.k){D.s[id]=50;$('s'+d.k).value=50}}else if(d.z!==undefined){const i=+d.z,id=S.players[i].id;return pick('Karten von '+S.players[i].name,(s,k)=>{D.s[id]=s;if(k)D.k=id;else if(D.k===id)D.k=null;$('s'+i).value=s;keep();live()})}else return;keep();live()};
$('nobody').onclick=()=>{D.c=D.c===null?undefined:null;keep();live()};
$('score').onclick=()=>{
  const s={};for(const i of ids())s[i]=D.s[i]??null;
  const r={s,c:D.c??null,k:D.k||null},ed=D.edit;
  if(ed>=0)S.rounds[ed]=r;else S.rounds.push(r);
  D=blank();keep();commit();render();
  const C=calc();if(C.end>=0&&C.end<S.rounds.length-1)toast(`Das Spiel endet jetzt schon in Runde ${C.end+1}. Spätere Runden zählen nicht.`);
  $('head').scrollIntoView();
};
$('cancel').onclick=()=>{D=blank();keep();render()};
$('del').onclick=()=>{const i=D.edit,r=S.rounds[i];S.rounds.splice(i,1);D=blank();keep();commit();render();toast(`Runde ${i+1} gelöscht.`,()=>{S.rounds.splice(i,0,r);commit();render()})};
function restart(){const C=calc();if(C.end<0)return;C.win.forEach(i=>S.wins[i]=(S.wins[i]||0)+1)}
$('again').onclick=()=>{restart();S.rounds=[];D=blank();keep();commit();render();$('head').scrollIntoView()};
$('newp').onclick=freshen;

/* Karten antippen */
let hand=[],done;
$('keys').innerHTML=Array.from({length:14},(_,i)=>`<button data-v="${i}">${i}</button>`).join('');
function pick(t,fn){done=fn;hand=[];$('ctitle').textContent=t;drawHand();$('cards').showModal()}
function drawHand(){const s=hand.reduce((a,b)=>a+b,0);$('picked').innerHTML=hand.length?hand.map((v,i)=>`<button data-x="${i}" aria-label="${v} entfernen">${v} ×</button>`).join(''):'<span class="note">Karten der Reihe nach antippen.</span>';$('take').textContent=isK()?'Kamikaze übernehmen':`Summe ${s} übernehmen`;$('take').disabled=!hand.length;
  for(const b of $('keys').children){const v=+b.dataset.v;b.disabled=hand.filter(h=>h===v).length>=(v===0||v===13?2:4);b.style.opacity=b.disabled?.35:1}}
const isK=()=>S.rules.kami&&hand.slice().sort((a,b)=>a-b).join()==='12,12,13,13';
$('keys').onclick=e=>{const v=e.target.dataset.v;if(v!==undefined){hand.push(+v);drawHand()}};
$('picked').onclick=e=>{const x=e.target.dataset.x;if(x!==undefined){hand.splice(+x,1);drawHand()}};
$('take').onclick=()=>{done(hand.reduce((a,b)=>a+b,0),isK());$('cards').close()};
$('cclose').onclick=()=>$('cards').close();

/* Tabelle */
function drawLog(){
  $('log').hidden=!S.rounds.length;const C=calc();
  $('tab').innerHTML='<thead><tr><th>Nr.</th>'+S.players.map(p=>`<th title="${esc(p.name)}">${esc(p.name)}</th>`).join('')+'</tr></thead><tbody>'+S.rounds.map((r,n)=>{const L=C.log[n],k=S.rules.kami&&r.k;
    return`<tr class="${L?'':'off'}"><td><button data-r="${n}" aria-label="Runde ${n+1} korrigieren">${n+1}</button></td>`+S.players.map(({id})=>{if(!L)return'<td>zählt nicht</td>';const bad=!k&&r.c===id&&L.p[id]>0;
      return`<td><b class="${r.c===id?'c':''} ${bad?'bad':''}">${bad?`${r.s[id]}+${S.rules.pen}`:L.p[id]}</b><small>${L.reset.includes(id)?'100 → 50':L.tot[id]}</small></td>`}).join('')+'</tr>'}).reverse().join('')+'</tbody>';
}
$('tab').onclick=e=>{const n=e.target.dataset.r;if(n===undefined)return;const r=S.rounds[+n];D={s:{},c:r.c,k:r.k,edit:+n};for(const i in r.s)if(r.s[i]!==null)D.s[i]=r.s[i];keep();drawEntry();$('play').scrollIntoView()};

/* Start */
function start(){
  const l=load(KEY);if(l?.S?.players)S=fix({...empty(),...l.S});
  const d=load(KD);if(d?.s){D={s:d.s,c:d.none?null:d.c??undefined,k:d.k??null,edit:d.edit<S.rounds.length?d.edit:-1};for(const i in D.s)if(!ids().includes(i))delete D.s[i];if(D.c&&!ids().includes(D.c))D.c=undefined;if(!ids().includes(D.k))D.k=null}
  sync('Der Spielstand wird nur auf diesem Gerät gespeichert.');render();
}
start();
navigator.storage?.persist?.().catch(()=>{});
navigator.serviceWorker?.register('sw.js').catch(()=>{});
}
