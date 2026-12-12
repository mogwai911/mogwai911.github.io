/**
 * Trace a small plan view centred at each published coordinate.
 * Marching squares on the same Mapzen / USGS grid as relief.cpp, with
 * bilinear edge crossings and a centre-value decision at saddle points.
 */
import { readFileSync, writeFileSync } from 'node:fs';
const cols = 100, rows = 70, step = 8;

for (const name of ['huangshan', 'wuling', 'huashan']) {
  const raw = readFileSync('output/elevation/' + name + '.bin');
  const view = new Float32Array(raw.buffer,raw.byteOffset,raw.byteLength/4);
  const [n, cx, cy] = view;
  const height = (x,y) => view[4 + y*n + x];
  const field = Array.from({length:rows+1}, (_,j) => Array.from({length:cols+1},(_,i)=>{
    const x = Math.round(cx) + i-cols/2, y = Math.round(cy) + j-rows/2;
    // Low-pass the stair steps of the grid before interpolating.
    return (4*height(x,y) + height(x+1,y)+height(x-1,y)+height(x,y-1)+height(x,y+1))/8;
  }));
  const paths = ['', ''];
  const stride = name === 'wuling' ? 60 : 80;
  for(let z=stride; z<Math.max(...field.flat()); z+=stride) {
    const edges = new Map();
    const join = (a,b) => {
      if(!edges.has(a)) edges.set(a,[]);
      if(!edges.has(b)) edges.set(b,[]);
      edges.get(a).push(b); edges.get(b).push(a);
    };
    for(let j=0;j<rows;j++) for(let i=0;i<cols;i++){
      const v = [field[j][i],field[j][i+1],field[j+1][i+1],field[j+1][i]];
      const points = [];
      for(let a=0;a<4;a++){
        const b=(a+1)%4;
        if((v[a]<z)===(v[b]<z)) continue;
        const t=(z-v[a])/(v[b]-v[a]);
        const x=step*(i+[t,1,1-t,0][a]), y=step*(j+[0,t,1,1-t][a]);
        points.push(Math.round(x*10)+','+Math.round(y*10));
      }
      if(points.length === 4) {
        if((v[0]<z)===(v.reduce((a,b)=>a+b)/4<z)) points.push(points.shift());
        join(points[2],points[3]);
      }
      if(points.length) join(points[0],points[1]);
    }
    for(const key of [...edges.keys()].sort((a,b)=>edges.get(a).length-edges.get(b).length)){
      if(!edges.has(key)) continue;
      const line = [];
      let next=key;
      while(edges.has(next)){
        const parsed=next.split(',').map(n=>Math.round(Number(n)/10));
        line.push(parsed);
        const prev = next;
        next=edges.get(prev).find(n=>edges.has(n));
        edges.delete(prev);
      }
      if(line.length<5) continue;
      const [first,last]=[line[0],line[line.length-1]];
      const close = Math.hypot(first[0]-last[0],first[1]-last[1])<step*1.45;
      let trace='M'+first+'Q';
      for(let i=1; i<line.length-1; i+=2){
        trace+=line[i]+' '+line[i+1]+' ';
      }
      if(line.length%2===0)trace+='L'+last;
      if(close) trace+='Z';
      paths[Number((z/stride)%4===0)]+=trace;
    }
  }
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${cols*step} ${rows*step}" fill="none" stroke="#39716a" stroke-linejoin="round"><path stroke-width="1.2" d="${paths[0]}"/><path stroke-width="2.5" d="${paths[1]}"/></svg>`;
  writeFileSync('public/field/'+name+'-contours.svg',svg);
}
