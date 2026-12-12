export {};
const zh = document.documentElement.lang.startsWith('zh');
const header = document.querySelector<HTMLElement>('[data-header]')!;
// Browser text-only zoom and a larger default font can both outgrow the
// normal fixed-size controls. Observe the actual rendered navigation type.
const brand = header.querySelector<HTMLElement>('.brand span')!;
function adaptType() {
  document.documentElement.toggleAttribute('data-large-type', brand.getBoundingClientRect().height > 35);
}
new ResizeObserver(adaptType).observe(brand);
adaptType();
const menu = header.querySelector<HTMLDetailsElement>('[data-nav]')!;
const toggle = menu.querySelector('summary')!;
const picker = document.querySelector<HTMLDetailsElement>('[data-picker]');
const currentTitle = picker?.querySelector<HTMLElement>('[data-current-title]');
const firstLabel = currentTitle?.textContent ?? '';
const close = () => { if (menu.open) menu.open = false; if (picker?.open) picker.open = false; };
function outside(e: Event) {
  const node = e.target;
  if (!(node instanceof Element)) return;
  const chosen = e.type === 'click' && node.closest('a');
  if (menu.open && (!menu.contains(node) || chosen)) menu.open = false;
  if (picker?.open && (!picker.contains(node) || chosen)) picker.open = false;
}
// Preserve the link used to leave an entry. Native scroll restoration can
// put the selected work back in view but leave Tab at the start of the page.
type ReturnTarget = { index:number; path:string; fragment:string };
document.addEventListener('click',e=>{
  if (!(e.target instanceof Element) || e.defaultPrevented || e.button!==0 || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
  const a=e.target.closest<HTMLAnchorElement>('a[href]');
  if (!a || a.origin!==location.origin || a.target || a.hasAttribute('download')) return;
  const fragment=a.pathname===location.pathname && a.search===location.search ? a.hash : '';
  if(fragment && fragment===location.hash) return;
  const returnTarget:ReturnTarget={index:Array.from(document.links).indexOf(a),path:a.pathname,fragment};
  try { history.replaceState({ ...history.state, returnTarget },''); } catch { /* History may be disabled. */ }
});
function focusLink(record:ReturnTarget) {
  const a=document.links[record.index];
  if(!a || a.pathname!==record.path || (record.fragment && a.hash!==record.fragment)) return;
  const trigger=a.closest('details:not([open])')?.querySelector('summary') ?? a;
  if(trigger.getClientRects().length) trigger.focus({preventScroll:true});
}
window.addEventListener('popstate',e=>{
  const record=e.state?.returnTarget;
  if(record?.fragment)requestAnimationFrame(()=>focusLink(record));
});
window.addEventListener('pageshow',event=>{
  const record=history.state?.returnTarget;
  if(!record || record.fragment) return;
  const entry=performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming|undefined;
  if(!event.persisted && entry?.type!=='back_forward')return;
  requestAnimationFrame(()=>{
    // Do not override a focus restored by the browser or chosen by the reader.
    if(document.activeElement===document.body)focusLink(record);
  });
});
document.addEventListener('click', outside);
document.addEventListener('keydown', e => {
  if (e.key !== 'Escape') return;
  if (menu.open) { close(); toggle.focus(); }
  else if (picker?.open) { close(); picker.querySelector('summary')!.focus(); }
});
document.addEventListener('focusin', outside);
window.matchMedia('(min-width: 781px)').addEventListener('change', close);
window.addEventListener('pagehide', close);

// Preserve the reader's chapter across languages, using only stable section IDs.
const langLink = header.querySelector<HTMLAnchorElement>('[data-alt-link]')!;
const alt = langLink.pathname;
const missing = document.querySelector('meta[name="robots"][content="noindex"]');
const progress = header.querySelector<HTMLElement>('.progress')!;
const chapters = Array.from(document.querySelectorAll<HTMLElement>('[data-chapter][id], #contact'));
const links = Array.from(document.querySelectorAll<HTMLAnchorElement>('[data-index] a[href^="#"]'));
function measure() {
  const atEnd = document.documentElement.scrollHeight - window.scrollY - innerHeight < 3;
  const sticky = getComputedStyle(header).position==='sticky' ? header.offsetHeight : 0;
  const y = sticky + Math.min(innerHeight * .24, 155);
  let chapter = '';
  let rowTop = -Infinity;
  for (const item of chapters) {
    // Only expanded sections are independent reading positions. A tab
    // panel keeps the tab strip and its heading in view on translation.
    if(item.dataset.chapter==='subsection') {
      if(item.getAttribute('role')!=='tabpanel' &&
        item.getBoundingClientRect().top <= parseFloat(getComputedStyle(item).scrollMarginTop)+12) chapter=item.id;
      continue;
    }
    const top=item.getBoundingClientRect().top;
    if (item.dataset.chapter==='project') {
      // Cards can share a grid row. Don't select the last card just
      // because the DOM lists it last. Respect an explicit card in the row.
      if (top <= sticky + Math.min(innerHeight*.19,120)) {
        if (top!==rowTop || item.contains(document.activeElement) || location.hash==='#'+item.id) chapter=item.id;
        rowTop=top;
      }
    } else if (top <= y) chapter = item.id;
  }
  // At the very end a deep-linked final chapter can be fully in view
  // together with the footer. A translation should still open that chapter.
  if (atEnd) {
    const explicit = chapters.find(item => '#'+item.id===location.hash);
    const rect = explicit?.getBoundingClientRect();
    const stillReading = rect && rect.bottom > sticky + 24 && rect.top < innerHeight;
    chapter = stillReading && !document.activeElement?.closest('#contact') ? explicit!.id : 'contact';
  }
  if (scrollY < 6 && location.hash!=='#contact') chapter = '';
  const subchapter = chapter ? document.getElementById(chapter)?.dataset.parent : undefined;
  const search = subchapter ? '?view=all' : langLink.dataset.search ?? '';
  if (!missing) langLink.href = alt + search + (chapter ? '#' + chapter : '');
  const section = subchapter ?? (chapter === 'scenario' ? 'workflow' : chapter);
  if (currentTitle) {
    const active = links.find(link => link.hash==='#'+section && picker?.contains(link));
    const name=active?.lastElementChild?.textContent ?? firstLabel;
    if (name !== currentTitle.textContent) currentTitle.textContent = name;
  }
  for (const link of links) {
    if (link.hash === '#' + section) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  }
  const available = document.documentElement.scrollHeight - innerHeight;
  const fraction = available > 0 ? Math.min(1, Math.max(0, scrollY / available)) : 0;
  progress.style.transform = 'scaleX(' + fraction + ')';
}
let pending = false;
function schedule() {
  if (pending) return;
  pending = true;
  requestAnimationFrame(() => { pending = false; measure(); });
}
window.addEventListener('scroll', schedule, { passive: true });
window.addEventListener('resize', schedule);
window.addEventListener('pageshow', schedule);
window.addEventListener('hashchange', schedule);
window.addEventListener('readingstate', schedule);
document.addEventListener('focusin', schedule);
document.fonts.ready.then(schedule);
measure();

document.querySelectorAll<HTMLButtonElement>('button[data-copy]').forEach(button => {
  const message = button.nextElementSibling as HTMLElement;
  let clear: number;
  button.hidden = false;
  button.addEventListener('click', async () => {
    window.clearTimeout(clear);
    const isLink=button.dataset.copy==='link';
    const text=isLink ? location.origin+location.pathname : button.dataset.copy!;
    try {
      await navigator.clipboard.writeText(text);
      button.classList.add('copied');
      message.textContent = isLink ? (zh?'链接已复制':'Link copied') : (zh ? '邮箱已复制' : 'Email copied');
    } catch {
      const range = document.createRange();
      if (isLink) message.textContent=text;
      range.selectNodeContents(isLink ? message : button.previousElementSibling!);
      const selection = getSelection();
      selection?.removeAllRanges();
      selection?.addRange(range);
      if (isLink) return;
      message.textContent = zh ? '已选中，请手动复制' : 'Selected for manual copy';
    }
    clear = window.setTimeout(() => { button.classList.remove('copied'); message.textContent = ''; }, 3000);
  });
});
