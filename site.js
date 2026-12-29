{
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)],root=document.documentElement;
const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v)),mix=(a,b,t)=>a+(b-a)*t,{sin,cos,PI}=Math;
let moving=!matchMedia('(prefers-reduced-motion: reduce)').matches;
root.classList.toggle('go',moving);if(!moving)root.style.scrollBehavior='auto';
const D=(y,m,d)=>new Date(y,m-1,d),now=new Date(),today=D(now.getFullYear(),now.getMonth()+1,now.getDate());

/* text that comes from dates */
const L=[["How an LLM works",40,"28 Oct to 6 Dec",D(2026,10,28),D(2026,12,6)],["How an LLM is built and adapted",36,"7 Dec to 11 Jan",D(2026,12,7),D(2027,1,11)],["How an LLM is used well",38,"12 Jan to 18 Feb",D(2027,1,12),D(2027,2,18)],["Agentic, multimodal and production AI",40,"19 Feb to 30 Mar",D(2027,2,19),D(2027,3,30)],["Responsible AI and the research frontier",21,"31 Mar to 20 Apr",D(2027,3,31),D(2027,4,20)]];
$('#lay').innerHTML=L.map((l,i)=>{const on=today>=l[3]&&today<=l[4];return`<div class="lay${on?' on':''}" style="--i:${i}"><i style="--w:${l[1]/40*100}%"></i><b>${l[0]}</b><span>${l[1]} hours, ${l[2]}${on?'. In my plan now':''}</span></div>`}).join('');


/* the runner, used in the 10K race */
const runner=(c,x,y,s,f,o={})=>{ // feet at x,y; s = height; f = stride phase
  const leg=s*.25,run=o.cheer?0:1,hip=[x,y-s*.47-Math.abs(cos(f))*s*.045*run],lean=.17*run,neck=[hip[0]+sin(lean)*s*.33,hip[1]-cos(lean)*s*.33];
  const seg=(p,a,l)=>[p[0]+sin(a)*l,p[1]+cos(a)*l],line=(w,col,...p)=>{c.lineWidth=w;c.strokeStyle=col;c.beginPath();p.forEach((q,i)=>i?c.lineTo(...q):c.moveTo(...q));c.stroke()};
  c.lineCap=c.lineJoin='round';
  const limb=(g,col,shoe)=>{const a=run?.18+.78*sin(g):(shoe?.12:-.12),k=run?.22+1.35*Math.max(0,cos(g)):0,kn=seg(hip,a,leg),an=seg(kn,a-k,leg);line(s*.085,col,hip,kn,an);line(s*.075,shoe||col,an,seg(an,a-k+1.45,s*.085))};
  const arm=(g,col)=>{const sh=[neck[0],neck[1]+s*.04];if(!run){const w=sin(f*.7)*.12,e=seg(sh,PI+(col===o.dim?-.6:.6)+w,s*.17);return line(s*.065,col,sh,e,seg(e,PI+(col===o.dim?-.25:.25)+w,s*.16))}
    const a=-.1+.75*sin(g),e=seg(sh,a,s*.16);line(s*.065,col,sh,e,seg(e,a+1.55,s*.15))};
  limb(f+PI,o.dim,null);arm(f,o.dim);
  line(s*.15,o.shirt,[neck[0],neck[1]+s*.06],[hip[0],hip[1]-s*.05]);line(s*.13,o.shorts||o.dim,[hip[0],hip[1]-s*.03],hip);
  limb(f,o.skin,o.shirt);arm(f+PI,o.skin);
  c.fillStyle=o.skin;c.beginPath();c.arc(neck[0]+s*.045*run,neck[1]-s*.105,s*.083,0,7);c.fill();
};

