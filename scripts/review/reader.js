(() => {
  const one=selector=>document.querySelector(selector);
  const all=selector=>Array.from(document.querySelectorAll(selector));
  const {routes,screenshots}=JSON.parse(one('#payload').textContent);
  function press(buttons,current) {
    for(const button of buttons)button.setAttribute('aria-pressed',String(button===current));
  }
  const range=one('#amount');
  const bases=all('[data-base]');
  const before=one('#before');
  const device=one('#device');
  const after=one('#after');
  if(matchMedia('(max-width: 650px)').matches)device.value='zh-390';
  function reveal() {
    one('.cut').hidden=range.valueAsNumber===0||range.valueAsNumber===100;
    one('.split').style.setProperty('--split',range.value+'%');
    range.setAttribute('aria-valuetext',before.alt+' '+range.value+'%，交付版 '+(100-range.valueAsNumber)+'%');
  }
  function switchBase(b) {
    press(bases,b);
    const [locale,width]=device.value.split('-');
    const mobile=width==='390';
    const format=(locale==='zh'?'中文':'英文')+(mobile?'手机':'桌面')+'首页';
    one('.split').classList.toggle('mobile',mobile);
    for(const img of [before,after]){
      img.width=Number(width);
      img.height=mobile?844:900;
    }
    before.src=screenshots['compare-'+b.dataset.base+'-'+device.value];
    after.src=screenshots[locale+'-home-'+width];
    before.alt=b.textContent+format;
    after.alt='交付版'+format;
    if(range.valueAsNumber<8)range.value=43;
    reveal();
  }
  device.addEventListener('change',()=>switchBase(one('[data-base][aria-pressed="true"]')));
  for(const b of bases)b.addEventListener('click',()=>switchBase(b));
  for(const b of all('[data-amount]'))b.addEventListener('click',()=>{range.value=b.dataset.amount;reveal();});
  range.addEventListener('input',reveal);
  switchBase(bases[1]);

  const choose=one('#gallery-page');
  const locales=all('[data-lang]');
  let lang='zh';
  function showPage() {
    const route=routes.find(r=>r.key===choose.value&&(r.lang===lang||r.lang==='both'));
    const label=route.lang==='both'?'双语':lang==='zh'?'中文':'英文';
    one('#gallery-path').textContent=label+'　'+route.url;
    for(const b of locales){
      b.disabled=route.lang==='both';
      b.setAttribute('aria-pressed',String(!b.disabled&&b.dataset.lang===lang));
    }
    for(const [id,w,name] of [['desktop',1440,'桌面'],['phone',390,'手机']]){
      const visual=one('#'+id);
      const img=visual.querySelector('img');
      visual.dataset.view=route.id+'-'+w;
      img.alt=route.name+' · '+label+name;
      img.src=screenshots[visual.dataset.view];
      const long=one('#'+id+'-full');
      long.dataset.view='full-'+visual.dataset.view;
      long.setAttribute('aria-label','查看'+name+'长图，'+label+route.name);
    }
  }
  for(const b of locales)b.addEventListener('click',()=>{lang=b.dataset.lang; showPage();});
  for(const b of all('[data-shift]')) b.addEventListener('click',()=>{
    choose.selectedIndex=(choose.selectedIndex+Number(b.dataset.shift)+choose.length)%choose.length;
    showPage();
  });
  choose.addEventListener('change',showPage);
  showPage();

  const records=all('.record');
  const picker=one('#round-picker');
  const expand=one('#expand');
  picker.selectedIndex=records.length-1;
  let full=false;
  let printSnapshot;
  window.addEventListener('beforeprint',()=>{
    if(printSnapshot)return;
    printSnapshot={full, closed:all('details:not([open])')};
    printSnapshot.closed.forEach(el=>el.open=true);
    full=true;
    records.forEach(el=>el.querySelectorAll('img').forEach(img=>img.loading='eager'));
    showRound();
  });
  window.addEventListener('afterprint',()=>{
    if(!printSnapshot)return;
    full=printSnapshot.full;
    printSnapshot.closed.forEach(el=>el.open=false);
    printSnapshot=undefined;
    showRound();
  });
  function showRound() {
    records.forEach((record,i)=>{
      record.hidden=!full&&i!==picker.selectedIndex;
      if(!record.hidden)for(const button of record.querySelectorAll('[data-view]')){
        const img=button.querySelector('img');
        if(!img.getAttribute('src'))img.src=screenshots[button.dataset.view];
      }
    });
    one('[data-step="-1"]').disabled=picker.selectedIndex<=0;
    one('[data-step="1"]').disabled=picker.selectedIndex===records.length-1;
    expand.setAttribute('aria-pressed',String(full));
    expand.textContent=full?'逐轮查看':'展开全部';
  }
  function go() {
    full=false;
    showRound();
    try { history.replaceState(null,'','#'+picker.value); } catch {}
    const top=picker.getBoundingClientRect().top;
    if(top<60 || top>innerHeight*.47)one('#rounds').scrollIntoView();
  }
  for(const b of all('[data-step]'))b.addEventListener('click',()=>{
    picker.selectedIndex+=Number(b.dataset.step);
    go();
  });
  picker.addEventListener('change',go);
  expand.addEventListener('click',()=>{full=!full;showRound();});
  function navigate(){
    const id=location.hash.slice(1);
    const target=document.getElementById(id);
    if(target?.matches('details')){target.open=true;target.scrollIntoView();}
    if(target?.matches('.record')){
      picker.value=id; full=false;showRound();
      one('#rounds').scrollIntoView();
    }
  }
  showRound();
  window.addEventListener('hashchange',navigate);
  navigate();

  const dialog=one('dialog');
  const photo=one('dialog img');
  const viewport=one('.viewport');
  const scale=one('#scale');
  let opener;
  function showSize(actual){
    const long=dialog.classList.contains('long');
    const preserve=long&&dialog.open&&viewport.scrollHeight>0;
    const anchor=preserve?(viewport.scrollTop+viewport.clientHeight/2)/viewport.scrollHeight:0;
    const atStart=viewport.scrollTop<=1;
    dialog.classList.toggle('actual',actual);
    scale.textContent=long?(actual?'适应宽度':'放大'):(actual?'适应窗口':'原尺寸');
    const y=preserve&&!atStart?anchor*viewport.scrollHeight-viewport.clientHeight/2:0;
    viewport.scrollTo(Math.max(0,(viewport.scrollWidth-viewport.clientWidth)/2),y);
  }
  for(const b of all('[data-view],[data-zoom]')) b.addEventListener('click',e=>{
    e.preventDefault();
    opener=b;
    const long=b.hasAttribute('data-width');
    const label=b.querySelector('img')?.alt||b.getAttribute('aria-label')||b.textContent;
    dialog.classList.toggle('long',long);
    if(long) dialog.style.setProperty('--natural',b.dataset.width+'px');
    one('#zoom-title').textContent=label;
    photo.alt=label;
    photo.src=screenshots[b.dataset.view||b.dataset.zoom];
    showSize(false);
    dialog.showModal();
    viewport.scrollTo(0,0);
    (long?viewport:one('#close')).focus({preventScroll:true});
  });
  scale.addEventListener('click',()=>showSize(!dialog.classList.contains('actual')));
  photo.addEventListener('click',()=>scale.click());
  one('#close').addEventListener('click',()=>dialog.close());
  dialog.addEventListener('click',e=>{if(e.target===dialog)dialog.close();});
  dialog.addEventListener('close',()=>opener?.focus({preventScroll:true}));
})();
