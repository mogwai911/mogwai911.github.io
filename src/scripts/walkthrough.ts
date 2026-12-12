// All six sections are readable in the original HTML. Enhance them as tabs
// once the controls work. Only deliberate changes enter the shareable URL.
const host = document.querySelector<HTMLElement>('#roadmap')!;
const strip = host.querySelector<HTMLElement>('.stage-tabs')!;
const tabs = Array.from(strip.querySelectorAll<HTMLButtonElement>('[role=tab]'));
const panels = Array.from(host.querySelectorAll<HTMLElement>('[data-step]'));
const controls = host.querySelector<HTMLElement>('.stage-buttons')!;
const previous = host.querySelector<HTMLButtonElement>('.prev-stage')!;
const next = host.querySelector<HTMLButtonElement>('.next-stage')!;
const fixes = host.querySelector<HTMLAnchorElement>('.go-map')!;
const current = controls.querySelector<HTMLElement>('[data-step-now]')!;
const toggle = host.querySelector<HTMLButtonElement>('.expand-route')!;
const report = host.querySelector<HTMLElement>('[data-stage-report]')!;
const language = document.querySelector<HTMLAnchorElement>('[data-alt-link]')!;
const end = tabs.length-1;
let index = 0;
let all = false;

function render() {
  const last = index===end;
  const shift = document.activeElement===next && last;
  strip.hidden = controls.hidden = all;
  host.classList.toggle('compact',!all);
  toggle.setAttribute('aria-expanded',String(all));
  toggle.querySelectorAll('span').forEach((label,i)=>{ label.hidden = i===Number(!all); });
  for (const [i,tab] of tabs.entries()) {
    const active = i===index;
    tab.setAttribute('aria-selected',String(active));
    tab.tabIndex=active?0:-1;
    const panel = panels[i];
    panel.inert=!all && !active;
    panel.classList.toggle('selected',active);
    if(all) {
      panel.removeAttribute('role');
      panel.removeAttribute('aria-labelledby');
      panel.removeAttribute('tabindex');
    } else {
      panel.setAttribute('role','tabpanel');
      panel.setAttribute('aria-labelledby',tab.id);
      panel.tabIndex=active?0:-1;
    }
  }
  current.textContent = String(index+1).padStart(2,'0');
  previous.setAttribute('aria-disabled', String(index===0));
  next.hidden = last;
  fixes.hidden = !last;
  if(shift) fixes.focus({preventScroll:true});
  const params=new URLSearchParams();
  if(index) params.set('step',String(index+1));
  if(all) params.set('view','all');
  language.dataset.search=params.size?'?'+params:'';
  window.dispatchEvent(new Event('readingstate'));
}
function change(to:number,expand=false) {
  if (to<0 || to>end) return;
  index=to;
  all=expand;
  render();
  const url=new URL(location.href);
  for (const key of ['step','view']) url.searchParams.delete(key);
  new URLSearchParams(language.dataset.search).forEach((value,key)=>url.searchParams.set(key,value));
  url.hash='roadmap';
  try { history.replaceState(history.state,'',url); } catch { /* URL changes are optional. */ }
}
function restore() {
  const params = new URLSearchParams(location.search);
  const target=panels.findIndex(p=>'#'+p.id===location.hash);
  const n=Number(params.get('step'))-1;
  index=target>=0?target:Number.isInteger(n)&&n>=0&&n<=end?n:0;
  all=params.get('view')==='all';
  render();
}
function move(offset:number) {
  if(index+offset<0 || index+offset>end) return;
  change(index+offset);
  report.textContent = tabs[index].innerText+' · '+panels[index].querySelector('h3')!.textContent;
  // Keep consecutive clicks stationary on standard screens. On short displays
  // reveal the new evidence above the fold instead of silently replacing it.
  if(panels[index].getBoundingClientRect().top < parseFloat(getComputedStyle(host).scrollMarginTop)) {
    panels[index].scrollIntoView({block:'start',behavior:'instant'});
  }
}
previous.addEventListener('click',()=>move(-1));
next.addEventListener('click',()=>move(1));
toggle.addEventListener('click',()=>change(index,!all));
for (const [i,tab] of tabs.entries()) {
  tab.addEventListener('click',()=>{
    change(i);
    const panel = panels[i];
    if(panel.getBoundingClientRect().top>innerHeight*.67) {
      panel.scrollIntoView({block:'start',behavior:'instant'});
    }
  });
  tab.addEventListener('keydown',event=>{
    const target = {
      ArrowRight:(i+1)%tabs.length, ArrowLeft:(i+end)%tabs.length, Home:0, End:end,
    }[event.key];
    if(target===undefined) return;
    event.preventDefault();
    change(target);
    tabs[target].focus({preventScroll:true});
  });
}
toggle.hidden=false;
restore();
window.addEventListener('popstate',restore);
window.addEventListener('pageshow',restore);
export {};
