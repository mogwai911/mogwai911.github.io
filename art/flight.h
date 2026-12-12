// A lighter, cel-painted pass for the three playable landscape views.
// The small irregularities on ridge edges correspond to foliage cover.
// Distance, local lighting and weather determine the color of every sample.
struct Season {
    V sky, light, cloud, haze, shade, mid, grass, leaf, glint;
};
const Season seasons[]={
    { {142,221,230}, {239,253,219}, {246,255,249}, {170,226,219}, {18,80,91}, {40,139,138}, {73,180,143}, {160,217,103}, {228,249,121} },
    { {109,175,217}, {244,234,221}, {249,250,253}, {161,203,222}, {38,60,110}, {63,113,154}, {49,158,169}, {120,214,181}, {226,249,162} },
    { {161,191,229}, {255,215,167}, {255,248,235}, {227,184,156}, {62,59,95}, {124,97,111}, {166,124,98}, {246,165,80}, {255,226,144} }
};
int flight_view(int w,int h,const vector<Hit>& ground,int index,float ref,float vertical){
    const auto& tone=seasons[index];
    printf("P6\n%d %d\n255\n",w,h);
    for(int y=0;y<h;y++)for(int x=0;x<w;x++){
        float u=(x+.5f)/w,v=(y+.5f)/h;
        float grain=rand2(x,y);
        float weather=cloud(6*u+index*17,5*v,5);
        float wind=cloud(u*8.6f,12*v+1.45f*u+.35f*weather,5);
        float brush=cloud(290*u+.06f*weather,124*v,4);
        float leaves=cloud(530*u-4*wind,316*v+2*weather,3);
        float mist=cloud(10*u+weather*.5f,46*v+4.2f*u+1.3f*wind,5);
        int a=clamp(x+int((leaves*.001f+brush*.002f)*w),0,w-1);
        int b=clamp(y+int((leaves*.003f+brush*.004f)*h),0,h-1);
        auto [d,z,l]=ground[b*w+a];
        V color=blend(tone.sky,tone.light,ramp(.01,.65,v+.104f*weather));
        float cover=cloud(6.81f*u+.48f*wind+12.47f*index,7.5f*v+u*1.64f+.27f*weather-6.23f*index,6);
        float snow=ramp(.134,.261,cover+.025f*brush+.041f*mist);
        color=blend(color,tone.cloud,snow*.87f);
        color=blend(color,tone.cloud,.73f*ramp(.26,.64,v+.04f*mist+.213f*wind));
        if(d>-5){
            float depth=ramp(-1.12f,1.26f,d);
            float stain=cloud(u*66+v*3.4f,49*v+.42f*wind,4);
            float facets=l+stain*.465f+leaves*.255f+brush*.199f+weather*.225f;
            V mount=blend(tone.shade,tone.mid,ramp(-.073,.086,facets));
            mount=blend(mount,tone.grass,ramp(.355f,.57f,facets));
            mount=blend(mount,tone.leaf,ramp(.719f,.827f,facets)*.86f);
            mount=blend(mount,tone.glint,ramp(1.01,1.142,facets)*.72f);
            float valley=saturate((ref-z)/vertical*2.4f+.037f);
            float nearFog=.23f*ramp(.213,.413,mist+.31f*wind);
            float fog=clamp(.82f-.81f*depth+.41f*valley+.145f*weather+.099f*wind+nearFog,0.f,1.f);
            mount=blend(mount,tone.haze,fog*.86f);
            float high=ramp(.07,.84,1-depth);
            mount=blend(mount,tone.cloud,high*.47f);
            float bank=mist+.468f*wind+.21f*weather+.048f*brush;
            float veil=ramp(.196,.66,bank)*(.24f+.59f*valley);
            color=blend(mount,tone.cloud,veil);
            float cloudbase=.19f*weather+.25f*mist+.46f*wind;
            color=blend(color,tone.cloud,ramp(.33,.58,cloudbase)*.7f);
        }
        float beams=ramp(.17,.79,cloud((u+.359f*v)*31,v*1.17f,4));
        color=blend(color,tone.cloud,beams*beams*.17f);
        color=color+V{1,1,1}*(3.5f*grain+2.1f*leaves+1.1f*brush);
        for(float component:{color.r,color.g,color.b})putchar(int(clamp(component,0.f,255.f)));
    }
    return 0;
}
