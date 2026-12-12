// Validate the same tree that goes to GitHub Pages. This runs offline.
import { readdir, readFile } from 'node:fs/promises';
import { relative, sep, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parse } from 'parse5';
import sharp from 'sharp';
import { sharePath } from '../src/data/shares.mjs';

const dist = fileURLToPath(new URL('../dist/', import.meta.url));
const domain = 'https://mogwai911.github.io';
const report = '/agent-failure-diagnosis-case-study/research/report.pdf';
const retired = new Set(['/terrain/', '/en/terrain/', '/zh/terrain/']);
const files = new Map();
const pages = new Map();
const problems = new Set();
const refs = [];
const byType = { fragment:0, asset:0, page:0 };
const canonical = new Set();
const covers = new Set();
const errors = (path, reason) => problems.add(path + ' → ' + reason);
const pagePath = path => path.replace(/\/index\.html$/, '/');
const read = path => readFile(files.get(path),'utf8');
const lang = path => path.startsWith('/zh/') ? 'zh-CN' : 'en';
const isPublic = path => !path.startsWith('/en/') && path !== '/404.html' && !retired.has(path);

async function scan(dir) {
  for (const item of await readdir(dir,{withFileTypes:true})) {
    const file = join(dir,item.name);
    if (item.isDirectory()) await scan(file);
    if (item.isFile()) files.set('/'+relative(dist,file).split(sep).join('/'),file);
  }
}
function visit(node, fn) {
  fn(node);
  for (const child of node.childNodes ?? []) visit(child,fn);
}
function urls(from, css) {
  for (const m of css.matchAll(/url\(\s*["']?([^"')\s]+)["']?\s*\)/g)) {
    refs.push([from,m[1]]);
  }
}

