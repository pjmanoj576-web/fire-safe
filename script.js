const $=id=>document.getElementById(id);
let items=[],log=[],tab='home',stream=null,scanning=false,q='';
const LOCS=['Peenya Industrial Area','Whitefield','Electronic City','Bommasandra','Jigani','Hebbal','Yelahanka','Koramangala','Hosur Road','Rajajinagar','Marathahalli','Bidadi'];
let locList=LOCS.slice(),bills=[],disp=[],emps=[],jobs=[],seen={},_ready=false;
const seed=()=>[
{code:'FE-DCP-001',name:'DCP Extinguisher 1 kg',cat:'Dry Powder',loc:'Peenya Industrial Area',qty:40,min:15,price:850},
{code:'FE-DCP-005',name:'DCP Extinguisher 5 kg',cat:'Dry Powder',loc:'Whitefield',qty:8,min:20,price:2400},
{code:'FE-DCP-009',name:'DCP Extinguisher 9 kg',cat:'Dry Powder',loc:'Hebbal',qty:4,min:10,price:3900},
{code:'FE-CO2-002',name:'CO₂ Extinguisher 2 kg',cat:'CO₂',loc:'Electronic City',qty:6,min:10,price:3800},
{code:'FE-CO2-005',name:'CO₂ Extinguisher 4.5 kg',cat:'CO₂',loc:'Whitefield',qty:3,min:8,price:6200},
{code:'FE-FOAM-009',name:'Foam Extinguisher 9 L',cat:'Foam',loc:'Bommasandra',qty:0,min:6,price:3500},
{code:'FE-ABC-004',name:'ABC Extinguisher 4 kg',cat:'Dry Powder',loc:'Yelahanka',qty:25,min:10,price:1900},
{code:'FE-HOSE-020',name:'Fire Hose Reel 20 m',cat:'Accessories',loc:'Peenya Industrial Area',qty:14,min:5,price:5800},
{code:'FE-REFILL-DCP',name:'DCP Refill Powder (kg)',cat:'Refill',loc:'Jigani',qty:60,min:100,price:160},
{code:'FE-SIGN-001',name:'Fire Safety Sign Board',cat:'Accessories',loc:'Koramangala',qty:50,min:20,price:250}];
try{items=JSON.parse(localStorage.getItem('fs_items')||'null')||seed();log=JSON.parse(localStorage.getItem('fs_log')||'[]')}catch(e){items=seed()}
items.forEach(i=>{if(!i.loc)i.loc='Main Warehouse'});
try{const g=k=>JSON.parse(localStorage.getItem(k)||'null');bills=g('fs_bills')||[];disp=g('fs_disp')||[];emps=g('fs_emps')||sampleEmps();jobs=g('fs_jobs')||sampleJobs();locList=g('fs_locs')||LOCS.slice()}catch(e){emps=sampleEmps();jobs=sampleJobs()}
const save=()=>{try{localStorage.setItem('fs_items',JSON.stringify(items));localStorage.setItem('fs_log',JSON.stringify(log));localStorage.setItem('fs_bills',JSON.stringify(bills));localStorage.setItem('fs_disp',JSON.stringify(disp));localStorage.setItem('fs_emps',JSON.stringify(emps));localStorage.setItem('fs_jobs',JSON.stringify(jobs));localStorage.setItem('fs_locs',JSON.stringify(locList))}catch(e){}notify()};
const st=i=>i.qty<=0?'out':i.qty<=i.min?'low':'ok';
const lbl={ok:'In stock',low:'Low stock',out:'Out of stock'};
const find=c=>items.find(i=>i.code.toLowerCase()===String(c).trim().toLowerCase());
const money=n=>'₹'+Number(n).toLocaleString('en-IN',{maximumFractionDigits:0});
function toast(s){const t=$('t');t.textContent=s;t.style.display='block';setTimeout(()=>t.style.display='none',2200)}
function esc(s){return String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]))}
function go(x){tab=x;stopCam();draw()}
function draw(){
 $('nav').innerHTML=[['home','📊','Home'],['items','📦','Items'],['scan','📷','Scan'],['sales','💰','Sales'],['more','☰','More']].map(a=>`<button class="${tab==a[0]||(a[0]=='more'&&['disp','svc','rep','emp','log','notif','loc'].includes(tab))?'on':''}" onclick="go('${a[0]}')"><i>${a[1]}</i>${a[2]}</button>`).join('');
 const nn=notifs().length;$('bell').innerHTML='🔔'+(nn?' <b>'+nn+'</b>':'');
 const v=$('v');if(!['home','items','scan','log'].includes(tab)){drawX(v);return}
 if(tab=='home'){
  const low=items.filter(i=>st(i)=='low'),out=items.filter(i=>st(i)=='out'),val=items.reduce((s,i)=>s+i.qty*i.price,0);
  const need=items.filter(i=>i.qty<=i.min);
  const by={};need.forEach(i=>{const k=i.loc||'Main Warehouse';(by[k]=by[k]||[]).push(i)});
  const locHtml=Object.keys(by).map(k=>`<div class="need" style="padding:9px 10px;margin-bottom:8px;border-radius:10px" onclick="q=decodeURIComponent('${encodeURIComponent(k)}');go('items')"><b>📍 ${esc(k)}</b> · ${by[k].length} item(s) need more${by[k].map(i=>`<div style="margin-top:4px">• ${esc(i.name)} — have <b>${i.qty}</b>, order <b>${Math.max(i.min*2-i.qty,1)}</b></div>`).join('')}<div class="mut" style="margin-top:4px">Tap to open this location ›</div></div>`).join('');
  v.innerHTML=`<div class="grid"><div class="card kpi"><span>Total stock</span><b>${items.reduce((s,i)=>s+i.qty,0)}</b></div><div class="card kpi"><span>Available</span><b style="color:var(--ok)">${items.reduce((s,i)=>s+avail(i),0)}</b></div><div class="card kpi"><span>Under service</span><b>${svcN()}</b></div><div class="card kpi" onclick="go('notif')"><span>Attention required</span><b style="color:var(--red)">${notifs().length}</b></div><div class="card kpi"><span>Stock value</span><b>${money(val)}</b></div><div class="card kpi"><span>Pending dispatch</span><b>${disp.filter(x=>x.status!='Delivered').length}</b></div></div>
  <div class="grid" style="margin-bottom:10px">${[['sales','💰','Sales & Billing'],['disp','🚚','Dispatch & Delivery'],['items','📦','Inventory & QR'],['svc','🛠','Service'],['rep','📊','Reports & Docs'],['emp','👥','Employees']].map(a=>`<button class="g" onclick="go('${a[0]}')">${a[1]} ${a[2]}</button>`).join('')}</div>
  <div class="card"><h3>📍 Locations that need more items</h3>${locHtml||'<p class="mut">No location needs items ✅</p>'}</div>
  <div class="card"><h3>🔔 Reorder notifications</h3>${need.length?need.map(i=>`<div class="row need" style="padding:8px 10px;margin-bottom:6px;border-radius:10px" onclick="openItem('${i.code}')"><div>${esc(i.name)}<div class="mut">📍 ${esc(i.loc||'Main Warehouse')} · Have ${i.qty} · Min ${i.min}</div></div><div><b>Order ${Math.max(i.min*2-i.qty,1)}</b></div></div>`).join(''):'<p class="mut">All stock levels are healthy ✅</p>'}
  ${need.length?'<button class="g" style="width:100%;margin-top:8px" onclick="copyList()">Copy reorder list</button>':''}</div>
  <button style="width:100%" onclick="go(\'scan\')">📷 Scan a QR code</button>`;
 }
 if(tab=='items'){
  const locs=[...new Set(items.map(i=>i.loc||'Main Warehouse'))];
  const chips='<div style="display:flex;gap:6px;overflow-x:auto;margin-bottom:8px"><button class="g" style="white-space:nowrap" onclick="q=\'\';draw()">All</button>'+locs.map(k=>{const n=items.filter(i=>(i.loc||'Main Warehouse')==k&&i.qty<=i.min).length;return `<button class="g" style="white-space:nowrap;${n?'background:#f5c400;color:#222;border-color:#f5c400':''}" onclick="q=decodeURIComponent(\'${encodeURIComponent(k)}\');draw()">📍 ${esc(k)}${n?' ('+n+')':''}</button>`}).join('')+'</div>';
  const l=items.filter(i=>(i.name+i.code+i.cat+(i.loc||'')).toLowerCase().includes(q.toLowerCase()));
  v.innerHTML=`<div class="row"><input id="sq" placeholder="Search items…" value="${esc(q)}" oninput="q=this.value;draw();$('sq').focus()"><button onclick="edit()" style="white-space:nowrap">+ Add</button></div>${chips}`+
  l.map(i=>`<div class="card row ${i.qty<=i.min?'need':''}" onclick="openItem('${i.code}')"><div><b>${esc(i.name)}</b><div class="mut">${esc(i.code)} · ${esc(i.cat)}</div><div class="mut">📍 ${esc(i.loc||'Main Warehouse')}</div>${i.qty<=i.min?`<span class="tag">🟡 Need more · order ${Math.max(i.min*2-i.qty,1)}</span>`:''}</div><div style="text-align:right"><b style="font-size:20px">${i.qty}</b><br><span class="pill ${st(i)}">${lbl[st(i)]}</span></div></div>`).join('')||'<p class="mut">No items found.</p>';
 }
 if(tab=='scan'){
  v.innerHTML=`<div class="card"><video id="vid" playsinline muted></video><p class="mut" id="sm">Point the camera at an item’s QR code.</p><button onclick="startCam()" style="width:100%">📷 Start live camera</button><label class="btn" style="display:block;text-align:center;margin-top:8px;background:transparent;color:var(--tx);border:1px solid var(--bd)">📸 Scan by taking a photo (works everywhere)<input type="file" accept="image/*" capture="environment" style="display:none" onchange="scanPhoto(this)"></label></div>
  <div class="card"><label>Or type / paste item code</label><input id="mc" placeholder="Click here, then use USB scanner or type code" onkeydown="if(event.key=='Enter')lookup(this.value)"><button class="g" style="width:100%" onclick="lookup($('mc').value)">Find item</button></div>`;
 }
 if(tab=='log'){
  v.innerHTML=`<h3>Stock records</h3>`+(log.length?log.slice().reverse().slice(0,100).map(r=>`<div class="card row"><div><b>${esc(r.name)}</b><div class="mut">${new Date(r.t).toLocaleString()}${r.note?' · '+esc(r.note):''}</div></div><b style="color:${r.type=='in'?'var(--ok)':'var(--red)'}">${r.type=='in'?'+':'−'}${r.qty}</b><button class="g" style="margin-left:8px" onclick="sure(this,()=>delRec(${r.t}))">🗑</button></div>`).join(''):'<p class="mut">No movements yet. Scan an item and record stock in/out.</p>')+
  `<button class="g" style="width:100%;margin-top:10px" onclick="if(confirm_reset)resetAll();else{confirm_reset=true;this.textContent='Tap again to erase ALL data'}">Reset all data</button>`;
 }
}
let confirm_reset=false;
function resetAll(){items=seed();log=[];bills=[];disp=[];emps=sampleEmps();jobs=sampleJobs();seen={};locList=LOCS.slice();save();confirm_reset=false;toast('Data reset');draw()}
async function startCam(){
 const sm=$('sm');
 if(location.protocol==='file:'||!navigator.mediaDevices||!navigator.mediaDevices.getUserMedia){sm.textContent='Live camera needs your https link. Use the 📸 photo button below instead.';return}
 stopCam();
 try{
  stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'},width:{ideal:1280}}});
 }catch(e){
  const n=e.name;
  sm.textContent=n==='NotAllowedError'?'Live camera blocked here. Use the 📸 photo button below, or open your own https link and allow Camera.':n==='NotFoundError'?'No camera found on this device. Use a USB scanner or type the code.':n==='NotReadableError'?'Camera is being used by another app. Close it and try again.':'Camera error: '+n;
  return}
 const vid=$('vid');vid.srcObject=stream;await vid.play();scanning=true;sm.textContent='Scanning… hold the QR code steady in view.';
 const bd=('BarcodeDetector' in window)?new BarcodeDetector({formats:['qr_code','code_128','ean_13']}):null;
 const cv=document.createElement('canvas'),cx=cv.getContext('2d',{willReadFrequently:true});
 (async function loop(){
  if(!scanning)return;
  try{
   let val=null;
   if(bd){const r=await bd.detect(vid);if(r.length)val=r[0].rawValue}
   if(!val&&window.jsQR&&vid.videoWidth){
    cv.width=vid.videoWidth;cv.height=vid.videoHeight;cx.drawImage(vid,0,0);
    const d=cx.getImageData(0,0,cv.width,cv.height),r=jsQR(d.data,d.width,d.height,{inversionAttempts:'dontInvert'});
    if(r)val=r.data}
   if(val){stopCam();if(navigator.vibrate)navigator.vibrate(80);lookup(val);return}
  }catch(e){}
  setTimeout(loop,200)})();
}
function stopCam(){scanning=false;if(stream){stream.getTracks().forEach(t=>t.stop());stream=null}}
function lookup(c){const i=find(c);if(i)openItem(i.code);else toast('No item with code: '+c)}
function close_(){$('m').style.display='none';$('m').innerHTML='';draw()}
function openItem(code){
 const i=find(code);if(!i)return;
 const m=$('m');m.style.display='flex';
 m.innerHTML=`<div><div class="row"><h3>${esc(i.name)}</h3><button class="g" onclick="close_()">✕</button></div>
 <div class="mut">${esc(i.code)} · ${esc(i.cat)} · ${money(i.price)} each</div><div class="mut">📍 Location: <b>${esc(i.loc||'Main Warehouse')}</b></div>
 <div class="grid" style="margin:10px 0"><div class="card kpi"><span>In stock</span><b>${i.qty}</b></div><div class="card kpi"><span>Reorder level</span><b>${i.min}</b></div></div>
 <span class="pill ${st(i)}">${lbl[st(i)]}</span>${i.qty<=i.min?` <b>· Need to order ${Math.max(i.min*2-i.qty,1)}</b>`:''}
 <label style="display:block;margin-top:12px">Quantity</label><input id="mq" type="number" min="1" value="1" inputmode="numeric">
 <label>Note (customer / supplier)</label><input id="mn" placeholder="optional">
 <div class="grid"><button class="s" onclick="move('${i.code}','in')">+ Stock in</button><button onclick="move('${i.code}','out')">− Stock out</button></div>
 <div class="grid" style="margin-top:8px"><button class="g" onclick="edit('${i.code}')">Edit</button><button class="g" onclick="label('${i.code}')">QR label</button></div></div>`;
}
function move(code,type){
 const i=find(code),n=parseInt($('mq').value);
 if(!n||n<1)return toast('Enter a quantity');
 if(type=='out'&&n>i.qty)return toast('Only '+i.qty+' in stock');
 i.qty+=type=='in'?n:-n;
 log.push({t:Date.now(),name:i.name,code:i.code,type,qty:n,note:$('mn').value});
 save();toast((type=='in'?'Added ':'Removed ')+n+' · now '+i.qty);
 if(type=='out'&&i.qty<=i.min)toast('⚠ '+i.name+' needs reorder');
 openItem(code);
}
function label(code){
 const i=find(code);
 $('m').innerHTML=`<div style="text-align:center"><div class="row"><h3>QR label</h3><button class="g" onclick="openItem('${i.code}')">Back</button></div><div id="qr" style="display:inline-block;background:#fff;padding:12px;border-radius:10px"></div><p><b>${esc(i.name)}</b><br>${esc(i.code)}</p><p class="mut">Screenshot or print this, then stick it on the shelf or carton.</p></div>`;
 try{new QRCode($('qr'),{text:i.code,width:200,height:200})}catch(e){$('qr').textContent='QR library not loaded'}
}
function edit(code){
 const i=code?find(code):{code:'',name:'',cat:'',loc:'',qty:0,min:5,price:0};
 const m=$('m');m.style.display='flex';
 m.innerHTML=`<div><h3>${code?'Edit item':'New item'}</h3>
 <label>Item code (printed in QR)</label><input id="ec" value="${esc(i.code)}" ${code?'disabled':''} placeholder="FE-DCP-010">
 <label>Name</label><input id="en" value="${esc(i.name)}"><label>Category</label><input id="ek" value="${esc(i.cat)}">
 <label>Location (factory / company / warehouse)</label><input id="el" value="${esc(i.loc||'')}" placeholder="Choose or type a place" list="locs"><datalist id="locs">${allLocs().map(x=>`<option value="${esc(x)}">`).join('')}</datalist><label>Quantity</label><input id="eq" type="number" value="${i.qty}"><label>Reorder level</label><input id="em" type="number" value="${i.min}">
 <label>Price (₹)</label><input id="ep" type="number" value="${i.price}">
 <div class="grid"><button onclick="saveItem('${code||''}')">Save</button><button class="g" onclick="close_()">Cancel</button></div>
 ${code?`<button class="g" style="width:100%;margin-top:8px;color:var(--red)" onclick="if(window._d==='${code}'){items=items.filter(x=>x.code!=='${code}');save();close_()}else{window._d='${code}';this.textContent='Tap again to delete'}">Delete item</button>`:''}</div>`;
}
function saveItem(old){
 const c=$('ec').value.trim(),n=$('en').value.trim();
 if(!c||!n)return toast('Code and name required');
 if(!old&&find(c))return toast('Code already exists');
 const lc=$('el').value.trim()||'Main Warehouse';if(!locList.includes(lc))locList.push(lc);const o={code:c,name:n,cat:$('ek').value,loc:$('el').value.trim()||'Main Warehouse',qty:+$('eq').value||0,min:+$('em').value||0,price:+$('ep').value||0};
 if(old)Object.assign(find(old),o);else items.push(o);
 save();close_();toast('Saved');
}
function copyList(){
 const t=items.filter(i=>i.qty<=i.min).map(i=>`${i.name} (${i.code}) – have ${i.qty}, order ${Math.max(i.min*2-i.qty,1)}`).join('\n');
 try{navigator.clipboard.writeText('REORDER LIST\n'+t).then(()=>toast('Copied'),()=>toast('Copy blocked'))}catch(e){toast('Copy blocked')}
}
function today(){return new Date().toISOString().slice(0,10)}
function addD(n){return new Date(Date.now()+n*864e5).toISOString().slice(0,10)}
function sampleEmps(){return[{id:1,name:'Ravi Kumar',role:'Service Technician',phone:''},{id:2,name:'Anita S',role:'Sales & Billing',phone:''},{id:3,name:'Manoj',role:'Delivery Driver',phone:''}]}
function sampleJobs(){return[{id:1,code:'FE-DCP-005',qty:3,cust:'ABC Industries, Peenya',due:addD(-2),done:false},{id:2,code:'FE-CO2-002',qty:2,cust:'XYZ Factory, Whitefield',due:addD(5),done:false}]}
function avail(i){return i.qty-jobs.filter(j=>!j.done&&j.code==i.code).reduce((s,j)=>s+j.qty,0)}
function svcN(){return jobs.filter(j=>!j.done).reduce((s,j)=>s+j.qty,0)}
function poAmt(b){return b.po??b.total}
function adv(b){return b.advance??(b.paid?poAmt(b):0)}
function pend(b){return Math.max(poAmt(b)-adv(b),0)}
function addAdv(no){const b=bills.find(x=>x.no==no),n=parseFloat($('aa').value.replace(/,/g,''));if(!n||n<=0)return toast('Enter amount');b.advance=adv(b)+n;b.paid=pend(b)<=0;save();toast('Payment added');openBill(no)}
function oq(i){return Math.max(i.min*2-i.qty,1)}
function notifs(){const a=[],t=today();
 items.forEach(i=>{if(i.qty<=0)a.push({k:'o'+i.code,c:'r',t:'Out of stock: '+i.name,s:'📍 '+(i.loc||'')+' · order '+oq(i),go:'items'});else if(i.qty<=i.min)a.push({k:'l'+i.code,c:'y',t:'Low stock: '+i.name+' ('+i.qty+')',s:'📍 '+(i.loc||'')+' · order '+oq(i),go:'items'})});
 jobs.filter(j=>!j.done).forEach(j=>{const it=find(j.code);if(j.due<t)a.push({k:'s'+j.id,c:'r',t:'Service overdue: '+(it?it.name:j.code),s:j.cust+' · was due '+j.due,go:'svc'})});
 bills.filter(b=>pend(b)>0).forEach(b=>a.push({k:'p'+b.no,c:'y',t:'Payment pending: '+b.no,s:b.cust+' · pending '+money(pend(b)),go:'sales'}));
 disp.filter(x=>x.status=='Pending').forEach(x=>a.push({k:'d'+x.id,c:'y',t:'Dispatch pending: '+x.bill,s:x.cust,go:'disp'}));
 return a}
