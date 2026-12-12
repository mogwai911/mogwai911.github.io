// Validate the generated self-contained HTML independently from the portfolio.
import assert from 'node:assert/strict';
import { chromium } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { openReview } from './serve.mjs';
import { routes } from './pages.mjs';

const browser=await chromium.launch({executablePath:process.env.CHROME_PATH});
const {url,close}=await openReview(process.argv[2]);
const problems=[];
const expectedSizes=[[1440,900],[390,844]];
const checks=async(page,selector)=>page.locator(selector).evaluateAll(async imgs=>{
  return Promise.all(imgs.map(async img=>{
    img.loading='eager';
    await img.decode();
    return [img.naturalWidth,img.naturalHeight];
  }));
});
async function audit(page,label) {
  const result=await new AxeBuilder({page})
    .withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']).analyze();
  for(const error of result.violations) for(const node of error.nodes.slice(0,3)){
    problems.push([label,error.id,node.target,node.failureSummary]);
  }
}
async function viewport(page,where) {
  const issues=await page.evaluate(()=>{
    const errors=[];
    if(document.documentElement.scrollWidth>innerWidth+1)errors.push('overflow');
    for(const el of document.querySelectorAll('header a, .wrap button, .wrap select, summary')){
      const rect=el.getBoundingClientRect();
      if(rect.width && (rect.left < -1 || rect.right > innerWidth+1)) errors.push(el.outerHTML.slice(0,80));
    }
    return errors;
  });
  assert.deepEqual(issues,[],where);
}
try {
  let records=0;
  for (const [width,height] of [[320,740],[390,844],[768,1024],[1440,900]]) {
    const context=await browser.newContext({viewport:{width,height}});
    const page=await context.newPage();
    page.on('pageerror',e=>problems.push(e.message));
    page.on('request',request=>{
      if(request.url()!==url)problems.push('Unexpected request '+request.url().slice(0,120));
    });
    await page.goto(url);
    await page.evaluate(()=>document.fonts.ready);
    await page.context().setOffline(true);
    const device=page.locator('#device');
    const amount=page.locator('#amount');
    assert.equal(await device.inputValue(),width<651?'zh-390':'zh-1440');
    await viewport(page,width+'px default');
    if (width===390||width===1440)await audit(page,width+' main');
    for (const format of ['zh-1440','zh-390','en-1440','en-390']) {
      await device.selectOption(format);
      for (const base of ['r0','r3','r7']) {
        const button=page.locator('[data-base="'+base+'"]');
        await button.click();
        const size=expectedSizes[Number(format.includes('-390'))];
        assert.deepEqual(await checks(page,'.split img'),[size,size]);
        assert.equal(await button.getAttribute('aria-pressed'),'true');
        const sizes=await page.locator('.split img').evaluateAll(
          imgs=>imgs.map(i=>{const r=i.getBoundingClientRect();return [r.width,r.height]}));
        assert.deepEqual(sizes[0],sizes[1]);
        assert.ok(Math.abs(sizes[0][0]/sizes[0][1]-size[0]/size[1])<.001);
      }
    }
    for (const [key,value] of [['Home','0'],['End','100'],['ArrowLeft','99']]) {
      await amount.press(key);
      assert.equal(await amount.inputValue(),value);
      assert.equal(await page.locator('.split').evaluate(el=>el.style.getPropertyValue('--split')),value+'%');
    }
    for(const value of ['0','100','50']) {
      await page.locator('[data-amount="'+value+'"]').click();
      assert.equal(await amount.inputValue(),value);
    }
    await page.locator('nav [href="#gallery"]').click();
    const index=page.locator('#gallery-page');
    await page.locator('[data-shift="-1"]').click();
    assert.equal(await index.inputValue(),'error');
    assert.equal(await page.locator('[data-lang]:disabled').count(),2);
    await page.locator('[data-shift="1"]').click();
    assert.equal(await index.inputValue(),'home');
    for (const {key,lang,id,url:path} of (width===1440?routes:routes.slice(0,2))) {
      await index.selectOption(key);
      if (lang!=='both')await page.locator('[data-lang="'+lang+'"]').click();
      assert.equal(await page.locator('#desktop').getAttribute('data-view'),id+'-1440');
      assert.equal(await page.locator('#phone').getAttribute('data-view'),id+'-390');
      assert.ok((await page.locator('#gallery-path').innerText()).endsWith(path));
      assert.deepEqual(await checks(page,'.previews img'),expectedSizes);
      assert.equal(await page.locator('#desktop-full').getAttribute('data-view'),'full-'+id+'-1440');
      assert.equal(await page.locator('#phone-full').getAttribute('data-view'),'full-'+id+'-390');
    }
    if(width===1440){
      const count=await page.evaluate(async()=>{
        const {screenshots}=JSON.parse(document.querySelector('#payload').textContent);
        const full=Object.keys(screenshots).filter(k=>k.startsWith('full-'));
        for (const key of full){
          const photo=new Image();
          photo.src=screenshots[key];
          await photo.decode();
          const expected=key.endsWith('-390')?390:1440;
          if(photo.naturalWidth!==expected||photo.naturalHeight<(expected===390?844:900))throw Error(key);
        }
        return full.length;
      });
      assert.equal(count,2*routes.length);
    }
    await page.locator('#desktop').click();
    assert.equal(await page.locator('dialog').isVisible(),true);
    assert.deepEqual(await checks(page,'dialog img'),[expectedSizes[0]]);
    if(width===390)await audit(page,'zoom');
    await page.locator('#scale').click();
    assert.equal(await page.locator('dialog img').evaluate(el=>el.clientWidth),1440);
    await page.locator('#scale').click();
    await page.keyboard.press('Escape');
    await page.waitForFunction(()=>document.activeElement?.id==='desktop');
    await index.selectOption('tb2');
    for(const button of ['desktop-full','phone-full']){
      await page.locator('#'+button).click();
      const view=page.locator('dialog .viewport');
      const [[naturalWidth,naturalHeight]]=await checks(page,'dialog img');
      assert.equal(naturalWidth,button==='desktop-full'?1440:390);
      assert.ok(naturalHeight>3000);
      assert.equal(await view.evaluate(v=>v.scrollTop),0);
      const original=await page.locator('dialog img').evaluate(img=>img.clientWidth);
      assert.ok(original<=width);
      await view.evaluate(v=>v.scrollTop=(v.scrollHeight-v.clientHeight)/2);
      await page.locator('#scale').click();
      assert.ok(await page.locator('dialog img').evaluate(img=>img.clientWidth)>original);
      assert.ok(await view.evaluate(v=>Math.abs((v.scrollTop+v.clientHeight/2)/v.scrollHeight-.5)<.02));
      await page.locator('#scale').click();
      assert.equal(await page.locator('dialog img').evaluate(img=>img.clientWidth),original);
      await view.press('End');
      await page.waitForFunction(()=>{
        const v=document.querySelector('.viewport');
        return v.scrollHeight-v.scrollTop-v.clientHeight<3;
      });
      await page.keyboard.press('Escape');
      await page.waitForFunction(id=>document.activeElement?.id===id,button);
    }
    await page.locator('nav [href="#rounds"]').click();
    const picker=page.locator('#round-picker');
    records=await page.locator('.record').count();
    assert.ok(records>=31);
    assert.equal(await picker.inputValue(),'r'+(records-1));
    assert.equal(await picker.locator('option').count(),records);
    await picker.selectOption('r17');
    assert.equal(await page.locator('.record:visible').count(),1);
    assert.equal(await page.locator('.record:visible').getAttribute('id'),'r17');
    await page.locator('[data-step="-1"]').click();
    assert.equal(await picker.inputValue(),'r16');
    await page.locator('[data-step="1"]').click();
    assert.equal(await picker.inputValue(),'r17');
    await page.evaluate(()=>location.hash='r11');
    await page.waitForFunction(()=>document.getElementById('round-picker').value==='r11');
    await page.locator('#expand').click();
    assert.equal(await page.locator('.record:visible').count(),records);
    const big=await checks(page,'.pictures img');
    assert.ok(big.length>=records && big.every(([w,h])=>w>0&&h>0));
    await page.locator('#r7 .visual').first().click();
    assert.ok((await checks(page,'dialog img'))[0][0]>0);
    await page.locator('#close').click();
    for (const id of ['design','production','qa']) {
      await page.evaluate(id=>location.hash=id,id);
      await page.locator('#'+id+'[open]').waitFor();
    }
    await viewport(page,width+'px expanded');
    if(width===390||width===1440)await audit(page,width+' expanded');
    await page.locator('#expand').click();
    await page.evaluate(()=>{
      window.dispatchEvent(new Event('beforeprint'));
      if(document.querySelector('.record[hidden],details:not([open])'))throw Error('Print missing chapters');
      window.dispatchEvent(new Event('afterprint'));
    });
    assert.equal(await page.locator('.record:visible').count(),1);
    await context.close();
    console.log(width+'px verified');
  }
  const simple=await browser.newPage({javaScriptEnabled:false});
  await simple.goto(url);
  assert.equal(await simple.locator('.record:visible').count(),records);
  assert.equal(await simple.locator('.split').isVisible(),false);
  await simple.close();
  assert.deepEqual(problems,[]);
  console.log('Offline check passed. '+records+' entries, '+routes.length+' page pairs, '+routes.length*2+' long views, 12 homepage comparisons, no additional requests.');
} finally {
  close();
  await browser.close();
}
