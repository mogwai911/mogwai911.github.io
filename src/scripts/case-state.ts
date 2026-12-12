// The article can be read without JavaScript. When available, the visitor's
// choices follow them between translations in this tab only.
const project=document.querySelector('article.case')!;
const id=location.pathname.split('/').filter(Boolean).at(-1);
const radios=Array.from(project.querySelectorAll<HTMLInputElement>('input[type=radio]'));
const storageKey=(name:string)=>'kylian-case-'+id+'-'+(name==='triage'?'scenario':name);
function restore() {
  try {
    for (const radio of radios) {
      if (sessionStorage.getItem(storageKey(radio.name))===radio.value) radio.checked=true;
    }
  } catch { /* Optional in private browsing. */ }
}
let reveal = 0;
function showResult(control:HTMLInputElement) {
  const output=control.closest('fieldset')?.querySelector('.branch-result,.readout');
  if (!output) return;
  cancelAnimationFrame(reveal);
  reveal=requestAnimationFrame(()=>{
    const bounds=output.getBoundingClientRect();
    const top=control.getBoundingClientRect().top;
    const gap=innerHeight<500?50:140;
    // Reveal the outcome without hiding the currently focused option.
    const needed=bounds.bottom+12-innerHeight;
    if (needed>0 && top>gap) window.scrollBy({top:Math.min(needed,top-gap),behavior:'instant'});
  });
}
for (const control of radios) {
  // Re-selecting the current option should also reveal its result.
  control.addEventListener('click',()=>showResult(control));
  control.addEventListener('change',()=>{
    if(!control.checked) return;
    const key=storageKey(control.name);
    // FOMO has two views of the same choice, in the header and the flow chart.
    for (const other of radios) {
      if(storageKey(other.name)===key && other.value===control.value) other.checked=true;
    }
    try { sessionStorage.setItem(key,control.value); } catch { /* Keep in the DOM. */ }
    showResult(control);
  });
}
restore();
window.addEventListener('pageshow',restore);
export {};
