'use strict';
const $=s=>document.querySelector(s);
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const num=v=>{const n=parseFloat(String(v).replace(',','.'));return isNaN(n)?null:n};
const eur=n=>n==null||isNaN(n)?'—':n.toLocaleString('it-IT',{style:'currency',currency:'EUR'});
const pc=n=>n==null||isNaN(n)?'—':n.toLocaleString('it-IT',{maximumFractionDigits:1})+'%';
const uid=p=>p+Date.now().toString(36)+Math.random().toString(36).slice(2,5);
const isNative=()=>!!(window.Capacitor&&window.Capacitor.isNativePlatform&&window.Capacitor.isNativePlatform());
const SK='gs_suite_v1',HK='gs_haccp_v1';
const HOME=location.protocol==='file:'?'GS_HACCP_App.html':'index.html';
try{const t=localStorage.getItem('gs_theme');if(t)document.documentElement.setAttribute('data-theme',t)}catch(e){}
function jget(k,d){try{const r=localStorage.getItem(k);return r?JSON.parse(r):d}catch(e){return d}}
let D=Object.assign({list:[],dishes:[],menus:[],quotes:[],st:{}},jget(SK,{}));
D.st=Object.assign({vat:10,hourly:25,margin:35,km:0.5,fc:30,qn:0,terms:'Preventivo valido 30 giorni. Acconto del 30% alla conferma, saldo a fine servizio.',phone:'',email:''},D.st);
D.del=D.del||{};D.stu=D.stu||0;
const hsh=t=>{let h=5381;for(let i=0;i<t.length;i++)h=((h<<5)+h+t.charCodeAt(i))|0;return h};
const COLS=[['list',x=>nk(x.name)],['dishes',x=>x.id],['menus',x=>x.id],['quotes',x=>x.id]];
let HM2=jget('gs_suite_h1',{});
function stampD(){const n=Date.now(),seen={};for(const [c,kf] of COLS){for(const x of D[c]){const k=c+':'+kf(x),{u,...r}=x,h=hsh(JSON.stringify(r));seen[k]=1;if(HM2[k]===undefined){HM2[k]=h;if(!x.u)x.u=n}else if(HM2[k]!==h){HM2[k]=h;x.u=n}}}
  for(const k in HM2)if(!seen[k]){delete HM2[k];D.del[k]=n}
  const sh=hsh(JSON.stringify(D.st,(k,v)=>k==='qn'?undefined:v));if(HM2['_st']!==sh){HM2['_st']=sh;D.stu=n}
  try{localStorage.setItem('gs_suite_h1',JSON.stringify(HM2))}catch(e){}}
let _sy;
function save(){try{stampD();localStorage.setItem(SK,JSON.stringify(D))}catch(e){toast('Impossibile salvare i dati')}schedSync()}
/* ---- sincronizzazione con GitHub (stesso repository e stessa chiave dell'app HACCP) ---- */
const SYN={busy:false};
const hs=()=>H().settings||{};
const syOn=()=>!!(hs().ghToken&&/^[\w.\-]+\/[\w.\-]+$/.test(hs().ghRepo||''));
const b64e=s=>btoa(unescape(encodeURIComponent(s))),b64d=s=>decodeURIComponent(escape(atob(String(s).replace(/\s/g,''))));
async function ghq(method,path,body){const r=await fetch('https://api.github.com/repos/'+hs().ghRepo+path,{method,cache:'no-store',headers:Object.assign({Authorization:'Bearer '+hs().ghToken,Accept:'application/vnd.github+json','X-GitHub-Api-Version':'2022-11-28'},body?{'Content-Type':'application/json'}:{}),body:body?JSON.stringify(body):undefined});
  if(r.status===404&&method==='GET')return null;if(!r.ok){const e=new Error(r.status===401?'Chiave non valida o scaduta':r.status===403?'La chiave non ha i permessi':r.status===404?'Repository non trovato':'Errore GitHub '+r.status);e.status=r.status;throw e}return r.json()}
