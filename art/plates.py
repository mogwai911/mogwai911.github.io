"""Build original case cover models and render with Blender 4.3+.
blender -b -t 4 -P art/plates.py -- tb2 --output output/ --width 1600 --samples 240
The generated mesh, materials and lighting are self-contained. No add-ons required.
"""
import argparse
from pathlib import Path
import math
from math import cos, sin, pi, radians
import random
import sys

import bpy as b
from mathutils import Vector, noise

parser=argparse.ArgumentParser()
parser.add_argument("plate", choices=["tb2","fomo","geo","helmet"])
parser.add_argument("--output", default="output/")
parser.add_argument("--width", type=int, default=1280)
parser.add_argument("--samples", type=int, default=64)
parser.add_argument("--save", action="store_true")
parser.add_argument("--cutout",action="store_true",help="Transparent concept art, lit by an unseen studio floor")
args=parser.parse_args(sys.argv[sys.argv.index("--")+1:])
out=Path(args.output).resolve()
out.mkdir(parents=True,exist_ok=True)
random.seed(196)
b.ops.wm.read_factory_settings(use_empty=True)
scene=b.context.scene
scene.render.engine="CYCLES"
scene.cycles.samples=args.samples
scene.cycles.use_denoising=args.cutout
scene.render.film_transparent=args.cutout
scene.cycles.max_bounces=9
scene.cycles.transmission_bounces=6
scene.cycles.sample_clamp_indirect=4
scene.render.resolution_x=args.width
scene.render.resolution_y=round(args.width*0.72)
scene.render.resolution_percentage=100
scene.render.filepath=str(out/(args.plate+".png"))
scene.render.image_settings.file_format='PNG'
scene.view_settings.view_transform = 'AgX'
scene.view_settings.look = 'AgX - Medium High Contrast'
scene.world=b.data.worlds.new("Daylight")
scene.world.use_nodes=True
scene.world.node_tree.nodes["Background"].inputs[0].default_value=(.83,.9,1,1)
scene.world.node_tree.nodes["Background"].inputs[1].default_value=.43

def rgb(code):
    return tuple((int(code[i:i+2],16)/255.)**2.2 for i in (0,2,4))+(1.,)

def surface(name,code,metal=0,rough=.4,glass=0,emit=0,grain=0):
    mat=b.data.materials.new(name)
    mat.use_nodes=True
    nt=mat.node_tree
    bs=nt.nodes.get('Principled BSDF')
    bs.inputs["Base Color"].default_value=rgb(code)
    bs.inputs["Metallic"].default_value=metal
    bs.inputs["Roughness"].default_value=rough
    bs.inputs["Transmission Weight"].default_value=glass
    bs.inputs["IOR"].default_value=1.46
    if emit:
        bs.inputs["Emission Color"].default_value=rgb(code)
        bs.inputs["Emission Strength"].default_value=emit
    if grain:
        tex=nt.nodes.new("ShaderNodeTexNoise")
        tex.inputs['Scale'].default_value=175
        tex.inputs['Detail'].default_value=2.2
        bmp=nt.nodes.new("ShaderNodeBump")
        bmp.inputs['Strength'].default_value=grain
        bmp.inputs['Distance'].default_value=.009
        nt.links.new(tex.outputs["Fac"],bmp.inputs['Height'])
        nt.links.new(bmp.outputs['Normal'],bs.inputs['Normal'])
    return mat

def stock(name,data,loc,rot=(0,0,0),mat=None):
    ob=b.data.objects.new(name,data)
    scene.collection.objects.link(ob)
    ob.location=loc
    ob.rotation_euler=rot
    if mat: ob.data.materials.append(mat)
    return ob

def mesh(name,vertices,faces,loc,mat,rot=(0,0,0),bevel=0):
    data=b.data.meshes.new(name)
    data.from_pydata(vertices,[],faces)
    data.update()
    ob=stock(name,data,loc,rot,mat)
    if bevel:
        mod=ob.modifiers.new("Machined edges","BEVEL")
        mod.width=bevel
        mod.segments=3
        mod.harden_normals=True
        ob.modifiers.new("Weighted normals","WEIGHTED_NORMAL")
    return ob

