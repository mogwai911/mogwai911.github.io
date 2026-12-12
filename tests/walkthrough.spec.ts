import {test,expect} from '@playwright/test';

const project='/projects/tb2-diagnostics/';
const casePath=project+'walkthrough/';

test('the original run, the what-if test and a proposed fix remain distinct',async({page})=>{
  await page.setViewportSize({width:390,height:844});
  await page.goto('/zh'+project);
  const main=page.locator('.case-identity .button');
  await expect(main).toBeInViewport();
  await expect(main).toHaveAttribute('href','/zh'+casePath);
  await expect(main).not.toHaveAttribute('target','_blank');
  await main.click();
  await expect(page.locator('.original:visible strong')).toContainText('自检通过');
  const probe=page.locator('.probe').first();
  await expect(probe.locator('.icon:visible')).toHaveCount(1);
  await page.locator('.ports label').last().click();
  await expect(page.locator('.readout .retest')).toContainText('都失败');
  await expect(probe.locator('.icon:visible')).toHaveCount(1);
  await page.locator('.case-identity .button').click();
  await expect(page.locator('#step-1')).toContainText('原案例');
  for(let n=1;n<=6;n++) {
    await expect(page.getByRole('tabpanel')).toHaveCount(1);
    const panel=page.getByRole('tabpanel');
    await expect(panel).toHaveAttribute('id','step-'+n);
    await expect(panel.locator('dd')).toHaveCount(2);
    await expect(page.locator('[data-step-now]')).toHaveText('0'+n);
    if(n===5)await expect(panel.locator('code')).toHaveText('verifier_fail.misunderstanding');
    if(n<6)await page.locator('.next-stage').click();
  }
  await expect(page.locator('#step-6 dt')).toHaveText(['拟议改动','预期结果']);
  await expect(page.locator('.go-map')).toBeVisible();
  await page.locator('.trace-note summary').click();
  await expect(page.locator('.trace-note code')).toHaveText(['<agent-created-socket>','<verifier-required-socket>']);
  await page.locator('.go-map').click();
  await expect(page.locator('#mapping')).toBeInViewport();
  await expect(page.locator('.failure-pairs dt')).toHaveCount(4);
  await expect(page.locator('.failure-pairs dd')).toHaveCount(8);
  await page.locator('.forward-validation').click();
  await expect(page.locator('table caption')).toBeInViewport();
  await expect(page.locator('table td span')).toHaveText(['88%','92%','70%','75%']);
  await expect(page.locator('table td small')).toHaveText(['22 / 25','23 / 25','14 / 20','15 / 20']);
  await page.locator('#validation .audit-note summary').press('Enter');
  await expect(page.locator('#validation .audit-note p').first()).toContainText('明细');
  await expect(page.locator('.source-files a[target=_blank][rel=noreferrer]')).toHaveCount(9);
  await expect(page.locator('.source-files a[href$=".pdf"]')).toHaveCount(1);
  await page.locator('.try-review').click();
  await expect.poll(()=>new URL(page.url()).pathname).toBe('/zh'+project);
  await expect(page.locator('.outcome').first()).toBeInViewport();
});