function mergeS(L,R){R=R||{};const out={list:[],dishes:[],menus:[],quotes:[],st:L.st,del:{},stu:L.stu||0};
  const dl={...(R.del||{})};for(const k in (L.del||{}))dl[k]=Math.max(dl[k]||0,L.del[k]);
  for(const [c,kf] of COLS){const m=new Map();for(const x of (R[c]||[]))m.set(kf(x),x);for(const x of L[c]){const o=m.get(kf(x));if(!o||(x.u||0)>=(o.u||0))m.set(kf(x),x)}
    out[c]=[...m.entries()].filter(([k,x])=>!(dl[c+':'+k]>(x.u||0))).map(e=>e[1])}
  out.del=dl;if((R.stu||0)>(L.stu||0)){out.st={...L.st,...R.st};out.stu=R.stu}out.st.qn=Math.max((L.st||{}).qn||0,(R.st||{}).qn||0);return out}
const sStable=o=>JSON.stringify(o,(k,v)=>v&&typeof v==='object'&&!Array.isArray(v)?Object.keys(v).sort().reduce((a,x)=>(a[x]=v[x],a),{}):v);
function syMsg(m,bad){const e=document.getElementById('sy_s');if(e){e.textContent=m;e.style.color=bad?'var(--bad)':'var(--mut)'}}
async function syncSuite(manual){if(!syOn()){if(manual)toast('Imposta repository e chiave nelle Impostazioni di HACCP (Sincronizzazione)');return}
  if(SYN.busy)return;if(navigator.onLine===false){syMsg('Offline',true);return}SYN.busy=true;syMsg('Sincronizzo…');
  try{let pulled=false;for(let a=0;a<4;a++){const j=await ghq('GET','/contents/suite.json');let R=null,sha=null;if(j){sha=j.sha;let t=j.content&&j.encoding==='base64'?b64d(j.content):b64d((await ghq('GET','/git/blobs/'+j.sha)).content);try{R=JSON.parse(t).d}catch(e){throw new Error('File suite.json non leggibile')}}
      const M=mergeS(D,R);const changed=sStable(M)!==sStable(D);if(changed){D=Object.assign(D,M);HM2={};for(const [c,kf] of COLS)for(const x of D[c]){const {u,...r}=x;HM2[c+':'+kf(x)]=hsh(JSON.stringify(r))}HM2['_st']=hsh(JSON.stringify(D.st,(k,v)=>k==='qn'?undefined:v));try{localStorage.setItem('gs_suite_h1',JSON.stringify(HM2));localStorage.setItem(SK,JSON.stringify(D))}catch(e){}pulled=true}
      if(R&&sStable(R)===sStable(M))break;
      try{await ghq('PUT','/contents/suite.json',{message:'suite '+new Date().toLocaleTimeString('it-IT'),content:b64e(JSON.stringify({v:1,t:new Date().toISOString(),d:M})),sha:sha||undefined});break}catch(e){if(e.status===409||e.status===422)continue;throw e}}
    const t=new Date().toLocaleTimeString('it-IT',{hour:'2-digit',minute:'2-digit'});syMsg('Sincronizzato alle '+t);if(manual)toast('Sincronizzazione completata');
    if(pulled&&typeof render==='function'&&typeof ed!=='undefined'&&!ed)render()}
  catch(e){syMsg(e.message||String(e),true);if(manual)toast(e.message||String(e))}finally{SYN.busy=false}}