function sys(m){try{navigator.serviceWorker.ready.then(r=>r.showNotification('FireStock',{body:m,icon:'icon-192.png'}))}catch(e){try{new Notification('FireStock',{body:m})}catch(x){}}}
function notify(){const a=notifs(),nw=a.filter(x=>!seen[x.k]);a.forEach(x=>seen[x.k]=1);Object.keys(seen).forEach(k=>{if(!a.find(x=>x.k==k))delete seen[k]});
 if(nw.length&&_ready){const m=nw[0].t+(nw.length>1?' +'+(nw.length-1)+' more':'');toast('🔔 '+m);try{if(Notification.permission==='granted')sys(m)}catch(e){}}}
function askNotif(){try{Notification.requestPermission().then(p=>toast(p=='granted'?'Phone notifications on':'Not allowed'))}catch(e){toast('Not supported here')}}
function cp(t){try{navigator.clipboard.writeText(t).then(()=>toast('Copied'),()=>toast('Copy blocked'))}catch(e){toast('Copy blocked')}}
function modal(h){const m=$('m');m.style.display='flex';m.innerHTML='<div>'+h+'</div>'}
function report(){const need=items.filter(i=>i.qty<=i.min),s=bills.reduce((a,b)=>a+poAmt(b),0),p=bills.reduce((a,b)=>a+adv(b),0),c=x=>disp.filter(d=>d.status==x).length;
 return['FIRESTOCK REPORT – '+today(),'','STOCK','Total stock: '+items.reduce((a,i)=>a+i.qty,0),'Available: '+items.reduce((a,i)=>a+avail(i),0),'Under service: '+svcN(),'Stock value: '+money(items.reduce((a,i)=>a+i.qty*i.price,0)),'Need reorder: '+need.length,...need.map(i=>' • '+i.name+' ['+(i.loc||'')+'] have '+i.qty+', order '+oq(i)),'','SALES','Invoices: '+bills.length,'Billed: '+money(s),'Received: '+money(p),'Pending: '+money(s-p),'','DISPATCH','Pending: '+c('Pending'),'Out for delivery: '+c('Out for delivery'),'Delivered: '+c('Delivered'),'','Employees: '+emps.length].join('\n')}
