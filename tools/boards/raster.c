// Indexed world-space meshes -> two depth passes -> transparent RGBA8.
// All units are metres. +Y is up, +Z is forward. Memory is fixed for JS views.
typedef unsigned U;
typedef struct {float x,y,z,nx,ny,nz,u,v; U rgb,mat;} Vertex;
typedef struct {float x,y,d,u,v,r,g,b;} Point;
#define PIXELS 2260000
#define NV 108000
#define NI 390000
#define SM 768
#define NT 22
#define LEVELS 9
#define NEAR .19f
#define NOCAST 32
#define UNLIT 64
#define METAL 128
#define GHOST 256
#define CONTACT 4096
#define GLASS 1024
#define CUT 2048
static Vertex vertices[NV];
static Point points[NV];
static U indices[NI],pixels[PIXELS],textures[NT][349525],*mips[NT][LEVELS];
static float depths[PIXELS],shade[SM*SM];
static float eyeX,eyeY,eyeZ,sn,cs,f,cx,cy,sourceX,sourceZ,slopeX,slopeZ,scale,shadowX,shadowZ;
static int W,H,Q;
static float hazeR,hazeG,hazeB,haze,heat,light;
U vertex_ptr(void){return (U)vertices;}
U index_ptr(void){return (U)indices;}
U pixel_ptr(void){return (U)pixels;}
U texture_ptr(U id){return id<NT?(U)textures[id]:0;}
U available(void){return NV;}
U capacity(void){return NI;}
void *memset(void *p,int val,U len){for(U i=0;i<len;i++)((unsigned char*)p)[i]=(unsigned char)val;return p;}
void *memcpy(void *to,const void *from,U len){for(U i=0;i<len;i++)((unsigned char*)to)[i]=((const unsigned char*)from)[i];return to;}
static inline float lo(float a,float b){return __builtin_fminf(a,b);}
static inline float hi(float a,float b){return __builtin_fmaxf(a,b);}
static inline float sat(float x){return lo(1,hi(0,x));}
static inline float mag(float x){return __builtin_fabsf(x);}
static inline float root(float x){return __builtin_sqrtf(x);}
static inline U ch(float x){return (U)lo(255,hi(x,0));}
static inline U rgb(float r,float g,float b){return 0xff000000|ch(r)|(ch(g)<<8)|(ch(b)<<16);}
static inline U average(U a,U b){return (a&b)+(((a^b)&0xfefefefe)>>1);}
void upload(U id,float sr,float sg,float sb,float bias){
 if(id>=NT)return;
 U *a=textures[id];mips[id][0]=a;
 for(int i=0;i<512*512;i++){
   U c=a[i];
   a[i]=(c&0xff000000)|(rgb((c&255)*sr+bias,((c>>8)&255)*sg+bias,((c>>16)&255)*sb+bias)&0xffffff);
 }
 for(int m=1,n=512;m<LEVELS;m++,n>>=1){
   U *b=mips[id][m]=a+n*n;
   for(int j=0;j<n;j+=2)for(int i=0;i<n;i+=2){
     U *p=a+j*n+i;
     *b++=average(average(p[0],p[1]),average(p[n],p[n+1]));
   }
   a=mips[id][m];
 }
}
// Attributes are linear in camera space until after clipping.
static Point interpolate(Point a,Point b,float t){
 #define L(k) a.k+(b.k-a.k)*t
 return (Point){L(x),L(y),L(d),L(u),L(v),L(r),L(g),L(b)};
 #undef L
}
static Point project(Point p){
 float w=1/p.d;
 p.x=cx+p.x*f*w;p.y=cy-p.y*f*w;p.d=w;
 p.u*=w;p.v*=w;p.r*=w;p.g*=w;p.b*=w;
 return p;
}
static inline U sample(U *tex,int n,float u,float v){
 return tex[(((int)v&(n-1))*n)+((int)u&(n-1))];
}
static inline float occlusion(float x,float z,float y){
 if(x<1||z<1||x>=SM-2||z>=SM-2)return 0;
 int a=(int)x,b=(int)z;
 float *ptr=shade+b*SM+a;
 float q=(ptr[0]>y);
 if(Q){
   float u=x-a,v=z-b;
   q=(q*(1-u)+(ptr[1]>y)*u)*(1-v)+v*((ptr[SM]>y)*(1-u)+(ptr[SM+1]>y)*u);
 }
 return q*lo(1,(SM*.5f-hi(mag(x-SM*.5f),mag(z-SM*.5f)))*.023f);
}
// Scan convert edge pairs, interpolate inverse depth and attributes divided by depth.
static inline void triangle(Point a,Point b,Point c,U mat,int shadow){
 int width=shadow?SM:W,height=shadow?SM:H;
 #define SWAP(a,b) {Point tmp=a;a=b;b=tmp;}
 if(a.y>b.y)SWAP(a,b)
 if(b.y>c.y)SWAP(b,c)
 if(a.y>b.y)SWAP(a,b)
 if(c.y<0||a.y>=height||lo(a.x,lo(b.x,c.x))>=width||hi(a.x,hi(b.x,c.x))<0)return;
 float dx=b.x-a.x,dy=b.y-a.y,ex=c.x-a.x,ey=c.y-a.y;
 float area=dx*ey-dy*ex;
 if(mag(area)<.005f)return;
 float inv=1/area;
 #define GX(k) ((b.k-a.k)*ey-(c.k-a.k)*dy)*inv
 #define GY(k) ((c.k-a.k)*dx-(b.k-a.k)*ex)*inv
 float dz=GX(d),du=GX(u),dv=GX(v),dr=GX(r),dg=GX(g),db=GX(b);
 float az=GY(d),au=GY(u),av=GY(v),ar=GY(r),ag=GY(g),ab=GY(b);
 int id=mat&31,level=0;
 U *tex=id?mips[id][0]:0;
 if(tex&&!shadow){
   // Projected texel density at triangle centre, bounded for very oblique surfaces.
   float w=3/(a.d+b.d+c.d),u=(a.u+b.u+c.u)*w/3,v=(a.v+b.v+c.v)*w/3;
   float rho=mag((du-dz*u)*(av-az*v)-(dv-dz*v)*(au-az*u))*w*w;
   while(level<LEVELS-1&&rho>3.25f){level++;rho*=.25f;}
   tex=mips[id][level];
 }
 int n=512>>level;
 float invMip=1.f/(1<<level);
 float edge=ex/ey;
 int start=(int)hi(0,__builtin_ceilf(a.y)),end=(int)lo(height,__builtin_ceilf(c.y));
 for(int half=0;half<2;half++){
  Point p=half?b:a,q=half?c:b;
  int stop=half?end:(int)lo(end,__builtin_ceilf(b.y));
  if(stop<=start)continue;
  float slope=(q.x-p.x)/(q.y-p.y);
  for(int y=start;y<stop;y++){
   float yy=y-a.y,l=a.x+yy*edge,r=p.x+(y-p.y)*slope;
   int x0=(int)hi(0,__builtin_ceilf(lo(l,r))),x1=(int)lo(width,__builtin_ceilf(hi(l,r)));
   if(x0>=x1)continue;
   float xx=x0-a.x;
   #define START(k,x,y) (a.k+(x)*xx+(y)*yy)
   float z=START(d,dz,az),u=START(u,du,au),v=START(v,dv,av);
   int off=y*width+x0;
   if(shadow){
     for(int x=x0;x<x1;x++,off++,z+=dz,u+=du,v+=dv){
      if(shade[off]<z&&(!(mat&CUT)||!tex||(sample(tex,n,u,v)>>24)>110))shade[off]=z;
     }
     continue;
   }
   float red=START(r,dr,ar),green=START(g,dg,ag),blue=START(b,db,ab);
   float vy=(cy-y)/f,ax=(x0-cx)/f;
   float lx=(ax*cs+sn-vy*slopeX)*scale,lz=(cs-ax*sn-vy*slopeZ)*scale;
   float dlx=cs*scale/f,dlz=-sn*scale/f;
   for(int x=x0;x<x1;x++,off++,z+=dz,u+=du,v+=dv,red+=dr,green+=dg,blue+=db,lx+=dlx,lz+=dlz){
     if(z<=depths[off])continue;
     float dist=1/z;
     if(mat&CONTACT){
       float ax=u*dist/256.f-1,ay=v*dist/256.f-1;
       float a=hi(0,1-ax*ax-ay*ay),k=1-a*a*.57f;
       U c=pixels[off];
       if(c)pixels[off]=rgb((c&255)*k,((c>>8)&255)*k,((c>>16)&255)*(k*.84f+.16f));
       continue;
     }
     float R=red*dist,G=green*dist,B=blue*dist;
     if(tex){
       U col=sample(tex,n,u*dist*invMip,v*dist*invMip);
       if((mat&CUT)&&(col>>24)<102)continue;
       R*=(col&255)/128.f;G*=((col>>8)&255)/128.f;B*=((col>>16)&255)/128.f;
     }
     if(!(mat&UNLIT)&&dist<63){
       float occ=occlusion(shadowX+lx*dist,shadowZ+lz*dist,eyeY+vy*dist+.068f)*light;
       R*=1-.48f*occ;G*=1-.395f*occ;B*=1-.25f*occ;
     }
     if(mat&GHOST){R=59;G=221;B=255;}
     float fog=sat((dist-5)*haze);
     fog*=.57f+.43f*fog;
     U color=rgb(R+(hazeR-R)*fog,G+(hazeG-G)*fog,B+(hazeB-B)*fog);
     pixels[off]=(mat&GHOST)?average(color,pixels[off]):color;
     depths[off]=z;
   }
  }
  start=stop;
 }
}
static void clipNear(Point a,Point b,Point c,U m){
 Point in[]={a,b,c},out[4];int count=0;
 for(int j=0;j<3;j++){
  Point p=in[j],q=in[(j+1)%3];
  if(p.d>=NEAR)out[count++]=p;
  if((p.d>=NEAR)!=(q.d>=NEAR))out[count++]=interpolate(p,q,(NEAR-p.d)/(q.d-p.d));
 }
 for(int j=0;j<count;j++)out[j]=project(out[j]);
 for(int j=2;j<count;j++)triangle(out[0],out[j-1],out[j],m,0);
}
void draw(int nv,int ni,int width,int height,float focal,float horizon,float x,float y,float z,float sinYaw,float cosYaw,
          float xLight,float zLight,float targetX,float targetZ,U fog,float fogDistance,float warmth,float strength,int quality){
 if(width<=0||height<=0||width>PIXELS/height||nv>NV||ni>NI)return;
 W=width;H=height;cx=W*.5f;cy=horizon;f=focal;eyeX=x;eyeY=y;eyeZ=z;sn=sinYaw;cs=cosYaw;Q=quality;
 slopeX=xLight;slopeZ=zLight;scale=SM/(Q?39.f:45.f);
 hazeR=(fog>>16)&255;hazeG=(fog>>8)&255;hazeB=fog&255;haze=1/fogDistance;
 heat=warmth;light=strength;
 float sunY=1/root(1+slopeX*slopeX+slopeZ*slopeZ);
 sourceX=sunY*slopeX;sourceZ=sunY*slopeZ;
 float ox=SM*.5f-__builtin_floorf(targetX*scale),oz=SM*.5f-__builtin_floorf(targetZ*scale);
 shadowX=ox+(x-y*slopeX)*scale;shadowZ=oz+(z-y*slopeZ)*scale;
 for(int i=0;i<W*H;i++){depths[i]=0;pixels[i]=0;}
 for(int i=0;i<SM*SM;i++)shade[i]=-999;
 for(int i=0;i<nv;i++){
   Vertex p=vertices[i];
   points[i]=(Point){(p.x-p.y*slopeX)*scale+ox,(p.z-p.y*slopeZ)*scale+oz,p.y,p.u*512,p.v*512};
 }
 for(int i=0;i<ni;i+=3){
   U a=indices[i],b=indices[i+1],c=indices[i+2],m=vertices[a].mat;
   if(!(m&(NOCAST|GHOST)))triangle(points[a],points[b],points[c],m,1);
 }
 for(int i=0;i<nv;i++){
   Vertex p=vertices[i];
   float dx=p.x-x,dy=p.y-y,dz=p.z-z,d=dx*sn+dz*cs;
   float r=(p.rgb>>16)&255,g=(p.rgb>>8)&255,b=p.rgb&255;
   if(!(p.mat&UNLIT)){
     float diffuse=hi(0,p.nx*sourceX+p.ny*sunY+p.nz*sourceZ);
     float v=1/root(dx*dx+dy*dy+dz*dz+.0001f);
     float view=-(p.nx*dx+p.ny*dy+p.nz*dz)*v;
     float edge=1-sat(mag(view));
     float env=.495f+.17f*p.ny+diffuse*.53f;
     float spec=0;
     if(p.mat&(METAL|GLASS)){
       float reflected=sat(2*view*diffuse+v*(sourceX*dx+sunY*dy+sourceZ*dz));
       reflected*=reflected;reflected*=reflected;reflected*=reflected;
       spec=reflected*reflected*178+edge*edge*40;
       float sky=sat((2*p.ny*view+dy*v)*8+.5f);
       env*=.63f+.62f*sky;
       spec+=sky*22;
     }
     float rim=(8+diffuse*48)*edge*edge*edge;
     r=r*(env*(.94f+.13f*heat)+.11f*diffuse)+rim+spec;
     g=g*env+rim+spec;
     b=b*(env*(1.11f-.17f*heat)-.14f*diffuse)+rim*1.18f+spec;
   }
   Point t={dx*cs-dz*sn,dy,d,p.u*512,p.v*512,r,g,b};
   points[i]=(d>=NEAR?project(t):t);
 }
 for(int i=0;i<ni;i+=3){
   U u=indices[i],v=indices[i+1],w=indices[i+2];
   Point a=points[u],b=points[v],c=points[w];U m=vertices[u].mat;
   float da=(vertices[u].x-x)*sn+(vertices[u].z-z)*cs;
   float db=(vertices[v].x-x)*sn+(vertices[v].z-z)*cs;
   float dc=(vertices[w].x-x)*sn+(vertices[w].z-z)*cs;
   if(lo(da,lo(db,dc))>=NEAR)triangle(a,b,c,m,0);
   else if(hi(da,hi(db,dc))>=NEAR){
     // Recover camera-space coordinates for the rare straddling faces.
     Point p[]={a,b,c};float d[]={da,db,dc};
     for(int j=0;j<3;j++)if(d[j]>=NEAR){
       float t=d[j];
       p[j]=(Point){(p[j].x-cx)*t/f,(cy-p[j].y)*t/f,t,p[j].u*t,p[j].v*t,p[j].r*t,p[j].g*t,p[j].b*t};
     }
     clipNear(p[0],p[1],p[2],m);
   }
 }
}