def box(x,y,z,a,d,h,mat,bevel=.005,rot=(0,0,0)):
    vs=[(i*a/2,j*d/2,k*h/2) for k in (-1,1) for i,j in [(-1,-1),(1,-1),(1,1),(-1,1)]]
    fs=[(3,2,1,0),(4,5,6,7)]+[(i,(i+1)%4,4+(i+1)%4,4+i) for i in range(4)]
    return mesh(mat.name,vs,fs,(x,y,z),mat,rot,bevel)

def plate(x,y,z,w,depth,height,corner,mat,bevel=.01):
    a,h=w/2,height/2
    cross=[(-a+corner,-h),(a-corner,-h),(a,-h+corner),(a,h-corner),(a-corner,h),(-a+corner,h),(-a,h-corner),(-a,-h+corner)]
    vs=[(u,v,t) for v in (-depth/2,depth/2) for u,t in cross]
    fs=[tuple(range(8)),tuple(reversed(range(8,16)))]+[(i,i+8,(i+1)%8+8,(i+1)%8) for i in range(8)]
    return mesh(mat.name,vs,fs,(x,y,z),mat,bevel=bevel)

XUP=(pi/2,0,0)
def drum(x,y,z,r,d,mat,bevel=.008,rot=XUP,n=96):
    vs=[(r*cos(i*2*pi/n),r*sin(i*2*pi/n),j*d/2) for j in (-1,1) for i in range(n)]
    fs=[tuple(reversed(range(n))),tuple(range(n,2*n))]+[(i,(i+1)%n,(i+1)%n+n,i+n) for i in range(n)]
    ob=mesh(mat.name,vs,fs,(x,y,z),mat,rot,bevel)
    for f in ob.data.polygons[2:]:f.use_smooth=True
    return ob

def wire(points,mat,r=.01,loop=False):
    curve=b.data.curves.new("Trace",type="CURVE")
    curve.dimensions='3D'
    curve.bevel_depth=r
    curve.bevel_resolution=2
    crv=curve.splines.new("POLY")
    crv.points.add(len(points)-1)
    for point,coords in zip(crv.points,points):
        point.co=(*coords,1)
    crv.use_cyclic_u=loop
    return stock(mat.name,curve,(0,0,0),mat=mat)

def ring(y,r,t,mat,x=0,z=0,a=0,c=2*pi):
    wire([(x+r*cos(a+(c-a)*i/160),y,z+r*sin(a+(c-a)*i/160)) for i in range(161)],mat,t)

def print_label(s,x,y,z,size,mat,rot=XUP,align="CENTER"):
    font=b.data.curves.new('Lettering',type='FONT')
    font.body=s
    font.size=size
    font.align_x=align
    font.align_y='CENTER'
    return stock(s,font,(x,y,z),rot,mat)

def point_at(ob,target):
    ob.rotation_euler=(Vector(target)-ob.location).to_track_quat('-Z','Y').to_euler()

def softbox(pos,power,size,color=(1,1,1),width=None):
    data=b.data.lights.new("Softbox","AREA")
    data.energy=power
    data.size=size
    data.color=color
    if width:
        data.shape='RECTANGLE'
        data.size_y=width
    point_at(stock("Softbox",data,pos),(0,0,0))

def studio(eye,scale,target,floor='BBC0C0',level=-1.7):
    data=b.data.cameras.new("Axonometric")
    cam=stock("Axonometric",data,eye)
    scene.camera=cam
    point_at(cam,target)
    data.type="ORTHO"
    data.ortho_scale=scale
    backdrop=box(0,0,level-.05,300,300,.1,surface('Paper',floor,0,.83),0)
    backdrop.visible_camera=not args.cutout
    softbox((-4,-4.5,6),740,4.5,(1,.97,.93))
    softbox((2.3,4.5,4),495,4,(.87,.93,1),1.3)
    softbox((5,-3,1.2),195,1,(1,.97,.95),4)

ivory=surface("Ceramic","EBE9DE",.25,.315,grain=.15)
ink=surface("Graphite","212327",.48,.31,grain=.22)
pitch=surface("Rubber","111417",.03,.53,grain=.27)
gray=surface("Anodized","515458",.79,.32,grain=.18)
alloy=surface("Titanium","B2B7B9",.93,.29,grain=.22)
signal=surface("Enamel",{"helmet":"F33817","tb2":"F33817","geo":"C2FF30" if args.cutout else "D2221C","fomo":"06C0A9"}[args.plate],.11,.35,emit=.21)
fire=surface("Indicator","FE2E0C",.09,.24,emit=2)
lens=surface("Optics","171B20",.48,.103)

