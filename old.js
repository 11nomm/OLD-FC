(()=>{
const $=s=>document.querySelector(s),root=$('#root'),esc=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;'),uid=()=>crypto.randomUUID()
let session,d,mode=localStorage.oldMode||'demo',page=0,cid='',filter=0
const pages=['الرئيسية','البطولات','المباريات','الأندية','اللاعبون','الإحصائيات','المالية','الإدارة'],icons=['layout-dashboard','trophy','calendar-days','shield','users','chart-no-axes-column','wallet','settings'],states=['قادمة','مباشرة','منتهية'],metrics=['الأهداف','الصناعة','التدخلات','التمريرات','الأخطاء','فقدان الكرة','استعادة الكرة'],formats=['دوري','ذهاب وإياب','خروج المغلوب','مجموعات وإقصائيات','سويسري','مخصص']
function demo(){
let teams=['الصقور','العاصفة','الذئاب','الملوك','النخبة','النجوم'].map((name,i)=>({name,id:'t'+i})),players=['Fahad','Nawaf','Saad','Khalid','Ziyad','Majed'].map((name,i)=>({name,id:'p'+i,team:'t'+i,num:i+7,pos:'ST'}))
return {teams,players,cups:[{id:'c',name:'دوري المحترفين',format:formats[0],ids:teams.map(t=>t.id)}],money:[],games:[[0,1,3,1],[2,3,2,0],[4,5,1,1],[0,2,1,0],[1,4],[3,5]].map(([a,b,x=0,y=0],i)=>({id:'g'+i,cup:'c',a:'t'+a,b:'t'+b,x,y,state:i<3?2:i===3?1:0,round:i<3?'الجولة 1':'الجولة 2',time:'2026-12-'+(i<3?'18':'19')+'T'+(18+i)+':00',stats:{['p'+a]:[x],['p'+b]:[y]}}))}
}
async function awaitLogout(){await api({action:'logout'});location.reload()}
function login(){
root.innerHTML='<section class="auth"><div class="logo">OLD FC<span>PRO CLUBS</span></div><form><label>اسم المستخدم<input name="name" autocomplete="username" required maxlength="32"></label><label>كلمة المرور<input type="password" name="password" minlength="12" maxlength="128" placeholder="12 حرفًا على الأقل" required></label><button class="white" value="login">دخول</button><button value="signup">إنشاء حساب</button><p role="alert"></p></form></section>'
$('form').onsubmit=async e=>{
e.preventDefault()
try{let r=await fetch('/api',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({...Object.fromEntries(new FormData(e.target)),action:e.submitter.value})})
if(r.ok)location.reload()
else $('form p').textContent=r.status===429?'حاول لاحقًا':r.status===409?'الاسم مستخدم':'تحقق من الاسم وكلمة المرور'}catch{$('form p').textContent='تعذر الاتصال'}
}}
async function api(q={}){
let r=await fetch('/api',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({...q,rev:session?.rev})})
if(r.status===401){login();throw Error('login')}
if(!r.ok)throw Error(r.status===409?'عدّل شخص آخر البيانات. حدّث الصفحة.':'تعذّر حفظ البيانات')
return r.json()
}
async function load(){session=await api();if(!session.real){root.innerHTML='<center><h1>OLD</h1>'+(session.role==='guest'?btn('طلب الانضمام','request'):session.role==='pending'?'طلبك قيد المراجعة':'تم إيقاف الوصول')+btn('خروج','logout')+'</center>';return}
d=session[mode]||demo();render()}
async function save(q={action:'save',mode,data:d}){try{await api(q);await load()}catch(e){alert(e.message);await load()}}
const btn=(s,a,c='')=>'<button class="'+c+'" data-a="'+a+'">'+s+'</button>',team=id=>d.teams.find(t=>t.id===id),cup=()=>d.cups.find(t=>t.id===cid),games=()=>d.games.filter(g=>g.cup===cid),crest=id=>'<i class="crest c'+d.teams.findIndex(t=>t.id===id)%6+'">'+esc(team(id)?.name.slice(0,2))+'</i>',club=id=>'<span class="club">'+crest(id)+esc(team(id)?.name)+'</span>',empty='<p>لا توجد بيانات حتى الآن</p>'
function rank(){
return (cup()?.ids||[]).map(id=>{let n=0,p=0,f=0,l=0,w=0;for(let g of games())if(g.state===2&&[g.a,g.b].includes(id)){n++;let [x,y]=g.a===id?[g.x,g.y]:[g.y,g.x];f+=x;l+=y;p+=x>y?3:x===y?1:0;w+=+(x>y)}return {id,n,p,f,l,w}}).sort((a,b)=>b.p-a.p||(b.f-b.l)-(a.f-a.l)||b.f-a.f)}
function table(head,rows){return '<div class="scroll"><table><thead><tr>'+head.map(x=>'<th>'+x+'</th>').join('')+'</tr></thead><tbody>'+rows.map(row=>'<tr>'+row.map(x=>'<td>'+x+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>'+(rows.length?'':empty)}
const standings=()=>table(['#','النادي','لعب','فاز','+/-','نقاط'],rank().map((r,i)=>[i+1,club(r.id),r.n,r.w,r.f-r.l,'<b>'+r.p+'</b>']))
function match(g){return btn('<small class="st'+g.state+'">'+states[g.state]+'</small>'+club(g.a)+'<strong dir="ltr">'+(g.state?g.x+' - '+g.y:g.time.slice(11))+'</strong>'+club(g.b)+'<small>'+esc(g.round)+'<br>'+g.time.slice(5,10)+'</small>','game:'+g.id,'game')}
const panel=(s,h,a='')=>'<section><header><h3>'+s+'</h3>'+a+'</header>'+h+'</section>',totals=id=>metrics.map((_,i)=>games().reduce((v,g)=>v+(g.state===2?g.stats[id]?.[i]||0:0),0))
function render(){
if(!cup())cid=d.cups[0]?.id||''
let c=cup(),gs=games().sort((a,b)=>a.time.localeCompare(b.time)),select='<select id="pick">'+d.cups.map(t=>'<option value="'+t.id+'" '+(cid===t.id?'selected':'')+'>'+esc(t.name)+'</option>').join('')+'</select>',body='',add=(s,a)=>btn('＋ '+s,a,'white'),tabs=['الكل',...states].map((x,i)=>btn(x,'filter:'+i,filter===i?'on':'')).join('')
if(page===0)body='<article><small dir="ltr">OLD &nbsp; / &nbsp; PRO CLUBS</small><h1>'+esc(c?.name||'ابدأ أول بطولة')+'</h1><p>'+(c?esc(c.format)+'　 •　 '+c.ids.length+' أندية　 •　 '+gs.length+' مباريات':'أضف الأندية ثم اختر نظام البطولة')+'</p>'+btn(c?'إدارة البطولة　←':'إضافة نادٍ',c?'cup:'+cid:'team','white')+'</article><div class="grid">'+panel('المباريات',gs.sort((a,b)=>[1,0,2].indexOf(a.state)-[1,0,2].indexOf(b.state)).slice(0,5).map(match).join('')||empty,btn('عرض الكل ←','nav:2'))+panel('جدول الترتيب',standings(),btn('التفاصيل','nav:5'))+'</div>'
if(page===1)body=panel('البطولات',d.cups.map(t=>btn(esc(t.name)+'　 ·　'+esc(t.format)+'　 ←','cup:'+t.id,'row')).join('')||empty,add('بطولة','cup'))
if(page===2)body=panel('جدول المباريات','<nav>'+tabs+'</nav>'+(gs.filter(g=>!filter||g.state===filter-1).map(match).join('')||empty),c?add('مباراة','game'):'')
if(page===3)body=panel('الأندية',d.teams.map(t=>btn(club(t.id)+'<small>'+d.players.filter(p=>p.team===t.id).length+' لاعبين　←</small>','team:'+t.id,'row')).join('')||empty,add('نادٍ','team'))
if(page===4)body=panel('قائمة اللاعبين',d.players.map(p=>btn('<b>'+esc(p.name)+' #'+p.num+' · '+esc(p.pos)+'</b>'+club(p.team),'player:'+p.id,'row')).join('')||empty,add('لاعب','player'))
if(page===5)body=panel('ترتيب الأندية',standings())+panel('إحصائيات اللاعبين',table(['اللاعب',...metrics],d.players.map(p=>[esc(p.name),...totals(p.id)]).sort((a,b)=>b[1]-a[1])))
if(page===6)body=panel('الرصيد　'+d.money.reduce((s,m)=>s+m.amount,0).toFixed(2)+' ر.س',d.money.map(m=>btn(esc(m.name)+'　'+m.amount+' ر.س','money:'+m.id,'row')).join('')||empty,add('حركة','money'))
if(page===7)body=panel('فريق الإدارة','<p>'+esc(session.name)+' · '+(session.role==='owner'?'المالك':'إداري')+'</p>'+session.users.map(u=>'<div class="row">'+esc(u.name)+' · '+({pending:'بانتظار الموافقة',blocked:'موقوف',admin:'إداري'})[u.role]+'<div>'+(u.role!=='admin'?btn('قبول','admin:'+u.id):'')+(u.role!=='blocked'?btn(u.role==='admin'?'إزالة':'رفض','blocked:'+u.id):'')+'</div></div>').join(''))
root.innerHTML='<aside><div class="logo">OLD<span>PRO CLUBS</span></div>'+pages.map((s,i)=>btn('<img src="/'+icons[i]+'.svg">'+s,'nav:'+i,i===page?'active':'')).join('')+'<footer>'+esc(session.name)+''+btn('خروج','logout')+'</footer></aside><main><header><h2>'+pages[page]+'</h2><div>'+btn(mode==='demo'?'بيانات تجريبية ⇄':'بياناتي ⇄','mode','mode')+(c?select:'')+'</div></header>'+body+'</main><dialog></dialog>'
if($('#pick'))$('#pick').onchange=e=>{cid=e.target.value;render()}
}
function edit(k,id){
let list=d[k==='money'?k:k+'s'],o=list.find(x=>x.id===id)||{},html='',title={team:'النادي',player:'ملف اللاعب',money:'حركة مالية',game:'تفاصيل المباراة',cup:'إدارة البطولة'}[k]
const input=(n,s,t='text',v=o[n]??'')=>'<label>'+s+'<input required name="'+n+'" type="'+t+'" maxlength="55" '+(t==='number'?'min="0" max="9999"':'')+' value="'+esc(v)+'"></label>',sel=(n,s,arr,v=o[n])=>'<label>'+s+'<select required name="'+n+'">'+arr.map((t,i)=>'<option value="'+(t.id??i)+'" '+((t.id??i)==v?'selected':'')+'>'+esc(t.name??t)+'</option>').join('')+'</select></label>'
if(k!=='game')html=input('name',k==='money'?'البيان':'الاسم')
if(k==='team')html+=d.players.filter(p=>id&&p.team===id).map(p=>'<p>'+esc(p.name)+' · '+esc(p.pos)+'</p>').join('')
if(k==='player'){
if(!d.teams.length)return edit('team')
html+=sel('team','النادي',d.teams)+input('num','رقم القميص','number')+input('pos','المركز')+(id?table(metrics,[totals(id)]):'')}
if(k==='money')html+=input('amount','المبلغ بالريال','number',Math.abs(o.amount||0)).replace('max="9999"','step=".01"')+sel('sign','النوع',['إيراد','مصروف'],+(o.amount<0))
if(k==='cup'){
if(d.teams.length<2)return alert('أضف ناديين على الأقل من صفحة الأندية')
html+=sel('format','النظام',formats,formats.indexOf(o.format))+'<p>الأندية المشاركة</p>'+d.teams.map(t=>'<label class="check"><input type="checkbox" name="ids" value="'+t.id+'" '+(!id||o.ids.includes(t.id)?'checked':'')+'>'+esc(t.name)+'</label>').join('')+'<p>للدوري يمكنك توليد الجدول تلقائيًا. أضف أدوار الأنظمة الأخرى يدويًا من المباريات.</p>'+(!d.games.some(g=>g.cup===id)?'<label class="check"><input type="checkbox" name="auto"> توليد جدول الدوري</label>'+input('start','موعد البداية بتوقيت الرياض','datetime-local','2026-12-20T20:00'):'')
}
if(k==='game'){
let teams=cup().ids.map(team)
html+=input('round','الجولة أو المجموعة','text',o.round||'الجولة 1')+input('time','التوقيت • الرياض','datetime-local',o.time||'2026-12-20T20:00')+sel('state','الحالة',states)+['a','b'].map((n,i)=>sel(n,i?'الضيف':'المضيف',teams,o[n]||teams[i].id)+input(i?'y':'x','الأهداف','number',(i?o.y:o.x)||0)).join('')+'<div id="stats"></div><p>حفظ المباراة كمنتهية يعتمد النتيجة والإحصائيات.</p>'
}
let dialog=$('dialog')
dialog.innerHTML='<form><header><h3>'+title+'</h3><button type="button" data-a="close">✕</button></header>'+html+'<header><button class="white">حفظ</button>'+(id?'<button type="button" id="del">حذف</button>':'')+'</header></form>'
dialog.showModal()
let form=$('form')
if(k==='game'){
let update=()=>{$('#stats').innerHTML=table(['اللاعب',...metrics],d.players.filter(p=>[form.elements.a.value,form.elements.b.value].includes(p.team)||o.stats?.[p.id]).map(p=>[esc(p.name),...metrics.map((_,i)=>input(p.id+i,'','number',o.stats?.[p.id]?.[i]||0))]))}
form.elements.a.onchange=form.elements.b.onchange=update;update()}
if(id)$('#del').onclick=()=>{
if(k==='team'&&(d.cups.some(c=>c.ids.includes(id))||d.players.some(p=>p.team===id))||k==='player'&&d.games.some(g=>g.stats[id]))return alert('هذا السجل مرتبط ببيانات أخرى')
if(confirm('تأكيد الحذف مع المباريات التابعة إن وجدت؟')){list.splice(list.indexOf(o),1);if(k==='cup')d.games=d.games.filter(g=>g.cup!==id);save()}}
form.onsubmit=e=>{
e.preventDefault()
let fd=new FormData(form),v=Object.fromEntries(fd),item={id:id||uid(),name:v.name?.trim()}
if(k!=='game'&&(!item.name||list.some(t=>k!=='money'&&t.id!==id&&t.name===item.name)))return alert('أدخل اسمًا غير مكرر')
if(k==='player')Object.assign(item,{team:v.team,num:+v.num,pos:v.pos})
if(k==='money')item.amount=v.sign==1?-v.amount:+v.amount
if(k==='cup'){
item.ids=fd.getAll('ids');item.format=formats[v.format]
if(item.ids.length<2||d.games.some(g=>g.cup===id&&(!item.ids.includes(g.a)||!item.ids.includes(g.b))))return alert('اختر ناديين على الأقل واحتفظ بأندية المباريات المسجلة')
if(v.auto){
if(v.format>1)return alert('التوليد متاح للدوري فقط')
let ids=[...item.ids];if(ids.length%2)ids.push(null)
for(let r=0;r<(ids.length-1)*(1+Number(v.format));r++){
for(let j=0;j<ids.length/2;j++){
let a=ids[j],b=ids[ids.length-1-j];if(!a||!b)continue
if(r>=ids.length-1)[a,b]=[b,a]
let time=new Date(Date.parse(v.start+'Z')+86400000*r).toISOString().slice(0,16)
d.games.push({id:uid(),cup:item.id,a,b,x:0,y:0,stats:{},state:0,time,round:'الجولة '+(r+1)})}
ids.splice(1,0,ids.pop())}}
cid=item.id}
if(k==='game'){
if(v.a===v.b)return alert('اختر ناديين مختلفين')
item={id:item.id,cup:cid,a:v.a,b:v.b,x:+v.x,y:+v.y,time:v.time,round:v.round,state:+v.state,stats:{}}
for(let p of d.players)if(fd.has(p.id+'0'))item.stats[p.id]=metrics.map((_,i)=>+v[p.id+i])}
if(id)Object.assign(o,item);else list.push(item)
dialog.close();save()}
}
root.onclick=e=>{
let a=e.target.closest('[data-a]')?.dataset.a;if(!a)return
let [k,id]=a.split(':')
if(k==='logout'){awaitLogout();return}
if(k==='close')return $('dialog').close()
if(k==='request')return save({action:'request'})
if(['admin','blocked'].includes(k))return save({action:'role',id:a.slice(k.length+1),role:k})
if(k==='mode'){mode=localStorage.oldMode=mode==='demo'?'real':'demo';cid='';page=0;return load()}
if(k==='nav'){page=+id;filter=0}
else if(k==='filter')filter=+id
else return edit(k,id)
render()}
load().catch(e=>{if(e.message!=='login')root.textContent='تعذر الاتصال. حدّث الصفحة للمحاولة مجددًا.'})
})()