/* the greeting: letters stretch in, then lean away from the pointer */
{const h=$('h1'),lines=h.innerHTML.split('<br>');h.setAttribute('aria-label',lines.join(' '));
h.innerHTML=lines.map(l=>`<div aria-hidden="true">${l.split(' ').map(w=>`<span>${[...w].map(c=>`<b>${c}</b>`).join('')}</span>`).join(' ')}</div>`).join('')}
const letters=$$('h1 b').map((el,i)=>({el,i,v:0}));
let nameT=0,px=-1e4,py=-1e4;
$('#top').addEventListener('pointermove',e=>{if(e.pointerType==='mouse'){px=e.clientX;py=e.clientY}});
$('#top').addEventListener('pointerleave',()=>{px=py=-1e4});
const setLetter=(l,k,y)=>{const key=k.toFixed(2)+y.toFixed(1);if(l.key===key)return;l.key=key;l.el.style.fontVariationSettings=`"wght" ${(700-400*k).toFixed(0)}`;l.el.style.transform=`translateY(${y.toFixed(1)}px)`};
const greet=dt=>{nameT+=dt;const boxes=nameT>1.8&&px>-1e4?letters.map(l=>l.el.getBoundingClientRect()):null;
  letters.forEach((l,i)=>{const q=clamp((nameT-i*.035)/.95),e=1-Math.pow(1-q,4);let near=0;if(boxes){const b=boxes[i];near=clamp(1-Math.hypot(px-b.x-b.width/2,(py-b.y-b.height/2)*1.1)/190)}l.v+=(near-l.v)*Math.min(1,dt*9);setLetter(l,Math.max(1-e,l.v),(1-e)*70-l.v*10)})};

/* behind the greeting: dots that drift, join up and gather round the mouse */
const nc=$('#net'),n2=nc.getContext('2d');let nw=0,nh=0,dots=[];
const hex=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)),rgba=(h,a)=>`rgba(${hex(h).join()},${a})`,css=getComputedStyle(root),FG=css.getPropertyValue('--pale').trim(),HOT=css.getPropertyValue('--hot').trim();
const sizeNet=()=>{if(!nc.clientWidth)return;const d=Math.min(devicePixelRatio||1,2);nw=nc.clientWidth;nh=nc.clientHeight;nc.width=nw*d;nc.height=nh*d;n2.setTransform(d,0,0,d,0,0);
  const r=(n=>()=>(n=n*16807%2147483647)/2147483647)(41);dots=Array.from({length:Math.round(clamp(nw*nh/11500,34,120))},()=>({x:(nw<800?r():Math.pow(r(),.62))*nw,y:r()*nh,a:(r()-.5)*22,b:(r()-.5)*22,s:1.5+r()*2}));drawNet(0)};
const drawNet=dt=>{if(!nw)return;n2.clearRect(0,0,nw,nh);
  const mouse=px>-1e4,far=nw<700?105:150,calm=(x,y)=>nw<800?(y<nh*.7?.4:1):clamp((x/nw-.3)/.32,.16,1); // fainter behind the words
  for(const p of dots){p.x+=p.a*dt;p.y+=p.b*dt;if(p.x<0||p.x>nw)p.a*=-1;if(p.y<0||p.y>nh)p.b*=-1;p.x=clamp(p.x,0,nw);p.y=clamp(p.y,0,nh);if(mouse){const dx=px-p.x,dy=py-p.y,d=Math.hypot(dx,dy);if(d<230&&d>60){p.x+=dx/d*16*dt;p.y+=dy/d*16*dt}}}
  n2.lineWidth=1.1;const join=(a,b,x,y,col)=>{n2.strokeStyle=col;n2.beginPath();n2.moveTo(a,b);n2.lineTo(x,y);n2.stroke()};
  dots.forEach((p,i)=>{for(let j=i+1;j<dots.length;j++){const q=dots[j],d=Math.hypot(p.x-q.x,p.y-q.y);if(d<far)join(p.x,p.y,q.x,q.y,rgba(FG,(1-d/far)*.5*Math.min(calm(p.x,p.y),calm(q.x,q.y))))}
    const near=mouse?clamp(1-Math.hypot(px-p.x,py-p.y)/230):0,k=calm(p.x,p.y),hub=i%6===0;if(near)join(px,py,p.x,p.y,rgba(HOT,near*.9));
    n2.fillStyle=hub||near?rgba(HOT,Math.max(near,k)):rgba(FG,.75*k);n2.beginPath();n2.arc(p.x,p.y,p.s+(hub?1.4:0)+near*2,0,7);n2.fill()})};
