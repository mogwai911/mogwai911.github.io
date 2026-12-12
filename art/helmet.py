"""Original Kylian racing helmet for the F1 notebook.
Designed as editorial illustration only. Run with plates.py -- helmet.
"""
from math import cos, sin, radians, copysign
from mathutils import Vector
import bpy

def build(scene,stock,surface,mesh,wire,softbox,point_at,drum,box,rgb):
    # Cross sections run from the chin guard to the crown.
    # (height, lateral radius, front depth, rear depth, rear lift)
    profile=[
        (-1.37,1.095,1.57,.912,.405),(-1.352,1.134,1.702,.96,.408),
        (-1.27,1.197,1.854,1.04,.42),(-1.024,1.264,1.826,1.242,.39),
        (-.804,1.297,1.755,1.348,.338),(-.652,1.331,1.69,1.413,.247),
        (-.512,1.35,1.64,1.488,.19),(-.349,1.356,1.525,1.59,.11),
        (-.118,1.364,1.43,1.65,.04),(.162,1.368,1.396,1.672,.017),
        (.422,1.344,1.322,1.641,.0),(.731,1.255,1.196,1.541,.0),
        (.958,1.118,1.022,1.389,.0),(1.173,.913,.795,1.163,.0),
        (1.33,.643,.516,.852,.0),(1.43,.33,.181,.541,.0),
        (1.462,0,-.173,.173,.0)]
    def interp(v):
        i=max(0,min(len(profile)-2,int(v)))
        t=v-i
        qs=[profile[max(0,min(len(profile)-1,i+j))] for j in (-1,0,1,2)]
        return [b+.5*t*((c-a)+t*((2*a-5*b+4*c-d)+t*(3*b-3*c+d-a))) for a,b,c,d in zip(*qs)]
    def project(deg,v,offset=0):
        z,xr,f,b,l=interp(v)
        u=radians(deg)
        c=cos(u)
        a=sin(u)
        shape=.965-.08*max(0,(10-v)/10)
        cv=copysign(abs(c)**shape,c)
        sx=copysign(abs(a)**shape,a)
        z+=l*(1-cv)*.5
        fwd=max(0,c)
        x=xr*sx*(1-.23*fwd**3*min(1,max(0,(8-v)/5)))
        y=.5*(b-f)-.5*(b+f)*cv
        # Slight concavity at the pivot holds the lacquer against the visor.
        y+=.056*max(0,(8-v)/7)*a*a
        blend=max(0,(v-10)/6)**1.23
        roll=min(1,max(0,(2-v)*.4))
        return Vector((x+offset*a*(1-blend),y-offset*c*(1-blend),z+offset*(blend-roll)))
    def sheet(name,fn,material,n=120,m=12,thick=0,rounding=.0):
        vertices=[fn(i/n,j/m) for j in range(m+1) for i in range(n+1)]
        faces=[(p,p+1,p+2+n,p+1+n) for j in range(m) for i in range(n) for p in [j*(n+1)+i]]
        ob=mesh(name,vertices,faces,(0,0,0),material)
        for face in ob.data.polygons:face.use_smooth=True
        if thick:
            mod=ob.modifiers.new('Thickness','SOLIDIFY')
            mod.thickness=thick
        if rounding:
            mod=ob.modifiers.new('Edge radius','BEVEL')
            mod.width=rounding
            mod.segments=3
            mod.limit_method='ANGLE'
            mod.angle_limit=.61
        return ob
    def strip(name,ma,start,end,lower,upper,d=.005,n=130,m=6,thick=0,rounding=0):
        def fn(u,v):
            a=start+(end-start)*u
            low=lower(a) if callable(lower) else lower
            high=upper(a) if callable(upper) else upper
            return project(a,low+v*(high-low),d)
        return sheet(name,fn,ma,n,m,thick,rounding)
    def enamel(ma,coat=.42,sheen=.155):
        bs=ma.node_tree.nodes.get('Principled BSDF')
        bs.inputs['Coat Weight'].default_value=coat
        bs.inputs['Coat Roughness'].default_value=sheen
        return ma
    black=enamel(surface('Obsidian lacquer','131D24',.27,.234,grain=.026))
    white=enamel(surface('White shell','F7F7F1',.15,.273,grain=.023))
    red=enamel(surface('Vermilion paint','F1321B',.18,.229,emit=.087,grain=.025))
    teal=enamel(surface('Telemetry green','14EEC3',.27,.22,emit=.1))
    yellow=enamel(surface('Inspection tab','CBFF36',.27,.235,emit=.2))
    rubber=surface('Seals','090D11',.02,.512,grain=.28)
    fabric=surface('Interior','08090D',.025,.692,grain=.54)
    anodized=surface('Machined pivot','616465',.85,.252,grain=.134)
    flat=surface('Chin ports','040605',.01,.49)
    silver=surface('Bright aluminium','CCD0D1',.887,.222,grain=.135)
    visor=enamel(surface('Coated shield','061E21',.852,.115),.55,.078)
    # A multilayer, angle-dependent reflected colour across the lens.
    nt=visor.node_tree
    layer=nt.nodes.new('ShaderNodeLayerWeight')
    layer.inputs[0].default_value=.47
    ramp=nt.nodes.new('ShaderNodeValToRGB')
    ramp.color_ramp.interpolation='B_SPLINE'
    colors=[(.0,'030815'),(.102,'0A2849'),(.232,'135472'),(.395,'04CFA1'),(.565,'F2D755'),(.69,'FF5232'),(.82,'342F62'),(1,'090B14')]
    ramp.color_ramp.elements.remove(ramp.color_ramp.elements[1])
    for i,(k,c) in enumerate(colors):
        e=ramp.color_ramp.elements[0] if not i else ramp.color_ramp.elements.new(k)
        e.color=rgb(c)
    nt.links.new(layer.outputs[1],ramp.inputs[0])
    nt.links.new(ramp.outputs[0],nt.nodes['Principled BSDF'].inputs['Base Color'])
    strip('Outer shell',white,-180,180,0,15.999,0,240,160,.06,.012)
    strip('Inner lining',fabric,-180,180,0,13,-.12,160,40,.193)
    strip('Lower lip',rubber,-180,180,.08,1.804,.025,180,13,.062,.021)
    strip('Seal edge',anodized,-180,180,1.568,1.68,.032,220,1)
    strip('Chin stripe',black,-180,180,1.835,lambda a:2.32+.59*abs(sin(radians(a))),.008,240,8)
    def sweep(a):
        return 3.24+3.9*(.5-.5*cos(radians(a*1.05)))+1.82*(abs(a)/180)**3
    strip('Sweep',red,-180,180,lambda a:sweep(a)-.49,lambda a:sweep(a)+1.83,.01,240,20)
    strip('Edge',black,-180,180,lambda a:sweep(a)+1.915,lambda a:sweep(a)+2.215,.01,260,3)
    strip('Pin stripe',red,-180,180,lambda a:sweep(a)+2.31,lambda a:sweep(a)+2.40,.01,260,2)
    strip('Crown',red,-180,180,lambda a:11.642-.68*cos(radians(2*a)),15.999,.011,220,58)
    strip('Crown inlay',black,-180,180,lambda a:11.624-.68*cos(radians(2*a)),lambda a:12.452-.68*cos(radians(2*a)),.016,220,9)
    strip('Crown trim',teal,-180,180,lambda a:11.636-.68*cos(radians(2*a)),lambda a:11.734-.68*cos(radians(2*a)),.017,220,2)
    # The dark brow acts as the top of the eye opening.
    def below(a):return 7.14+1.10*(abs(a)/85)**2.465+.045*cos(radians(a*3.2))
    def above(a):return 10.416-.43*(abs(a)/85)**1.88
    def pane(u,v,padding,d):
        bevel=(abs(v-.5)*2)**4
        a=(2*u-1)*(88+padding*3.3-6.58*bevel-3.57*(1-v))
        return project(a,below(a)-padding+v*(above(a)-below(a)+2*padding),d)
    sheet('Rubber gasket',lambda u,v:pane(u,v,.256,.064),rubber,160,35,.07,.021)
    sheet('Mirror lens',lambda u,v:pane(u,v,0,.109),visor,160,40,.054,.016)
    strip('Sun strip',black,-78.7,78.7,lambda a:above(a)-.604,above,.114,170,10,.011)
    strip('Shield lip',anodized,-73,73,lambda a:below(a)+.018,lambda a:below(a)+.084,.116,144,2)
    strip('Brow line',white,-76.8,76.8,lambda a:above(a)-.596,lambda a:above(a)-.542,.122,170,1)

    def radial(a,h,offset,ma,r,depth,chamfer,steps=72):
        normal=(project(a+.05,h)-project(a-.05,h)).cross(project(a,h+.01)-project(a,h-.01)).normalized()
        rot=normal.to_track_quat('Z','Y').to_euler()
        loc=project(a,h)+normal*offset
        return drum(*loc,r,depth,ma,chamfer,rot,steps)
    # Removable pivots, lens fasteners, a stepped collar and a hex centre.
    for side in (-1,1):
        a=side*79.9
        for d,r,thick,ma,bev,n in [
            (.104,.21,.066,rubber,.018,72),(.135,.191,.044,anodized,.011,80),
            (.161,.171,.015,black,.005,72),(.168,.137,.012,red,.004,72),
            (.177,.112,.023,anodized,.008,64),(.191,.09,.016,silver,.004,64),
            (.202,.059,.012,flat,.003,6),(.211,.04,.009,anodized,.003,6)]:
            radial(a,8.98,d,ma,r,thick,bev,n)
        for aa,hh,rr in [(57.2,8.34,.043),(49,8.15,.022),(55.1,9.15,.021),(94,4.576,.056),(114,7.61,.048),(105,3.42,.112)]:
            radial(aa*side,hh,.121 if aa<68 else .013,black,rr*1.25,.038,.007)
            radial(aa*side,hh,.139 if aa<68 else .036,silver,rr,.021,.009)
            radial(aa*side,hh,.146 if aa<68 else .05,rubber,rr*.45,.009,.002,6)
        for i in range(4):
            a=(21.9+i*3.75)*side
            strip('Shield service mark',white,a-1.16,a+1.16,9.918-i*.032,10.042-i*.032,.123,6,2)
    # Slotted front intakes and their seals.
    def vent(a,h,w,height,tilt,delta=.038,ma=rubber):
        def wall(u,v):
            bevel=1-.16*abs(2*v-1)**4
            uu=(2*u-1)*bevel*w
            return project(a+uu+tilt*(v-.5),h+(v-.5)*height+.029*abs(uu),delta)
        sheet('Inlet',wall,ma,24,12,.024,.005)
    for side in (-1,1):
        for i in range(3):
            x=(13.3+i*8.02)*side
            v=5.211+.108*i
            vent(x,v,3.455,.886,3.88*side,.019,anodized)
            vent(x,v+.02,2.99,.68,3.65*side,.026,flat)
            vent(x,v-.24,2.79,.08,3.65*side,.03,rubber)
        for i in range(2):
            vent((13+10*i)*side,11.282+i*.082,4.27,.233,-.46*side,.013,black)
            vent((13+10*i)*side,11.231+i*.082,3.72,.12,-.46*side,.02,flat)
        for i in range(3):
            vent((33.35+9.6*i)*side,12.95+.219*i,3.212,.27,1.87*side,.015,black)
        for i in range(3):
            vent((118+3.4*i)*side,9.2+.16*i,1.04,.95,-4.41*side,.027,flat)

    # K monogram, supplied as curved decals on the original parametric surface.
    # Each quad subdivides into a grid to avoid cutting through the shell.
    def quad(name,ma,mapper,corners,n=10,m=9):
        def face(u,v):
            p,q,r,s=corners
            return mapper(*[p[i]*(1-u)*(1-v)+q[i]*u*(1-v)+r[i]*u*v+s[i]*(1-u)*v for i in (0,1)])
        sheet(name,face,ma,n,m)
    def kmark(fn,ink,highlight):
        quad('K / left',ink,fn,[(0,38),(11,38),(21,2),(10,2)])
        quad('K / inset',highlight,fn,[(18,21.3),(34.5,2),(24,2),(22,7.2)])
        quad('K / upper',ink,fn,[(14.4,33.5),(22,25.6),(50,2),(37.6,2)])
        quad('K / lower',ink,fn,[(21.7,25.6),(28.8,38),(41.7,38),(31.8,19.5)])
    for sign in (1,-1):
        def jaw(x,y):
            a=sign*(51.61+x*.297)
            return project(a,sweep(a)+1.749-(y/40)*2.124,.031)
        kmark(jaw,white,black)
        def temple(x,y):
            a=sign*(89.25+x*.494)
            return project(a,10.949-y/20.1+.006*x,.013)
        kmark(temple,black,red)
        # Split lacquer strip and a chequered transfer.
        strip('Inspection stripe',teal,sign*45,sign*111,lambda a:2.233+.52*abs(sin(radians(a))),lambda a:2.298+.53*abs(sin(radians(a))),.019,96,2)
        for i in range(9):
            for j in range(3):
                if (i+j)%2:continue
                def check(x,y):
                    a=sign*(119+(i+x)*2.83)
                    return project(a,sweep(a)+.81-.336*(y+j),.018)
                quad('Chequer',white,check,[(0,0),(1,0),(1,1),(0,1)],4,4)
        for i in range(5):
            a=sign*(42+i*3.1)
            strip('Readout',black,a-.98,a+.98,lambda u:6.316+.009*abs(u),lambda u:6.43+.009*abs(u),.013,6,2)
        # Glossy overhang at rear edge.
        def canopy(u,v):
            a=sign*(117+u*63)
            return project(a,9.675+v*.968+.522*sin(u*1.7),.033+.246*min(1,2*u)*v**3)
        sheet('Rear fin',canopy,black,68,13,.03,.01)
    # Narrow white crown strips.
    for i in (-1,1):
        def stripe(u,v):
            a=i*(8.45 + 1.2*v**2 + 3.88*u)
            return project(a,11.785+v*4.202,.021)
        sheet('Crown highlight',stripe,white,18,58)
    # Small sponsor-free lettering on the brow, drawn as polylines.
    alphabet={
        'K':[[[0,0],[0,1]],[[.66,1],[0,.43]],[[.24,.64],[.755,0]]],
        'Y':[[[0,1],[.366,.535],[.766,1]],[[.366,.535],[.366,0]]],
        'L':[[[0,1],[0,0],[.67,0]]],
        'I':[[[.35,1],[.35,0]]],
        'A':[[[-.03,0],[.35,1],[.755,0]],[[.109,.331],[.61,.331]]],
        'N':[[[0,0],[0,1],[.733,0],[.733,1]]],
    }
    for i,k in enumerate('KYLIAN'):
        for path in alphabet[k]:
            samples=[]
            for x,y in path:
                a=(-13.86,-8.03,-2.39,1.86,5.99,11.97)[i]+(x-.35)*4.37+.73*y
                samples.append(project(a,above(a)-.431+.296*y,.124))
            wire(samples,white,.0085)
    cam=stock('Racing portrait',bpy.data.cameras.new('Telephoto'),(7.13,-6.797,1.733))
    scene.camera=cam
    point_at(cam,(.0,-.145,-.012))
    cam.data.type='ORTHO'
    cam.data.ortho_scale=4.935
    scene.world.node_tree.nodes['Background'].inputs[1].default_value=.318
    floor=box(0,0,-1.692,160,160,.12,surface('Bounce','CBD5DA',.02,.84),0)
    floor.visible_camera=False
    softbox((-3.95,-4.46,5.78),735,4.5,(1,.975,.91),3.35)
    softbox((.21,4.53,3.1),563,3.62,(.6,.89,1),1.34)
    softbox((4.5,-3,.54),245,.765,(1,.973,.931),4.31)
    softbox((-4,2.69,-.33),433,3,(.75,.951,1),1.89)

    # Reflected studio cards break up the mirrored shield.
    def card(x,y,z,w,h,roll,ink):
        ob=box(x,y,z,w,.021,h,ink,0)
        ob.rotation_euler=(-Vector(ob.location)).to_track_quat('Y','Z').to_euler()
        ob.rotation_euler.rotate_axis('Y',roll)
        ob.visible_camera=False
        ob.visible_shadow=False
        ob.visible_diffuse=False
    glow=surface('White card','C7E6FC',.0,.1,emit=4.75)
    for i in range(3):
        card(-2.04+i*.28,-5.13,-.83,.127 if i else .279,3.34,-.11,glow)
    card(-5.01,-2.266,-.41,3.95,.474,.088,glow)
    card(2.7,-4.68,-1.95,2.78,.185,.1,glow)
    card(4.3,-2.85,.399,1.02,3.281,.01,flat)
