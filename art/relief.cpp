// Offline elevation renderer. The output is a screen print, not a navigational map.
// Build: c++ -std=c++17 -O3 art/relief.cpp -o output/relief
// Run:   output/relief output/elevation/huangshan.bin 1200 0 > output/print.ppm
#include <algorithm>
#include <cmath>
#include <cstdio>
#include <cstdint>
#include <cstdlib>
#include <cstring>
#include <vector>
using namespace std;
using U32 = uint32_t;
struct V { float r,g,b; };
V operator+(V a,V b){return {a.r+b.r,a.g+b.g,a.b+b.b};}
V operator*(V a,float t){return {a.r*t,a.g*t,a.b*t};}
template <class T> T blend(T a,T b,float t){return a*(1-t)+b*t;}
float saturate(float x){return clamp(x,0.f,1.f);}
float ramp(float a,float b,float x){float t=saturate((x-a)/(b-a));return t*t*(3-2*t);}
float rand2(int a,int b){
    U32 r=(a*0x671fc91bu)^(b*0xa86945cbu);
    r=0x7feb352du*(r^(r>>16));r=0x846ca68bu*(r^(r>>15));
    return (r^(r>>16))*(2.f/4294967296.f)-1.f;
}
float jitter(float x,float y){
    int a=floorf(x),b=floorf(y);
    float u=x-a,v=y-b;
    u=u*u*(3-2*u);v=v*v*(3-2*v);
    return blend(blend(rand2(a,b),rand2(a+1,b),u),blend(rand2(a,b+1),rand2(a+1,b+1),u),v);
}
float cloud(float x,float y,int octaves=5){
    float f=0,v=.54;
    for(int k=0;k<octaves;k++){
        f+=jitter(x,y)*v;
        float q=x;
        x=1.86*x-.856*y+13;y=.856*q+1.86*y;
        v*=.56;
    }
    return f;
}
struct Terrain {
    int n;
    float cx,cy,res;
    vector<float> h;
    Terrain(const char *path){
        FILE *handle=fopen(path,"rb");
        if(!handle){perror("Cannot open DEM");exit(1);}
        float info[4];
        if(fread(info,sizeof(float),4,handle)!=4)exit(1);
        n=(int)info[0];cx=info[1];cy=info[2];res=info[3];
        h.resize(n*n);
        if(fread(h.data(),sizeof(float),h.size(),handle)!=h.size())exit(1);
        fclose(handle);
    }
    float operator()(float x,float y)const{
        x=clamp(cx+x,0.f,n-1.001f);
        y=clamp(cy+y,0.f,n-1.001f);
        int i=(int)x+(int)y*n;
        float u=x-(int)x,v=y-(int)y;
        return blend(blend(h[i],h[i+1],u),blend(h[i+n],h[i+n+1],u),v);
    }
};
struct Hit { float d=-10,z=0,l=0; };
#include "flight.h"
int main(int argc,char**argv){
    if(argc<4) return 1;
    Terrain m(argv[1]);
    const bool flight=argc>14 && strcmp(argv[14],"--flight")==0;
    const bool orbit = argc>15 && strcmp(argv[14],"--orbit")==0;
    const bool topo = orbit || (argc>14 && strcmp(argv[14],"--relief")==0);
    const float turn = orbit ? saturate(atof(argv[15])) : 1;
    int W=atoi(argv[2]),H=int(roundf(W*.576f));
    bool w=strstr(argv[1],"wuling"),hs=strstr(argv[1],"huashan");
    auto arg=[&](int i,float def){return argc>i?float(atof(argv[i])):def;};
    float a=arg(3,0)*.017453293f;
    float extent=arg(4,170),ref=arg(5,w?600:hs?1420:930),scale=arg(6,w?1030:hs?1710:1600);
    float slope=arg(7,.38),dx=arg(8,0),dy=arg(9,0);
    float sa=sin(a),ca=cos(a);
    // Animate the orthographic camera from a plan to the final oblique
    // view. The grid remains fixed in world space through the move.
    const float endAngle=asinf(slope*.576f);
    const float camera=blend(1.570796327f,endAngle,turn);
    const float angularZ=orbit ? cosf(camera)/cosf(endAngle) : 1;
    const float angularDepth=orbit ? sinf(camera)/.576f : slope;
    vector<Hit> field(H*W);
    for(int x=0;x<W;x++){
        float u=(2*(x+.5f)/W-1)*extent;
        int border=H;
        float lastY=2;
        Hit last;
        // Extend the foreground before projection so that the lower frame
        // always intersects topography, including high ridges close to camera.
        for(float d=w||hs ? 2.2f : 1.45f;d>=-1.6f;d-=min(.007f,1.8f/W)){
            float X=u*ca-d*extent*sa+dx,Y=d*extent*ca+u*sa+dy;
            if(m.cx+X<2||m.cy+Y<2||m.cx+X>m.n-3||m.cy+Y>m.n-3)continue;
            float z=m(X,Y);
            float near=max(0.f,d-1.16f);
            float y=blend(.5f,.59f,turn)+(ref-z)/scale*angularZ+angularDepth*d+(w||hs ? .43f*near*near : 0.f);
            if(!topo) y+=ramp(-.9f,.9f,d)*(.003f*jitter(X*2.25f,Y*2.25f)+.0018f*jitter(X*7,Y*7));
            int sy=clamp(int(y*H),0,H);
            if(sy<border){
                float sx=(m(X+.72f,Y)-m(X-.72f,Y))/m.res,sz=(m(X,Y+.72f)-m(X,Y-.72f))/m.res;
                float l=(sx*(.8f*ca-.12f*sa)+sz*(.8f*sa+.12f*ca)+.27f)/sqrtf(.14f+sx*sx+sz*sz);
                Hit curr={d,z,l};
                if(last.d<-5)last=curr;
                for(int row=sy;row<border;row++){
                    float f=saturate((row/float(H)-y)/(max(.00001f,lastY-y)));
                    field[row*W+x]={blend(d,last.d,f),blend(z,last.z,f),blend(l,last.l,f)};
                }
                border=sy;
                if(!border)break;
                last=curr;lastY=y;
            }
        }
    }
    if(flight) return flight_view(W,H,field,(int)arg(10,0),ref,scale);
    const V paper={255,255,255},ink={15,26,25},jade={37,117,105},cyan={174,232,211};
    printf("P6\n%d %d\n255\n",W,H);
    int variant=(int)arg(10,0);
    for(int y=0;y<H;y++)for(int x=0;x<W;x++){
        float u=x/float(W),v=y/float(H);
        // A second, uninked proof renders the same projection for the comparison tool.
        if (topo) {
            auto [d,z,l]=field[y*W+x];
            int val=d<=-5?249:clamp(int(141+89*l-33*d),24,242);
            if (orbit) {
                const V fibre={248,248,244};
                const float light=ramp(.05,.92,turn);
                V tone=blend(fibre,V{float(val),float(val+2),float(val)},.09f+.85f*light);
                if(d>-5) {
                    // Use derivatives of elevation to make contour width stable in screen space.
                    float dzx=field[y*W+min(x+1,W-1)].z-z;
                    float dzy=field[min(y+1,H-1)*W+x].z-z;
                    float dz=clamp(hypotf(dzx,dzy),.5f,15.f);
                    float level=roundf(z/75.f);
                    float dist=abs(level*75.f-z)/dz;
                    bool heavy=int(level)%4==0;
                    float width=(heavy?1.28f:.68f)*(W/1920.f);
                    V lineColor=heavy ? V{23,86,77}: V{73,137,122};
                    float mark=1-ramp(width-.5,width+.5,dist);
                    tone=blend(tone,lineColor,mark*(1-ramp(.25,1,turn))*.96f);
                    tone=blend(fibre,tone,ramp(-1.53,-.65,d));
                } else tone=fibre;
                // Leave room for the running title at the left edge.
                float paperU=u+.035f*cloud(u*12,v*6,4);
                tone=blend(fibre,tone,ramp(.12,.42,paperU));
                for(float c:{tone.r,tone.g,tone.b})putchar(int(clamp(c,0.f,255.f)));
            } else for(int i=0;i<3;i++)putchar(val);
            continue;
        }
        float fibers=cloud(u*320,v*66,4);
        float paperNoise=rand2(x+36,y)*.62f+rand2(y,x+77)*.38f;
        float weather=cloud(u*8.3,v*4.1,6);
        float dust=jitter(u*770,v*426);
        float bleed=cloud(u*84,v*39,5);
        float brush=cloud(u*75,v*142,4);
        float stain=cloud(u*5.1+weather*.36,v*14+weather*.4+bleed*.2,6);
        // Uneven contact patterned like dry ink on fibrous paper.
        int fx=clamp(x+(int)(W*(fibers*.0018+brush*.0018+dust*.00075)),0,W-1);
        int fy=clamp(y+(int)(W*(bleed*.0014+brush*.0015+dust*.001)),0,H-1);
        auto [d,z,l]=field[fy*W+fx];
        float noise=.32f*paperNoise+.17f*dust+.09f*fibers+.14f*bleed;
        V color=paper;
        float centerX=arg(11,.51f), centerY=arg(12,.357f);
        float r=hypotf((u-centerX)/.576f,v-centerY);
        float radius=arg(13,.216);
        if(r<radius){
            color=blend(V{190,25,31},V{244,64,47},ramp(.13,.49,v));
            if(variant==2) color=blend(V{152,195,62},V{188,225,125},ramp(.12,.52,v));
            color=color+V{1,.94,.82}*(noise*99+weather*14);
        }
        if(d>-5){
            float si=cloud(u*9,v*1.1,5);
            float mist=cloud(u*5.8+weather*.43+6+variant*5,v*12-u*2.5+si*.58+weather*.44+brush*.065,7);
            float granulation=cloud(u*227+fibers*2,v*50+21+weather*2.5,5);
            float breakup=cloud(u*123+weather,v*148+bleed*.24,5);
            float pool=(ref-z)/scale+.34f*mist+.147*weather+.06*brush;
            float density=ramp(-.28,.65,pool);
            float fog=.54*density+.48*ramp(-.03,.67,mist+.23*si+.22*stain);
            float depth=ramp(-1.27,.9,d);
            // Vary grain with slope and depth. A second set of marks follows
            // the local fall line, in the original elevation grid.
            float worldU=(2*u-1)*extent;
            float X=worldU*ca-d*extent*sa+dx, Y=d*extent*ca+worldU*sa+dy;
            float gx=m(X+.9f,Y)-m(X-.9f,Y),gy=m(X,Y+.9f)-m(X,Y-.9f);
            float inv=.65f/sqrtf(.012f+gx*gx+gy*gy);
            float stroke=0;
            for(int k=-2;k<=2;k++) stroke+=jitter((X+k*gx*inv)*2,(Y+k*gy*inv)*2)*.2f;
            float tone=.33f+.65f*depth-.47f*l+.32f*weather+.085f*si+.11f*fibers+.12f*brush+.12f*breakup+.40f*stroke;
            float imprint=ramp(.10,.82,tone+.20*noise);
            float alpha=saturate(.2+depth*.925+.09*stain-.14*l);
            alpha*=1-.94*saturate(fog);
            alpha*=ramp(-1.52,-.86,d)*ramp(.058,.238,v);
            V base=blend(cyan,jade,ramp(-1.,.1,d));
            base=blend(base,ink,ramp(.02,.92,d+.32*stain+.24*imprint+.27*granulation));
            if(variant==1)base=blend(V{155,160,155},V{13,14,14},depth);
            if(variant==2)base=blend(V{126,216,187},V{11,66,63},ramp(.08,1.04,d-.43*l+.25*weather));
            if(variant==3)base=blend(V{110,147,152},V{18,21,31},ramp(-.85,.53,d));
            // The furthest ridge needs a faint wash even when it is backlit.
            // Otherwise the disc would appear cut off against blank paper.
            float air=.34f*ramp(-1.56f,-.93f,d)*ramp(.085,.29,v)*(1-ramp(-.73,-.04,d));
            float paint=saturate((.30+.73*imprint)*alpha*1.39f);
            V pigment=blend(paper,base,paint+air*(1-paint));
            float inkNoise=noise*(.32f+.49f*(1-abs(2*imprint-1)))+.06f*brush+.045*granulation+.12*breakup+.19*stroke;
            pigment=pigment+V{1,1,1}*(inkNoise*182.f*(.16f+alpha)*(.51f+.49f*depth));
            // The ridge fully occludes the disc; no transparent overlap.
            color=blend(color,pigment,ramp(-1.59,-1.42,d)*ramp(.048,.17,v));
        }
        float edge=ramp(.01,.33,u+.084*weather+.04*stain+.021*noise);
        edge*=ramp(.018,.124,v+.021*stain+.012*brush);
        if(variant==4)edge=1;
        color=blend(paper,color,edge);
        for(float c:{color.r,color.g,color.b})putchar(int(clamp(c,0.f,255.f)));
    }
}
