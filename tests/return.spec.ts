import {test, expect} from '@playwright/test';

test('after a case, Back and Tab continue from the selected project',async({page})=>{
  for (const width of [390,1440]) {
    await page.setViewportSize({width,height:810});
    await page.goto('/');
    const explore=page.locator('.hero a[href="#selected"]');
    await explore.press('Enter');
    const links=page.locator('.case-link');
    await links.nth(1).press('Enter');
    await page.waitForURL('**/projects/fomo-firewall/');
    await page.locator('footer').scrollIntoViewIfNeeded();
    await page.goBack();
    await expect(links.nth(1)).toBeFocused();
    await expect(links.nth(1)).toBeInViewport();
    await page.keyboard.press('Tab');
    await expect(links.nth(2)).toBeFocused();
    await page.goBack();
    await expect(explore).toBeFocused();
  }
});

test('English intro actions remain clear of all three point labels',async({page})=>{
  await page.goto('/');
  await page.evaluate(()=>document.fonts.ready);
  for(const [n,name] of ['huangshan','wuling','huashan'].entries()){
    await page.locator('[data-pick]').nth(n).click();
    await expect(page.locator('[data-place-link]')).toHaveAttribute('href',new RegExp('#'+name+'$'));
    for(const width of [971,988,1000,1024,1100,1101,1200,1440]) {
      await page.setViewportSize({width,height:780});
      const issues=await page.evaluate(async()=>{
        await new Promise<void>(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r())));
        const samples=Array.from(document.querySelectorAll('.spot-reading,[data-sample]')).filter(el=>el.getClientRects().length);
        if(samples.length!==1) return ['sample count: '+samples.length];
        const r=samples[0].getBoundingClientRect();
        return Array.from(document.querySelectorAll('.hero .actions a')).filter(el=>{
          const a=el.getBoundingClientRect();
          return a.right+6>r.left && a.left<r.right+6 && a.bottom+6>r.top && a.top<r.bottom+6;
        }).map(el=>el.textContent);
      });
      expect(issues,name+' at '+width).toEqual([]);
    }
  }
});

test('each landscape retains its crop and the previous choice returns without a second transition',async({page})=>{
  await page.setViewportSize({width:320,height:740});
  await page.emulateMedia({reducedMotion:'no-preference'});
  await page.goto('/');
  for (const [i,name] of [[1,'wuling'],[2,'huashan']] as const) {
    const oldPosition=await page.locator('.scenery img').last().evaluate(img=>getComputedStyle(img).objectPosition);
    const positions=await page.locator('[data-pick]').nth(i).evaluate(b=>new Promise<string[]>(done=>{
      const scene=document.querySelector('.scenery')!;
      const observer=new MutationObserver(()=>{
        const imgs=Array.from(scene.querySelectorAll('img'));
        if(imgs.length>1) {
          done(imgs.map(el=>getComputedStyle(el).objectPosition));
          observer.disconnect();
        }
      });
      observer.observe(scene,{childList:true});
      (b as HTMLButtonElement).click();
    }));
    expect(positions[0]).toEqual(oldPosition);
    expect(positions.at(-1)).not.toEqual(oldPosition);
    await expect(page.locator('.scenery img')).toHaveCount(1);
    await page.locator('[data-alt-link]').click();
    await expect(page.locator('[data-stage]')).toHaveAttribute('data-place',name);
    expect(await page.locator('.scenery img').count()).toBe(1);
    expect(await page.locator('.scenery img').evaluate(el=>el.getAnimations().length)).toBe(0);
  }
});
