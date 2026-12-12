import {test,expect} from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import {readFileSync} from 'node:fs';

const sitemap=readFileSync('dist/sitemap-0.xml','utf8');
const paths=[...sitemap.matchAll(/<loc>(.*?)<\/loc>/g)].map(m=>new URL(m[1]).pathname);
paths.push('/404.html');
for (const width of [390,1440]) {
  test('WCAG A + AA automatic checks at '+width,async({page})=>{
    test.setTimeout(300_000);
    await page.setViewportSize({width,height:900});
    const issues=new Map<string,Set<string>>();
    async function inspect(path:string) {
      const results=await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']).analyze();
      for(const issue of results.violations)for(const node of issue.nodes) {
        const message=issue.id+' '+node.target.join(' ')+' '+node.failureSummary?.split('\n').at(-1);
        if(!issues.has(message))issues.set(message,new Set());
        issues.get(message)!.add(path);
      }
    }
    for(const path of paths){
      await page.goto(path);
      await page.evaluate(()=>document.fonts.ready);
      await inspect(path);
      if (path==='/work/') {
        await page.locator('[data-view="grid"]').click();
        await inspect(path+' grid');
      } else if(path==='/projects/fomo-firewall/'){
        await page.locator('[data-open-screen]').first().click();
        await inspect(path+' viewer');
      } else if (path==='/projects/tb2-diagnostics/walkthrough/') {
        await page.locator('.ports label').last().click();
        await page.locator('.stage-tabs button').last().click();
        await inspect(path+' simulated, last stage');
        await page.locator('.expand-route').click();
        await page.locator('#validation .audit-note summary').click();
        await inspect(path+' expanded');
      } else if (path==='/'&&width<780) {
        await page.locator('[data-nav] summary').click();
        await inspect(path+' menu');
      }
    }
    const failed=[...issues].map(([why,where])=>[why,[...where].slice(0,3).join(' '),where.size]);
    expect(failed).toEqual([]);
  });
}

test('high contrast menu has a visible glyph and selected project view',async({page})=>{
  await page.setViewportSize({width:390,height:844});
  await page.emulateMedia({forcedColors:'active'});
  await page.goto('/work/');
  const menu=page.locator('.mobile-menu summary');
  const line=await menu.locator('span').first().evaluate(el=>{
    const s=getComputedStyle(el);
    return [s.borderTopWidth,s.borderTopStyle,s.borderTopColor,getComputedStyle(document.querySelector('.masthead')!).backgroundColor];
  });
  expect(line.slice(0,2)).toEqual(['2px','solid']);
  expect(line[2]).not.toBe(line[3]);
  await menu.press('Enter');
  await expect(page.locator('#small-nav')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.locator('[data-view=list]')).toHaveCSS('outline-style','double');
  await expect(page.locator('.work-card a').first()).toHaveAccessibleName('TB2 Diagnostics Read case study');
});

test('both contrast palettes retain elevation contours and legible trace marks',async({page})=>{
  for(const colorScheme of ['light','dark'] as const){
    await page.emulateMedia({forcedColors:'active',colorScheme});
    await page.goto('/zh/projects/geoagent/');
    const contours=page.locator('.survey-map img');
    await contours.evaluate((img:HTMLImageElement)=>img.decode());
    await expect(contours).toHaveCSS('mix-blend-mode','normal');
    await expect(contours).toHaveCSS('filter',colorScheme==='dark'?'brightness(0) invert(1)':'brightness(0)');
    await page.goto('/zh/projects/tb2-diagnostics/');
    const options=page.locator('.trace-options label');
    await options.nth(1).click();
    const marks=await options.locator('.result').evaluateAll(els=>els.map(el=>{
      const icon=el.querySelector('svg')!;
      return getComputedStyle(el).color===getComputedStyle(icon).color;
    }));
    expect(marks).toEqual([true,true,true]);
    await page.goto('/zh/projects/tb2-diagnostics/walkthrough/');
    await page.locator('.ports label').last().click();
    await expect(page.locator('.wires .intact:visible')).toHaveCount(0);
    await page.locator('.stage-tabs button').nth(3).click();
    await page.locator('.next-stage').focus();
    await expect(page.locator('[aria-selected=true]')).toHaveCSS('outline-style','double');
  }
});
