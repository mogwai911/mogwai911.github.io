import { test,expect } from '@playwright/test';
import sharp from 'sharp';

test.use({reducedMotion:'no-preference'});

test('both greetings move, repeated clicks do not stack animations',async({page})=>{
  let downloads=0;
  page.on('request',req=>{if(req.url().endsWith('wave.webp'))downloads++;});
  await page.goto('/');
  await page.evaluate(()=>document.fonts.ready);
  await page.mouse.move(1,1);
  const button=page.locator('[data-wave]');
  const clip=page.locator('.wave-clip');
  const pilot=page.locator('.pilot');
  // Animated WebP paints its first frame to canvas even during playback.
  // Sample the real composited pixels, with a loose tolerance for antialiasing.
  for (let cycle=0;cycle<2;cycle++) {
    await button.press('Enter');
    await expect(clip).toBeVisible();
    await button.press('Enter');
    await expect(clip).toHaveCount(1);
    const rect=await pilot.boundingBox();
    const shot=async()=>sharp(await page.screenshot({clip:rect!})).resize(96,96).greyscale().raw().toBuffer();
    const first=await shot();
    await page.waitForTimeout(621);
    const second=await shot();
    const changed=first.reduce((n,v,i)=>n+(Math.abs(v-second[i])>24?1:0),0);
    console.log('Greeting',cycle+1,changed,'pixels change');
    expect(changed).toBeGreaterThan(450);
    await expect(clip).toHaveCount(0);
  }
  await button.press('Enter');
  await expect(clip).toBeVisible();
  expect(downloads).toBe(1);
  await page.emulateMedia({reducedMotion:'reduce'});
  await expect(clip).toHaveCount(0);
  await expect(page.locator('.rabbit')).toBeVisible();
});

test('late and failed landscape requests never overwrite a newer selection',async({page})=>{
  await page.setViewportSize({width:390,height:844});
  await page.goto('/zh/');
  const pick=page.locator('[data-pick]');
  const caption=page.locator('[data-caption]');
  let release!:()=>void;
  const delayed = new Promise<void>(r=>{release=r;});
  const match=/\/flight\/wuling(?:-sm)?\.webp$/;
  await page.route(match,async route=>{await delayed; await route.continue();});
  const started=page.waitForRequest(match);
  await pick.nth(1).click();
  await started;
  await pick.nth(2).click();
  await expect(caption).toHaveText('华山');
  const completed=page.waitForResponse(match);
  release();
  await completed;
  await expect(page.locator('.scenery img')).toHaveCount(1);
  await expect(caption).toHaveText('华山');
  await expect(page.locator('[data-place-link]')).toHaveJSProperty('href',new URL('/zh/terrain/?view=flight#huashan',page.url()).href);
  await expect(page.locator('[aria-pressed=true][data-pick]')).toHaveCount(1);
  await page.unroute(match);
  await page.reload();
  await expect(caption).toHaveText('华山');
  await page.route(match,route=>route.abort('failed'));
  await pick.nth(1).click();
  await expect(page.locator('[data-announce]')).toContainText('重试');
  await expect(caption).toHaveText('华山');
  await expect(page.locator('.loading[data-pick]')).toHaveCount(0);
});

test('the seven-second film is user initiated, seekable and decodable',async({page})=>{
  await page.goto('/terrain/');
  const film=page.locator('video');
  await expect(film).toHaveJSProperty('paused',true);
  const codec=await film.evaluate((v:HTMLVideoElement)=>v.canPlayType('video/mp4; codecs="avc1.640028"'));
  if (!codec) {
    // Some Playwright builds omit licensed H.264 playback. Check the always-available fallback.
    await page.locator('.film-text summary').click();
    await expect(page.locator('.film-text p')).toBeVisible();
    console.log('No H.264 decoder in this browser build');
    return;
  }
  await page.locator('[data-play-film]').press('Enter');
  await expect(page.locator('[data-play-film]')).toBeHidden();
  await expect(film).toHaveJSProperty('controls',true);
  await expect(film).toBeFocused();
  await expect.poll(()=>film.evaluate((v:HTMLVideoElement)=>v.currentTime),{timeout:12_000}).toBeGreaterThan(1);
  const dimensions=await film.evaluate((v:HTMLVideoElement)=>{
    v.pause();
    v.currentTime=5;
    return [v.videoWidth,v.videoHeight,v.duration];
  });
  expect(dimensions).toEqual([1920,1080,7]);
  await expect.poll(()=>film.evaluate((v:HTMLVideoElement)=>v.readyState)).toBeGreaterThan(1);
  await expect.poll(()=>film.evaluate((v:HTMLVideoElement)=>v.currentTime)).toBeCloseTo(5,2);
  await film.evaluate((v:HTMLVideoElement)=>v.play());
  await expect(film).toHaveJSProperty('ended',true,{timeout:12_000});
  await expect(film).toHaveJSProperty('error',null);
});

test('the first greeting stays usable on a slow connection and after a failed request',async({page})=>{
  await page.setViewportSize({width:390,height:844});
  const url='**/flight/wave.webp';
  let attempts=0;
  let release!:()=>void;
  const delayed=new Promise<void>(finish=>{release=finish;});
  await page.route(url,async route=>{
    attempts++;
    if(attempts===1) await route.fulfill({status:503,body:''});
    else { await delayed; await route.continue(); }
  });
  await page.goto('/zh/');
  const hi=page.locator('[data-wave]');
  const text=page.locator('.greeting');
  const still=page.locator('.rabbit').first();
  const clip=page.locator('.wave-clip');
  await expect(hi).toBeVisible();
  expect(attempts).toBe(0);
  await hi.click();
  await expect(text).toBeVisible();
  await expect(still).toBeVisible();
  await expect(text).toBeHidden();
  await expect(clip).toHaveCount(0);
  expect(attempts).toBe(1);
  const request=page.waitForRequest(url);
  await hi.press('Enter');
  await request;
  // Wait past the old fallback timer, then allow the actual bytes to arrive.
  await page.waitForTimeout(3100);
  await expect(text).toBeVisible();
  await expect(still).toBeVisible();
  await expect(clip).toHaveCount(0);
  release();
  await expect(clip).toBeVisible();
  await expect(clip).toHaveCount(0);
  await expect(text).toBeHidden();
  await expect(still).toBeVisible();
  expect(attempts).toBe(2);
});
