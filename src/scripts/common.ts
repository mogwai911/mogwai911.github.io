export {};
const zh = document.documentElement.lang.startsWith('zh');
const header = document.querySelector<HTMLElement>('[data-header]')!;
const menu = header.querySelector<HTMLDetailsElement>('[data-nav]')!;
const toggle = menu.querySelector('summary')!;
const picker = document.querySelector<HTMLDetailsElement>('[data-picker]');
const currentTitle = picker?.querySelector<HTMLElement>('[data-current-title]');
const firstLabel = currentTitle?.textContent ?? '';
const close = () => { menu.open = false; if (picker) picker.open = false; };
function outside(e: Event) {
  const node = e.target;
  if (!(node instanceof Element)) return;
  const chosen = e.type === 'click' && node.closest('a');
  if (menu.open && (!menu.contains(node) || chosen)) menu.open = false;
  if (picker?.open && (!picker.contains(node) || chosen)) picker.open = false;
}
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
  const y = header.offsetHeight + Math.min(innerHeight * .24, 155);
  let chapter = '';
  for (const item of chapters) {
    if (item.getBoundingClientRect().top <= y || atEnd) chapter = item.id;
  }
  if (scrollY < 6) chapter = '';
  if (!missing) langLink.href = alt + (chapter ? '#' + chapter : '');
  if (currentTitle) {
    const active = links.find(link => link.hash==='#'+chapter && picker?.contains(link));
    const name=active?.lastElementChild?.textContent ?? firstLabel;
    if (name !== currentTitle.textContent) currentTitle.textContent = name;
  }
  for (const link of links) {
    if (link.hash === '#' + chapter) link.setAttribute('aria-current', 'location');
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