function schedSync(){if(!syOn())return;clearTimeout(_sy);_sy=setTimeout(()=>syncSuite(false),4000)}
window.addEventListener('load',()=>setTimeout(()=>syncSuite(false),800));
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')syncSuite(false)});
const H=()=>jget(HK,{});
const brand=()=>((H().settings||{}).brand)||'GIUSEPPE SAVOCA · PRIVATE LUXURY CHEF';
let _t;function toast(m){let e=$('#toast');if(!e){e=document.createElement('div');e.id='toast';document.body.appendChild(e)}e.textContent=m;e.classList.add('on');clearTimeout(_t);_t=setTimeout(()=>e.classList.remove('on'),2600)}
/* ---- unità e prezzi ---- */
const UB={kg:['kg',1],g:['kg',.001],l:['l',1],ml:['l',.001],pz:['pz',1],conf:['pz',1]};
const UNITS=['g','kg','ml','l','pz'];
const base=(q,u)=>{const x=UB[u]||[u,1];return{b:x[0],q:q*x[1]}};
const nk=s=>String(s||'').trim().toLowerCase();
function hPrices(){const m={};for(const it of (H().items||[])){if(it.type!=='ing'||!(it.price>0))continue;const k=nk(it.name),t=Date.parse(it.received||'')||0;if(!m[k]||t>=m[k].t){const bq=base(1,it.unit);m[k]={t,p:it.price/bq.q,b:bq.b,sup:it.supplier||'',date:(it.received||'').slice(0,10),name:it.name}}}return m}
function priceOf(name){const k=nk(name),man=D.list.find(x=>nk(x.name)===k&&x.price>0),hp=hPrices()[k];
  const mp=man?(()=>{const bq=base(1,man.unit);return{p:man.price/bq.q,b:bq.b,src:'listino'}})():null;
  if(man&&man.lock&&mp)return mp;if(hp)return{p:hp.p,b:hp.b,src:'ricevuta',date:hp.date,sup:hp.sup};return mp}
function lineCost(l){const pr=priceOf(l.n);if(!pr)return{c:null,why:'manca il prezzo'};const q=base(num(l.q)||0,l.u);if(q.b!==pr.b)return{c:null,why:'unità diversa dal prezzo ('+pr.b+')'};return{c:q.q*pr.p/((num(l.y)||100)/100),pr}}
function dishCost(d){let t=0;const miss=[];for(const l of d.lines||[]){if(!l.n)continue;const r=lineCost(l);if(r.c==null)miss.push(l.n);else t+=r.c}const por=num(d.portions)||1;return{total:t,pp:t/por,miss}}
function allNames(){const s=new Map();for(const x of D.list)s.set(nk(x.name),x.name);for(const it of (H().items||[]))if(it.type==='ing')s.set(nk(it.name),it.name);for(const d of D.dishes)for(const l of d.lines||[])if(l.n)s.set(nk(l.n),l.n);return[...s.values()].sort((a,b)=>a.localeCompare(b,'it'))}
function menuCost(m){let t=0;const miss=[];for(const c of m.courses||[]){const d=D.dishes.find(x=>x.id===c.dish);if(d){const r=dishCost(d);t+=r.pp;if(r.miss.length)miss.push(d.name)}}return{pp:t,miss}}
const ALL=['glutine','crostacei','uova','pesce','arachidi','soia','latte','frutta a guscio','sedano','senape','sesamo','solfiti','lupini','molluschi'];
function menuAllergens(m){const s=new Set();for(const c of m.courses||[]){const d=D.dishes.find(x=>x.id===c.dish);if(d)(d.all||[]).forEach(a=>s.add(a))}return[...s]}
/* ---- guscio pagina ---- */
const APPS=[['foodcost.html','Food cost'],['menu.html','Menu'],['preventivi.html','Preventivi'],[HOME,'HACCP']];
function shell(cur,html){document.title=cur+' · GS';
  const hdr='<header class="top"><div class="brandrow"><div class="mono">GS</div><div><b>GIUSEPPE SAVOCA</b><small>Private Luxury Chef</small></div></div><div class="apps">'+APPS.map(a=>'<a href="'+a[0]+'" onclick="location.replace(this.getAttribute(\'href\'));return false" class="'+(a[1]===cur?'on':'')+'">'+a[1]+'</a>').join('')+'</div></header>';
  $('#app').innerHTML=hdr+'<main>'+html+'</main>';}
