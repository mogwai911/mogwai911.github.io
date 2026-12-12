import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { once } from 'node:events';

// The review document is self-contained. Serve that one file for testing
// to work in browsers that restrict access to file: URLs.
export async function openReview(path='output/review.html') {
  const body=await readFile(path);
  const server=createServer((request, response)=>{
    if(request.url!=='/' || request.method!=='GET') {
      response.writeHead(404).end();
      return;
    }
    response.writeHead(200,{
      'Content-Type':'text/html; charset=utf-8',
      'Content-Length':body.length,
      'Cache-Control':'no-store'
    }).end(body);
  });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  return {url:'http://127.0.0.1:'+server.address().port+'/',close:()=>server.close()};
}
