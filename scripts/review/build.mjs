// Offline reader for trusted, local project documentation. It stays outside dist.
import { mkdirSync, writeFileSync, readFileSync } from 'node:fs';
import { marked } from 'marked';
import { pages,routes } from './pages.mjs';

const text=path=>readFileSync(path,'utf8');
const data=(path,mime='image/webp')=>'data:'+mime+';base64,'+readFileSync(path).toString('base64');
const quote=str=>str.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const screenshots={};
for (const {id} of routes) {
  for (const width of [1440,390]) {
    screenshots[id+'-'+width]=data('docs/gallery/'+id+'-'+width+'.webp');
    screenshots['full-'+id+'-'+width]=data('docs/pages/'+id+'-'+width+'.webp');
  }
}
function addPicture(file) {
  const key='round-'+file.replace(/^iterations\//,'').replace(/\.webp$/,'');
  if(!screenshots[key]) screenshots[key]=data('docs/'+file);
  return key;
}
function thumbnail(file,title) {
  const key=addPicture(file);
  return '<button type="button" class="visual" data-view="'+key+'"><img alt="'+quote(title)+'" loading="lazy"><span>'+quote(title)+' <b aria-hidden="true">↗</b></span></button>';
}
const chapters=text('docs/ITERATIONS.md').split(/^## R(\d+)\s+(.+)$/gm);
const rounds=[];
for (let i=1;i<chapters.length;i+=3) {
  const n=Number(chapters[i]);
  if(n!==rounds.length)throw Error('Missing round '+n);
  const title=chapters[i+1].trim();
  const pictures=[];
  const notes=chapters[i+2].replace(/\[([^\]]+)\]\((iterations\/[^\)]+\.webp)\)/g,(_,label,path)=>{
    pictures.push(thumbnail(path,label)); return '';
  }).replace(/^[ ·]+$/gm,'').replace(/^ · /gm,'');
  rounds.push({key:'r'+n,title,notes:notes.trim(),pictures:pictures.join('')});
}
for (const n of [0,3,7]) {
  for (const lang of ['zh','en']) for(const width of [1440,390]) {
    const id='r'+n+'-'+lang+'-'+width;
    screenshots['compare-'+id]=data('docs/compare/'+id+'.webp');
  }
}
function markdown(md) {
  return marked.parse(md).replace(/<a href="([^"]+)">/g,(_,url)=>{
    if(/^https:\/\//.test(url))return '<a href="'+url+'" target="_blank" rel="noreferrer">';
    const path=url.replace(/^(?:\.\.\/|\.\/)+/,'');
    if(path==='docs/ITERATIONS.md')return '<a href="#rounds">';
    if(path==='design-qa.md')return '<a href="#qa">';
    if(path==='art/README.md')return '<a href="#production">';
    if(path==='DESIGN.md')return '<a href="#design">';
    if(path.startsWith('iterations/')&&path.endsWith('.webp'))return '<a href="#rounds" data-zoom="'+addPicture(path)+'">';
    throw Error('Map this document link before export: '+path);
  }).replaceAll('<table>','<div class="table" role="region" tabindex="0" aria-label="数据表格，可横向滚动"><table>').replaceAll('</table>','</table></div>');
}
const card=({key,title,pictures,notes},i)=>
  '<article id="'+key+'" class="record"><div class="title"><span>R'+String(i).padStart(2,'0')+'</span><h3>'+quote(title)+'</h3></div>'+
  '<div class="pictures">'+pictures+'</div><div class="copy">'+markdown(notes)+'</div></article>';
const docs=[
  ['design','设计与参考','DESIGN.md'],
  ['production','素材与制作','art/README.md'],
  ['qa','验收结果','design-qa.md']
].map(([id,label,file])=>
  '<details id="'+id+'"><summary>'+label+'</summary><div class="copy">'+markdown(text(file).replace(/^# .+$/m,''))+'</div></details>'
).join('\n');
const copyrights=['space-grotesk','protest-strike'].map(name=>text('public/fonts/'+name+'-OFL.txt')).join('\n\n');
const payload={routes,screenshots};
const assets={
  title:'Kylian · 个人网站重构记录',
  css:text('scripts/review/reader.css'),
  js:text('scripts/review/reader.js'),
  font:data('public/fonts/space-grotesk.woff2','font/woff2'),
  display:data('public/fonts/protest-strike.woff2','font/woff2'),
  icon:data('public/favicon.svg','image/svg+xml'),
  roundOptions:rounds.map(({key,title},i)=>'<option value="'+key+'">R'+String(i).padStart(2,'0')+'　'+quote(title)+'</option>').join(''),
  routeOptions:pages.map(([key,title])=>'<option value="'+key+'">'+quote(title)+'</option>').join(''),
  cards:rounds.map(card).join('\n'),docs,
  copyrights:quote(copyrights),
  count:rounds.length-1,
  payload:JSON.stringify(payload).replaceAll('<','\\u003c'),
};
const html=text('scripts/review/reader.html').replace(/@@(\w+)@@/g,(_,k)=>{
  if(!(k in assets))throw Error('Unknown template slot: '+k);
  return assets[k];
});
mkdirSync('output',{recursive:true});
writeFileSync('output/review.html',html);
console.log('Offline review:',rounds.length,'records and',Object.keys(screenshots).length,'pictures in',Math.round(Buffer.byteLength(html)/1024),'KiB');
