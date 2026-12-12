# SPDX-License-Identifier: GPL-3.0-or-later
"""An original 168-frame title film, composed in Blender 2D Kits.
Render through the farm launcher. See art/README.md.
"""
from pathlib import Path
import os
import sys
sys.path.insert(0,os.environ['KITS'])
from blender2dkits import anim, check, core, mask, sequence, text, readback

HERE=Path(__file__).resolve().parents[2]/'output/motion'
W,H,FPS,END=1920,1080,24,168
ink,paper,red,jade='#161817','#f8f8f4','#c3231a','#0f6358'
mono,song,serif=[str(HERE/'fonts'/(name+'.ttf')) for name in ('plex-mono','serif-sc','bodoni-moda')]
sc=core.new_scene('Huangshan — Terrain in ink',1,END,W,H,FPS)
sc.render.image_settings.color_mode='RGB'
text.set_raster_dir(HERE/'type')
def show(layer,a,b,stop=None,alpha=1.0):
    core.key_opacity(layer,0,a,curve='ease-out-cubic')
    core.key_opacity(layer,alpha,b)
    if stop:
        core.key_opacity(layer,alpha,stop,curve='ease-in-cubic')
        core.key_opacity(layer,0,stop+6)
def rise(layer,start,end,by=20):
    core.key_offset(layer,0,by,start,curve='ease-out-quint')
    core.key_offset(layer,0,0,end)
def stroke(layer,a,b,origin,axis='x'):
    begin=(.002,1) if axis=='x' else (1,.002)
    anim.key_scale(layer,*begin,a,anchor=origin,curve='ease-out-quart')
    anim.key_scale(layer,1,1,b)
def label(name,copy,x,y,size,font=mono,color=ink,z=200,anchor='ink-left',tracking=0):
    return text.text_layer(name,copy,font=font,size_px=size,x=x,y=y,anchor=anchor,tracking=tracking,color=color,z=z)
def block(name,x,y,w,h,c,z):
    return core.color_layer(name,(x,y,w,h),c,z=z)

block('Paper',0,0,W,H,paper,0)
# The animated camera projection is computed from USGS elevation samples.
map0=core.image_layer('Contour plan',str(HERE/'camera/land001.png'),(0,0,W,H),z=1)
camera=sequence.sequence_layer('Orthographic tilt',(str(HERE/'camera'),'land%03d.png'),(0,0,W,H),z=2,numbers=(1,72),start_frame=17,hold='last')
core.key_opacity(map0,1,16)
core.key_opacity(map0,0,17)
washed=core.image_layer('Jade and ink impression',str(HERE/'print.png'),(0,0,W,H),z=3)
# Follow the slope of the survey, then carry the ink up the mountain.
reveal=mask.add_mask(washed,'gradient',p1=(0,0),p2=(275,-203))
reveal.key_offset(-920,1200,82,curve='cinema')
reveal.key_offset(2180,-135,126)

anim.key_scale(washed,1,1,111,anchor=(1020,530),curve='drift')
anim.key_scale(washed,1.037,1.037,168)
margin=block('Unprinted margin',0,0,W,H,paper,4)
mask.add_mask(margin,'gradient',p1=(290,0),p2=(688,0))

# Fine registration lines are taken off the press as the camera tilts.
for i,x in enumerate([710,1050,1390,1730]):
    rule=block('Grid meridian '+str(i),x,0,1.35,H,jade,8+i)
    show(rule,1+i,15+i,34+i,.35)
    stroke(rule,1+i,22+i,(x,0),'y')
for i,y in enumerate([200,540,880]):
    rule=block('Grid parallel '+str(i),610,y,1310,1.35,jade,15+i)
    show(rule,2+i,15+i,34+i,.35)
    stroke(rule,1+i,22+i,(610,y))
for i,(radius,width,clr) in enumerate([(130,2,red),(173,5,ink),(195,1.2,ink)]):
    ring=core.ring_layer('Sample circle '+str(i),1390,540,radius,width,clr,
                         dash=dict(count=36,duty=.08) if i==1 else None,z=22+i,bounds=(1160,310,460,460))
    show(ring,2+i*2,12+i*2,31+i,.95 if i!=2 else .55)
    anim.key_scale(ring,.57,.57,2+i*2,anchor=(1390,540),curve='ease-out-expo')
    anim.key_scale(ring,1,1,21+i*2)
