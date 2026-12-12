/**
 * Assemble a local field of elevations, measured in metres, for each print.
 * The browser never contacts a tile service. Requires curl and sharp.
 * Mapzen terrain tiles, global SRTM and GMTED2010 data courtesy of USGS.
 * https://github.com/tilezen/joerd/blob/master/docs/attribution.md
 */
import sharp from 'sharp';
import { execFileSync } from 'node:child_process';
import { writeFileSync, existsSync, mkdirSync } from 'node:fs';
import { resolve } from 'node:path';

export const places = {
  wuling: [29.35,110.47],
  huangshan: [30.14,118.165],
  huashan: [34.484,110.08],
};
const target = resolve('output/elevation');
mkdirSync(target,{recursive:true});
async function collect(name, [lat, lon]){
  const zoom=12;
  const factor=2**zoom;
  const u=(lon+180)*factor/360;
  const v=(1-Math.asinh(Math.tan(lat*Math.PI/180))/Math.PI)*factor/2;
  const side=3*256;
  const samples=new Float32Array(side*side+4);
  samples[0]=side;
  samples[1]=(1+u%1)*256;
  samples[2]=(1+v%1)*256;
  samples[3]=40075016.69*Math.cos(lat*Math.PI/180)/(256*factor);
  for(let j=0;j<3;j++){
    for(let i=0;i<3;i++){
      const x=Math.floor(u)+i-1,y=Math.floor(v)+j-1;
      const path=resolve(target,`${name}-${x}-${y}.png`);
      if(!existsSync(path))execFileSync('curl',['--retry','3','-fsSL','--max-time','40',`https://s3.amazonaws.com/elevation-tiles-prod/terrarium/${zoom}/${x}/${y}.png`,'-o',path]);
      const px=await sharp(path).removeAlpha().raw().toBuffer();
      if(px.length!==256*256*3)throw new Error('Unexpected tile format');
      for(let row=0,k=0;row<256;row++){
        for(let col=0;col<256;col++){
          samples[4+(j*256+row)*side+i*256+col]=px[k++]*256+px[k++]+px[k++]/256-32768;
        }
      }
    }
  }
  const data=samples.subarray(4).slice().sort();
  console.log(name,samples.subarray(0,4),[0,.1,.5,.9,.99,1].map(p=>data[Math.floor(p*(data.length-1))]));
  writeFileSync(resolve(target,name+'.bin'),new Uint8Array(samples.buffer));
}
for(const [name,coords] of Object.entries(places))await collect(name,coords);