function tabs(list,cur,fn){return '<div class="tabs">'+list.map(t=>'<button class="'+(t[0]===cur?'on':'')+'" onclick="'+fn+'(\''+t[0]+'\')">'+t[1]+'</button>').join('')+'</div>'}
function opts(arr,sel){return arr.map(o=>{const v=Array.isArray(o)?o[0]:o,l=Array.isArray(o)?o[1]:o;return '<option value="'+esc(v)+'"'+(v===sel?' selected':'')+'>'+esc(l)+'</option>'}).join('')}
/* ---- documento A4: stessi blocchi per stampa e immagine ---- */
function docHTML(bl){return bl.map(b=>{const c=b.c?' c':'';switch(b.t){
  case 'brand':return '<div class="d-brand">'+esc(b.x)+'</div>';case 'title':return '<h1 class="d-title'+c+'">'+esc(b.x)+'</h1>';
  case 'sub':return '<div class="d-sub'+c+'">'+esc(b.x)+'</div>';case 'h':return '<div class="d-h'+c+'">'+esc(b.x)+'</div>';
  case 'p':return '<p class="d-p'+c+'">'+esc(b.x).replace(/\n/g,'<br>')+'</p>';
  case 'kv':return '<div class="d-kv"><b>'+esc(b.k)+'</b><span>'+esc(b.v)+'</span></div>';
  case 'row':return '<div class="d-row'+(b.b?' b':'')+'"><span>'+esc(b.l)+'</span><span>'+esc(b.r)+'</span></div>';
  case 'hr':return '<hr>';case 'sp':return '<div style="height:'+((b.n||1)*10)+'px"></div>'}return ''}).join('')}
function docCanvas(bl){const W=1240,mx=100,cv=document.createElement('canvas');cv.width=W;const MH=1754;
  const run=(c,draw)=>{let y=100;const wrap=(t,f,w)=>{c.font=f;const o=[];for(const p of String(t).split('\n')){let l='';for(const wd of p.split(' ')){const tt=l?l+' '+wd:wd;if(c.measureText(tt).width>w&&l){o.push(l);l=wd}else l=tt}o.push(l)}return o};
    const txt=(t,f,col,lh,ctr)=>{for(const l of wrap(t,f,W-2*mx)){if(draw){c.font=f;c.fillStyle=col;c.textAlign=ctr?'center':'left';c.fillText(l,ctr?W/2:mx,y)}y+=lh}c.textAlign='left'};
    for(const b of bl){switch(b.t){
      case 'brand':txt(String(b.x).toUpperCase(),'22px Arial','#555',36,b.c);break;
      case 'title':txt(b.x,'58px Georgia','#000',72,b.c);break;
      case 'sub':txt(b.x,'28px Arial','#555',42,b.c);break;
      case 'h':y+=14;txt(b.x,'bold 32px Arial','#000',46,b.c);break;
      case 'p':txt(b.x,'27px Arial','#000',40,b.c);break;
      case 'kv':{const ls=wrap(b.v,'27px Arial',W-2*mx-300);if(draw){c.font='bold 27px Arial';c.fillStyle='#000';c.fillText(b.k,mx,y);c.font='27px Arial';ls.forEach((l,i)=>c.fillText(l,mx+300,y+i*38))}y+=Math.max(1,ls.length)*38+4;break}
      case 'row':{const ls=wrap(b.l,(b.b?'bold ':'')+'27px Arial',W-2*mx-330);if(b.b){y+=8;if(draw){c.fillStyle='#000';c.fillRect(mx,y,W-2*mx,2)}y+=14}if(draw){c.font=(b.b?'bold ':'')+'27px Arial';c.fillStyle='#000';ls.forEach((l,i)=>c.fillText(l,mx,y+i*38));c.textAlign='right';c.fillText(b.r,W-mx,y);c.textAlign='left'}y+=Math.max(1,ls.length)*38+6;break}
      case 'hr':y+=10;if(draw){c.fillStyle='#000';c.fillRect(mx,y,W-2*mx,2)}y+=24;break;
      case 'sp':y+=(b.n||1)*16;break}}
    return y};
  const c0=cv.getContext('2d');const h=Math.max(MH,run(c0,false)+100);cv.height=h;const c=cv.getContext('2d');c.fillStyle='#fff';c.fillRect(0,0,W,h);c.textBaseline='top';run(c,true);return cv}
