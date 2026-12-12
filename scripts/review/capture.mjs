// Capture the authored site without bringing a browser dependency into its build.
// Use npm run build and npm run serve first, then run npm run review:shots.
import { chromium } from '@playwright/test';
import { mkdirSync, readFileSync } from 'node:fs';
import sharp from 'sharp';
import {routes} from './pages.mjs';

const origin='http://127.0.0.1:'+(process.env.PORT??4360);
const sitemap=readFileSync('dist/sitemap-0.xml','utf8');
const listed=[...sitemap.matchAll(/<loc>(.*?)<\/loc>/g)].map(m=>new URL(m[1]).pathname);
if(listed.length!==routes.length-1||listed.some(p=>!routes.find(r=>r.url===p))) throw Error('Review route list out of date');
mkdirSync('docs/gallery',{recursive:true});
mkdirSync('docs/pages',{recursive:true});
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH});
try {
  for(const [width,height] of [[1440,900],[390,844]]) {
    const page=await browser.newPage({viewport:{width,height},reducedMotion:'reduce'});
    for(const route of routes) {
      const response=await page.goto(origin+(route.key==='error'?'/example-missing-page/':route.url));
      if(response.status()!==(route.key==='error'?404:200))throw Error('Cannot load '+route.url);
      await page.evaluate(async()=>{
        await document.fonts.ready;
        for(const img of document.images)img.loading='eager';
        await Promise.all([...document.images].filter(i=>i.getAttribute('src')).map(img=>img.decode()));
        if(document.querySelector('video')){
          const poster=new Image();
          poster.src=document.querySelector('video').poster;
          await poster.decode();
        }
        await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
      });
      const id=route.id+'-'+width+'.webp';
      const pixels=await page.screenshot({animations:'disabled',fullPage:true});
      const full=sharp(pixels);
      const metadata=await full.metadata();
      if(metadata.width!==width||metadata.height<height)throw Error('Unexpected page dimensions: '+id);
      await full.clone().extract({left:0,top:0,width,height}).webp({quality:88,effort:5,smartSubsample:true}).toFile('docs/gallery/'+id);
      await full.webp({quality:86,effort:4,smartSubsample:true}).toFile('docs/pages/'+id);
      console.log(id, metadata.width, metadata.height);
    }
    await page.close();
  }
} finally { await browser.close(); }