const netRO=new ResizeObserver(sizeNet);netRO.observe(nc);sizeNet();

/* things that move as you scroll */
$$('h2').forEach(h=>{const t=h.textContent;h.setAttribute('aria-label',t);h.innerHTML=t.split(' ').map((w,i)=>`<span class="w" aria-hidden="true" style="--i:${i}">${w}</span>`).join(' ')});
$$('.job>div:last-child').forEach(e=>e.classList.add('up'));$$('.proj article').forEach(e=>e.style.setProperty('--i',[...e.parentNode.children].indexOf(e)%3));
const secs=[6015,5127,4759],lanes=$$('.lane').map((e,i)=>({bar:e.querySelector('i'),cv:e.querySelector('canvas'),track:e.querySelector('div'),col:['#8e867b','#d8d6d4','#c3e64b'][i],s:secs[i]}));
lanes.forEach(l=>{l.cv.width=120;l.cv.height=124;l.c=l.cv.getContext('2d');l.c.scale(2,2)});
let raceT=1,racing=false;
const drawRace=()=>lanes.forEach((l,i)=>{const d=raceT*4759/l.s;l.bar.style.transform=`scaleX(${d})`;l.cv.style.transform=`translateX(${d*l.track.clientWidth}px)`;l.c.clearRect(0,0,60,62);runner(l.c,28,58,50,raceT*62*(4759/l.s)+i,{skin:'#f5f5f4',dim:'#746d63',shirt:l.col,shorts:l.col,cheer:i===2&&raceT>=1})});
const startRace=()=>{raceT=0;racing=true;if(!moving){raceT=1;racing=false}drawRace()};
drawRace();$('#again').addEventListener('click',startRace);
const raceRO=new ResizeObserver(drawRace);raceRO.observe($('#race'));
const seen=new IntersectionObserver(es=>es.forEach(e=>{if(!e.isIntersecting)return;seen.unobserve(e.target);e.target.classList.remove('pre');if(e.target.id==='race')startRace()}),{threshold:.2});
if(moving)$$('h2,.up,#lay,#race').forEach(e=>{if(e.getBoundingClientRect().top>innerHeight){if(e.id!=='race')e.classList.add('pre');seen.observe(e)}});
const links=$$('nav>a'),sections=links.map(a=>$(a.hash)),pill=$('nav i'),jobs=$$('.job'),topics=$$('#writing li');let cur,tab=null;
const mark=l=>{if(l===cur)return;cur=l;$$('nav a').forEach(a=>{a.classList.toggle('on',a===l);if(a===l)a.setAttribute('aria-current','true');else a.removeAttribute('aria-current')});
  pill.style.width=(l?l.offsetWidth:0)+'px';if(l){pill.style.transform=`translateX(${l.offsetLeft}px)`;const n=$('nav');n.scrollTo({left:l.offsetLeft-(n.clientWidth-l.offsetWidth)/2,behavior:moving?'smooth':'auto'})}};
const onScroll=()=>{if(tab)return mark($$('#mine a').find(a=>a.hash==='#'+tab)||null);
  const h=innerHeight,mid=h*.55;mark(links[sections.findLastIndex(s=>s.getBoundingClientRect().top<mid)]);
  const r=$('#jobs').getBoundingClientRect(),q=clamp((h*.68-r.top)/r.height);$('#line').style.transform=`scaleY(${moving?q:1})`;jobs.forEach(j=>j.classList.toggle('lit',!moving||j.getBoundingClientRect().top<h*.68));
  let best=0,bd=1e9;topics.forEach((t,i)=>{const b=t.getBoundingClientRect(),d=Math.abs(b.top+b.height/2-h*.5);if(d<bd){bd=d;best=i}});topics.forEach((t,i)=>t.classList.toggle('on',!moving||i===best));
  const c=$('#contact').getBoundingClientRect();$('#disc').style.transform=`translateY(${moving?clamp(c.top/h,0,1)*70:0}%)`};
