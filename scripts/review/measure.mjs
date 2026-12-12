// A local cold load sample. This doesn't extrapolate to real user timing.
import { chromium } from '@playwright/test';
import { mkdirSync, writeFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { routes } from './pages.mjs';

const origin = 'http://127.0.0.1:' + (process.env.PORT ?? 4360);
const browser = await chromium.launch({executablePath:process.env.CHROME_PATH});
const results = [];
const problems = [];
try {
  for (const [width,height,dpr] of [[1440,900,1],[390,844,3],[320,740,2]]) {
    for (const {url} of routes) {
      const page = await browser.newPage({viewport:{width,height},deviceScaleFactor:dpr});
      const label = url + ' @ ' + width + 'px';
      const transfers = [];
      page.on('request',req=>{
        if(!req.url().startsWith(origin+'/')) problems.push(label+' external request '+req.url().slice(0,120));
        transfers.push(new URL(req.url()).pathname);
      });
      page.on('response',res=>{
        if(res.status()>=400)problems.push(label+' server '+res.status()+' '+res.url());
      });
      page.on('pageerror',error=>problems.push(label+' '+error.message));
      await page.addInitScript(()=>{
        window.shifts = 0;
        new PerformanceObserver(list=>{
          for(const entry of list.getEntries())if(!entry.hadRecentInput) window.shifts+=entry.value;
        }).observe({type:'layout-shift',buffered:true});
      });
      await page.goto(origin+url);
      await page.evaluate(()=>document.fonts.ready);
      // Same observation window after font readiness on all pages.
      await page.waitForTimeout(750);
      const sample = await page.evaluate(()=>{
        const items = [...performance.getEntriesByType('navigation'),...performance.getEntriesByType('resource')];
        return {
          bodyKiB: Math.round(items.reduce((total,e)=>total+e.encodedBodySize,0)/1024),
          shifts: Number(window.shifts.toFixed(4)),
          resources: items.map(e=>[new URL(e.name).pathname,e.encodedBodySize]),
        };
      });
      if (transfers.some(file=>file.endsWith('.mp4')||file.endsWith('/wave.webp'))) problems.push(label+' motion loaded before interaction');
      const entry={url,width,height,dpr,requests:transfers.length,...sample};
      console.log(label,entry.bodyKiB+' KiB',entry.shifts);
      results.push(entry);
      await page.close();
    }
  }
  mkdirSync('output',{recursive:true});
  writeFileSync('output/measurements.json',JSON.stringify({engine:browser.version(),results,problems},null,2));
  assert.deepEqual(problems,[]);
  console.log('Verified',results.length,'cold page loads in Chromium. Results: output/measurements.json');
} finally { await browser.close(); }
