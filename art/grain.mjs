/** Deterministic pinholes and short dry-brush fibres for display ink. */
import sharp from 'sharp';
import { mkdirSync } from 'node:fs';
const N = 512;
let seed = 10931;
const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
const dots=Buffer.alloc(N*N);
function mark(x,y,strength) {
  const slot = (x+N)%N + N*((y+N)%N);
  dots[slot]=Math.max(dots[slot], Math.round(strength*255));
}
for(let i=0;i<2300;i++) {
  const x=Math.floor(random()*N),y=Math.floor(random()*N);
  const power = .12+.84*random()**2;
  const count = 1+Math.floor(random()**5 * 15);
  for(let j=0;j<count;j++){
    const dx=Math.round((random()-.5)*Math.sqrt(count)*1.4);
    const dy=Math.round((random()-.5)*Math.sqrt(count)*1.8);
    mark(x+dx,y+dy,power*(.46+.54*random()));
  }
}
for(let i=0;i<135;i++){
  const x=Math.floor(random()*N), y=Math.floor(random()*N);
  const len=3+Math.floor(random()**2*19);
  for(let j=0;j<len;j++){
    if(random()>.3) mark(x+j, y-Math.round(j*.34), (.3+random()*.5)*(1-j/len));
  }
}
const web=Buffer.alloc(N*N*4,255);
const press=Buffer.from(web);
for(let i=0;i<N*N;i++){
  web[4*i+3]=255-dots[i];
  press[4*i]=248;
  press[4*i+1]=248;
  press[4*i+2]=244;
  press[4*i+3]=dots[i];
}
mkdirSync('output/motion',{recursive:true});
const raw={width:N,height:N,channels:4};
await sharp(web,{raw}).png({palette:true,colours:16}).toFile('public/field/fibre.png');
await sharp(press,{raw}).png({palette:true,colours:24}).toFile('output/motion/fibre.png');