test('step keys, copied URLs and history preserve a single place in the case',async({page})=>{
  await page.goto(casePath);
  await page.locator('.case-identity .button').press('Enter');
  await expect(page).toHaveURL(/#roadmap$/);
  const first=page.getByRole('tab').first();
  const tab=page.getByRole('tab',{selected:true});
  const entries=await page.evaluate(()=>history.length);
  await first.press('End');
  await expect(tab).toHaveAttribute('id','tab-6');
  await expect(tab).toBeFocused();
  await tab.press('ArrowRight');
  await expect(tab).toHaveAttribute('id','tab-1');
  await tab.press('ArrowLeft');
  await expect(tab).toHaveAttribute('id','tab-6');
  await tab.press('Home');
  await expect(page.locator('.prev-stage')).toHaveAttribute('aria-disabled','true');
  await page.locator('.prev-stage').press('Enter');
  await expect(tab).toHaveAttribute('id','tab-1');
  await page.getByRole('tab').nth(3).click();
  await expect(page).toHaveURL(/\?step=4#roadmap$/);
  expect(await page.evaluate(()=>history.length)).toBe(entries);
  await page.reload();
  await expect(tab).toHaveAttribute('id','tab-4');
  await expect(page.locator('#step-4 h3')).toBeInViewport();
  await page.locator('.next-stage').press('Enter');
  await page.locator('.next-stage').press('Enter');
  await expect(page.locator('.go-map')).toBeFocused();
  await page.locator('.go-map').press('Enter');
  await expect(page).toHaveURL(/\?step=6#mapping$/);
  await page.goBack();
  await expect(page).toHaveURL(/\?step=6#roadmap$/);
  await expect(page.locator('.go-map')).toBeFocused();
  await page.goBack();
  await expect.poll(()=>new URL(page.url()).search+new URL(page.url()).hash).toBe('');
  await expect(page.locator('h1')).toBeInViewport();
});

test('legacy English links and chapter links stay inside this site',async({page})=>{
  await page.goto('/en'+casePath+'#validation');
  await expect(page.locator('link[rel=canonical]')).toHaveAttribute('href','https://mogwai911.github.io'+casePath);
  const language = page.locator('[data-alt-link]');
  await expect(language).toHaveAttribute('href','/zh'+casePath+'#validation');
  await language.click();
  await expect(page.locator('#title-validation')).toBeInViewport();
  await expect(page.locator('.source-files a').first()).toHaveAttribute('href',/README.zh-CN.md$/);
  await page.locator('.case-head .return').click();
  const results = page.locator('#results a[href$="#validation"]');
  await expect(results).toHaveAttribute('href','/zh'+casePath+'#validation');
  await results.click();
  await expect(page.locator('#validation caption')).toBeInViewport();
});

test('large type shows both routes and preserves every ratio as one unit',async({page})=>{
  await page.setViewportSize({width:320,height:740});
  for(const prefix of ['', '/zh']) {
    await page.goto(prefix+casePath);
    await page.evaluate(async()=>{
      await document.fonts.ready;
      document.documentElement.style.fontSize='32px';
    });
    await expect(page.locator('.connections')).toBeHidden();
    await expect(page.locator('.plain-routes p:visible')).toHaveCount(2);
    await page.locator('.ports label').last().click();
    const rows=page.locator('.plain-routes p:visible');
    for(const row of await rows.all())await expect(row).toContainText('→ B');
    await page.locator('.stage-tabs button').nth(1).click();
    await expect(page.locator('#step-2 h3')).toBeInViewport();
    await expect(page.locator('tbody b:visible')).toHaveCount(4);
    for(const label of await page.locator('td small, td span').all()) {
      await expect(label).toHaveCSS('white-space','nowrap');
      expect(await label.evaluate(el=>el.getClientRects().length)).toBe(1);
    }
  }
});

test('expanded reading follows a specific stage through translation',async({page})=>{
  for(const [width,height] of [[390,844],[1440,900]]) {
    await page.setViewportSize({width,height});
    await page.goto('/zh'+casePath+'?view=all#roadmap');
    const proof=page.locator('#step-4');
    await proof.evaluate(el=>el.scrollIntoView({block:'start',behavior:'instant'}));
    const language=page.locator('[data-alt-link]');
    await expect(language).toHaveAttribute('href',casePath+'?view=all#step-4');
    await language.click();
    await expect(page.locator('.stage-proof:visible')).toHaveCount(6);
    await expect(proof.locator('h3')).toBeInViewport();
    await expect(language).toHaveAttribute('href','/zh'+casePath+'?view=all#step-4');
    await expect(page.locator('.chapter-nav [aria-current]')).toHaveAttribute('href','#roadmap');
    await page.locator('.expand-route').click();
    await expect(page.getByRole('tab',{selected:true})).toContainText('Human review');
  }
});
