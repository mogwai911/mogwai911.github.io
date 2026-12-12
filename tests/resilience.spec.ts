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
  await expect(page.locator('[data-caption]')).toHaveText('华山');
  await page.locator('[data-place-link]').click();
  await page.locator('#huashan .edition label').last().click();
  await expect(page.locator('#huashan .pigment .print').first()).toBeVisible();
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

test('a failed film request leaves both a text version and a direct link',async({page})=>{
  await page.route('**/field/terrain.mp4',route=>route.fulfill({status:503,body:''}));
  await page.goto('/zh/terrain/');
  const film=page.locator('video');
  const button=page.locator('[data-play-film]');
  await expect(button).toBeVisible();
  await expect(film).toHaveJSProperty('paused',true);
  await button.click();
  await expect(page.locator('.film-error')).toBeVisible({timeout:12_000});
  await expect(page.locator('.film-error a')).toHaveAttribute('href','/field/terrain.mp4');
  await page.locator('.film-text summary').press('Enter');
  await expect(page.locator('.film-text p')).toContainText('等高线');
  await page.locator('#huangshan input[type=range]').press('Home');
  await expect(page.locator('#huangshan input[type=range]')).toHaveValue('0');
});

test('delayed controls reserve space for the timer and landscape comparison',async({page})=>{
  for(const [path,target] of [['/zh/pet/','.session-hint'],['/zh/terrain/','#wuling']]){
    await page.goto(path);
    await page.evaluate(()=>document.fonts.ready);
    for(const width of [320,390,1440]){
      await page.setViewportSize({width,height:844});
      const offsetChange=await page.locator(target).evaluate(el=>{
        // Simulate server-rendered control state without depending on Astro's
        // automatic inlining threshold or the bundle name.
        const controls=document.querySelectorAll<HTMLElement>('.pet-tools, .print-entry figcaption');
        const plates=document.querySelectorAll('.comparator');
        const top=el.getBoundingClientRect().top;
        controls.forEach(n=>n.hidden=true);
        plates.forEach(n=>n.classList.remove('ready'));
        const change=el.getBoundingClientRect().top-top;
        controls.forEach(n=>n.hidden=false);
        plates.forEach(n=>n.classList.add('ready'));
        return change;
      });
      expect(Math.abs(offsetChange),path+' '+width).toBeLessThan(1);
    }
  }
});
