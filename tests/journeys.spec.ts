import {test,expect,type Page} from '@playwright/test';

const small={width:390,height:844};
const errors=new WeakMap<Page, string[]>();
test.beforeEach(({page})=>{
  const failures:string[]=[];
  errors.set(page,failures);
  page.on('pageerror',e=>failures.push(e.message));
  page.on('response',res=>{
    if(res.status()>=400 && !res.url().includes('does-not-exist')) failures.push(res.status()+' '+res.url());
  });
});
test.afterEach(({page})=>expect(errors.get(page)).toEqual([]));

test('home → landscape → bilingual relief comparison',async({page})=>{
  const media:string[]=[];
  page.on('request',req=>{if(req.url().endsWith('/wave.webp'))media.push(req.url());});
  await page.goto('/');
  await expect(page.locator('h1')).toHaveText('Kylian');
  await page.locator('[data-wave]').click();
  await expect(page.locator('[data-hello]')).toContainText('Topo');
  expect(media).toHaveLength(0);
  const choices=page.locator('[data-pick]');
  await choices.nth(2).click();
  await expect(page.locator('[data-caption]')).toHaveText('Huashan');
  await page.keyboard.press('ArrowLeft');
  await expect(page.locator('[data-caption]')).toHaveText('Wulingyuan');
  await page.locator('[data-alt-link]').click();
  await expect(page.locator('[data-caption]')).toHaveText('武陵源');
  await page.locator('[data-place-link]').click();
  await expect(page).toHaveURL(/\/zh\/terrain\/#wuling$/);
  const panel=page.locator('#wuling');
  await expect(panel.locator('.pigment img.daylight')).toBeVisible();
  await expect(panel.locator('.pigment img.print')).toBeHidden();
  const slider=panel.locator('[type=range]');
  await slider.press('End');
  await expect(slider).toHaveValue('100');
  await slider.press('Home');
  await expect(slider).toHaveValue('0');
  await slider.press('ArrowRight');
  await expect(slider).toHaveValue('1');
  await panel.locator('.edition label').last().click();
  await expect(panel.locator('.pigment img.daylight')).toBeHidden();
  await expect(panel.locator('.pigment img.print')).toBeVisible();
  await expect(slider).toHaveAttribute('aria-valuetext',/版画 99%/);
  await panel.locator('[data-restore]').click();
  await expect(slider).toHaveValue('42');
  await expect(slider).toBeFocused();
  await expect(page.locator('[data-alt-link]')).toHaveAttribute('href','/terrain/#wuling');
});

test('interacting plays exactly one response when motion is enabled',async({page})=>{
  await page.emulateMedia({reducedMotion:'no-preference'});
  await page.goto('/zh/');
  expect(await page.locator('.wave-clip').count()).toBe(0);
  await page.locator('[data-wave]').press('Enter');
  const clip=page.locator('.wave-clip');
  await expect(clip).toBeVisible();
  expect(await clip.evaluate((img:HTMLImageElement)=>img.naturalWidth)).toBeGreaterThan(500);
  await expect(page.locator('.rabbit:not(.wave-clip)')).toBeHidden();
  await expect(clip).toHaveCount(0);
  await expect(page.locator('.rabbit')).toBeVisible();
});

test('menu focus, Escape, contact fallback and a usable recovery page',async({page})=>{
  await page.setViewportSize(small);
  await page.goto('/zh/');
  const summary=page.locator('[data-nav] summary');
  await summary.press('Enter');
  await expect(page.locator('#small-nav')).toBeVisible();
  await page.keyboard.press('Tab');
  await expect(page.locator('#small-nav a').first()).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(summary).toBeFocused();
  await expect(page.locator('#small-nav')).toBeHidden();
  await summary.click();
  await page.locator('#small-nav [href="#contact"]').click();
  await expect(page.locator('#contact')).toBeInViewport();
  await page.evaluate(()=>Object.defineProperty(navigator,'clipboard',{configurable:true,value:undefined}));
  await page.locator('.email-row button').click();
  await expect(page.locator('.email-row .feedback')).toContainText('手动复制');
  expect(await page.evaluate(()=>getSelection()?.toString())).toContain('@');
  const result=await page.goto('/does-not-exist/missing/path');
  expect(result?.status()).toEqual(404);
  await expect(page.locator('h1')).toHaveText('404');
  await page.locator('.maps [href="/zh/map/"]').click();
  await expect(page.locator('h1')).toHaveText('网站地图');
});

test('compare → grid → diagnosis → scenario → next project → retained layout',async({page})=>{
  await page.goto('/work/');
  await expect(page.locator('[data-view=list]')).toHaveAttribute('aria-pressed','true');
  await page.locator('[data-view=grid]').click();
  await expect(page.locator('.work-card .card-cover').first()).toBeVisible();
  await page.locator('.work-card').first().click();
  await expect(page.locator('h1')).toHaveText('TB2 Diagnostics');
  await page.locator('.trace-options label').nth(1).click();
  await expect(page.locator('.readout .readout-1')).toContainText('Connected');
  await page.locator('.trace-options input').nth(1).press('ArrowRight');
  await expect(page.locator('.readout .readout-2')).toBeVisible();
  await page.locator('.actions a[href="#scenario"]').click();
  await expect(page.locator('.outcome').first()).toBeInViewport();
  await page.locator('.outcome').nth(2).click();
  await expect(page.locator('#result-2')).toBeVisible();
  await expect(page.locator('#result-0')).not.toBeVisible();
  await expect(page.locator('.chapter-nav a[href="#workflow"]')).toHaveAttribute('aria-current','location');
  await page.locator('.continuation').click();
  await expect(page).toHaveURL(/\/projects\/fomo-firewall\/$/);
  await page.locator('.reader-options label').last().click();
  await expect(page.locator('.reader .readout-2')).toContainText('Skip this item');
  await page.locator('.return').first().click();
  await expect(page.locator('[data-view=grid]')).toHaveAttribute('aria-pressed','true');
  await page.locator('[data-alt-link]').click();
  await expect(page.locator('[data-view=grid]')).toHaveAttribute('aria-pressed','true');
  await page.locator('[data-view=list]').click();
  await expect(page.locator('.comparison').first()).toBeVisible();
});
