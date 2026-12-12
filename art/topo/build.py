"""Topo, a little flying surveyor for Kylian's portfolio. Original mesh and rig.
blender -b --factory-startup -t 4 -P art/topo/build.py -- --size 850 --samples 8
Local coordinates: Z up, -Y forward. All generated objects are in the blend.
"""
import argparse
import math
import sys
from pathlib import Path
from math import sin, cos, pi, copysign, radians, atan2, sqrt
import bpy
from mathutils import Vector, Euler

parser=argparse.ArgumentParser()
parser.add_argument('--out',default='output/topo')
parser.add_argument('--size',type=int,default=900)
parser.add_argument('--samples',type=int,default=12)
parser.add_argument('--pose',type=int,default=1)
parser.add_argument('--end',type=int,default=0)
parser.add_argument('--look',choices=['cell','ink','day'],default='cell')
parser.add_argument('--save',action='store_true')
parser.add_argument('--no-render',action='store_true')
parser.add_argument('--lost',action='store_true',help='Puzzled eyes and lowered aerials for the error page.')
args=parser.parse_args(sys.argv[sys.argv.index('--')+1:])
out=Path(args.out).resolve()
out.mkdir(parents=True,exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
s=bpy.context.scene
s.render.engine='CYCLES'
s.cycles.samples=args.samples
s.cycles.use_denoising=True
s.cycles.max_bounces=5
s.cycles.diffuse_bounces=2
s.cycles.glossy_bounces=3
s.cycles.sample_clamp_indirect=4.
s.render.resolution_x=s.render.resolution_y=args.size
s.render.resolution_percentage=100
s.render.image_settings.file_format='PNG'
s.render.image_settings.color_mode='RGBA'
s.render.film_transparent=True
s.render.fps=20
s.render.fps_base=1
s.view_settings.view_transform='AgX'
s.view_settings.look='AgX - High Contrast'
s.world=bpy.data.worlds.new('Over the cloud line')
s.world.use_nodes=True
s.world.node_tree.nodes['Background'].inputs[0].default_value=(.70,.846,1.,1)
s.world.node_tree.nodes['Background'].inputs[1].default_value=.54
def rgb(hex):
    return tuple((int(hex[i:i+2],16)/255)**2.2 for i in (0,2,4))+(1.,)

def surface(name,hex,metal=0,spec=.36,rough=.35,emit=0,coat=0,grain=0):
    mat=bpy.data.materials.new(name)
    mat.diffuse_color=rgb(hex)
    mat.use_nodes=True
    nt=mat.node_tree
    bs=nt.nodes.get('Principled BSDF')
    bs.inputs['Base Color'].default_value=rgb(hex)
    bs.inputs['Metallic'].default_value=metal
    bs.inputs['Roughness'].default_value=rough
    bs.inputs['Specular IOR Level'].default_value=spec
    bs.inputs['Coat Weight'].default_value=coat
    bs.inputs['Coat Roughness'].default_value=.15
    if emit:
        bs.inputs['Emission Color'].default_value=rgb(hex)
        bs.inputs['Emission Strength'].default_value=emit
    if grain:
        tex=nt.nodes.new('ShaderNodeTexNoise')
        tex.inputs['Scale'].default_value=180
        tex.inputs['Detail'].default_value=3
        bmp=nt.nodes.new('ShaderNodeBump')
        bmp.inputs['Strength'].default_value=grain
        bmp.inputs['Distance'].default_value=.004
        nt.links.new(tex.outputs['Fac'],bmp.inputs['Height'])
        nt.links.new(bmp.outputs['Normal'],bs.inputs['Normal'])
    return mat

shell=surface('Porcelain enamel','F8F9F1',.115,.42,.285,coat=.15)
cream=surface('Ear inset · ceramic','E0E8D8',.04,.25,.48)
dark=surface('Carbon shell','1D2430',.5,.45,.348,grain=.15)
black=surface('Soft rubber','0B1318',.03,.25,.51,grain=.22)
cloth=surface('Ripstop','202B32',.02,.17,.7,grain=.4)
gray=surface('Clamp · alloy','515B63',.79,.31,.32,grain=.16)
metal=surface('Stud · stainless','B9BEBB',.91,.5,.253)
glass=surface('Optical face','031020',.315,.29,.154,coat=.087)
glaze=surface('Lens','053536',.51,.29,.145,coat=.28)
mint=surface('Jade','00C2AD',.25,.33,.28,emit=.025)
leaf=surface('Chartreuse','C6F823',.09,.24,.32,emit=.105)
tape=surface('Persimmon','FF431B',.1,.31,.32,emit=.04)
silk=surface('Wind sock','FF4018',.02,.23,.55,emit=.05,grain=.23)
light=surface('Phosphor','21D2AF',.04,.22,.23,emit=1.22)
led=surface('LED','7DFFDE',.03,.16,.22,emit=3.12)
alert=surface('Marker light','FF4910',.08,.21,.219,emit=1.25)
line=surface('Standby pixel','128882',.14,.2,.23,emit=.47)

def obj(name,data,loc=(0,0,0),parent=None,rotation=(0,0,0),mat=None):
    ob=bpy.data.objects.new(name,data)
    s.collection.objects.link(ob)
    ob.parent=parent
    ob.location=loc
    ob.rotation_euler=tuple(radians(n) for n in rotation)
    if mat:ob.data.materials.append(mat)
    if not data: ob.empty_display_size=.125
    return ob

def hinge(name,par,loc,rot=(0,0,0)):return obj(name,None,loc,par,rot)
def mesh(par,name,mat,loc,vs,fs,rot=(0,0,0),edge=0,smooth=False):
    data=bpy.data.meshes.new(name)
    data.from_pydata(vs,[],fs)
    data.update()
    ob=obj(name,data,loc,par,rot,mat)
    if smooth:
        for p in data.polygons:p.use_smooth=True
    if edge>0:
        mod=ob.modifiers.new('Radiused edge','BEVEL')
        mod.width=edge;mod.segments=4
        mod.harden_normals=True
        ob.modifiers.new('Plane normals','WEIGHTED_NORMAL')
    return ob

def plate(par,mat,loc,pts,d,edge=0,rot=(0,0,0)):
    n=len(pts)
    if sum(p[0]*q[1]-q[0]*p[1] for p,q in zip(pts,pts[1:]+pts[:1]))<0:pts=pts[::-1]
    vs=[(x,y,z) for y in (-d/2,d/2) for x,z in pts]
    fs=[tuple(range(n)),tuple(reversed(range(n,2*n)))]+[(i,i+n,(i+1)%n+n,(i+1)%n) for i in range(n)]
    return mesh(par,mat.name,mat,loc,vs,fs,rot,edge)
def box(par,mat,loc,dims,edge=.006,rot=(0,0,0)):
    w,d,h=dims;a=w/2;b=h/2
    return plate(par,mat,loc,[(-a,-b),(a,-b),(a,b),(-a,b)],d,edge,rot)
def drum(par,mat,loc,r,d,edge=.006,rot=(90,0,0),n=72):
    vs=[(r*cos(i*2*pi/n),r*sin(i*2*pi/n),j*d/2) for j in (-1,1) for i in range(n)]
    fs=[tuple(reversed(range(n))),tuple(range(n,2*n))]+[(i,(i+1)%n,(i+1)%n+n,i+n) for i in range(n)]
    ob=mesh(par,mat.name,mat,loc,vs,fs,rot,edge)
    for p in ob.data.polygons[2:]:p.use_smooth=True
    return ob

def sp(v,n):return copysign(abs(v)**n,v)
def oval(par,mat,loc,dims,n=1,rot=(0,0,0),detail=48):
    # Lathe a softly squared ellipsoid from its local polar coordinates.
    w,d,h=dims
    m=detail;l=m//2
    vs=[(0,0,-h)]
    fs=[]
    for j in range(1,l):
        el=pi*(j/l-.5)
        for i in range(m):
            a=2*pi*i/m
            vs.append((w*sp(cos(a)*cos(el),n),d*sp(sin(a)*cos(el),n),h*sp(sin(el),n)))
            u=(j-1)*m+i+1;t=(j-1)*m+(i+1)%m+1
            if j==1:fs.append((0,t,u))
            if j>1:fs.append((u-m,t-m,t,u))
            if j==l-1:fs.append((u,t,(l-1)*m+1))
    vs.append((0,0,h))
    return mesh(par,mat.name,mat,loc,vs,fs,rot,smooth=True)

def cord(par,mat,coordinates,r=.01,loop=False,bezier=False):
    c=bpy.data.curves.new(mat.name,'CURVE')
    c.dimensions='3D';c.bevel_depth=r;c.bevel_resolution=3
    crv=c.splines.new('BEZIER' if bezier else 'POLY')
    pts=crv.bezier_points if bezier else crv.points
    pts.add(len(coordinates)-1)
    for p,xyz in zip(pts,coordinates):
        if bezier:
            p.co=xyz
            p.handle_left_type=p.handle_right_type='AUTO'
        else:p.co=(*xyz,1)
    crv.use_cyclic_u=loop
    return obj(mat.name,c,parent=par,mat=mat)
def ring(par,mat,loc,r,t=.01,arc=(0,360),m=100):
    x,y,z=loc
    a,b=[radians(i) for i in arc]
    return cord(par,mat,[(x+r*cos(a+(b-a)*i/m),y,z+r*sin(a+(b-a)*i/m)) for i in range(m+1)],t)

def decal(par,mat,loc,size,rot=(0,0,0)):
    base=hinge('K · crest',par,loc,rot)
    for pts in [[(10,2),(21,2),(11,38),(0,38)],[(24,2),(34.5,2),(18,21.3),(22,7.2)],[(37.6,2),(50,2),(31.8,21.2),(41.7,38),(28.8,38),(21.7,25.6),(14.4,33.5),(17.4,23.2)]]:
        plate(base,mat,(0,0,0),[((x-25)*size/50,(20-y)*size/50) for x,y in pts],.002)
def label(par,mat,loc,txt,sz,rot=(90,0,0),align='CENTER'):
    font=bpy.data.curves.new('Print','FONT')
    font.body=txt;font.size=sz;font.align_x=align;font.align_y='CENTER'
    font.extrude=.0005
    return obj(txt,font,loc,par,rot,mat)

def look(ob,target):ob.rotation_euler=(Vector(target)-ob.location).to_track_quat('-Z','Y').to_euler()
def soft(pos,power,size,color=(1,1,1),height=None,at=(0,0,.4)):
    data=bpy.data.lights.new('Strip' if height else 'Box','AREA')
    data.energy=power;data.size=size;data.color=color
    if height:
        data.shape='RECTANGLE'
        data.size_y=height
    look(obj(data.name,data,pos),at)
camera=obj('Field camera',bpy.data.cameras.new('Portrait lens'),(4.83,-8.52,2.81))
camera.data.lens=59
look(camera,(.224,0,.435))
s.camera=camera
soft((-3.95,-4,6.56),656,3.,(1,.944,.823))
soft((3.6,1,4),421,1.6,(.49,.93,1),3.8)
soft((5.9,-2,4.9),97,.65,(.94,.99,1.),3.4)
soft((-1,3.,2.46),485,1.3,(.37,.71,1.),2.5)
soft((2.5,-.7,-3.65),74,2,(.55,1.,.83))
topo=hinge('TOPO // flight',None,(0,0,0),(-5,-23,-8))
head=hinge('01 Helmet · nod',topo,(0,-.066,.74),(1,6,23))
oval(head,shell,(0,.041,.035),(1.084,.892,.839),.799,detail=104)
oval(head,black,(0,-.338,.041),(1.012,.684,.66),.755,detail=104)
oval(head,dark,(0,-.409,.045),(.993,.64,.625),.75,detail=104)
visor=(.965,.609,.589)
oval(head,glass,(0,-.47,.044),visor,.753,detail=120)
# Draw on the curved surface of the face, including the eyelids.
def on(x,z,v=.003):
    a,b,c=visor
    p=2/.753
    y=-.47-b*(max(.01,1-abs(x/a)**p-abs((z-.044)/c)**p))**(1/p)
    return (x,y-v,z)
eyes=[]
for side in [-1,1]:
    x=.366*side
    wink=hinge('LED '+str(side),head,on(x,.08),(0,0,side*6.4))
    eyes.append(wink)
    if args.lost:
        # Curves track the shape of the visor rather than a floating flat decal.
        spiral=[]
        for i in range(70):
            a=(i/69)*math.pi*3.42+1.6
            r=.02+.149*i/69
            spiral.append(on(x+side*r*cos(a),.097+r*sin(a),.021))
        cord(head,light,spiral,.024)
    else:
        oval(wink,light,(0,0,0),(.093,.023,.194),.77,detail=60)
        oval(wink,led,(0,-.019,.046),(.067,.01,.126),.73,detail=48)
    for q in [-1,0,1]:
        u=.54*side+q*.049
        cord(head,alert,[on(u-.016,-.188,.006),on(u+.016,-.12,.006)],.0102)
    # Side panels, with a recessed instrument scale and cartridge latch.
    wheel=hinge('Temple · GPS dial',head,(1.01*side,.005,.056),(0,0,side*90))
    drum(wheel,black,(0,0,0),.43,.196,.045)
    drum(wheel,gray,(0,-.07,0),.384,.13,.022)
    drum(wheel,dark,(0,-.13,0),.354,.122,.024)
    drum(wheel,shell,(0,-.195,0),.296,.101,.023)
    drum(wheel,black,(0,-.245,0),.207,.032,.013)
    drum(wheel,leaf,(0,-.26,0),.166,.025,.01)
    decal(wheel,black,(0,-.274,0),.197,rot=(0,0,0))
    for i in range(4):
        a=i*pi/2+pi/4
        drum(wheel,gray,(.25*cos(a),-.246,.25*sin(a)),.012,.005,.001,n=6)
    ring(wheel,mint,(0,-.203,0),.319,.014,(-60,75))
    ring(wheel,tape,(0,-.203,0),.319,.014,(108,157))
    for i in range(5):
        theta=-.68+i*.315
        box(wheel,metal,(-.375*cos(theta),-.125,.375*sin(theta)),(.035,.075,.039),.006,(0,math.degrees(theta),0))
    tab=hinge('Clamp',head,(.93*side,-.407,.035),(0,0,side*63))
    box(tab,dark,(0,-.028,.065),(.179,.114,.36),.044)
    box(tab,leaf,(0,-.08,.098),(.133,.054,.223),.026)
    drum(tab,metal,(0,-.107,.167),.019,.004,.001,n=6)
    for i in range(3):
        box(tab,black,(0,-.11,.007+i*.021),(.093,.004,.009),.001)
# A few low-resolution pixels keep the expression legible at thumbnail sizes.
if args.lost:
    cord(head,light,[on(.092*i/18,-.144+.023*sin(i*.311),.009) for i in range(-18,19)],.015)
else:
    cord(head,light,[on(-.077,-.112),on(-.027,-.143),on(.03,-.143),on(.077,-.112)],.013)
for i in range(4):
    for j in range(i+1):
        x=-.589+i*.035;z=.356+.029*j
        cord(head,line,[on(x,z),on(x+.025,z)],.009)
ears=[]
for side in [-1,1]:
    ear=hinge('02 Aerial '+str(side),head,(.533*side,.05,.65),(-40 if side>0 else -27,side*(61 if side>0 else -9),side*6))
    ears.append(ear)
    oval(ear,black,(0,0,.031),(.254,.209,.172),.659)
    drum(ear,gray,(0,0,.116),.181,.217,.025,(0,0,0))
    drum(ear,tape,(0,0,.158),.188,.063,.014,(0,0,0))
    drum(ear,dark,(0,0,.218),.179,.091,.019,(0,0,0))
    def blade(poly,mat,d,y,bev):
        return plate(ear,mat,(0,y,0),[(x*side,z) for x,z in poly],d,bev)
    shape=[(-.168,.191),(.152,.187),(.257,1.038),(.226,1.314),(.118,1.548),(.036,1.608),(-.06,1.572),(-.175,1.402),(-.253,1.016)]
    blade(shape,shell,.242,0,.079)
    blade([(-.132,.258),(.115,.258),(.198,1.06),(.153,1.307),(.052,1.458),(-.05,1.406),(-.14,1.244),(-.184,1.004)],black,.082,-.118,.038)
    blade([(-.079,.384),(.073,.384),(.145,1.064),(.109,1.253),(.049,1.359),(-.018,1.331),(-.079,1.168),(-.13,1.008)],leaf if side<0 else mint,.042,-.152,.019)
    for i in range(3):
        box(ear,dark,(.001,-.173,.407+i*.069),(.137+i*.012,.012,.023),.002,(0,-18*side,0))
    blade([(-.246,.978),(-.224,.841),(.217,.703),(.235,.843)],dark,.305,0,.019)
    blade([(-.244,.947),(-.243,.906),(.228,.769),(.23,.817)],cream,.308,0,.009)
    drum(ear,gray,(0,-.162,.295),.048,.02)
    drum(ear,metal,(0,-.178,.295),.025,.017,.002,n=6)
    box(ear,dark,(side*.19,.013,.34),(.058,.094,.154),.012)
    box(ear,leaf,(side*.219,.013,.369),(.014,.049,.041),.003)

body=hinge('03 Flight suit',topo,(0,.079,-.478),(-14,1,-5))
oval(body,cloth,(0,0,.02),(.593,.501,.64),.873)
oval(body,shell,(0,-.06,.084),(.608,.479,.505),.77)
oval(body,silk,(0,-.089,.447),(.679,.586,.218),.817,rot=(4,-7,0))
decal(body,black,(0,-.541,.05),.317)

# Survey pack, shoulder webbing, tool ports and the console.
pack=hinge('04 Field pack',body,(0,.502,.008),(8,0,0))
box(pack,black,(0,0,0),(1.17,.506,1.021),.127)
box(pack,mint,(0,.14,.02),(1.303,.45,.98),.113)
box(pack,gray,(0,.316,.032),(1.13,.22,.846),.081)
box(pack,cloth,(0,.365,.035),(1.06,.23,.804),.072)
box(pack,cream,(0,.486,.091),(.863,.014,.424),.007)
decal(pack,dark,(0,.497,.107),.447,(0,0,180))
for sign in [-1,1]:
    strap=hinge('Harness',body,(sign*.273,-.479,.021),(-5,sign*12,sign*21))
    box(strap,black,(0,0,.021),(.153,.093,.715),.036)
    box(strap,mint,(0,-.047,.02),(.116,.014,.393),.005)
    box(strap,gray,(0,-.057,-.032),(.146,.026,.12),.012)
    box(strap,black,(0,-.071,-.031),(.093,.013,.068),.004)
    box(strap,leaf,(0,-.082,-.03),(.054,.011,.039),.004)
    for i in range(3):
        box(strap,black,(0,-.058,.111+.036*i),(.078,.009,.014),.003)
    panel=hinge('Cartridge',pack,(.62*sign,.136,0),(0,0,90*sign))
    box(panel,dark,(0,0,-.11),(.374,.171,.662),.085)
    box(panel,black,(0,-.078,-.115),(.359,.119,.61),.058)
    box(panel,shell,(0,-.096,-.085),(.286,.135,.462),.067)
    for i in range(4):
        box(panel,dark,(0,-.164,-.177+i*.062),(.18,.031,.034),.013,(0,-18*sign,0))
    for j in [-1,1]:
        box(panel,tape,(0,-.014,-.1+.279*j),(.32,.235,.063),.031)
    if sign>0:
        drum(panel,metal,(.118,.023,.656),.037,.397,.01,(0,0,0))
        drum(panel,dark,(.118,.023,.461),.063,.536,.016,(0,0,0))
        drum(panel,leaf,(.118,.023,.705),.066,.063,.008,(0,0,0))
        oval(panel,alert,(.118,.023,.85),(.065,.065,.072))
oval(body,dark,(0,0,-.254),(.591,.504,.133),.718)
box(body,dark,(0,-.494,-.243),(.315,.068,.17),.026)
box(body,metal,(0,-.531,-.244),(.225,.016,.114),.007)
box(body,black,(0,-.54,-.246),(.178,.012,.071),.005)
box(body,tape,(0,-.55,-.245),(.082,.011,.053),.004)
armatures=[]
legs=[]
hands=[]
for sign in [-1,1]:
    near=sign>0
    # Joint coordinates relative to the flight suit, not camera space.
    arm=hinge('05 Shoulder',body,(.531*sign,-.006,.19),(-21 if not near else 5,(-64 if near else 76),13 if near else 3))
    oval(arm,black,(0,0,-.124),(.201,.214,.3),.834)
    oval(arm,mint,(0,0,-.217),(.213,.216,.207),.67)
    drum(arm,dark,(0,0,-.311),.207,.117,.019,(0,0,0))
    drum(arm,metal,(0,0,-.333),.209,.037,.005,(0,0,0))
    elbow=hinge('Arm servo',arm,(0,0,-.386),(24 if near else -26,(-12 if near else 36),0))
    armatures.append((arm,elbow))
    oval(elbow,black,(0,0,-.03),(.203,.201,.199))
    oval(elbow,shell,(0,0,-.201),(.231,.23,.237),.71)
    drum(elbow,gray,(0,0,-.324),.223,.051,.012,(0,0,0))
    drum(elbow,black,(0,0,-.409),.166,.158,.027,(0,0,0))
    drum(elbow,leaf,(0,0,-.357),.205,.05,.01,(0,0,0))
    drum(elbow,tape,(0,-.211,-.15),.082,.05,.009)
    drum(elbow,dark,(0,-.239,-.15),.058,.013,.005,n=6)
    hand=hinge('Glove',elbow,(0,0,-.484),(-6,-6,5 if near else 5))
    hands.append(hand)
    oval(hand,black,(0,0,-.055),(.211,.142,.172),.744)
    oval(hand,gray,(0,-.129,-.036),(.114,.027,.105),.897)
    oval(hand,dark,(0,-.148,-.043),(.084,.012,.078),.827)
    if near:
        oval(hand,leaf,(0,-.16,-.048),(.055,.009,.05),.94)
        for i in [-1,0,1]:
            joint=hinge('Index',hand,(i*.143,.001,-.158),(-9,-i*12,0))
            oval(joint,black,(0,0,-.068),(.072,.103,.142-.021*abs(i)),.729)
            oval(joint,gray,(0,-.094,-.083),(.048,.019,.065),.774)
    else:
        for i in [-1,0,1]:
            oval(hand,dark,(i*.123,-.064,-.16),(.073,.135,.11),.68)
    oval(hand,black,(.182*sign,-.052,-.014),(.111,.094,.15),.751,(-14,-35*sign,0))
    leg=hinge('06 Hip',body,(.255*sign,0,-.411),((-49 if not near else 29),-20*sign,sign*5))
    oval(leg,cloth,(0,0,-.179),(.227,.207,.306),.71)
    drum(leg,gray,(0,0,-.265),.211,.063,.012,(0,0,0))
    ankle=hinge('Boot',leg,(0,0,-.301),((14 if not near else 42),-5*sign,sign*4))
    legs.append((leg,ankle))
    oval(ankle,black,(0,0,-.041),(.222,.213,.196))
    drum(ankle,mint,(0,0,-.061),.233,.11,.028,(0,0,0))
    drum(ankle,tape,(0,0,-.029),.232,.032,.006,(0,0,0))
    oval(ankle,shell,(0,-.088,-.227),(.259,.326,.248),.789)
    oval(ankle,dark,(0,-.121,-.341),(.269,.367,.158),.642)
    oval(ankle,black,(0,-.125,-.418),(.25,.352,.098),.569)
    for k in range(4):
        box(ankle,gray,(0,.067-k*.128,-.511),(.255 if k>0 else .202,.072,.037),.017,rot=(0,0,sign*12))
    drum(ankle,gray,(sign*.226,-.078,-.18),.093,.072,.014,(0,90,0))
    drum(ankle,dark,(sign*.264,-.078,-.18),.061,.012,.005,(0,90,0))
    box(ankle,leaf,(sign*.27,-.078,-.18),(.012,.061,.026),.004)
    box(ankle,mint,(0,-.419,-.23),(.195,.046,.073),.022)

# The two streamers share a wind field, with different slack and phase.
# Surface coordinates follow the outer seam, giving the fabric a rounded fold.
bpy.context.view_layer.update()
def scarf(i):
    start=topo.matrix_world @ Vector((.36,.378,-.033))
    par=hinge('07 Wind · '+str(i),topo,(.36,.378,-.033))
    inv=topo.matrix_world.to_3x3().inverted()
    n=90;m=17
    def point(t,g,phase=0):
        wave=2*pi*(1.01*t-.12+.062*phase)
        q=g*2-1
        y=(.974+i*.52)*t+.183*sin(6*t+i*.21)*sin(pi*t)
        x=(1.661 if i else 2.108)*t+.13*sin(6*t)
        z=t*(1.028 if not i else .011)+(.239 if not i else .151)*sin(wave-.65*i)*sin(2.86*t)+.105*sin(3*t)
        z+=t*(.17*sin(phase)+.074*sin(phase*2+3*t))
        width=.175*(1+.42*t)*(.78 if i else 1)
        tilt=.85*sin(wave-.26*i)+.04
        return inv @ Vector((x-.094*t*t*q+.108*t**10*abs(q),y+sin(tilt)*q*width+.055*q*q+.049*cos(8*t+2*g),z+cos(tilt)*width*q))
    vs=[point(j/n,k/m) for j in range(n+1) for k in range(m+1)]
    fs=[]
    attributes=[]
    for j in range(n):
        for k in range(m):
            a=j*(m+1)+k
            fs.append((a,a+m+1,a+m+2,a+1))
            attributes.append(1 if j in (74,75,80) else 2 if k in (0,16) else 0)
    ob=mesh(par,'Silk · fork '+str(i),silk,(0,0,0),vs,fs,smooth=True)
    ob.data.materials.append(shell); ob.data.materials.append(tape)
    for face,key in zip(ob.data.polygons,attributes):face.material_index=key
    solid=ob.modifiers.new('Folded cloth','SOLIDIFY')
    solid.thickness=.007
    ob.shape_key_add(name='Still')
    for label_,phase_,frames in [('Lift',1.16,[(1,0),(7,.55),(12,0),(17,.73),(22,0),(30,.4),(36,0)]),
        ('Drift',-1.81,[(1,0),(5,0),(11,.8),(15,0),(18,0),(24,.78),(31,0),(36,0)])]:
        morph=ob.shape_key_add(name=label_)
        for j in range(n+1):
            for k in range(m+1):
                morph.data[j*(m+1)+k].co=point(j/n,k/m,phase_)
        for f,value in frames:
            morph.value=value
            morph.keyframe_insert(data_path='value',frame=f)
    return ob
ribbons=[scarf(i) for i in range(2)]

# A folded field map. All of the art is vector geometry on three local planes.
base=hands[0]
holder=hinge('08 Paper survey',base,(.0,-.025,-.143))
holder.rotation_euler=(base.matrix_world.to_quaternion().inverted() @ Euler(tuple(map(radians,(18,-4,19)))).to_quaternion()).to_euler()
def chart(u,v,d=0):
    k=1-abs((3*u)%2-1)
    return ((u-1)*1.228,.234*(k-1)-d,(v-.426)*.906+.076*u)
fog=surface('Spot · water','5AE8CE',.0,.14,.66)
sky=surface('Spot · coast','099693',.0,.14,.66)
for col in range(3):
    start=col/3;end=(col+1)/3
    def tab(a,b,c,d,z,ink):
        a,c=start+a/3,start+c/3
        return mesh(holder,'Atlas',ink,(0,0,0),[chart(*p,z) for p in [(a,b),(c,b),(c,d),(a,d)]],[(0,1,2,3)])
    paper=tab(0,0,1,1,0,shell)
    paper.modifiers.new('Card','SOLIDIFY').thickness=.011
    tab(.0 if col else .11,.055,1 if col<2 else .89,.933,.002,fog if col!=1 else mint)
    tab(.0 if col else .11,.796,1 if col<2 else .89,.933,.006,sky)
    if col==0:
        tab(.19,.83,.75,.891,.008,cream)
        for i in range(3):tab(.19,.098+.04*i,.42+(i%2)*.31,.119+.04*i,.006,dark)
    if col==2:
        tab(.49,.823,.773,.898,.01,leaf)
    for i in range(8):
        off=(3*col+i)%7
        x=.2+.122*off
        z=.254+.035*i+.055*sin(3*i)
        c=leaf if i%2==0 else cream
        xx=start+(x-.172)/3
        zz=z-.084
        mesh(holder,'Relief',c,(0,0,0),[chart(xx,zz,.004),chart(xx+.099,zz,.004),chart(xx+.041,z+.1,.004)],[(0,1,2)])
for i in range(17):
    t=i/17
    def route(t):return chart(.126+t*.759,.519-.18*sin(5.2*t+.66)+.066*sin(10*t),.025)
    cord(holder,dark,[route(t+j/115) for j in range(5)],.011)
for t in [0,1]:
    loc=route(t)
    oval(holder,tape,loc,(.07,.066,.07))
    oval(holder,cream,(loc[0],loc[1]-.061,loc[2]),(.025,.017,.025))
def cel():
    s.view_settings.view_transform='Standard'
    s.view_settings.look='None'
    s.view_settings.exposure=-.32
    # A key normal controls painted shadow bands. A second response is kept
    # physical for occlusion and reflected sky at grazing angles.
    for mat in bpy.data.materials:
        if mat in (glass,glaze,led,light,line,alert) or not mat.node_tree:continue
        nt=mat.node_tree
        bs=nt.nodes.get('Principled BSDF')
        if not bs:continue
        base=bs.inputs['Base Color'].default_value
        g=nt.nodes.new('ShaderNodeNewGeometry')
        dot=nt.nodes.new('ShaderNodeVectorMath');dot.operation='DOT_PRODUCT'
        dot.inputs[1].default_value=(-.43,-.537,.722)
        nt.links.new(g.outputs['Normal'],dot.inputs[0])
        math=nt.nodes.new('ShaderNodeMath');math.operation='MULTIPLY_ADD'
        math.inputs[1].default_value=.5
        math.inputs[2].default_value=.5
        nt.links.new(dot.outputs['Value'],math.inputs[0])
        ramp=nt.nodes.new('ShaderNodeValToRGB')
        curve=ramp.color_ramp
        curve.interpolation='CONSTANT'
        curve.elements.remove(curve.elements[1])
        for i,(t,mul,lift) in enumerate([
            (0,(.193,.253,.358),(.001,.004,.012)),
            (.334,(.44,.583,.689),(.005,.01,.022)),
            (.553,(1.064,1.122,1.122),(.011,.018,.024)),
            (.899,(1.29,1.27,1.217),(.021,.027,.035))]):
            key=curve.elements.new(t) if i else curve.elements[0]
            key.color=(*(base[j]*mul[j]+lift[j] for j in range(3)),1)
        nt.links.new(math.outputs[0],ramp.inputs['Fac'])
        nt.links.new(ramp.outputs['Color'],bs.inputs['Emission Color'])
        bs.inputs['Emission Strength'].default_value=.81
        bs.inputs['Base Color'].default_value=(*(v*.32 for v in base[:3]),1)
        bs.inputs['Specular IOR Level'].default_value=.22
        bs.inputs['Coat Weight'].default_value=.05
        for node,loc in [(g,(-1140,-190)),(dot,(-920,-190)),(math,(-702,-190)),(ramp,(-490,-190))]:
            node.location=loc
if args.look=='cell':cel()

def outline():
    s.render.use_freestyle=True
    s.render.line_thickness_mode='ABSOLUTE'
    fs=bpy.context.view_layer.freestyle_settings
    line_set=fs.linesets[0] if fs.linesets else fs.linesets.new('Ink')
    line_set.select_crease=False
    line_set.select_border=False
    line_set.select_silhouette=True
    line_set.select_external_contour=True
    line_set.select_material_boundary=False
    if not line_set.linestyle:line_set.linestyle=bpy.data.linestyles.new("Ink")
    pen=line_set.linestyle
    pen.color=rgb('121B25')[:3]
    pen.alpha=.88
    pen.thickness=args.size*.00234
    pen.caps='ROUND'
if args.look in ('ink','cell'):outline()
# Read the map, rise, and wave. The silhouettes are evaluated in 3D
# on every frame. 1 and 36 are also the resting artwork in the page.
if args.lost:
    ears[0].rotation_euler[1] -= radians(37)
    ears[1].rotation_euler[1] += radians(26)
    head.rotation_euler[1] += radians(14)
    head.rotation_euler[2] += radians(9)
    head.rotation_euler[0] -= radians(9)
    armatures[1][0].rotation_euler[1] -= radians(6)
    camera.data.lens=57
s.frame_start=1;s.frame_end=36
def keys(part,path,axis,pairs):
    vector=getattr(part,path)
    v=vector[axis]
    factor=pi/180 if path=='rotation_euler' else 1.
    for f,delta in [(1,0)]+pairs+[(36,0)]:
        vector[axis]=v+factor*delta
        part.keyframe_insert(data_path=path,frame=f,index=axis)
def tilt(part,axis,*poses):keys(part,'rotation_euler',axis,list(poses))
keys(topo,'location',2,[(6,-.101),(14,.169),(23,.122),(30,-.041)])
keys(topo,'location',0,[(7,-.053),(18,.03),(29,.018)])
tilt(topo,1,(6,4),(15,-4),(23,-2),(31,2))
tilt(head,0,(4,9),(8,12),(17,-6),(22,-3),(32,1))
tilt(head,1,(8,-2),(16,13),(23,8),(32,-4))
tilt(head,2,(7,-9),(16,11),(23,14),(30,0))
tilt(ears[0],1,(5,8),(10,-6),(18,-15),(23,4),(32,8))
tilt(ears[1],1,(5,-11),(9,7),(17,-13),(24,-5),(30,4))
tilt(ears[0],0,(9,-9),(17,15),(27,-6))
tilt(ears[1],0,(9,5),(16,9),(27,-5))
for i,eye in enumerate(eyes):
    keys(eye,'scale',2,[(4,0),(5,-.93),(7,0),(17,0),(19,-.925 if i==1 else -.035),(22,-.9 if i==1 else 0),(24,0)])
tilt(armatures[0][0],1,(7,2),(15,-12),(22,-9),(30,1))
tilt(armatures[0][1],0,(7,-9),(19,6),(30,-3))
tilt(armatures[1][0],1,(7,16),(15,-26),(19,-22),(23,-27),(29,7))
tilt(armatures[1][0],0,(7,-3),(16,-17),(23,-11),(30,-5))
tilt(armatures[1][1],1,(8,8),(15,-23),(18,11),(22,-24),(25,9),(30,5))
tilt(hands[1],1,(8,12),(15,-19),(18,14),(22,-16),(26,7))
tilt(hands[1],0,(7,6),(18,-8),(24,-3))
tilt(legs[0][0],0,(6,12),(15,-17),(22,-9),(30,9))
tilt(legs[1][0],0,(5,-10),(15,21),(23,13),(30,-6))
tilt(legs[0][1],0,(8,6),(18,-13),(24,6))
tilt(legs[1][1],0,(6,-4),(19,11),(29,-3))
s.frame_set(args.pose)
s.render.filepath='//frames/pose-'
for name,frame in [('Cruise',1),('Read the map',7),('Hello',15),('Wink',19),('Return',36)]:
    s.timeline_markers.new(name,frame=frame)
if args.save:
    bpy.ops.wm.save_as_mainfile(filepath=str(out/'topo.blend'),compress=True)
if not args.no_render:
    if args.end>0:
        s.frame_start=args.pose;s.frame_end=args.end
        s.render.filepath=str(out/'pose-')
        bpy.ops.render.render(animation=True)
    else:
        s.render.filepath=str(out/(f'topo-{args.pose:03d}.png'))
        bpy.ops.render.render(write_still=True)
