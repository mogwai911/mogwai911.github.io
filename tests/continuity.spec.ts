import { expect, test } from '@playwright/test';

test('a direct compare link overrides the previous grid view',async({page})=>{
  await page.goto('/work/');
  await page.locator('[data-view=grid]').click();
  await page.locator('a.brand').click();
  await page.locator('#selected .inline').click();
  await expect(page.locator('[data-view=list]')).toHaveAttribute('aria-pressed','true');
  await expect(page.locator('.comparison').first()).toBeVisible();
  await expect(page).toHaveURL(/\/work\/$/);
  await page.locator('[data-view=grid]').click();
  await page.reload();
  await expect(page.locator('.card-cover').first()).toBeVisible();
});

test('translation carries the selected step, diagnosis and reader view',async({page})=>{
  const path='/projects/tb2-diagnostics/walkthrough/';
  await page.setViewportSize({width:390,height:844});
  await page.goto('/zh'+path);
  await page.locator('.ports label').last().click();
  await page.locator('.case-identity .button').click();
  await page.getByRole('tab').nth(4).click();
  const translate=page.locator('[data-alt-link]');
  await expect(translate).toHaveAttribute('href',path+'?step=5#roadmap');
  await translate.click();
  await expect(page.locator('#step-5 code')).toBeVisible();
  await expect(page.locator('.ports input[value=B]')).toBeChecked();
  await expect(page.locator('[data-current-title]')).toHaveText('Six-step diagnosis');
  await page.locator('.expand-route').click();
  await expect(page.locator('[data-step]:visible')).toHaveCount(6);
  await expect(translate).toHaveAttribute('href','/zh'+path+'?step=5&view=all#roadmap');
  await translate.click();
  await expect(page.locator('[data-step]:visible')).toHaveCount(6);
  await page.locator('.expand-route').click();
  await expect(page.getByRole('tab',{selected:true})).toContainText('失败诊断');
});

test('the article trial, its full diagram and the translated case agree',async({page})=>{
  await page.setViewportSize({width:390,height:844});
  await page.goto('/projects/fomo-firewall/');
  await page.locator('.reader-options label').nth(2).click();
  await expect(page.locator('.reader .readout-2')).toBeVisible();
  await page.locator('.case-identity [href="#workflow"]').click();
  await expect(page.locator('#workflow .stages')).toBeInViewport();
  await expect(page.locator('#result-2')).toBeVisible();
  await page.locator('.outcome').nth(1).click();
  await expect(page.locator('#result-1')).toBeVisible();
  await expect(page.locator('.reader .readout-1')).toBeVisible();
  const translate=page.locator('[data-alt-link]');
  await expect(translate).toHaveAttribute('href','/zh/projects/fomo-firewall/#scenario');
  await translate.click();
  await expect(page.locator('#result-1')).toBeVisible();
  await expect(page.locator('#route-1')).toContainText('稍后');
  await expect(page.locator('[name="triage"]:checked')).toHaveValue('1');
  await page.locator('.continuation').click();
  await expect(page.locator('[name="scenario"]:checked')).toHaveValue('0');
  await page.locator('.survey .pin').last().click();
  await translate.click();
  await expect(page.locator('.readout-2')).toBeVisible();
  await expect(page.locator('.readout-2')).toContainText('1413');
});

test('landscape phones can see both the action and the effect',async({page})=>{
  for(const [width,height] of [[568,320],[640,320],[740,360],[844,390],[915,412]]){
    await page.setViewportSize({width,height});
    for (const path of ['/','/zh/']){
      await page.goto(path);
      await page.evaluate(()=>document.fonts.ready);
      const widthCheck=await page.evaluate(()=>document.documentElement.scrollWidth);
      expect.soft(widthCheck).toEqual(width);
      await expect.soft(page.locator('.hero .actions a.button')).toBeInViewport({ratio:.98,timeout:1000});
      await expect.soft(page.locator('.flight-controls')).toBeInViewport({ratio:.96,timeout:1000});
      await page.locator('[data-pick="1"]').click();
      await expect(page.locator('[data-pick="1"]')).toHaveAttribute('aria-pressed','true');
      await expect(page.locator('.scenery [data-place="wuling"]')).toBeInViewport();
      await expect(page.locator('a[href*="/terrain/"]')).toHaveCount(0);
      await page.goto(path+'projects/tb2-diagnostics/#scenario');
      await expect.soft(page.locator('.outcome').first()).toBeInViewport({ratio:.9,timeout:1000});
      const tops=await page.locator('.outcome').evaluateAll(items=>items.map(item=>item.getBoundingClientRect().top));
      expect.soft(Math.max(...tops)-Math.min(...tops)).toBeLessThan(1);
      await page.locator('.outcome').last().click();
      await expect.soft(page.locator('#result-2')).toBeInViewport({ratio:.92,timeout:1000});
    }
  }
});
