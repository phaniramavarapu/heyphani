{
const $$=s=>[...document.querySelectorAll(s)],moving=!matchMedia('(prefers-reduced-motion: reduce)').matches;
/* same note as the main page: it only decides which menu shows, it is not access control */
let owner=false;try{owner=localStorage.getItem('signed-in')==='1'}catch{}
document.querySelector('#mine').hidden=!owner;document.querySelector('#who').hidden=owner;
/* bring the current menu item into view on small screens */
const nav=document.querySelector('nav'),here=nav.querySelector('.on');nav.scrollLeft=here.offsetLeft-(nav.clientWidth-here.offsetWidth)/2;
/* the question nearest the middle of the screen lights up */
const asks=$$('.ask li');
const light=()=>{let best=0,bd=1e9;asks.forEach((a,i)=>{const b=a.getBoundingClientRect(),d=Math.abs(b.top+b.height/2-innerHeight*.5);if(d<bd){bd=d;best=i}});asks.forEach((a,i)=>a.classList.toggle('on',!moving||i===best))};
light();addEventListener('scroll',light,{passive:true});addEventListener('resize',light);
if(moving){
  document.documentElement.classList.add('go');
  $$('h2').forEach(h=>{const t=h.textContent;h.setAttribute('aria-label',t);h.innerHTML=t.split(' ').map((w,i)=>`<span class="w" aria-hidden="true" style="--i:${i}">${w}</span>`).join(' ')});
  $$('.steps li').forEach((e,i)=>e.style.setProperty('--i',i));
  const seen=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){seen.unobserve(e.target);e.target.classList.remove('pre')}}),{threshold:.2});
  $$('h2,.up').forEach(e=>{if(e.getBoundingClientRect().top>innerHeight){e.classList.add('pre');seen.observe(e)}});
}
}
