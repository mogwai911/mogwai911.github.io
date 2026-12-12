import { art, describeSample } from '../data/prints';
import { markers } from '../data/markers';
const host = document.querySelector<HTMLElement>('[data-hero]')!;
const lang = document.documentElement.lang.startsWith('zh') ? 'zh' : 'en';
const movement = matchMedia('(prefers-reduced-motion: reduce)');
const stage = host.querySelector<HTMLElement>('[data-stage]')!;
const scene = stage.querySelector<HTMLElement>('.scenery')!;
const caption = stage.querySelector<HTMLElement>('[data-caption]')!;
const sample = stage.querySelector<HTMLElement>('[data-sample]')!;
const coords = stage.querySelector<HTMLElement>('[data-coords]')!;
const readout = stage.querySelector<HTMLElement>('[data-announce]')!;
const link = stage.querySelector<HTMLAnchorElement>('[data-place-link]')!;
const controls = stage.querySelector<HTMLElement>('.environments')!;
const choices = Array.from(controls.querySelectorAll('button'));
let requested = 0;
let visible = 0;
let updateId = 0;

async function choose(i: number, remember = true) {
  requested = i;
  const request = ++updateId;
  readout.textContent = '';
  choices.forEach((button,index) => button.classList.toggle('loading',i===index && visible!==i));
  if (visible === i) return;
  const place = art[i];
  const image = new Image();
  image.className = 'dawn';
  image.dataset.place = place.file;
  image.alt = '';
  image.sizes = '(max-width: 750px) 150vw, 80vw';
  image.srcset = `/flight/${place.file}-sm.webp 1280w, /flight/${place.file}.webp 2560w`;
  image.src = `/flight/${place.file}.webp`;
  try { await image.decode(); }
  catch {
    if (request !== updateId) return;
    requested = visible;
    choices[i].classList.remove('loading');
    readout.textContent = lang === 'zh' ? '没有载入新场景，请重试。' : 'Could not load the scene. Try again.';
    return;
  }
  if (request !== updateId) return;
  const previous = scene.querySelectorAll('img');
  scene.append(image);
  const remove = () => previous.forEach(item => item.remove());
  if (remember && !movement.matches && image.animate) {
    const a = image.animate([{opacity:0,transform:'scale(1.025)'},{opacity:1,transform:'scale(1)'}],{duration:470,easing:'ease-out'});
    a.onfinish = remove;
    a.oncancel = remove;
  } else remove();
  visible = i;
  stage.dataset.place = place.file;
  for (const [index,button] of choices.entries()) {
    button.setAttribute('aria-pressed', String(i === index));
    button.classList.remove('loading');
  }
  link.hash = place.file;
  caption.textContent = place.name[lang];
  sample.textContent = markers[place.file].metres+' m';
  coords.textContent = describeSample(place.file,lang);
  readout.textContent = place.name[lang] + ' ' + coords.textContent;
  locate(remember);
  if (remember) {
    try { sessionStorage.setItem('kylian-landscape', place.file); } catch { /* Optional. */ }
  }
}
choices.forEach((button,i) => button.addEventListener('click',()=> choose(i)));
controls.addEventListener('keydown',e => {
  if (!['ArrowRight','ArrowLeft','Home','End'].includes(e.key)) return;
  e.preventDefault();
  const offset = e.key==='ArrowLeft'?-1:1;
  const next = e.key==='Home'?0:e.key==='End'?art.length-1:(requested+offset+art.length)%art.length;
  choices[next].focus();
  choose(next);
});
controls.hidden = false;
try {
  const stored = sessionStorage.getItem('kylian-landscape');
  const pick = art.findIndex(item=>item.file===stored);
  if (pick>0) choose(pick,false);
} catch { /* Keep the server-rendered landscape. */ }

