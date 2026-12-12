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

test('retired gallery bookmarks lead to the same language home, never a content page',async({page})=>{
  for(const prefix of ['/zh','/en','']) {
    const home=prefix==='/zh'?'/zh/':'/';
    await page.goto(prefix+'/terrain/?view=flight#wuling');
    await expect.poll(()=>new URL(page.url()).pathname).toBe(home);
    await expect(page.locator('h1')).toHaveText('Kylian');
    await expect(page.locator('a[href*="terrain/"]')).toHaveCount(0);
    await expect(page.locator('.flight-controls')).toBeVisible();
    await expect(page.locator('.hero')).not.toContainText(/样点|Terrain atlas|地形图集|SRTM/i);
  }
});

test('the map nests the walkthrough under TB2 and keeps Work selected',async({page})=>{
  for(const prefix of ['/zh','']){
    await page.goto(prefix+'/map/');
    const url=prefix+'/projects/tb2-diagnostics/';
    const link=page.locator('.directory li.child a[href="'+url+'walkthrough/"]');
    await expect(link).toHaveCount(1);
    await expect(page.locator('.directory li:has(a[href="'+url+'"])+li.child a')).toHaveAttribute('href',url+'walkthrough/');
    await link.click();
    await expect(page.locator('.primary [aria-current]')).toHaveAttribute('href',prefix+'/work/');
    await page.locator('.continuation').click();
    await expect.poll(()=>new URL(page.url()).pathname).toBe(url);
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