def tb2():
    # Exploded optical head. Six groups, with a bright slice separating the two stacks.
    studio((7.7,-6.9,5.4),6.9,(0,0,-.15),'A7ADAF',-1.62)
    plate(0,-1.19,0,2.38,.57,2.38,.235,ink,.035)
    plate(0,-1.485,0,2.31,.025,2.31,.2,gray)
    plate(0,-1.508,0,2.29,.04,2.29,.2,ink)
    for i in range(4):
        x=1 if i%2 else -1
        z=1 if i>1 else -1
        drum(.914*x,-1.53,.914*z,.078,.026,pitch,.004)
        drum(.914*x,-1.55,.914*z,.052,.02,alloy,.004)
        drum(.914*x,-1.561,.914*z,.022,.003,pitch,0,n=6)
        drum(.91*x,-.35,.91*z,.032,1.27,alloy,.004)
        drum(.91*x,.3,.91*z,.062,.115,gray,.004)
        drum(.91*x,1.28,.91*z,.03,.6,alloy,.004)
    for y,r,d,m in [(-1.55,1,.05,pitch),(-1.588,.962,.035,alloy),(-1.635,.94,.09,ink),
                      (-1.69,.83,.038,pitch),(-1.715,.79,.035,gray),(-1.743,.714,.035,pitch),
                      (-1.765,.625,.015,lens),(-1.786,.413,.046,ink),(-1.818,.372,.027,pitch),
                      (-1.844,.315,.035,signal),(-1.87,.279,.02,lens),(-1.889,.135,.02,pitch)]:
        drum(0,y,0,r,d,m)
    for i in range(72):
        a=i*pi/36
        box(sin(a)*.89,-1.685,cos(a)*.89,.012,.006,.064 if i%6==0 else .031,
            signal if 6<=i<=16 else ivory,.001,(0,a,0))
    for i in range(5):ring(-1.766,.45+.04*i,.004,gray)
    for i in range(10):ring(-1.711,.799,.011,signal if i<3 else gray,a=i*pi/5,c=(i+.89)*pi/5)
    ring(-1.895,.116,.008,fire)
    ring(-1.77,.64,.013,fire,a=.3,c=2.25)
    for i in range(5):
        box(-.49+.031*i,-1.53,1.06,.015,.01,.085,signal,.002,(0,.39,0))
    print_label("TB / 02",.28,-1.53,-1.064,.105,ivory)
    for j in range(13):
        box(.16+j*.055,-1.22,1.194,.021,.37,.012,pitch)
    print_label("DIAGNOSTICS",-.61,-1.15,1.195,.125,ivory,(0,0,0))
    box(-.612,-1.298,1.196,.77,.036,.008,signal)
    print_label("TB2",1.194,-1.223,.661,.222,ivory,(pi/2,0,pi/2))
    for j in range(12):box(1.193,-1.2,.2-.089*j,.012,.36,.038,gray)
    for k in range(3):
        y=-.855+.085*k
        plate(0,y,0,2.06,.043,2.06,.16,alloy if k==1 else gray)
    drum(0,-.41,0,.731,.59,ink)
    for i in range(11): drum(0,-.665+i*.048,0,.775,.024,gray)
    for i in range(3):
        y=-.11+.123*i
        plate(0,y,0,2.24,.055,2.24,.18,signal if i!=1 else fire)
        box(1.132,y,.07,.013,.047,.6,ink)
        box(-.6,y,1.129,.35,.054,.012,pitch)
    drum(0,.44,0,.8,.29,ink)
    plate(0,.608,0,2.21,.105,2.21,.17,alloy,.024)
    plate(0,.864,0,2.38,.338,2.38,.19,ink,.027)
    box(.33,.857,1.198,1.04,.215,.013,ivory)
    for j in range(22):box(.04+j*.036,.86,1.209,random.uniform(.007,.032),.17,.012,ink,.001)
    for i in range(9):plate(0,1.12+i*.075,0,2.22,.037,2.22,.18,gray if i%5 else ink)
    plate(0,1.83,0,2.285,.081,2.285,.19,ink,.018)
    box(1.2,.852,-.55,.043,.187,.52,pitch,.015)
    for i in range(4):drum(1.227,.849,-.37-.11*i,.032,.02,fire if i==0 else gray,.003,(0,pi/2,0))

