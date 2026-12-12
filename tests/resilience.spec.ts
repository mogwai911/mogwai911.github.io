import {expect,test} from '@playwright/test';

test('blocking browser storage leaves the current-page interactions usable',async({page,baseURL})=>{
  const errors:string[]=[];
  const remote:string[]=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('request',r=>{
    if(r.url().startsWith('http')&&new URL(r.url()).origin!==baseURL)remote.push(r.url());
  });
  await page.addInitScript(()=>{
    for (const key of ['localStorage','sessionStorage']) {
      Object.defineProperty(window,key,{get(){throw new DOMException('Storage denied','SecurityError');}});
    }
  });
  await page.setViewportSize({width:390,height:844});
  await page.goto('/zh/');
  await page.locator('[data-pick]').last().click();
  await expect(page.locator('[data-pick][aria-pressed=true]')).toHaveAccessibleName('华山');
  await page.goto('/zh/projects/tb2-diagnostics/walkthrough/');
  await page.locator('.ports label').last().click();
  await expect(page.locator('.readout .retest')).toBeVisible();
  await page.locator('.stage-tabs button').last().click();
  await expect(page.locator('#step-6')).toBeVisible();
  await page.goto('/work/');
  await page.locator('[data-view=grid]').click();
  await expect(page.locator('.card-cover').first()).toBeVisible();
  await page.locator('.work-card').nth(1).click();
  await page.locator('.reader-options label').nth(1).click();
  await expect(page.locator('#result-1')).toBeVisible();
  await page.goto('/pet/');
  await page.locator('[data-action=focus]').click();
  await expect(page.locator('[data-pet]')).toHaveAttribute('data-mode','running');
  await page.locator('[data-action=reset]').click();
  await expect(page.locator('[data-pet]')).toHaveAttribute('data-mode','idle');
  expect(errors).toEqual([]);
  expect(remote).toEqual([]);
});

test('invalid step parameters recover to the first step and preserve a working exit',async({page})=>{
  await page.goto('/projects/tb2-diagnostics/walkthrough/?step=80&view=invalid#roadmap');
  await expect(page.locator('#step-1')).toBeVisible();
  await expect(page.locator('[role=tab][aria-selected=true]')).toHaveCount(1);
  await page.locator('.next-stage').click();
  await expect(page.locator('#step-2')).toBeVisible();
  await page.reload();
  await expect(page.locator('#step-2')).toBeVisible();
  await page.locator('.case-head .return').click();
  await expect(page.locator('.case-identity h1')).toHaveText('TB2 Diagnostics');
});

test('delayed controls reserve space for the timer and home',async({page})=>{
  for(const [path,target] of [['/zh/pet/','.session-hint'],['/zh/','#selected']]){
    await page.goto(path);
    await page.evaluate(()=>document.fonts.ready);
    for(const width of [320,390,1440]){
      await page.setViewportSize({width,height:844});
      const offsetChange=await page.locator(target).evaluate(el=>{
        // Simulate server-rendered control state without depending on Astro's
        // automatic inlining threshold or the bundle name.
        const controls=document.querySelectorAll<HTMLElement>('.pet-tools, .flight-controls');
        const top=el.getBoundingClientRect().top;
        controls.forEach(n=>n.hidden=true);
        const change=el.getBoundingClientRect().top-top;
        controls.forEach(n=>n.hidden=false);
        return change;
      });
      expect(Math.abs(offsetChange),path+' '+width).toBeLessThan(1);
    }
  }
});
