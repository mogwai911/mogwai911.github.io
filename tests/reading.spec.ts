import { expect, test } from '@playwright/test';

test('Back returns keyboard focus to the header that opened the footer',async({page})=>{
  for(const width of [1280,390]){
    await page.setViewportSize({width,height:860});
    await page.goto('/projects/tb2-diagnostics/');
    const trigger=page.locator(width===390?'[data-nav] summary':'.contact-short');
    await trigger.press('Enter');
    if(width===390) await page.locator('#small-nav [href="#contact"]').press('Enter');
    await expect(page.locator('#contact')).toBeInViewport();
    await page.goBack();
    await expect(page.locator('h1')).toBeInViewport();
    await expect(trigger).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(page.locator('.case-head a.return')).toBeFocused();
    await expect(page.locator('h1')).toBeInViewport();
  }
});

test('a deep link has a project name and a way back to the overview',async({page})=>{
  for(const width of [390,1440]){
    await page.setViewportSize({width,height:810});
    await page.goto('/zh/projects/tb2-diagnostics/#example');
    await expect(page.locator('#example h2')).toBeInViewport();
    if(width===390) await page.locator('.chapter-picker summary').click();
    const title=page.locator('.project-jump:visible');
    await expect(title).toContainText('TB2 Diagnostics');
    await title.click();
    await expect(page.locator('h1')).toBeInViewport();
    await expect(page.locator('[data-picker]')).not.toHaveAttribute('open');
  }
});

test('switching languages halfway through the works keeps the same project',async({page})=>{
  await page.setViewportSize({width:390,height:844});
  await page.goto('/work/');
  const alt=page.locator('[data-alt-link]');
  for(const mode of ['list','grid']){
    await page.locator('[data-view='+mode+']').click();
    for (const [n,id] of ['geoagent','fomo-firewall'].entries()){
      const card=page.locator('#'+id);
      await card.evaluate(el=>el.scrollIntoView({block:'start'}));
      await expect(alt).toHaveAttribute('href',(n===0?'/zh':'')+'/work/#'+id);
      await alt.click();
      await expect(card).toBeInViewport();
      await expect(card.locator('h2')).toBeInViewport();
      await expect(page.locator('[data-view='+mode+']')).toHaveAttribute('aria-pressed','true');
    }
  }
});

test('a sample value is visible once even if the projected pin cannot fit',async({page})=>{
  await page.goto('/zh/');
  for(const [n,height] of [694,775,1609].entries()){
    await page.locator('[data-pick]').nth(n).click();
    await expect(page.locator('[data-sample]')).toContainText(String(height));
    for(const width of [320,390,768,970,971,978,980,1024,1366]){
      await page.setViewportSize({width,height:844});
      const label=page.locator('.spot-reading:visible, [data-sample]:visible');
      await expect(label).toHaveCount(1);
      await expect(label).toContainText(String(height));
    }
  }
});

test('double default text size keeps titles, labels and controls readable',async({page})=>{
  test.setTimeout(120_000);
  for(const path of ['/','/zh/','/about/','/zh/about/','/projects/tb2-diagnostics/','/projects/fomo-firewall/','/terrain/']){
    await page.goto(path);
    await page.evaluate(async()=>{
      await document.fonts.ready;
      document.documentElement.style.fontSize='32px';
    });
    await expect(page.locator('html')).toHaveAttribute('data-large-type','');
    for(const [width,height] of [[320,568],[390,844],[568,320],[900,800],[1440,900]]){
      await page.setViewportSize({width,height});
      const errors=await page.evaluate(async()=>{
        await new Promise<void>(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve())));
        const errors:string[]=[];
        const root=document.documentElement;
        if(root.scrollWidth>innerWidth+1)errors.push('page overflow');
        const elements=document.querySelectorAll<HTMLElement>('h1,.specialisms,.plate-nav,.hero .actions,.flight-controls,.case-opening,.proof-panel,.chapter-picker summary,.edition,.trace-options label,.reader-options,.land-link,.proof-title');
        for(const el of elements){
          if(!el.clientWidth)continue;
          const bounds=el.getBoundingClientRect();
          if(bounds.left < -1 || bounds.right > innerWidth+1 || el.scrollWidth > el.clientWidth+3)
            errors.push('horizontal clipping '+el.tagName+'.'+el.className);
        }
        const pilot=document.querySelector('.pilot');
        if(pilot) {
          if(document.querySelector('#hero-name')!.getBoundingClientRect().bottom>pilot.getBoundingClientRect().top+10) errors.push('overlap');
          for(const button of document.querySelectorAll('[data-pick]')){
            const name=button.querySelector('span')!;
            const number=button.querySelector('.place-index')!;
            if(!name.getClientRects().length||number.getClientRects().length) errors.push('landscape label collision');
          }
        }
        return errors;
      });
      expect(errors,path+' '+width).toEqual([]);
    }
  }
});
