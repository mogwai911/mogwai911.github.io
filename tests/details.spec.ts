import { test,expect } from '@playwright/test';

test('mobile reader can zoom, pan, change images and return to the trigger',async({ page })=>{
  await page.setViewportSize({width:390,height:844});
  await page.goto('/zh/projects/fomo-firewall/');
  const first=page.locator('[data-open-screen]').first();
  await first.click();
  const viewer=page.locator('[data-screens]');
  const body=viewer.locator('.zoom-body');
  await expect(viewer).toBeVisible();
  await expect(body).toHaveJSProperty('scrollWidth',1400);
  const from=await body.evaluate(n=>n.scrollLeft);
  expect(from).toBeGreaterThan(650);
  const box=(await body.boundingBox())!;
  await page.mouse.move(box.x+50,box.y+100);
  await page.mouse.down();
  await page.mouse.move(box.x+200,box.y+160,{steps:7});
  await page.mouse.up();
  expect(await body.evaluate(n=>n.scrollLeft)).toBeLessThan(from);
  await viewer.locator('[data-size="2"]').click();
  await expect(body).toHaveJSProperty('scrollWidth',2800);
  await viewer.locator('[data-size=fit]').click();
  expect(await body.evaluate(n=>n.scrollWidth<=n.clientWidth+1)).toBeTruthy();
  await viewer.locator('[data-next]').click();
  await expect(viewer.locator('img')).toHaveAttribute('src',/session.webp$/);
  await page.keyboard.press('ArrowRight');
  await expect(viewer.locator('img')).toHaveAttribute('src',/memory.webp$/);
  await viewer.locator('[data-next]').click();
  await expect(viewer.locator('img')).toHaveAttribute('src',/digest.webp$/);
  await page.keyboard.press('Escape');
  await expect(viewer).toBeHidden();
  await expect(first).toBeFocused();
});

test('GeoAgent data probe and mobile chapter picker',async({page})=>{
  await page.setViewportSize({width:375,height:812});
  await page.goto('/projects/geoagent/');
  const readout=page.locator('.survey .readout div:visible');
  await expect(readout).toContainText('1650');
  await page.locator('.pin').nth(1).click();
  await expect(readout).toContainText('1791');
  await page.locator('.pin').last().click();
  await expect(readout).toContainText('1413');
  await page.locator('.actions [href="#example"]').click();
  const picker=page.locator('[data-picker]');
  await picker.locator('summary').click();
  await picker.locator('a[href="#decisions"]').click();
  await expect(picker).not.toHaveAttribute('open');
  await expect(page.locator('#decisions h2')).toBeInViewport();
  await expect(page.locator('[data-alt-link]')).toHaveAttribute('href','/zh/projects/geoagent/#decisions');
  await page.locator('[data-alt-link]').click();
  await expect(page.locator('#decisions h2')).toBeInViewport();
  await expect(page.locator('html')).toHaveAttribute('lang','zh-CN');
});

test('old F1 fragment, full article, copy link fallback and next reading',async({page})=>{
  await page.goto('/en/f1/#technical-boundaries');
  await expect(page).toHaveURL(/\/f1\/technical-boundaries\/$/);
  await page.evaluate(()=>Object.defineProperty(navigator,'clipboard',{value:undefined}));
  await page.locator('[data-copy="link"]').click();
  await expect(page.locator('.story-message')).toContainText('/f1/technical-boundaries/');
  await page.locator('.continuation').click();
  await expect(page).toHaveURL(/\/f1\/sporting-fairness\/$/);
  await page.locator('.story-actions .inline').click();
  await expect(page).toHaveURL(/\/f1\/#notes$/);
  await expect(page.locator('#notes li')).toHaveCount(3);
  await page.goto('/zh/f1/#global-business');
  await expect(page).toHaveURL(/\/zh\/f1\/global-business\/$/);
});

test('focus timer completes after a language change without losing the paused time',async({page})=>{
  await page.clock.install();
  await page.goto('/pet/');
  const focus=page.locator('[data-action="focus"]');
  const time=page.locator('[data-time]');
  await expect(time).toHaveText('25:00');
  await expect(page.locator('[data-motion]')).toBeHidden();
  await page.locator('[data-action="hello"]').click();
  await expect(page.locator('[data-pet]')).toHaveAttribute('data-mode','hello');
  await focus.click();
  await page.clock.fastForward(61000);
  await expect(time).toHaveText(/^23:5[7-9]$/);
  await focus.click();
  const saved=await time.textContent();
  await page.clock.fastForward(240000);
  await page.locator('[data-action=wait]').click();
  await expect(time).toHaveText(saved!);
  await page.locator('[data-alt-link]').click();
  await expect(time).toHaveText(saved!);
  await expect(focus).toContainText('继续专注');
  await focus.click();
  await page.clock.fastForward(1500001);
  await expect(time).toHaveText('00:00');
  await expect(page.locator('[data-pet]')).toHaveAttribute('data-mode','done');
  await page.locator('[data-action=reset]').click();
  await expect(time).toHaveText('25:00');
});

test('no script still provides the main route, gallery, notes and the case branches',async({browser,baseURL})=>{
  const page=await browser.newPage({javaScriptEnabled:false,baseURL,viewport:{width:360,height:768}});
  try {
    await page.goto('/zh/');
    await expect(page.locator('[data-wave]')).toBeHidden();
    await page.locator('[data-nav] summary').click();
    await page.locator('#small-nav a[href="/zh/work/"]').click();
    await page.locator('.work-card').nth(1).click();
    await page.locator('.outcome').nth(1).click();
    await expect(page.locator('#result-1')).toBeVisible();
    await expect(page.locator('[data-open-screen]').first()).toHaveAttribute('href',/digest.webp$/);
    await page.goto('/terrain/');
    await expect(page.locator('video')).toHaveAttribute('controls','');
    await expect(page.locator('[data-play-film]')).toBeHidden();
    await expect(page.locator('#huangshan .proof-image .daylight').first()).toBeVisible();
    const plates=page.locator('#huangshan .proof-image');
    const before=await plates.first().boundingBox();
    const after=await plates.last().boundingBox();
    expect(after!.y).toBeGreaterThanOrEqual(before!.y+before!.height-1);
    await page.locator('#huangshan .edition label').last().click();
    await expect(page.locator('#huangshan .proof-image .print').first()).toBeVisible();
    await page.goto('/f1/');
    await page.locator('#notes li a').first().click();
    await expect(page.locator('.paper-column')).toBeVisible();
  } finally { await page.close(); }
});

test('video, keyboard and shared URLs are served as static assets',async({page,request})=>{
  await page.goto('/terrain/');
  const film=page.locator('video');
  await expect(page.locator('[data-play-film]')).toBeVisible();
  await expect(film).toHaveAttribute('preload','none');
  const partial=await request.get('/field/terrain.mp4',{headers:{range:'bytes=0-95'}});
  expect(partial.status()).toBe(206);
  expect((await partial.body()).length).toBe(96);
  await page.locator('.film-text summary').press('Enter');
  await expect(page.locator('.film-text p')).toBeVisible();
  const map=await request.get('/sitemap-0.xml');
  expect((await map.text())).toContain('https://mogwai911.github.io/zh/terrain/');
});