function register(){return 'INVOICE REGISTER\n'+bills.map(b=>b.no+' | '+b.date+' | '+b.cust+' | '+money(poAmt(b))+' | Adv '+money(adv(b))+' | Pending '+money(pend(b))).join('\n')}
function drawX(v){
 if(tab=='notif'){const a=notifs();v.innerHTML=`<h3>🔔 Notifications</h3><button class="g" style="width:100%;margin-bottom:10px" onclick="askNotif()">Enable phone notifications</button>`+(a.length?a.map(x=>`<div class="card ${x.c=='y'?'need':'red'}" onclick="go('${x.go}')"><b>${x.c=='y'?'🟡':'🔴'} ${esc(x.t)}</b><div class="mut">${esc(x.s)}</div></div>`).join(''):'<p class="mut">No alerts. Everything is fine ✅</p>')}
 else if(tab=='loc'){v.innerHTML='<div class="row"><h3>📍 Locations</h3><button onclick="addLoc()">+ Add</button></div>'+allLocs().map(k=>{const n=items.filter(i=>(i.loc||'Main Warehouse')==k),nd=n.filter(i=>i.qty<=i.min).length;return `<div class="card row ${nd?'need':''}"><div><b>${esc(k)}</b><div class="mut">${n.length} items${nd?' · '+nd+' need more':''}</div></div><button class="g" onclick="renLoc('${encodeURIComponent(k)}')">Edit</button></div>`}).join('')}
 else if(tab=='more'){v.innerHTML='<h3>More</h3><div class="grid">'+[['disp','🚚','Dispatch & Delivery'],['svc','🛠','Service'],['rep','📊','Reports & Docs'],['emp','👥','Employees'],['log','🧾','Records'],['loc','📍','Locations'],['notif','🔔','Notifications']].map(a=>`<button class="g" style="padding:18px 8px" onclick="go('${a[0]}')"><div style="font-size:26px">${a[1]}</div>${a[2]}</button>`).join('')+'</div>'}
 else if(tab=='sales'){const T=bills.reduce((s,b)=>s+poAmt(b),0),A=bills.reduce((s,b)=>s+adv(b),0),P=bills.reduce((s,b)=>s+pend(b),0),td='padding:8px 4px';
  v.innerHTML=`<button style="width:100%;margin-bottom:10px" onclick="newBill()">+ New invoice</button><div class="card" style="padding:0;overflow-x:auto"><table style="width:100%;border-collapse:collapse;font-size:12px;table-layout:auto"><thead><tr style="background:var(--red);color:#fff">${['Client name','Bill no','PO amount','Advance','Pending'].map(c=>`<th style="${td};text-align:left">${c}</th>`).join('')}</tr></thead><tbody>${bills.slice().reverse().map(b=>`<tr onclick="openBill('${b.no}')" style="border-top:1px solid var(--bd);${pend(b)>0?'background:var(--yel)':''}"><td style="padding:8px 4px;word-break:break-word">${esc(b.cust)}</td><td style="${td}">${b.no}</td><td style="${td}">${money(poAmt(b))}</td><td style="${td}">${money(adv(b))}</td><td style="${td};font-weight:700;color:${pend(b)>0?'var(--red)':'var(--ok)'}">${money(pend(b))}</td></tr>`).join('')||'<tr><td colspan="5" style="padding:14px" class="mut">No bills yet. Tap + New invoice.</td></tr>'}</tbody><tfoot><tr style="border-top:2px solid var(--bd);font-weight:700"><td style="${td}" colspan="2">Total</td><td style="${td}">${money(T)}</td><td style="${td}">${money(A)}</td><td style="${td};color:var(--red)">${money(P)}</td></tr></tfoot></table></div>`}
 else if(tab=='disp'){const nx={'Pending':'Out for delivery','Out for delivery':'Delivered'},col={'Pending':'#f5c400;color:#222','Out for delivery':'#2f6fed','Delivered':'#1f9d55'};
  v.innerHTML='<h3>🚚 Dispatch & Delivery</h3>'+(disp.slice().reverse().map(x=>`<div class="card ${x.status=='Pending'?'need':''}"><div class="row"><b>${x.bill} · ${esc(x.cust)}</b><span class="pill" style="background:${col[x.status]}">${x.status}</span></div><div class="mut">📍 ${esc(x.addr||'-')}</div><select onchange="setEmp(${x.id},this.value)"><option value="">Assign employee…</option>${emps.map(e=>`<option ${e.name==x.emp?'selected':''}>${esc(e.name)}</option>`).join('')}</select>${nx[x.status]?`<button style="width:100%" onclick="nextD(${x.id})">Mark: ${nx[x.status]}</button>`:''}<button class="g" style="width:100%;margin-top:6px;color:var(--red)" onclick="sure(this,()=>delDisp(${x.id}))">🗑 Delete</button></div>`).join('')||'<p class="mut">No dispatches yet. One is created automatically when you save an invoice.</p>')}
 else if(tab=='svc'){v.innerHTML='<h3>🛠 Under service</h3><button style="width:100%;margin-bottom:10px" onclick="newJob()">+ Send items to service</button>'+(jobs.slice().reverse().map(j=>{const it=find(j.code),od=!j.done&&j.due<today();return `<div class="card ${od?'red':j.done?'':'need'}"><div class="row"><b>${esc(it?it.name:j.code)} × ${j.qty}</b><span class="pill ${j.done?'ok':od?'out':'low'}">${j.done?'Done':od?'Overdue':'In service'}</span></div><div class="mut">${esc(j.cust||'')} · due ${j.due}</div>${j.done?'':`<button class="s" style="width:100%;margin-top:6px" onclick="jobDone(${j.id})">Mark service done</button>`}<button class="g" style="width:100%;margin-top:6px;color:var(--red)" onclick="sure(this,()=>delJob(${j.id}))">🗑 Delete</button></div>`}).join('')||'<p class="mut">Nothing under service.</p>')}
 else if(tab=='rep'){v.innerHTML=`<h3>📊 Reports & Documentation</h3><div class="card"><pre style="white-space:pre-wrap;font:13px/1.5 system-ui;margin:0">${esc(report())}</pre></div><button style="width:100%;margin-bottom:8px" onclick="cp(report())">Copy full report</button><button class="g" style="width:100%;margin-bottom:8px" onclick="cp(register())">Copy invoice register</button><button class="g" style="width:100%" onclick="copyList()">Copy reorder list</button>`}
 else if(tab=='emp'){v.innerHTML='<div class="row"><h3>👥 Employees</h3><button onclick="newEmp()">+ Add</button></div>'+emps.map(e=>`<div class="card row"><div><b>${esc(e.name)}</b><div class="mut">${esc(e.role)} ${esc(e.phone||'')}</div><div class="mut">Deliveries: ${disp.filter(x=>x.emp==e.name).length}</div></div><button class="g" onclick="delEmp(${e.id})">✕</button></div>`).join('')}
}
function setEmp(id,n){disp.find(d=>d.id==id).emp=n;save()}
function nextD(id){const x=disp.find(d=>d.id==id);x.status=x.status=='Pending'?'Out for delivery':'Delivered';save();draw()}
function jobDone(id){jobs.find(j=>j.id==id).done=true;save();toast('Service done – item available');draw()}
function delEmp(id){emps=emps.filter(e=>e.id!=id);save();draw()}
function newEmp(){modal(`<h3>New employee</h3><label>Name</label><input id="en2"><label>Role</label><input id="er" placeholder="Technician / Driver / Sales"><label>Phone</label><input id="ep2" type="tel"><div class="grid"><button onclick="if(!$('en2').value.trim())return toast('Enter name');emps.push({id:Date.now(),name:$('en2').value.trim(),role:$('er').value,phone:$('ep2').value});save();close_()">Save</button><button class="g" onclick="close_()">Cancel</button></div>`)}
function newJob(){modal(`<h3>Send to service</h3><label>Item</label><select id="jc">${items.map(i=>`<option value="${esc(i.code)}">${esc(i.name)} (available ${avail(i)})</option>`).join('')}</select><label>Quantity</label><input id="jq" type="number" value="1" min="1"><label>Customer / company</label><input id="jn"><label>Due date</label><input id="jd" type="date" value="${addD(7)}"><div class="grid"><button onclick="saveJob()">Save</button><button class="g" onclick="close_()">Cancel</button></div>`)}
function saveJob(){const it=find($('jc').value),n=parseInt($('jq').value);if(!n||n<1||n>avail(it))return toast('Only '+avail(it)+' available');jobs.push({id:Date.now(),code:it.code,qty:n,cust:$('jn').value,due:$('jd').value,done:false});save();close_();tab='svc';draw()}
let dr={cust:'',addr:'',lines:[]};
function newBill(){dr={cust:'',addr:'',lines:[],po:0,adv:0};billForm()}
function billForm(){const sub=dr.lines.reduce((s,l)=>s+l.qty*l.price,0);
 modal(`<h3>New invoice</h3><label>Customer / company</label><input value="${esc(dr.cust)}" oninput="dr.cust=this.value"><label>Delivery address / location</label><input value="${esc(dr.addr)}" oninput="dr.addr=this.value"><label>Item</label><select id="bi">${items.map(i=>`<option value="${esc(i.code)}">${esc(i.name)} – avail ${avail(i)} – ${money(i.price)}</option>`).join('')}</select><input id="bq" type="number" value="1" min="1"><button class="g" style="width:100%;margin-bottom:8px" onclick="addLine()">+ Add item</button>${dr.lines.map((l,k)=>`<div class="row mut"><span>${esc(l.name)} × ${l.qty}</span><span>${money(l.qty*l.price)} <a onclick="dr.lines.splice(${k},1);billForm()">✕</a></span></div>`).join('')}<p><b>Subtotal ${money(sub)} · GST 18% ${money(sub*0.18)} · Total ${money(sub*1.18)}</b></p><label>PO amount (₹) – leave empty to use the total</label><input type="text" inputmode="decimal" onfocus="this.scrollIntoView({block:'center'})" value="${dr.po||''}" oninput="dr.po=parseFloat(this.value.replace(/,/g,''))||0"><label>Advance amount (₹)</label><input type="text" inputmode="decimal" onfocus="this.scrollIntoView({block:'center'})" value="${dr.adv||''}" oninput="dr.adv=parseFloat(this.value.replace(/,/g,''))||0"><div class="grid"><button onclick="saveBill()">Save invoice</button><button class="g" onclick="close_()">Cancel</button></div>`)}