function nativePrint(cv,name){const P=window.Capacitor&&window.Capacitor.Plugins&&window.Capacitor.Plugins.NativePrint;if(!P)return false;P.printImage({data:cv.toDataURL('image/png').split(',')[1],name:name||'GS'}).catch(e=>toast('Stampa non riuscita: '+(e&&e.message||e)));return true}
function printDoc(bl,name){if(isNative()){if(nativePrint(docCanvas(bl),name))return;return shareDoc(bl,name)}let p=$('#pdoc');if(!p){p=document.createElement('div');p.id='pdoc';document.body.appendChild(p)}p.innerHTML=docHTML(bl);window.print()}
function shareDoc(bl,name){docCanvas(bl).toBlob(async b=>{const f=new File([b],(name||'documento')+'.png',{type:'image/png'});try{if(navigator.canShare&&navigator.canShare({files:[f]}))await navigator.share({files:[f]});else{const a=document.createElement('a');a.href=URL.createObjectURL(b);a.download=f.name;a.click();toast('Immagine scaricata: aprila e stampala')}}catch(e){}})}
/* ---- impostazioni e backup comuni ---- */
function settingsHTML(){const s=D.st;return '<div class="card"><h3>Valori di calcolo</h3><div class="row">'+
 '<div><label>Food cost obiettivo %</label><input id="s_fc" type="number" value="'+s.fc+'"></div><div><label>Margine preventivi %</label><input id="s_margin" type="number" value="'+s.margin+'"></div>'+
 '<div><label>IVA %</label><input id="s_vat" type="number" value="'+s.vat+'"></div><div><label>Tariffa oraria personale €</label><input id="s_hourly" type="number" value="'+s.hourly+'"></div>'+
 '<div><label>Costo trasferta € al km</label><input id="s_km" type="number" step="0.01" value="'+s.km+'"></div></div>'+
 '<label>Telefono (sui preventivi)</label><input id="s_phone" value="'+esc(s.phone)+'"><label>Email (sui preventivi)</label><input id="s_email" value="'+esc(s.email)+'"><label>Condizioni (in fondo al preventivo)</label><textarea id="s_terms">'+esc(s.terms)+'</textarea>'+
 '<div class="bar"><button class="b" onclick="saveSettings()">Salva</button></div></div>'+
 '<div class="card"><h3>Sincronizzazione</h3><div class="note">Piatti, listino, menu e preventivi si sincronizzano tra Mac e iPhone con lo stesso repository GitHub e la stessa chiave dell\'app HACCP.</div><div class="bar"><button class="b" onclick="syncSuite(true)">Sincronizza ora</button></div><p class="mut" id="sy_s">'+(syOn()?'Attiva':'Non attiva: imposta repository e chiave in HACCP, nelle Impostazioni.')+'</p></div>'+
 '<div class="card"><h3>Copia di sicurezza</h3><div class="note">Piatti, listino, menu e preventivi sono salvati su questo dispositivo. Esporta un file per spostarli su un altro dispositivo o per tenerne una copia.</div><div class="bar"><button class="b g" onclick="expData()">Esporta file</button><label class="b g" style="margin:0;display:inline-flex;align-items:center">Importa file<input type="file" accept=".json" style="display:none" onchange="impData(this.files[0])"></label></div></div>'}
function saveSettings(){const g=i=>$('#'+i).value;D.st.fc=num(g('s_fc'))||30;D.st.margin=num(g('s_margin'))||0;D.st.vat=num(g('s_vat'))||0;D.st.hourly=num(g('s_hourly'))||0;D.st.km=num(g('s_km'))||0;D.st.phone=g('s_phone');D.st.email=g('s_email');D.st.terms=g('s_terms');save();toast('Salvato')}
function expData(){const b=new Blob([JSON.stringify(D)],{type:'application/json'});const f=new File([b],'gs_suite_dati.json',{type:'application/json'});if(isNative()&&navigator.canShare&&navigator.canShare({files:[f]})){navigator.share({files:[f]}).catch(()=>{});return}const a=document.createElement('a');a.href=URL.createObjectURL(b);a.download='gs_suite_dati.json';a.click()}
async function impData(f){if(!f)return;try{const o=JSON.parse(await f.text());if(!o||!Array.isArray(o.dishes))throw 0;if(!confirm('Sostituire i dati attuali con quelli del file?'))return;D=Object.assign({list:[],dishes:[],menus:[],quotes:[],st:D.st},o);save();toast('Dati importati');setTimeout(()=>location.reload(),600)}catch(e){toast('File non valido')}}
