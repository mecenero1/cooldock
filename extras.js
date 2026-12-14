(()=>{
const labels=['Часы','Погода','Приложения','Прогресс','Музыка','Задачи','Встречи','Таймер','Прогулка']
const sets=[['clock','tasks','timer','ring'],['weather','music','meeting'],['walk','music','apps','clock']]
let selected=sets[0].slice()
try{
 const saved=JSON.parse(localStorage.getItem('custom-dock'))
 if(Array.isArray(saved)&&saved.length<=5&&saved.every(k=>Object.hasOwn(widgets,k)))selected=saved
}catch{}
function remove(k){selected=selected.filter(v=>v!==k);render()}
function render(){
 const row=$('#custom');row.replaceChildren()
 if(!selected.length)row.textContent='Выбери первый виджет'
 selected.forEach(key=>{
  const [cls,html,title]=widgets[key],b=document.createElement('button')
  b.className='tile '+cls;b.innerHTML=html.replace('id="hour"','class="now"').replace('id="date"','class="today"')
  b.setAttribute('aria-label','Убрать виджет «'+title+'»');b.onclick=()=>remove(key);row.append(b)
 })
 document.querySelectorAll('.pick button').forEach((b,i)=>{
  const active=selected.includes(Object.keys(widgets)[i])
  b.setAttribute('aria-pressed',active);b.disabled=!active&&selected.length>=5
 })
 document.querySelectorAll('.presets button').forEach((b,i)=>b.setAttribute('aria-pressed',sets[i].join()===selected.join()))
 try{localStorage.setItem('custom-dock',JSON.stringify(selected))}catch{}
 updateClock()
}
function updateClock(){
 const now=new Date()
 if($('.now')){$('.now').textContent=now.toLocaleTimeString('ru',{hour:'2-digit',minute:'2-digit'});$('.today').textContent=now.toLocaleDateString('ru',{weekday:'short',day:'numeric',month:'short'})}
}
Object.keys(widgets).forEach((key,i)=>{
 const b=document.createElement('button');b.textContent=labels[i]
 b.onclick=()=>{if(selected.includes(key))remove(key);else if(selected.length<5){selected.push(key);render()}}
 $('.pick').append(b)
})
document.querySelectorAll('.presets button').forEach((b,i)=>b.onclick=()=>{selected=sets[i].slice();render()})
render()
function minute(){clearTimeout(minute.handle);if(!document.hidden){updateClock();minute.handle=setTimeout(minute,60020-Date.now()%60000)}}
minute();document.addEventListener('visibilitychange',minute)
const start=$('#start'),lengths=document.querySelectorAll('.minutes button')
let length=1500,remaining=length,end=0,job
function refresh(){
 clearTimeout(job)
 if(end)remaining=Math.max(0,Math.ceil((end-Date.now())/1000))
 if(!remaining)end=0
 $('.watch output').textContent=[Math.floor(remaining/60),remaining%60].map(n=>String(n).padStart(2,'0')).join(':')
 start.textContent=end?'Пауза':remaining&&remaining<length?'Продолжить':'Старт'
 $('.watch small').textContent=remaining?'':'Готово! Пора размяться.'
 if(end&&!document.hidden)job=setTimeout(refresh,1000-(Date.now()-end+length*1000)%1000+5)
}
start.onclick=()=>{
 if(end){refresh();end=0}
 else{if(!remaining)remaining=length;end=Date.now()+remaining*1000}
 refresh()
}
$('#restart').onclick=()=>{end=0;remaining=length;refresh()}
lengths.forEach(b=>b.onclick=()=>{lengths.forEach(x=>x.setAttribute('aria-pressed',x===b));length=parseInt(b.textContent)*60;$('#restart').click()})
document.addEventListener('visibilitychange',refresh)
})()