function addLine(){const it=find($('bi').value),n=parseInt($('bq').value),have=dr.lines.filter(l=>l.code==it.code).reduce((s,l)=>s+l.qty,0);if(!n||n<1||n+have>avail(it))return toast('Only '+avail(it)+' available');dr.lines.push({code:it.code,name:it.name,qty:n,price:it.price});billForm()}
function saveBill(){if(!dr.cust.trim())return toast('Enter customer');if(!dr.lines.length)return toast('Add at least one item');
 const sub=dr.lines.reduce((s,l)=>s+l.qty*l.price,0),no='INV-'+(Math.max(1000,...bills.map(b=>parseInt(b.no.slice(4))||0))+1);
 dr.lines.forEach(l=>{const i=find(l.code);i.qty-=l.qty;log.push({t:Date.now(),name:i.name,code:i.code,type:'out',qty:l.qty,note:no})});
 bills.push({no,date:today(),cust:dr.cust,addr:dr.addr,lines:dr.lines,sub,gst:sub*0.18,total:sub*1.18,po:dr.po||sub*1.18,advance:dr.adv||0,paid:(dr.adv||0)>=(dr.po||sub*1.18)});
 disp.push({id:Date.now(),bill:no,cust:dr.cust,addr:dr.addr,emp:'',status:'Pending',date:today()});
 save();close_();tab='sales';draw();toast(no+' saved · dispatch created')}