const pilot = stage.querySelector<HTMLElement>('[data-pilot]')!;
const wave = pilot.querySelector<HTMLButtonElement>('[data-wave]')!;
const hello = pilot.querySelector<HTMLElement>('[data-hello]')!;
// Map a DEM sample from the uncropped field into the live object-fit:cover
// rectangle. The start is the red ink dot on the folded map in pose 01.
const leader = stage.querySelector<HTMLElement>('.survey-line')!;
const line = leader.querySelector('path')!;
const pin = leader.querySelector<HTMLElement>('.spot')!;
const reading = leader.querySelector<HTMLElement>('.spot-reading')!;
const deck = stage.querySelector<HTMLElement>('.flight-controls')!;
const actions = host.querySelector<HTMLElement>('.actions')!;
const heroLinks = Array.from(actions.querySelectorAll('a'));
const origin = {x:.129,y:.631};
function locate(change=false) {
  const photo = scene.querySelector('img:last-of-type') as HTMLImageElement;
  // The photo scales in for 470 ms. Use its final frame for the pin.
  const image = scene.getBoundingClientRect();
  const field = stage.getBoundingClientRect();
  const character = pilot.getBoundingClientRect();
  const dock = deck.getBoundingClientRect();
  const marker = markers[art[visible].file];
  const aspect = photo.naturalWidth ? photo.naturalWidth / photo.naturalHeight : 2560/1475;
  const w = Math.max(image.width, image.height*aspect), h=w/aspect;
  const [px,py]=getComputedStyle(photo).objectPosition.split(' ').map(n=>parseFloat(n)/100);
  const x = image.left-field.left+(image.width-w)*px+marker.x*w;
  const y = image.top-field.top+(image.height-h)*py+marker.y*h;
  const sx = character.left-field.left+origin.x*character.width;
  const sy = character.top-field.top+origin.y*character.height;
  const mobile=field.width<=750;
  const enoughRoom=field.height>405 && field.width>970 && x>field.width*.42;
  const nearDock=(x>dock.left-field.left-65 && y>dock.top-field.top-20);
  const inCopy = !mobile && x<field.width*.43 && y<actions.getBoundingClientRect().bottom-field.top+14;
  leader.hidden=x<20 || y<sy+18 || nearDock || inCopy || (field.height<405&&!mobile);
  if(leader.hidden) {
    stage.classList.remove('sample-over-map');
    return;
  }
  pin.style.left=x+'px';
  pin.style.top=y+'px';
  reading.textContent=(lang==='zh'?'样点 ':'Sample ')+marker.metres+' m';
  reading.hidden=!enoughRoom;
  // The pin can fit beside the intro while the full English label would
  // cover About me. Keep the point and move only the text into the dock.
  if(enoughRoom) {
    const left = field.left+x-15-reading.offsetWidth;
    const mid = field.top+y;
    const half = reading.offsetHeight*.5;
    reading.hidden = heroLinks.some(a=>{
      const box=a.getBoundingClientRect();
      return left<box.right+12 && mid+half>box.top-10 && mid-half<box.bottom+10;
    });
  }
  stage.classList.toggle('sample-over-map',!reading.hidden);
  const bend=Math.min(74, (y-sy)*.5);
  line.setAttribute('d',`M${sx} ${sy} C${sx-bend} ${sy+8} ${x-bend*.6} ${y-bend*.75} ${x} ${y}`);
  if (change && !movement.matches && leader.animate) {
    leader.animate([{opacity:0},{opacity:1}],{duration:490,easing:'ease-out'});
    pin.animate([{scale:1.5},{scale:1}],{duration:495,easing:'ease-out'});
  }
}
const resize=new ResizeObserver(()=>locate());
resize.observe(stage);
resize.observe(pilot);
resize.observe(actions);
document.fonts.ready.then(()=>locate());
window.addEventListener('pageshow',()=>locate());
locate();

let timeout: ReturnType<typeof setTimeout>;
let playing = false;
let sequence: HTMLImageElement | undefined;
let bytes: Promise<Blob> | undefined;
let localURL: string | undefined;
// Keep the compressed bytes. Reusing the image URL can resurrect a finished,
// single-loop WebP in Chromium, even if we create a new HTMLImageElement.
async function loadGreeting() {
  const response = await fetch('/flight/wave.webp');
  if (!response.ok) throw new Error('Animation unavailable');
  return response.blob();
}
function reset() {
  clearTimeout(timeout);
  playing = false;
  pilot.classList.remove('saying-hi','playing');
  sequence?.remove();
  if (localURL) URL.revokeObjectURL(localURL);
  localURL = undefined;
  sequence = undefined;
  hello.textContent = '';
}
function speak() {
  pilot.classList.add('saying-hi');
  hello.textContent = lang === 'zh' ? '你好，我是小图！' : "Hi! I'm Topo.";
}
async function greet() {
  if (playing) return;
  playing = true;
  speak();
  timeout = setTimeout(reset, movement.matches ? 2500 : 12000);
  if (movement.matches) return;
  const clip = new Image();
  sequence = clip;
  clip.className = 'rabbit wave-clip';
  clip.alt = '';
  clip.onload = () => {
    if (sequence !== clip || movement.matches) return;
    clearTimeout(timeout);
    pilot.prepend(clip);
    pilot.classList.add('playing');
    timeout = setTimeout(reset, 1890);
  };
  const fallback = () => {
    bytes = undefined;
    if (sequence !== clip) return;
    clearTimeout(timeout);
    timeout = setTimeout(reset, 1800);
  };
  clip.onerror = fallback;
  try {
    bytes ??= loadGreeting();
    const blob = await bytes;
    if (sequence !== clip || movement.matches) return;
    localURL = URL.createObjectURL(blob);
    clip.src = localURL;
  } catch { fallback(); }
}
wave.addEventListener('click',greet);
wave.hidden = false;
movement.addEventListener('change',reset);
window.addEventListener('pagehide',reset);