def fomo():
    # One inbound series split into three channels, visualized as stacked filters.
    studio((-8.,-6.,5.1),7.2,(0,0,-.04),'D3DBD1',-1.69)
    smoke=surface("Smoked acrylic","656972",.09,.16,.79)
    orange=surface("Jade resin","00BB9E",.07,.2,.34,.19)
    clear=surface("Frosted","ECF3F6",.04,.28,.85)
    for i,(y,m) in enumerate([(-1.38,clear),(-.89,smoke),(-.38,clear),(.16,orange),(.31,signal),(.48,orange),(1.09,clear),(1.49,ivory)]):
        depth=.13 if i in (4,7,1) else .077
        plate(0,y,0,2.35,depth,2.81,.15,m,.018)
        for x in (-1.03,1.03):
            for z in (-1.24,1.24):
                drum(x,y,z,.039,depth+.009,gray if i!=4 else ivory,bevel=.004)
        # A barcode along the exterior edge.
        if i in (1,4,7):
            for j in range(8):
                box(-1.178,y,.86-j*.05,.008,depth*.76,.031 if j%3==0 else .011,ivory if i==1 else ink,.001)
    for i in range(9):
        box(-.873+.217*i,-1.425,0,.004,.004,2.01,alloy,.001)
        box(0,-1.425,-.864+i*.217,1.85,.004,.005,alloy,.001)
    for j in (-1,0,1):
        z=j*.65
        box(.1,-1.448,z,1.04,.031,.315,pitch,.019)
        box(-.664,-1.452,z,.32,.046,.32,signal if j==1 else ivory,.02)
        # Channel icons
        if j==1:
            wire([(-.756,-1.478,z-.065),(-.571,-1.478,z+.061),(-.756,-1.478,z+.082)],ink,.018,True)
        if j==0:
            for a in (-1,1):box(-.664+.055*a,-1.485,z,.054,.012,.154,ink,.004)
        if j==-1:
            for a in (-1,1):box(-.664,-1.485,z,.024,.012,.184,ink,.004,(0,a*pi/4,0))
        print_label(['IGNORE','LATER','LEARN'][j+1],-.33,-1.47,z,.166,ivory,XUP,'LEFT')
        for m in range(3):
            box(.743+m*.053,-1.45,z,.022,.012,.285,ink,.003,(0,-.26,0))
        box(-1.182,.31,z,.014,.145,.27,ink,.002)
        for i in range(4):
            box(-1.181,1.49,z+.058*i,.013,.13,.018,ink,.002)
    print_label("FOMO   /   FIREWALL",-.85,-1.462,1.197,.115,ink,align="LEFT")
    for x in [-.99,.99]:
        for z in [-1.09,1.09]:
            drum(x,-.93,z,.019,.97,gray,.002)
    # Short signal bars on the receiving and output side.
    for i in range(4):
        box(-.83+.15*i,-1.457,-1.185,.114,.012,.052,signal if i==0 else ink)
    for j in (-1,0,1):
        for i in range(3):
            box(-.82+.16*i,-.5,j*.65,.095,1.6,.078,signal if j==1 else alloy)
    for j in (-1,0,1):
        box(-.98,.855,j*.65,.17,.77,.17,ink)
        box(-.98,.85,j*.65,.184,.202,.19,signal)