function openBill(no){const b=bills.find(x=>x.no==no);
 modal(`<div class="row"><h3>${b.no}</h3><button class="g" onclick="close_()">✕</button></div><div class="mut">${b.date} · ${esc(b.cust)}<br>${esc(b.addr||'')}</div>${b.lines.map(l=>`<div class="row"><span>${esc(l.name)} × ${l.qty}</span><span>${money(l.qty*l.price)}</span></div>`).join('')}<p>Subtotal ${money(b.sub)}<br>GST 18% ${money(b.gst)}<br><b>Total ${money(b.total)}</b></p><p>PO amount: <b>${money(poAmt(b))}</b><br>Advance: <b>${money(adv(b))}</b><br>Pending: <b style="color:var(--red)">${money(pend(b))}</b></p>${pend(b)>0?`<label>Payment received now (₹)</label><input id="aa" type="text" inputmode="decimal"><button class="s" style="width:100%;margin-bottom:8px" onclick="addAdv('${b.no}')">Add payment</button>`:'<span class="pill ok">Fully paid</span>'}<button class="g" style="width:100%" onclick="cp(invText('${b.no}'))">Copy invoice text</button><button class="g" style="width:100%;margin-top:8px;color:var(--red)" onclick="sure(this,()=>delBill('${b.no}'))">🗑 Delete invoice</button>`)}
