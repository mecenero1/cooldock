(()=>{
const canvas=document.querySelector('.stage canvas'),ctx=canvas.getContext('2d')
const mode=[...document.querySelectorAll('.shapes button')],guide=document.querySelector('#guide'),hint=guide.textContent
let pieces,hits,drag,turn,animation,history,faces=false
const axis=[[1,0,0],[0,1,0],[0,0,1]],quarter=Math.PI/2
const add=(a,b,k=1)=>a.map((v,i)=>v+k*b[i])
function rot(p,a,t){
 const v=p.slice(),i=(a+1)%3,j=(a+2)%3,c=Math.cos(t),s=Math.sin(t)
 v[i]=c*p[i]-s*p[j];v[j]=s*p[i]+c*p[j];return v
}
let view
const project=p=>p.reduce((v,n,i)=>add(v,view[i],n),[0,0,0])
const orbit=(dx,dy)=>{view=view.map(p=>rot(rot(p,1,dx),0,-dy));paint()}
function reset(){
 cancelAnimationFrame(animation);animation=0;turn=drag=null;history=[];pieces=[]
 view=axis.map(p=>rot(rot(p,1,-.64),0,-.46))
 for(let i=0;i<27;i++)pieces.push({p:[i%3-1,Math.floor(i/3)%3-1,Math.floor(i/9)-1],basis:axis.slice(),id:i})
 paint();status()
}
function status(){
 document.querySelector('#moves').textContent='Ходов — '+history.length
 document.querySelector('#undo').disabled=!history.length||!!animation
}
function gradient(x,y,stops){
 const g=ctx.createLinearGradient(-x,-y,x,y)
 stops.forEach(([p,c])=>g.addColorStop(p,c));return g
}
function tile(r,curve,color){ctx.fillStyle=color;ctx.beginPath();ctx.roundRect(-r,-r,2*r,2*r,curve);ctx.fill()}
const gray=v=>{v=Math.round(Math.max(0,Math.min(255,v)));return 'rgb('+v+','+v+','+v+')'}
function paint(){
 const W=canvas.width,S=W/5.95
 ctx.resetTransform();ctx.clearRect(0,0,W,W);hits=[]
 const items=pieces.map(piece=>{
  const moving=turn&&piece.p[turn.axis]===turn.row
  const transform=v=>project(moving?rot(v,turn.axis,turn.angle):v)
  return {piece,center:transform(piece.p),basis:piece.basis.map(transform)}
 })
 items.sort((a,b)=>{
  if(turn){const d=(a.piece.p[turn.axis]-b.piece.p[turn.axis])*view[turn.axis][2];if(d)return d}
  return a.center[2]-b.center[2]
 })
 for(const {piece,center,basis} of items)for(let k=0;k<3;k++){
  const sign=basis[k][2]>0?1:-1,n=basis[k].map(v=>v*sign),normal=piece.basis[k].map(v=>v*sign)
  if(n[2]<.0001)continue
  const u=basis[(k+1)%3],v=basis[(k+2)%3],p=add(center,n,.499)
  ctx.setTransform(S*u[0],S*u[1],S*v[0],S*v[1],W/2+p[0]*S,W/2+p[1]*S)
  tile(.501,.045,'#101011')
  if(!normal.some((x,i)=>x*piece.p[i]===1))continue
  hits.push({p,u,v,normal,piece})
  const brightness=138+38*n[2]-55*n[1]-55*n[0]+(piece.id%5-2)*2
  const shine=.46+.23*Math.sin(p[0]*.85+p[1]*.6)
  tile(.486,.085,gradient(.38,.48,[[0,'#444'],[.18,'#fff'],[.36,'#aaa'],[.55,'#484848'],[.82,'#eee'],[1,'#555']]))
  tile(.458,.067,gradient(.47,.22,[[0,gray(brightness-64)],[shine*.65,gray(brightness-8)],[shine,gray(brightness+66)],[(shine+1)/2,gray(brightness-13)],[1,gray(brightness-37)]]))
  ctx.fillStyle='rgba(20,20,20,.086)'
  for(let i=0;i<58;i++)ctx.fillRect(-.423,-.42+i*.0147,.846,.0045)
 }
}
function pick(x,y){
 for(let i=hits.length-1;i>=0;i--){
  const {p,u,v}=hits[i],a=x-p[0],b=y-p[1],det=u[0]*v[1]-v[0]*u[1]
  if(Math.abs((a*v[1]-b*v[0])/det)<=.5&&Math.abs((b*u[0]-a*u[1])/det)<=.5)return hits[i]
 }
}
function finish(count,remember=true){
 const m=turn,initial=m.angle,start=performance.now(),duration=matchMedia('(prefers-reduced-motion: reduce)').matches?0:210
 function step(now){
  const f=duration?Math.min(1,(now-start)/duration):1
  m.angle=initial+(quarter*count-initial)*(1-(1-f)**3)
  if(f<1){paint();animation=requestAnimationFrame(step);return}
  if(count){
   const apply=v=>rot(v,m.axis,quarter*count).map(Math.round)
   for(const c of pieces)if(c.p[m.axis]===m.row){c.p=apply(c.p);c.basis=c.basis.map(apply)}
   if(remember)history.push({axis:m.axis,row:m.row,count})
  }
  turn=null;animation=0;paint();status()
 }
 animation=requestAnimationFrame(step);status()
}
mode.forEach((b,i)=>b.onclick=()=>{
 faces=!!i;mode.forEach((el,j)=>el.setAttribute('aria-pressed',j===i))
 guide.textContent=faces?'Проведи по плитке вдоль ряда или столбца. Потяни за фон, чтобы повернуть весь куб.':hint
})
canvas.onpointerdown=e=>{
 if(drag||animation||e.button!==0)return
 const r=canvas.getBoundingClientRect(),s=5.95/r.width
 canvas.setPointerCapture(e.pointerId)
 drag={id:e.pointerId,x:e.clientX,y:e.clientY,s,hit:faces&&pick((e.clientX-r.left-r.width/2)*s,(e.clientY-r.top-r.height/2)*s)}
}
canvas.onpointermove=e=>{
 if(!drag||drag.id!==e.pointerId)return
 const dx=(e.clientX-drag.x)*drag.s,dy=(e.clientY-drag.y)*drag.s
 if(!drag.hit){orbit(dx*.95,dy*.95);drag.x=e.clientX;drag.y=e.clientY;return}
 if(!turn){
  if(Math.hypot(dx,dy)<.10)return
  let best=-1
  const {normal,piece}=drag.hit
  for(let a=0;a<3;a++)if(!normal[a]){
   const [x,y]=project(rot(normal,a,quarter)),len=Math.hypot(x,y)||1,score=Math.abs(dx*x+dy*y)/len
   if(score>best){best=score;turn={axis:a,row:piece.p[a],angle:0,x:x/len,y:y/len}}
  }
 }
 turn.angle=Math.max(-quarter,Math.min(quarter,(dx*turn.x+dy*turn.y)*1.24));paint()
}
function release(e){
 if(!drag||drag.id!==e.pointerId)return
 drag=null
 if(turn)finish(e.type==='pointercancel'||Math.abs(turn.angle)<.24?0:Math.sign(turn.angle))
}
canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=release
document.querySelector('#undo').onclick=()=>{
 if(drag||animation||!history.length)return
 const prev=history.pop();turn={...prev,angle:0};finish(-prev.count,false)
}
document.querySelector('#reset').onclick=reset
canvas.onkeydown=e=>{
 if(drag||animation)return
 const dir={ArrowUp:[0,-.17],ArrowDown:[0,.17],ArrowLeft:[-.17,0],ArrowRight:[.17,0]}[e.key]
 if(dir){e.preventDefault();orbit(...dir);return}
 const idx='rludfb'.indexOf(e.key.toLowerCase())
 if(idx<0||e.ctrlKey||e.metaKey||e.altKey)return
 const row=[1,-1,-1,1,1,-1][idx]
 turn={axis:Math.floor(idx/2),row,angle:0};finish(row*(e.shiftKey?-1:1))
}
reset()
})()
