import {test,expect} from '@playwright/test';
import {readFileSync} from 'node:fs';

const sitemap=readFileSync('dist/sitemap-0.xml','utf8');
const routes=[...sitemap.matchAll(/<loc>(.*?)<\/loc>/g)].map(m=>new URL(m[1]).pathname);
routes.push('/404.html');
const widths=[320,360,390,430,600,750,751,780,781,850,900,940,941,1024,1280,1440,1920,2560];

for (const locale of ['en','zh']) {
  test('layout, titles, imagery and controls · '+locale,async({page,browserName})=>{
    test.setTimeout(300_000);
    const checks=browserName==='chromium'?widths:[320,390,750,781,900,1440,1920];
    const issues:string[]=[];
    const paths=routes.filter(path=>path.startsWith('/zh/')===(locale==='zh'));
    for (const route of paths) {
      await page.goto(route);
      const missing=await page.evaluate(async()=>{
        const all=[...document.images];
        for(const img of all) img.loading='eager';
        await Promise.allSettled(all.map(img=>img.decode()));
        await document.fonts.ready;
        return all.filter(img=>!img.naturalWidth).map(img=>img.src);
      });
      if(missing.length)issues.push(route+' '+JSON.stringify(missing));
      for(const width of checks){
        await page.setViewportSize({width,height:width>=1000?900:800});
        const local=await page.evaluate(async()=>{
          await document.fonts.ready;
          const problems:string[]=[];
          const doc=document.documentElement;
          if(doc.scrollWidth>doc.clientWidth+1)problems.push('page width '+doc.scrollWidth);
          const items=document.querySelectorAll<HTMLElement>('h1,h2,h3,h4,p,.email-row>a,a.button,.actions,.specialisms,.flight-controls,.environments button span,.section-head,.primary,.switch>span,.stage-tabs button,.by-stage,.ports label span,.connections,.audit-note summary,.source-files a,.stage-proof dd,.role-tags,.outcome,.timer,.eyeline,.inline,.card-action,.title-stack,footer nav,.track-side,.work-fact,.case-guide,.readout>div,.flow ol,table');
          for(const el of items){
            const r=el.getBoundingClientRect();
            if(!r.width||!r.height||getComputedStyle(el).visibility==='hidden')continue;
            const name=(el.className||el.tagName)+'['+el.textContent?.trim().slice(0,23)+']';
            if(r.left<-1||r.right>doc.clientWidth+1)problems.push(name+' crosses page edge');
            if(el.scrollWidth>el.clientWidth+3 && el.clientWidth>0 && !el.matches('table,.case-guide'))problems.push(name+' overflows '+(el.scrollWidth-el.clientWidth));
          }
          const header=document.querySelector('.masthead-inner')!;
          const headerItems=[...header.children].map(x=>x.getBoundingClientRect()).filter(x=>x.width>0);
          for(let i=0;i<headerItems.length-1;i++) {
            if(headerItems[i].right>headerItems[i+1].left+1)problems.push('nav collision');
          }
          for(const button of document.querySelectorAll<HTMLElement>('.environments button,.pet-tools button,[data-wave],.view-toggle button,.ports label,.stage-tabs button,.by-stage,.expand-route,.pin,.screen-shot,.language')) {
            if(button.offsetWidth&&button.offsetHeight<43)problems.push('short control '+button.className);
          }
          return problems;
        });
        issues.push(...local.map(x=>route+' @'+width+' '+x));
      }
    }
    console.log(browserName+' '+paths.length*checks.length+' page/width checks');
    expect(issues).toEqual([]);
  });
}