function invText(no){const b=bills.find(x=>x.no==no);return ['INVOICE '+b.no,'Date: '+b.date,'Customer: '+b.cust,'Address: '+(b.addr||''),'',...b.lines.map(l=>l.name+' x '+l.qty+' = '+money(l.qty*l.price)),'','Subtotal: '+money(b.sub),'GST 18%: '+money(b.gst),'TOTAL: '+money(b.total),'PO amount: '+money(poAmt(b)),'Advance: '+money(adv(b)),'Pending: '+money(pend(b))].join('\n')}
function allLocs(){return [...new Set([...locList,...items.map(i=>i.loc||'Main Warehouse')])]}
function addLoc(){modal(`<h3>Add location</h3><label>Factory / company / area</label><input id="ln" placeholder="e.g. Hosur Road"><div class="grid"><button onclick="const n=$('ln').value.trim();if(!n)return toast('Enter name');if(allLocs().includes(n))return toast('Already exists');locList.push(n);save();close_()">Save</button><button class="g" onclick="close_()">Cancel</button></div>`)}
function renLoc(e){const k=decodeURIComponent(e);modal(`<h3>Edit location</h3><label>Name</label><input id="ln" value="${esc(k)}"><div class="grid"><button onclick="saveLoc('${e}')">Save</button><button class="g" onclick="close_()">Cancel</button></div><button class="g" style="width:100%;margin-top:8px;color:var(--red)" onclick="delLoc('${e}')">Delete location</button>`)}
function saveLoc(e){const k=decodeURIComponent(e),n=$('ln').value.trim();if(!n)return toast('Enter name');if(n!=k&&allLocs().includes(n))return toast('Name already used');
 items.forEach(i=>{if((i.loc||'Main Warehouse')==k)i.loc=n});locList=locList.filter(x=>x!=k);if(!locList.includes(n))locList.push(n);save();close_();toast('Location updated')}
