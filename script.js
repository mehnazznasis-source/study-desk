const $=id=>document.getElementById(id);
const load=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d}catch{return d}};
const save=(k,v)=>localStorage.setItem(k,JSON.stringify(v));
const key=d=>{d=new Date(d);return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
const addDays=n=>{const d=new Date();d.setDate(d.getDate()+n);return key(d)};
const today=key(new Date());
const daysLeft=due=>Math.round((new Date(due+'T00:00')-new Date(today+'T00:00'))/864e5);
const dayName=d=>['Su','Mo','Tu','We','Th','Fr','Sa'][new Date(d+'T00:00').getDay()];
const last7=()=>[...Array(7)].map((_,i)=>addDays(i-6));
const dl=n=>n<0?Math.abs(n)+' day'+(n==-1?'':'s')+' overdue':n==0?'Due today':n+' day'+(n==1?'':'s')+' left';
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));

let tasks=load('sd_tasks',[
 {id:1,title:'Linear algebra practice set',subject:'Linear Algebra',prio:'high',due:addDays(1),status:'todo'},
 {id:2,title:'Finish SQL joins lab',subject:'SQL',prio:'high',due:addDays(2),status:'prog'},
 {id:3,title:'Java conditionals worksheet',subject:'Java',prio:'medium',due:addDays(4),status:'todo'}]);
let focus=load('sd_focus',{}), moods=load('sd_moods',{}), journal=load('sd_journal',{}), filter='all';
let calM=new Date(); calM.setDate(1);
const quotes=["You don’t need to feel ready. Just open the file.","Small steps every day add up.","Done is better than perfect.","Start with ten minutes. Momentum will do the rest."];

/* tabs */
function go(p){
 document.querySelectorAll('.page').forEach(e=>e.classList.toggle('show',e.id==p));
 document.querySelectorAll('nav button').forEach(b=>b.classList.toggle('on',b.dataset.p==p));
 render();
}
document.querySelectorAll('nav button').forEach(b=>b.onclick=()=>go(b.dataset.p));
$('openBoard').onclick=()=>go('board');

/* theme */
function theme(l){
 document.body.classList.toggle('light',l);
 $('themeToggle').textContent=l?'Dark mode':'Light mode';
 save('sd_light',l);
}
$('themeToggle').onclick=()=>theme(!document.body.classList.contains('light'));
theme(load('sd_light',false));

/* overview */
function renderOverview(){
 const c=s=>tasks.filter(t=>t.status==s).length, done=c('done'), prog=c('prog'), todo=c('todo'), tot=tasks.length;
 $('sProg').textContent=prog;$('sDone').textContent=done;
 $('completedCount').textContent=done;$('progressCount').textContent=prog;$('todoCount').textContent=todo;
 const pct=tot?Math.round(done/tot*100):0;$('percent').textContent=pct+'%';
 const a=tot?done/tot*360:0,b=tot?(done+prog)/tot*360:0;
 $('donut').style.background=tot?`conic-gradient(var(--accent) 0 ${a}deg,var(--orange) ${a}deg ${b}deg,var(--card2) ${b}deg 360deg)`:'var(--card2)';
 const days=last7(),mins=days.map(d=>focus[d]||0),max=Math.max(...mins,30);
 $('sHours').textContent=(mins.reduce((x,y)=>x+y,0)/60).toFixed(1);
 let st=0;for(let i=6;i>=0;i--){if(mins[i]>0)st++;else if(i==6)continue;else break}
 $('sStreak').textContent=st;
 $('bars').innerHTML=days.map((d,i)=>`<div class="bar ${i==6?'today':''}"><span>${mins[i]}m</span><i style="height:${Math.max(14,mins[i]/max*150)}px"></i>${dayName(d)}</div>`).join('');
 const up=tasks.filter(t=>t.status!='done').sort((x,y)=>x.due.localeCompare(y.due)).slice(0,3);
 $('reminders').innerHTML=up.length?up.map(t=>{const n=daysLeft(t.due);return `<div class="rem"><div><b>${esc(t.title)}</b><small>${esc(t.subject)}</small></div><span class="d ${n<=1?'urgent':''}">${dl(n)}</span></div>`}).join(''):'<p class="empty">All caught up 🎉</p>';
 const soon=tasks.filter(t=>t.status!='done'&&daysLeft(t.due)<=2).length;
 $('insightText').textContent=soon?`${soon} task${soon>1?'s are':' is'} due within 2 days. Start with the highest priority one.`:'Nothing urgent. A good day to get ahead.';
 const em=['😄','🙂','😐','😟','😫'];
 $('moods').innerHTML=em.map(e=>`<button class="${moods[today]==e?'on':''}" data-e="${e}">${e}</button>`).join('');
 $('moods').querySelectorAll('button').forEach(b=>b.onclick=()=>{moods[today]=b.dataset.e;save('sd_moods',moods);renderOverview()});
 $('moodWeek').innerHTML=days.map(d=>`<div>${dayName(d)}<br>${moods[d]||'—'}</div>`).join('');
}

