"""Camera pass for the Huangshan title film. Run after sh art/print.sh.
The terrain comes from elevation data. Nothing here moves a flat photograph.
Requires C++17, ImageMagick, fontTools with Brotli, the 2D Kits checkout.
"""
import os
from pathlib import Path
import subprocess
import sys
from concurrent.futures import ThreadPoolExecutor
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont
sys.path.insert(0,os.environ['KITS'])
from blender2dkits import curves

root=Path(__file__).resolve().parents[2]
out=root/'output/motion'
grid=out/'camera'
fonts=out/'fonts'
for d in [out,grid,fonts]: d.mkdir(exist_ok=True,parents=True)
for family,axes in [('bodoni-moda',dict(wght=660,opsz=16)),('inter',dict(wght=640)),('plex-mono',{}),('serif-sc',dict(wght=900))]:
    assets=root/('public/fonts' if family=='plex-mono' else 'art/motion/fonts')
    font=TTFont(assets/(family+'.woff2'))
    font.flavor=None
    if axes:font=instantiateVariableFont(font,axes)
    font.save(fonts/(family+'.ttf'))
source=root/'art/relief.cpp'
binary=out/'projection'
subprocess.run(['c++','-std=c++17','-O3',source,'-o',binary],check=True)
params=['59','174','1230','1600','.28','-64','-52','0','.474','.362','.129']
def draw(frame):
    phase=curves.remap(frame,1,72,'cinema-long')
    path=grid/f'land{frame:03d}.png'
    cmd=[binary,root/'output/elevation/huangshan.bin','2304',*params,'--orbit',str(phase)]
    ppm=subprocess.run(cmd,stdout=subprocess.PIPE,check=True)
    subprocess.run(['magick','ppm:-','-resize','1920x','-gravity','center','-crop','1920x1080+0+0','+repage','-depth','8',path],input=ppm.stdout,check=True)
    if frame%12==0: print(frame,round(phase,3),flush=True)
# The print and camera have a shared projection. Both use the same centre crop.
subprocess.run(['magick',root/'output/archive/huangshan.webp','-resize','1920x','-gravity','center','-crop','1920x1080+0+0','+repage',out/'print.png'],check=True)
with ThreadPoolExecutor(max_workers=3) as pool:
    list(pool.map(draw,range(1,73)))