function collect(path, raw) {
  const page = { ids:new Set(), paths:new Set() };
  const alternates = new Map();
  const meta = new Map();
  let h1 = 0;
  let mains = 0;
  let canon, language, title;
  pages.set(path,page);
  if (isPublic(path)) canonical.add(path);
  visit(parse(raw),node=>{
    if (!node.tagName) return;
    const tag = node.tagName;
    const a = Object.fromEntries(node.attrs.map(k=>[k.name,k.value]));
    if (a.id) {
      if (page.ids.has(a.id)) errors(path,'duplicate #'+a.id);
      page.ids.add(a.id);
    }
    if (tag==='title' && node.parentNode?.tagName==='head') title=node.childNodes[0]?.value;
    if (tag==='html') language=a.lang;
    if (tag==='h1') h1++;
    if (tag==='main') mains++;
    if (tag==='img' && !('alt' in a)) errors(path,'missing alt on '+a.src);
    if (tag==='meta') {
      meta.set(a.property ?? a.name ?? a['http-equiv'],a.content);
      if (['og:image','twitter:image'].includes(a.property??a.name)) refs.push([path,a.content]);
    }
    if (tag==='link' && a.rel==='canonical') canon=a.href;
    if (tag==='link' && a.rel==='alternate') alternates.set(a.hreflang,a.href);
    for (const key of ['src','href','poster']) if (key in a) refs.push([path,a[key],tag==='a']);
    for (const key of ['aria-labelledby','aria-controls','aria-describedby','for','headers']) {
      if (!a[key]) continue;
      for (const id of a[key].trim().split(/\s+/)) refs.push([path,'#'+id]);
    }
    if (a.srcset && !a.srcset.startsWith('data:')) {
      for (const item of a.srcset.split(',')) refs.push([path,item.trim().split(/\s+/)[0]]);
    }
    if (a.style) urls(path,a.style);
    if (tag==='style') urls(path,node.childNodes[0]?.value??'');
  });
  if (language!==lang(path) || h1!==1 || mains!==1) errors(path,'invalid language or heading/main count');
  if (retired.has(path)) {
    const home = lang(path)==='en' ? '/' : '/zh/';
    if (!title?.trim() || meta.get('robots')!=='noindex' || canon!==domain+home ||
      meta.get('refresh')!=='0;url='+home || !refs.some(([from,url,anchor])=>from===path && anchor && url===home))
      errors(path,'invalid retired page redirect');
    return;
  }
  if (!title?.trim() || !meta.get('description')?.trim()) errors(path,'missing title or description');
  const image = sharePath(language==='en'?'en':'zh',path.replace(/^\/(zh|en)\//,'/'));
  for (const name of ['og:image','twitter:image']) {
    if (meta.get(name)!==domain+image || !meta.get(name+':alt')?.trim()) errors(path,'incorrect '+name+' or alt');
  }
  if (meta.get('og:image:width')!=='1200' || meta.get('og:image:height')!=='630'
    || meta.get('og:image:type')!=='image/jpeg') errors(path,'share dimensions or format');
  if (isPublic(path)) {
    if (covers.has(image)) errors(path,'duplicate social preview '+image);
    covers.add(image);
  }
  if (path==='/404.html') {
    if (canon || meta.get('robots')!=='noindex') errors(path,'404 metadata');
    return;
  }
  const en = domain + path.replace(/^\/(zh|en)\//,'/');
  const zh = en.replace(domain,domain+'/zh');
  if (canon!==(lang(path)==='en' ? en : zh) || meta.get('og:url')!==canon) errors(path,'canonical or og:url');
  if (alternates.get('en')!==en || alternates.get('x-default')!==en || alternates.get('zh-CN')!==zh)
    errors(path,'language alternates');
}
await scan(dist);
for (const path of files.keys()) {
  if (path.endsWith('.html')) collect(pagePath(path),await read(path));
  else if (path.endsWith('.css')) urls(path,await read(path));
  else if (path.endsWith('.js')) {
    // Assets requested on interaction and absent from the initial HTML.
    for (const m of (await read(path)).matchAll(/["'](\/(?:flight|field|images|fonts)\/[\w.-]+\.[a-z0-9]+)["']/g))
      refs.push([path,m[1]]);
  }
}
for (const [from,href,anchor] of refs) {
  if (!href || href==='#') { errors(from,'empty link'); continue; }
  if (/^(mailto:|tel:|data:|blob:)/.test(href)) continue;
  try {
    const url = new URL(href,domain+from);
    if (url.origin!==domain || url.pathname===report) continue;
    const path = pagePath(decodeURIComponent(url.pathname));
    if (retired.has(path)) errors(from,'link to retired page '+href);
    if (pages.has(path)) {
      const id = decodeURIComponent(url.hash.slice(1));
      if (id && !pages.get(path).ids.has(id)) errors(from,href+' has no target');
      byType[id ? 'fragment' : 'page']++;
      if (anchor) pages.get(from)?.paths.add(path);
    } else if (files.has(path)) byType.asset++;
    else errors(from,'missing '+href);
  } catch { errors(from,'invalid URL '+href); }
}
for (const path of retired) if (!pages.has(path)) errors(path,'missing legacy redirect');
for (const image of covers) {
  if(!files.has(image)) continue;
  const {width,height,format}=await sharp(files.get(image)).metadata();
  if (format!=='jpeg' || width!==1200 || height!==630) errors(image,'expected 1200×630 JPEG');
}
function locations(xml) {
  return [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m=>{
    const url = new URL(m[1]);
    if (url.origin!==domain) errors('sitemap','unexpected domain '+m[1]);
    return url.pathname;
  });
}
const listed = new Set();
for (const xml of locations(await read('/sitemap-index.xml'))) {
  for (const path of locations(await read(xml))) {
    if (listed.has(path) || !canonical.has(path)) errors(xml,'unexpected or duplicate '+path);
    listed.add(path);
  }
}
for (const path of canonical) if (!listed.has(path)) errors(path,'missing from sitemap');
// Check actual link reachability, independently for each language.
for (const start of ['/','/zh/']) {
  const seen = new Set([start]);
  for (const path of seen) {
    for (const next of pages.get(path).paths) if (lang(next)===lang(start) && canonical.has(next)) seen.add(next);
  }
  for (const path of canonical) {
    if (lang(path)===lang(start) && !seen.has(path)) errors(path,'orphaned page');
    if (lang(path)==='en' && !pages.has('/en'+path)) errors(path,'missing /en/ alias');
  }
}
if (problems.size) {
  console.error([...problems].join('\n'));
  process.exitCode=1;
} else {
  console.log(`Checked ${pages.size} HTML pages, ${canonical.size} canonical URLs, ${covers.size} share images, ${byType.page} page references, ${byType.fragment} fragments and ID references, ${byType.asset} assets (including repeats).`);
}
