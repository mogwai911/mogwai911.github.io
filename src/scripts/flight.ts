import { art } from '../data/prints';
const host = document.querySelector<HTMLElement>('[data-hero]')!;
const lang = document.documentElement.lang.startsWith('zh') ? 'zh' : 'en';
const movement = matchMedia('(prefers-reduced-motion: reduce)');
const stage = host.querySelector<HTMLElement>('[data-stage]')!;
const scene = stage.querySelector<HTMLElement>('.scenery')!;
const readout = stage.querySelector<HTMLElement>('[data-announce]')!;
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
  readout.textContent = lang==='zh' ? '已切换到'+place.name.zh+'背景' : 'Background changed to '+place.name.en;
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
stage.querySelector<HTMLElement>('.flight-controls')!.hidden = false;
try {
  const stored = sessionStorage.getItem('kylian-landscape');
  const pick = art.findIndex(item=>item.file===stored);
  if (pick>0) choose(pick,false);
} catch { /* Keep the server-rendered landscape. */ }

const pilot = stage.querySelector<HTMLElement>('[data-pilot]')!;
const wave = pilot.querySelector<HTMLButtonElement>('[data-wave]')!;
const hello = pilot.querySelector<HTMLElement>('[data-hello]')!;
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
