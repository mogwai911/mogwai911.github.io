import { expect,test } from '@playwright/test';

test('translation keeps the last chapter at the tablet scroll limit',async({page})=>{
  await page.setViewportSize({width:820,height:1180});
  await page.goto('/zh/projects/fomo-firewall/#results');
  const lang=page.locator('[data-alt-link]');
  await expect(lang).toHaveAttribute('href','/projects/fomo-firewall/#results');
  await lang.click();
  await expect(page.locator('#results')).toBeInViewport();
  await expect(page.locator('[data-current-title]')).toContainText('Results');
  await page.locator('.contact-short').click();
  await expect(lang).toHaveAttribute('href','/zh/projects/fomo-firewall/#contact');
  await lang.click();
  await expect(page.locator('[data-copy]').last()).toBeInViewport();
});

test('the same terrain sample survives an explicit return from the home page',async({page})=>{
  await page.setViewportSize({width:320,height:740});
  await page.goto('/zh/terrain/#wuling');
  await page.locator('#wuling .edition label').last().click();
  await page.locator('#wuling input[type=range]').press('End');
  await page.locator('a.brand').click();
  await page.locator('[data-pick]').nth(1).click();
  await expect(page.locator('[data-sample]')).toHaveText('775 m');
  await expect(page.locator('[data-coords]')).toContainText('29.3532');
  await page.locator('[data-place-link]').click();
  await expect(page).toHaveURL(/\/zh\/terrain\/#wuling$/);
  await expect(page.locator('#wuling .comparator .geo-point')).toBeVisible();
  await expect(page.locator('#wuling .sample-key').first()).toContainText('775 m');
  await expect(page.locator('#wuling input[type=range]')).toHaveValue('42');
});

test('terrain comparison hides labels before the cut would truncate them',async({page})=>{
  for(const prefix of ['/','/zh/']){
    await page.setViewportSize({width:320,height:740});
    await page.goto(prefix+'terrain/#huangshan');
    await page.evaluate(()=>document.fonts.ready);
    for(const width of [320,390,940]){
      await page.setViewportSize({width,height:740});
      const bad=await page.locator('#huangshan').evaluate(section=>{
        const slider=section.querySelector<HTMLInputElement>('input[type=range]')!;
        const failures:number[]=[];
        for(let i=0;i<=100;i++){
          slider.valueAsNumber=i;
          slider.dispatchEvent(new Event('input'));
          const bar=section.querySelector('.divide')!.getBoundingClientRect().left;
          for (const label of section.querySelectorAll('.art-label')){
            if(!label.getClientRects().length||getComputedStyle(label).visibility==='hidden') continue;
            const rect=label.getBoundingClientRect();
            if(label.closest('.pigment')?rect.left<bar+1:rect.right>bar-1)failures.push(i);
          }
        }
        return failures;
      });
      expect(bad).toEqual([]);
    }
  }
});

test('short article titles and previous/next links retain a route out of the series',async({page})=>{
  await page.setViewportSize({width:390,height:844});
  await page.goto('/zh/f1/technical-boundaries/');
  await expect(page.locator('.story-subtitle')).toContainText('FIA');
  await expect(page.locator('.continuation')).toContainText('回到首篇');
  await page.locator('.return-article').click();
  await expect(page).toHaveURL(/\/zh\/f1\/global-business\/$/);
  await page.locator('.continuation').click();
  await expect(page).toHaveURL(/\/zh\/f1\/technical-boundaries\/$/);
  await page.goto('/zh/projects/geoagent/');
  await page.locator('.return-article').click();
  await expect(page).toHaveURL(/\/zh\/projects\/fomo-firewall\/$/);
  await page.locator('.reader .readout a').click();
  await expect(page).toHaveURL(/\/zh\/projects\/tb2-diagnostics\/#example$/);
  await expect(page.locator('.chapter-picker summary')).toContainText('TB2');
});

test('project names, cover art, whitespace and the action arrow share one destination',async({page})=>{
  for(const [url,language] of [['/','zh-CN'],['/zh/work/','en']]){
    await page.goto(url);
    const cards=page.locator('.work-card');
    await expect(cards).toHaveCount(3);
    await expect(cards.first().getByRole('link')).toHaveAccessibleName(/^TB2 Diagnostics (Read case study|查看案例)$/);
    await expect(page.locator('[data-alt-link]')).toHaveAttribute('lang',language);
    for(const i of [0,1,2]){
      const card=cards.nth(i);
      await card.evaluate(el=>el.scrollIntoView({block:'center'}));
      const targets=await card.evaluate(el=>{
        const r=el.getBoundingClientRect();
        const points=[[.2,.15],[.5,.5],[.97,.75],[.3,.94]];
        const destination=el.querySelector('a');
        return points.map(([x,y])=>document.elementFromPoint(r.left+x*r.width,r.top+y*r.height)?.closest('a')===destination);
      });
      expect(targets).toEqual([true,true,true,true]);
    }
    await cards.first().getByRole('link').press('Enter');
    await expect(page).toHaveURL(/\/projects\/tb2-diagnostics\/$/);
  }
});