/* timer */
const TOTAL=25*60;let left=TOTAL,iv=null;
function drawTimer(){
 const m=String(Math.floor(left/60)).padStart(2,'0'),s=String(left%60).padStart(2,'0');
 $('timer').textContent=m+':'+s;
 $('arc').style.strokeDashoffset=565.5*(1-left/TOTAL);
}
$('startBtn').onclick=()=>{
 if(iv){clearInterval(iv);iv=null;$('startBtn').textContent='Resume';$('timerStatus').textContent='Paused';return}
 $('startBtn').textContent='Pause';$('timerStatus').textContent='Focusing…';
 iv=setInterval(()=>{
  left--;drawTimer();
  if(left<=0){
   clearInterval(iv);iv=null;
   focus[today]=(focus[today]||0)+25;save('sd_focus',focus);
   left=TOTAL;drawTimer();
   $('startBtn').textContent='Start';$('timerStatus').textContent='Session complete 🎉';
   renderOverview();
  }
 },1000);
};
$('resetBtn').onclick=()=>{
 clearInterval(iv);iv=null;left=TOTAL;drawTimer();
 $('startBtn').textContent='Start';$('timerStatus').textContent='Ready to focus';
};

/* board */
const order=['todo','prog','done'];
function card(t){
 const n=daysLeft(t.due);
 return `<div class="task p-${t.prio}"><h4>${esc(t.title)}</h4>
 <div class="r"><span>${esc(t.subject)}</span><em style="${n<=1&&t.status!='done'?'color:var(--orange)':''}">${dl(n)}</em></div>
 <div class="f"><span class="tag ${t.prio}">${t.prio}</span><span class="acts">
 <button onclick="mv(${t.id},-1)">←</button><button onclick="mv(${t.id},1)">→</button><button onclick="del(${t.id})">✕</button></span></div></div>`;
}
function renderBoard(){
 const list=tasks.filter(t=>filter=='all'||t.prio==filter);
 [['todo','colTodo','nTodo'],['prog','colProg','nProg'],['done','colDone','nDone']].forEach(([s,c,n])=>{
  const x=list.filter(t=>t.status==s).sort((a,b)=>a.due.localeCompare(b.due));
  $(c).innerHTML=x.map(card).join('')||'<p class="empty">Nothing here</p>';
  $(n).textContent=x.length;
 });
 renderCal();
 $('quote').textContent=quotes[new Date().getDate()%quotes.length];
}
function mv(id,d){
 const t=tasks.find(x=>x.id==id);
 const i=order.indexOf(t.status)+d;
 if(i<0||i>2)return;
 t.status=order[i];save('sd_tasks',tasks);render();
}
function del(id){tasks=tasks.filter(t=>t.id!=id);save('sd_tasks',tasks);render()}
$('addForm').onsubmit=e=>{
 e.preventDefault();
 tasks.push({id:Date.now(),title:$('tTitle').value.trim(),subject:$('tSubject').value,prio:$('tPrio').value,due:$('tDue').value,status:'todo'});
 save('sd_tasks',tasks);$('tTitle').value='';render();
};
$('tDue').value=addDays(3);
$('chips').querySelectorAll('.chip').forEach(b=>b.onclick=()=>{
 filter=b.dataset.f;
 $('chips').querySelectorAll('.chip').forEach(x=>x.classList.toggle('on',x==b));
 renderBoard();
});

/* calendar */
function renderCal(){
 const y=calM.getFullYear(),m=calM.getMonth();
 $('calTitle').textContent=calM.toLocaleString('en',{month:'long',year:'numeric'});
 const first=new Date(y,m,1).getDay(),n=new Date(y,m+1,0).getDate();
 const dues=new Set(tasks.filter(t=>t.status!='done').map(t=>t.due));
 let h=['Su','Mo','Tu','We','Th','Fr','Sa'].map(d=>`<div class="hd">${d}</div>`).join('')+'<div></div>'.repeat(first);
 for(let d=1;d<=n;d++){
  const k=key(new Date(y,m,d));
  h+=`<div class="dy ${k==today?'today':''} ${dues.has(k)?'due':''}">${d}</div>`;
 }
 $('cal').innerHTML=h;
}
$('prevM').onclick=()=>{calM.setMonth(calM.getMonth()-1);renderCal()};
$('nextM').onclick=()=>{calM.setMonth(calM.getMonth()+1);renderCal()};

/* journal */
function renderJournal(){
 const days=last7().reverse();
 if(!$('jDate').options.length)$('jDate').innerHTML=days.map(d=>`<option value="${d}">${new Date(d+'T00:00').toLocaleDateString()}</option>`).join('');
 $('jText').value=journal[$('jDate').value]||'';
}
$('jDate').onchange=renderJournal;
$('jText').oninput=()=>{journal[$('jDate').value]=$('jText').value;save('sd_journal',journal)};

function render(){renderOverview();renderBoard();renderJournal()}
drawTimer();
render();