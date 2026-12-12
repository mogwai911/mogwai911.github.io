// Serve only the built site. Test direct page loads, the custom 404, and byte
// ranges for the film using the same files that GitHub Pages receives.
import { createServer } from 'node:http';
import { createReadStream } from 'node:fs';
import { stat, realpath } from 'node:fs/promises';
import { extname, join, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = await realpath(fileURLToPath(new URL('../dist/', import.meta.url)));
const port = Number(process.env.PORT ?? 4360);
const host = process.env.HOST ?? '127.0.0.1';
const formats = new Map(Object.entries({
  '.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8',
  '.js':'text/javascript; charset=utf-8','.json':'application/json',
  '.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp','.jpg':'image/jpeg',
  '.mp4':'video/mp4','.woff2':'font/woff2','.xml':'application/xml','.txt':'text/plain; charset=utf-8',
}));
async function respond(req,res) {
  if (!['GET','HEAD'].includes(req.method)) {
    res.writeHead(405, { Allow:'GET, HEAD' }).end();
    return;
  }
  let url;
  let segments;
  try {
    url = new URL(req.url,'http://localhost');
    segments = decodeURIComponent(url.pathname).split('/').filter(Boolean);
    if (segments.some(p=>p.startsWith('.') || p.includes('\\') || p.includes('\0'))) throw Error();
  } catch { res.writeHead(400).end(); return; }
  let file=join(root,...segments);
  let code=200;
  let meta;
  try {
    if ((await stat(file)).isDirectory()) {
      if (!url.pathname.endsWith('/')) {
        res.writeHead(308,{Location:'/'+url.pathname.replace(/^\/+/,'')+'/'+url.search}).end();
        return;
      }
      file=join(file,'index.html');
    }
    file=await realpath(file);
    if (!file.startsWith(root+sep)) throw Error();
    meta=await stat(file);
    if (!meta.isFile()) throw Error();
  } catch {
    file=join(root,'404.html');
    meta=await stat(file);
    code=404;
  }
  const headers={
    'Content-Type':formats.get(extname(file)) ?? 'application/octet-stream',
    'X-Content-Type-Options':'nosniff',
    'Cache-Control':'no-cache',
    'Content-Length':meta.size,
    'Accept-Ranges':'bytes',
  };
  const range=/^bytes=(\d+)-(\d*)$/.exec(req.headers.range ?? '');
  const options={};
  if (range && code===200) {
    const start=Number(range[1]);
    const end=range[2] ? Math.min(Number(range[2]),meta.size-1):meta.size-1;
    if (end<start) { res.writeHead(416,{'Content-Range':`bytes */${meta.size}`}).end();return; }
    options.start=start;
    options.end=end;
    code=206;
    headers['Content-Length']=end-start+1;
    headers['Content-Range']=`bytes ${start}-${end}/${meta.size}`;
  }
  res.writeHead(code,headers);
  if (req.method==='HEAD'||!meta.size) { res.end();return; }
  const stream=createReadStream(file,options);
  stream.on('error',()=>res.destroy());
  res.on('close',()=>stream.destroy());
  stream.pipe(res);
}
createServer((req,res)=>respond(req,res).catch(e=>{
  console.error(e);
  if(!res.headersSent) res.writeHead(500);
  res.end();
})).listen(port,host,()=>console.log(`Serving dist at http://${host}:${port}/`));
