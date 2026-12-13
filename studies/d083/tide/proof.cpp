#include <algorithm>
#include <cmath>
#include <cstdio>
#include <vector>
using namespace std;
using V=float __attribute__((ext_vector_type(3)));
float dot(V a,V b){return a.x*b.x+a.y*b.y+a.z*b.z;}
V unit(V a){return a/sqrtf(dot(a,a));}
V cross(V a,V b){return a.yzx*b.zxy-a.zxy*b.yzx;}
struct Tri{V a,b,c,col;};vector<Tri>T;
struct Node{V lo,hi;int i,j,L,R;};Node N[32000];int countN;
int build(int i,int j){
 int id=++countN;Node &n=N[id];n.i=i;n.j=j;n.lo=1e5f;n.hi=-1e5f;
 for(int q=i;q<j;q++)for(V x:{T[q].a,T[q].b,T[q].c})for(int d=0;d<3;d++){n.lo[d]=min(n.lo[d],x[d]);n.hi[d]=max(n.hi[d],x[d]);}
 if(j-i>5){V e=n.hi-n.lo;int d=e.x>e.y?0:1;if(e.z>e[d])d=2;int m=(i+j)/2;
 nth_element(T.begin()+i,T.begin()+m,T.begin()+j,[=](Tri a,Tri b){return (a.a+a.b+a.c)[d]<(b.a+b.b+b.c)[d];});n.L=build(i,m);n.R=build(m,j);}
 return id;}
int hit(V o,V d,float &t,int id=1){
 Node &n=N[id];V a=(n.lo-o)/d,b=(n.hi-o)/d;float lo=0,hi=t;
 for(int k=0;k<3;k++){lo=max(lo,min(a[k],b[k]));hi=min(hi,max(a[k],b[k]));}if(hi+.000001f<lo)return -1;
 if(n.L){int l=hit(o,d,t,n.L),r=hit(o,d,t,n.R);return r<0?l:r;}
 int h=-1;for(int i=n.i;i<n.j;i++){auto &f=T[i];V e=f.b-f.a,g=f.c-f.a,p=cross(d,g),s=o-f.a;float det=dot(e,p);if(fabs(det)<1e-10)continue;
 float u=dot(s,p)/det;if(u<0||u>1)continue;V q=cross(s,e);float v=dot(d,q)/det;if(v<0||u+v>1)continue;float z=dot(g,q)/det;if(z>.00005&&z<t)t=z,h=i;}return h;}
int mode;
V shade(V eye,V d,int depth){
 float t=40;int h=hit(eye,d,t);if(h<0)return V{.27,.38,.46};
 auto q=T[h];V p=eye+t*d,n=unit(cross(q.b-q.a,q.c-q.a));if(dot(n,d)>0)n=-n;
 if(p.z<-3)return q.col*.98f;
 V col=mode==0?V{.76,.76,.76}:q.col;
 V light=unit(V{-2.11,2.75,-4.53});
 float dist=(1.5f+p.z)/4.53f*5.71f;
 float direct=hit(p,light,dist)<0?max(0.f,dot(n,light)):0;
 float ao=0;for(int z=0;z<6;z++){float ang=z*2.4f;V e=unit(n+V{cosf(ang),sinf(ang),.23f+z*.11f});dist=.25;hit(p,e,dist);ao+=dist/.25f/6;}
 V c=col*(V{.31,.35,.38}*(.83f+.44f*n.y)*(.21f+.79f*ao)+V{2.75,2.12,1.42}*direct);
 if(mode==2){
 if(col.x==.44f || col.x==.62f){
   float grain=p.z*360+4*sinf(9*p.x+23*p.z)+p.y*550;
   c*=.91f+.055f*sinf(grain)+.035f*cosf(3*grain);
 }
 if(!depth&&col.x==.075f){n=unit(n+V{.006f*sinf(p.z*93),0,.012f*cosf(p.x*42+p.z*99)});c=c*.42f+.58f*shade(p,d-2.f*dot(n,d)*n,1);}
 else c*=.975f+.05f*(rand()/float(RAND_MAX));}
 return c;}
int main(int argc,char**argv){
 float x[12];while(fread(x,4,12,stdin)==12)T.push_back({{x[0],x[1],x[2]},{x[3],x[4],x[5]},{x[6],x[7],x[8]},{x[9],x[10],x[11]}});build(0,T.size());
 mode=atoi(argv[1]);V eye={1.86,1.43,2.43},f=unit(V{0,.83,0}-eye),r=unit(cross(f,V{0,1,0})),up=cross(r,f);
 for(int j=0;j<700;j++)for(int i=0;i<1100;i++){
 V color=shade(eye,unit(f+up*((350-j)/1100.f)+r*((i-550)/1100.f)),0);
 for(int k=0;k<3;k++){float a=color[k]*(1.f-.38f*(powf((i-550)/1100.f,2)+powf((j-350)/700.f,2))); float film=(a*(2.51f*a+.03f))/(a*(2.43f*a+.59f)+.14f);putchar(int(255*powf(min(1.f,film),.4545f)));}}}