function delLoc(e){const k=decodeURIComponent(e);if(items.some(i=>(i.loc||'Main Warehouse')==k))return toast('Move its items to another location first');locList=locList.filter(x=>x!=k);save();close_()}
async function scanPhoto(inp){const f=inp.files[0];if(!f)return;const sm=$('sm');sm.textContent='Reading photo…';
 try{const bm=await createImageBitmap(f),s=Math.min(1,1280/Math.max(bm.width,bm.height)),cv=document.createElement('canvas');cv.width=Math.round(bm.width*s);cv.height=Math.round(bm.height*s);
  const cx=cv.getContext('2d',{willReadFrequently:true});cx.drawImage(bm,0,0,cv.width,cv.height);let val=null;
  if('BarcodeDetector' in window){try{const r=await new BarcodeDetector({formats:['qr_code']}).detect(cv);if(r.length)val=r[0].rawValue}catch(e){}}
  if(!val&&window.jsQR){const d=cx.getImageData(0,0,cv.width,cv.height),r=jsQR(d.data,d.width,d.height,{inversionAttempts:'attemptBoth'});if(r)val=r.data}
  inp.value='';if(val)lookup(val);else sm.textContent='No QR found. Move closer, keep the code flat and in focus, then try again.'}
 catch(e){sm.textContent='Could not read the photo. Try again.'}}
function sure(b,fn){if(b._s){fn();return}b._s=1;b.textContent='Tap again to confirm delete'}
function delBill(no){const b=bills.find(x=>x.no==no);if(!b)return;b.lines.forEach(l=>{const i=find(l.code);if(i){i.qty+=l.qty;log.push({t:Date.now(),name:i.name,code:i.code,type:'in',qty:l.qty,note:'Deleted '+no})}});bills=bills.filter(x=>x.no!=no);disp=disp.filter(x=>x.bill!=no);save();close_();toast(no+' deleted · stock returned')}
function delDisp(id){disp=disp.filter(x=>x.id!=id);save();draw();toast('Dispatch deleted')}
function delJob(id){jobs=jobs.filter(j=>j.id!=id);save();draw();toast('Service entry deleted')}
function delRec(t){log=log.filter(r=>r.t!=t);save();draw();toast('Record deleted')}
(function(){const a=notifs();a.forEach(x=>seen[x.k]=1);_ready=true;if(a.length){toast('🔔 '+a.length+' alerts need attention');try{if(Notification.permission==='granted')sys(a.length+' alerts need attention')}catch(e){}}})();
draw();

if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{});