target=core.poly_layer('Survey point',[(1390,524),(1406,540),(1390,556),(1374,540)],red,z=30)
show(target,4,10,37)
key=block('Interval key',1417,480,194,46,paper,31)
show(key,6,12,35)
index=label('Plan scale','STEP / 75 m',1432,503,24,color=ink,z=32)
show(index,9,14,35)
# Indicate the contour interval, not the elevation of the marked point.
ruler=block('Scale divider',1417,526,64,3,red,33)
show(ruler,9,14,35)

# Kylian monogram in the same geometry as the live site.
kparts=[[(10,2),(21,2),(11,38),(0,38)],[(24,2),(34.5,2),(18,21.3),(22,7.2)],[(37.6,2),(50,2),(31.8,21.2),(41.7,38),(28.8,38),(21.7,25.6),(14.4,33.5),(17.4,23.2)]]
for i,verts in enumerate(kparts):
    core.poly_layer('K '+str(i),[(90+x*1.28,74+y*1.28) for x,y in verts],ink,z=40+i)
label('Byline','KYLIAN  /  TERRAIN IN INK',180,100,19,tracking=2,z=43)
edge=block('Red progress mark',90,144,374,4,red,44)
anim.key_scale(edge,.018,1,1,anchor=(90,144))
anim.key_scale(edge,1,1,END,curve='linear')
for i in range(3):
    band=block('Index '+str(i),90,895+i*9,38 if i!=1 else 26,5,ink,46+i)
    stroke(band,2+i,16+i,(90,895+i*9))
label('Survey centre','30.140° N    118.165° E',154,907,23,z=52)
label('Credit','USGS  /  SRTM   +   MAPZEN',90,966,18,color='#49554f',tracking=1,z=53)

def title(idx,entry,leave,chars,latin):
    count=len(chars)
    size=155 if count==3 else 210
    offset=526-(count-1)*size*.5
    base=62+idx*18
    for i,char in enumerate(chars):
        subject=label('Plate %d type %d'%(idx,i),char,241,offset+size*i,size,song,z=base+i,anchor='ink-center')
        start=entry+i*3
        show(subject,start,start+6,leave)
        rise(subject,start,start+13,38)
    locator=label('Plate %d tag'%idx,'0%d'%idx,423,335,34,mono,red,z=base+4)
    show(locator,entry+4,entry+10,leave)
    caption=label('Plate %d heading'%idx,latin,105,806,55,serif,ink,z=base+5,tracking=-1.7)
    show(caption,entry+5,entry+13,leave)
    rise(caption,entry+5,entry+16,22)
    bar=block('Plate %d vermilion key'%idx,319,430,11,314,red,base+6)
    show(bar,entry+5,entry+10,leave)
    stroke(bar,entry+5,entry+26,(319,430),'y')
    mark=block('Plate %d top register'%idx,384,294,2,190,ink,base+8)
    show(mark,entry+1,entry+6,leave)
    stroke(mark,entry+1,entry+15,(384,294),'y')
title(1,1,36,'等高线','Contours')
title(2,42,89,'山形','Relief')
title(3,96,None,'黄山','Huangshan')
seal=block('Province seal',398,418,50,101,red,151)
show(seal,108,115)
stroke(seal,108,119,(398,418),'y')
for i,c in enumerate('安徽'):
    glyph=label('Province '+str(i),c,423,447+i*40,34,song,paper,152+i,'ink-center')
    show(glyph,112+i,117+i)
    rise(glyph,112+i,121+i,9)

# A registered paper texture only affects the large title and rule.
wear=core.image_layer('Dry type',str(HERE/'fibre.png'),(72,252,296,502),z=210)
show(wear,1,15,alpha=.85)
test_frames=[1,23,43,51,78,94,100,108,119,141,168]
draft=os.getenv('PROOF')=='1'
frames=test_frames if draft else list(range(1,END+1))
dest=HERE/('proof' if draft else 'frames')
if os.getenv('DESCRIBE')=='1':
    (HERE/'layers.txt').write_text(readback.describe_text(sc))
result=core.render(sc,frames,str(dest))
# The farm may supervise a separate child process for an individual frame.
if len(result)==len(frames):
    sc.render.filepath='//renders/huangshan-'
    core.save(str(HERE/('proof.blend' if draft else 'huangshan.blend')))
    record=check.Report('Huangshan',json=str(dest/'review.json'))
    for f,path in zip(frames,result):
        if f in test_frames:
            record.pixel(path,35,20,paper)
            record.pixel(path,103,100,ink)
            record.pixel(path,111,100,paper)
            if f in (23,78,141,168):record.pixel(path,323,605,red,tol=3)
            if f in (141,168):record.pixel(path,405,424,red)
    record.exit()
