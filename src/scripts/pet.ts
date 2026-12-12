export {};
const root=document.querySelector<HTMLElement>('[data-pet]')!;
const stage=root.querySelector<HTMLElement>('.pet-stage')!;
const zh=document.documentElement.lang.startsWith('zh');
const message=root.querySelector<HTMLElement>('[data-message]')!;
const status=root.querySelector<HTMLElement>('[data-status]')!;
const time=root.querySelector<HTMLElement>('[data-time]')!;
const progress=root.querySelector<HTMLElement>('[data-elapsed]')!;
const toggleMotion=root.querySelector<HTMLButtonElement>('[data-motion]')!;
const control=root.querySelector<HTMLButtonElement>('[data-action="focus"]')!;
const reduce=matchMedia('(prefers-reduced-motion: reduce)');
const initialTitle=document.title;
const duration=25*60*1000;
const key='kylian-focus-v1';
type Mode = 'idle'|'hello'|'wait'|'running'|'paused'|'done';
type Clock = { mode:Mode; due:number; left:number };
const labels = {
  idle: zh?['待机','我在。你可以慢慢来。']:['Idle','I’m here. Take your time.'],
  hello: zh?['你好','嗨，今天想做点什么？']:['Hello','Hi! What shall we do today?'],
  wait: zh?['等待中','一起等吧。我就在这里。']:['Waiting','I’ll keep you company while you wait.'],
  running: zh?['专注中','一次只做一件事。']:['In focus','One thing at a time.'],
  paused: zh?['已暂停','休息一下，随时可以继续。']:['Paused','Take a break. I’ll wait.'],
  done: zh?['已完成','时间到！起来走走吧。']:['Finished','Time’s up. Let’s stretch!'],
};
const initial=():Clock => ({mode:'idle',due:0,left:duration});
let clock:Clock=initial();
let heartbeat:number|undefined;
let still=false;
function save() {
  try { sessionStorage.setItem(key, JSON.stringify({clock,still})); } catch { /* The timer can also run in memory. */ }
}
function restore() {
  try {
    const data=JSON.parse(sessionStorage.getItem(key) ?? 'null');
    const c=data?.clock;
    if (c && Object.hasOwn(labels,c.mode) && Number.isFinite(c.due) && Number.isFinite(c.left)) {
      clock=c;
      still=!!data.still;
    }
  } catch { /* Ignore stale data. */ }
}
function motion() {
  toggleMotion.hidden=reduce.matches;
  stage.toggleAttribute('data-still',still || reduce.matches);
  toggleMotion.setAttribute('aria-label',still ? (zh?'播放动画':'Play animation') : (zh?'暂停动画':'Pause animation'));
}
function display(now=Date.now()) {
  const active=clock.mode==='running';
  const ms=active ? Math.max(0,Math.min(duration,clock.due-now)) : clock.left;
  if (active && ms<=0) {
    clock={mode:'done',due:0,left:0};
    refresh();
    return;
  }
  const seconds=Math.ceil(ms/1000);
  const label=[Math.floor(seconds/60),seconds%60].map(n=>String(n).padStart(2,'0')).join(':');
  if (time.textContent!==label) time.textContent=label;
  progress.style.transform='scaleX('+(1-ms/duration)+')';
  document.title=active ? label+' · '+initialTitle : clock.mode==='done' ? labels.done[0]+' · '+initialTitle : initialTitle;
}
function refresh() {
  window.clearInterval(heartbeat);
  const active=clock.mode==='running';
  status.textContent=labels[clock.mode][0];
  message.textContent=labels[clock.mode][1];
  root.toggleAttribute('data-running',active);
  root.dataset.mode=clock.mode;
  control.querySelector('span')!.textContent=active ? (zh?'暂停专注':'Pause focus') : clock.mode==='paused' ? (zh?'继续专注':'Resume focus') : (zh?'开始 25 分钟专注':'Start 25-minute focus');
  motion();
  save();
  if(active) heartbeat=window.setInterval(()=>display(),500);
  display();
}
root.querySelector<HTMLElement>('.pet-tools')!.hidden=false;
root.querySelectorAll<HTMLButtonElement>('[data-action]').forEach(button => {
  button.addEventListener('click',()=>{
    const action=button.dataset.action;
    const now=Date.now();
    if (action==='reset') clock=initial();
    if (action==='focus') {
      if (clock.mode==='running') clock={mode:'paused',due:0,left:Math.max(0,clock.due-now)};
      else {
        const left=clock.mode==='paused' ? clock.left : duration;
        clock={mode:'running',due:now+left,left};
      }
    }
    if (action==='hello'||action==='wait') {
      // Short responses must never erase a running or paused session.
      if (clock.mode==='running'||clock.mode==='paused') {
        message.textContent=labels[action][1];
        return;
      }
      clock={...initial(),mode:action};
    }
    refresh();
  });
});
toggleMotion.addEventListener('click',()=>{still=!still; motion(); save();});
reduce.addEventListener('change',motion);
document.addEventListener('visibilitychange',()=>display());
window.addEventListener('pageshow',e=>{ if (e.persisted) { restore(); refresh(); } });
window.addEventListener('pagehide',()=>window.clearInterval(heartbeat));
restore();
refresh();