addEventListener('scroll',onScroll,{passive:true});addEventListener('resize',()=>{cur=undefined;onScroll()});

/* The owner's tabs. They share the menu and open in place of the public sections. A note in this browser says that the
   owner signed in here before. It only decides whether the tabs show; Firebase checks the account before any content loads. */
const TABS=[['today','Today'],['news','News'],['my-prep','My prep'],['my-training','My training']],box=$('#panel'),store=v=>{try{v?localStorage.setItem('signed-in','1'):localStorage.removeItem('signed-in')}catch{}};
let owner=false,area=null,back=0;try{owner=localStorage.getItem('signed-in')==='1'}catch{}
$('#mine').innerHTML=TABS.map(([h,t])=>`<a href="#${h}">${t}</a>`).join('');
const menu=()=>{$('#mine').hidden=$('#acct').hidden=!owner;$('#signin').hidden=owner;cur=undefined;onScroll()};
const page={changed(state,email){
  if(state==='in'||state==='out'||state==='refused'){const was=owner;owner=state==='in';store(owner);menu();if(owner&&!was&&!tab)$('nav').scrollTo({left:1e4,behavior:moving?'smooth':'auto'})}
  $('#email').textContent=email;
  if(state==='in')box.close();else if(tab&&state!=='wait')ask()}};
const getArea=()=>area??=import('./private/area.js?v=4').then(m=>m.start({view:$('#own .view'),title:$('#own h1'),panel:$('#panel>div'),page}))
  .catch(e=>{console.error(e);area=null;$('#panel>div').innerHTML='<p class="ttl" id="panel-title">Sign in</p><p>This did not load. Check your connection, then close this box and try again.</p>';if(tab)ask()});
const ask=()=>{if(!box.open)box.showModal()};
$('#signin').addEventListener('click',()=>{ask();getArea()});
$('#panel>button').addEventListener('click',()=>box.close());
box.addEventListener('click',e=>{if(e.target===box)box.close()});
box.addEventListener('close',()=>{if(tab&&!owner)location.hash='top'});
$('#out').addEventListener('click',()=>{$('#acct').open=false;if(tab)location.hash='top';getArea().then(a=>a?.signOut())});
document.addEventListener('click',e=>{if(!e.target.closest('#acct')||e.target.closest('#acct a'))$('#acct').open=false});
document.addEventListener('keydown',e=>{if(e.key==='Escape')$('#acct').open=false});
const route=()=>{const h=location.hash.slice(1),next=h==='update'||TABS.some(t=>t[0]===h)?h:null,was=tab;
  if(next&&!was)back=scrollY;tab=next;
  $('#own').hidden=!tab;$('#top').hidden=$('#public').hidden=!!tab;
  document.title=(tab?(TABS.find(t=>t[0]===tab)?.[1]||'Update content')+' | ':'')+'Phani Ramavarapu';
  if(tab||area)getArea().then(a=>a?.show(tab));
  if(tab)scrollTo({top:0,behavior:'instant'});
  else if(was){const to=h&&h!=='top'&&sections.find(s=>s.id===h);if(to)to.scrollIntoView({behavior:'instant'});else scrollTo({top:h==='top'?0:back,behavior:'instant'})}
  cur=undefined;onScroll()};
addEventListener('hashchange',route);
$('nav a').addEventListener('click',()=>{if(!tab)scrollTo({top:0})});
menu();route();if(owner)getArea();

/* one clock for everything drawn by script */
let last=0;
const frame=t=>{if(!moving)return;const dt=Math.min(.05,(t-last)/1000||0);last=t;if(!tab&&scrollY<innerHeight){greet(dt);drawNet(dt)}
  if(racing){raceT=Math.min(1,raceT+dt/5);if(raceT>=1)racing=false;drawRace()}requestAnimationFrame(frame)};
if(moving)requestAnimationFrame(frame);
}