def geo():
    # The contour lines follow elevation in the actual mesh.
    studio((5.6,-8.2,8.9),7.36,(0,0,-.29),'AEB8B5',-1.51)
    top=surface("Contours","EAEAE1",.03,.68,grain=.14)
    nt=top.node_tree
    g=nt.nodes.new("ShaderNodeNewGeometry")
    splitter=nt.nodes.new("ShaderNodeSeparateXYZ")
    nt.links.new(g.outputs['Position'],splitter.inputs[0])
    mul=nt.nodes.new("ShaderNodeMath");mul.operation="MULTIPLY";mul.inputs[1].default_value=13
    nt.links.new(splitter.outputs['Z'],mul.inputs[0])
    fr=nt.nodes.new("ShaderNodeMath");fr.operation="FRACT";nt.links.new(mul.outputs[0],fr.inputs[0])
    ramp=nt.nodes.new("ShaderNodeValToRGB")
    ramp.color_ramp.elements[0].position=.062
    ramp.color_ramp.elements[0].color=rgb("92FAE2" if args.cutout else "4A5051")
    ramp.color_ramp.elements[1].position=.163
    ramp.color_ramp.elements[1].color=rgb("153E46" if args.cutout else "F3F0E7")
    nt.links.new(fr.outputs[0],ramp.inputs[0])
    nt.links.new(ramp.outputs['Color'],nt.nodes["Principled BSDF"].inputs["Base Color"])

    noise.seed_set(358)
    def elevation(x,y):
        u,v=x-.28,y-.12
        f=noise.ridged_multi_fractal(Vector((x*.87,y*.87,.82)),1.14,2.2,6,.92,1.68)
        alt=.4+.66*math.exp(-((u-.33*v)**2*1.1+(v+.34*u)**2*.46))+.24*cos(3*u-v*2.3)
        return -.45 + max(0.,f-.12)*alt+.054*sin(4*x+y)+.14*alt
    n=220
    side=3.52
    coords=[i*side/n-side/2 for i in range(n+1)]
    vs=[(x,y,elevation(x,y)) for y in coords for x in coords]
    fs=[(p,p+1,p+n+2,p+n+1) for i in range(n) for j in range(n) for p in [i+j*(n+1)]]
    border=list(range(n))+[n+i*(n+1) for i in range(n)]+[len(vs)-i-1 for i in range(n)]+[(n-i)*(n+1) for i in range(n)]
    base=len(vs)
    vs.extend([(vs[i][0],vs[i][1],-.62) for i in border])
    for k,idx in enumerate(border):
        m=(k+1)%len(border)
        fs.append((idx,base+k,base+m,border[m]))
    fs.append(tuple(reversed(range(base,base+len(border)))))
    ob=mesh("Elevation tile",vs,fs,(0,0,0),top)
    for f in ob.data.polygons[:n*n]:f.use_smooth=True
    for z,h,mat in [(-.662,.088,ivory),(-.777,.075,signal),(-.917,.115,gray),(-1.044,.083,ink),(-1.126,.043,pitch)]:
        box(0,0,z,side,side,h,mat,.01)
    for i in range(4):
        box(1.488*(-1 if i%2 else 1),1.488*(-1 if i>1 else 1),-.95,.17,.17,.34,alloy)
    for i in range(48):
        box(1.766,-1.6+i*.068,-.925,.014,.011,.078 if i%4==0 else .032,ivory,.001)
    print_label("GEOAGENT    /    ELEVATION",-.69,-1.77,-.915,.102,ivory)
    def path(t):
        x=-1.48+3.0*t+.27*sin(14*t)
        y=-1.53+2.93*t+.21*sin(11*t)-.44*sin(2.6*t+.37)
        return x,y,elevation(x,y)+.066
    wire([path(i/219) for i in range(220)],signal,.031)
    for i,t in enumerate((0.,.31,.73,1.)):
        x,y,z=path(t)
        h=[.45,.94,.75,.55][i]
        drum(x,y,z+h/2,.019,h+.04,pitch,.003,(0,0,0))
        drum(x,y,z+.015,.06,.07,ink,.002,(0,0,0))
        box(x,y,z+h,.167,.167,.167,signal,.012)
        box(x,y,z+h+.091,.057,.057,.01,ivory,.002)

def helmet():
    sys.path.insert(0,str(Path(__file__).resolve().parent))
    from helmet import build
    build(scene,stock,surface,mesh,wire,softbox,point_at,drum,box,rgb)

globals()[args.plate]()
if args.save:
    scene.render.filepath='//renders/'+args.plate+'.png'
    b.ops.wm.save_as_mainfile(filepath=str(out/(args.plate+".blend")),compress=True)
scene.render.filepath=str(out/(args.plate+".png"))
b.ops.render.render(write_still=True)
