/**
 * Exports the bilingual OG artwork from the same real HTML, fonts and
 * Blender renders as the home page. Start the built-site server first.
 */
import { chromium } from '@playwright/test';
import sharp from 'sharp';
import { readFileSync,mkdirSync } from 'node:fs';
import { sharePath } from '../src/data/shares.mjs';

const origin='http://127.0.0.1:'+(process.env.PORT??4360);
const stylesheet=readFileSync('art/social.css','utf8');
const routes=Array.from(readFileSync('dist/sitemap-0.xml','utf8').matchAll(/<loc>(.*?)<\/loc>/g), match=>new URL(match[1]).pathname);
mkdirSync('public/share',{recursive:true});

const browser=await chromium.launch({executablePath:process.env.CHROME_PATH});
const page=await browser.newPage({
  viewport:{width:1200,height:630},
  deviceScaleFactor:2, reducedMotion:'reduce'
});
try {
  const only = process.argv.slice(2);
  for (const lang of ['en','zh']) {
    if(only.length && !only.includes('/')) continue;
    await page.goto(origin+(lang==='en'?'/':'/zh/'));
    await page.addStyleTag({content:`
      .masthead, .hero .actions, .flight-tools, [data-wave], .intro { display:none; }
      .hero { --rise:50%; --plane:598px; --axis:307px; height:630px; min-height:0; border:0; }
      .hero-body { width:calc(100% - 136px); padding:0; }
      .lead { width:56%; }
      #hero-name { font-size:164px; margin-top:31px; margin-bottom:37px; }
      .specialisms { font-size:24px; gap:15px; }
      .mast-label { font-size:16px; }
      .domain { margin-top:85px; font:500 19px/1.2 var(--mono); color:var(--jade); }
    `});
    await page.locator('.lead').evaluate(root=>{
      const label=document.createElement('p');
      label.className='domain';
      label.textContent='mogwai911.github.io';
      root.append(label);
    });
    await page.evaluate(async()=>{
      await document.fonts.ready;
      await Promise.all([...document.querySelectorAll('.hero img')].map(img=>img.decode()));
    });
    const capture=await page.locator('.hero').screenshot({animations:'disabled'});
    await sharp(capture).resize(1200,630).jpeg({quality:92,chromaSubsampling:'4:4:4'})
      .toFile('public/flight/'+lang+'-share.jpg');
  }
  for (const route of routes) {
    const path=route.replace(/^\/zh\//,'/');
    const lang=route.startsWith('/zh/')?'zh':'en';
    if(path==='/' || (only.length && !only.includes(path))) continue;
    await page.goto(origin+route);
    await page.addStyleTag({content:stylesheet});
    await page.evaluate(async({path,lang})=>{
      const select=selector=>document.querySelector(selector);
      const words=selector=>select(selector)?.textContent.trim() || '';
      const el=(tag,c,label='')=>{
        const element=document.createElement(tag);
        element.className=c;
        element.textContent=label;
        return element;
      };
      const name=path.split('/').filter(Boolean).pop();
      const post=path.startsWith('/f1/')&&path!=='/f1/';
      const zh=lang==='zh';
      const cover=el('div','cover '+name+(post?' race':''));
      const graphic=el('div','cover-image');
      const brand=el('div','cover-stamp');
      const host=el('div','cover-host','mogwai911.github.io');
      const text=el('div','cover-copy');
      const head=el('div','cover-head');
      const subtitle=el('div','cover-body');
      const source=select('main h1');
      if(!source)throw Error('No title '+path);
      head.append(...[...source.childNodes].map(node=>node.cloneNode(true)));
      head.querySelector('.seal')?.remove();
      const label=post?(zh?'F1 短札':'F1 notes')+'   /   '+words('.story-title .flag')
        :words('.case-identity .eyeline')||words('.page-title .flag')||words('.portrait .flag')||
        words('.pet-layout .eyeline')||(zh?'工作之外':'Interests');
      brand.append(select('.brand .monogram').cloneNode(true),'Kylian',el('span','',label));
      const device={'tb2-diagnostics':'tb2','fomo-firewall':'fomo','geoagent':'geo'}[name];
      function photo(path,style='spread'){
        const image=new Image();
        image.src=path;
        image.alt='';
        graphic.classList.add(style);
        graphic.append(image);
      }
      if(device)photo('/field/'+device+'.webp','device');
      else if(post)graphic.append(select('.race-plate').cloneNode(true));
      else if(name==='f1')graphic.append(select('.livery').cloneNode(true));
      else if(name==='about')photo('/images/vienna-hero-1800.webp');
      else if(name==='hobbies')photo('/images/f1-notes-1800.webp');
      else if(name==='aigc-pov')photo('/images/aigc-pov.webp');
      else if(name==='walkthrough')graphic.append(select('.socket-demo').cloneNode(true));
      else if(name==='pet')graphic.append(select('.companion-sprite').cloneNode(true),el('strong','','25:00'));
      else {
        graphic.classList.add('map-line');
        graphic.append(select('.drawing svg').cloneNode(true));
      }
      if(path.startsWith('/projects/')&&name!=='walkthrough'){
        head.lang='en';
        subtitle.textContent=words('.case-subtitle');
      }
      if(post)subtitle.textContent=words('.story-subtitle');
      if(name==='walkthrough')subtitle.textContent=zh?'从一次失败追到接口约定':'Tracing a failed service check';
      if(name==='work')subtitle.textContent=zh?'AI 应用、Agent 评测与 GIS':'AI applications, agent evaluation and GIS';
      if(name==='hobbies')subtitle.textContent=zh?'F1 短札、影像与桌宠':'F1 notes, a film and a desktop pet';
      text.append(head);
      if(subtitle.textContent)text.append(subtitle);
      cover.append(brand,text,host,graphic);
      document.body.replaceChildren(cover);
      await document.fonts.ready;
      await Promise.all([...cover.querySelectorAll('img')].map(img=>img.decode()));
      let size=parseFloat(getComputedStyle(head).fontSize);
      while (size>=36 && (head.scrollWidth>(post?610:561)||text.offsetHeight>337)) {
        head.style.fontSize=(--size)+'px';
      }
      const bounds=head.getBoundingClientRect();
      if (bounds.right>719 || text.offsetHeight>337)throw Error('Title overflow '+path);
    },{path,lang});
    const file='public'+sharePath(lang,path);
    const frame=await page.locator('.cover').screenshot({animations:'disabled'});
    await sharp(frame).resize(1200,630).jpeg({quality:90,chromaSubsampling:'4:4:4'}).toFile(file);
    console.log(file);
  }
} finally { await browser.close(); }
