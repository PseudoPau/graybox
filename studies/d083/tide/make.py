from math import *
import random,json,sys
from pathlib import Path
random.seed(61)
U=random.uniform
C=dict(Board=(.87,.73,.52),BoardWhite=(.95,.9,.76),Ivory=(.94,.87,.7),White=(1,.97,.86),Clay=(.82,.38,.24),Rose=(.94,.59,.44),Mint=(.39,.7,.64),Lake=(.15,.52,.51),Water=(.19,.67,.67),Red=(.93,.044,.012),Gold=(1,.55,.065),Slate=(.105,.16,.16),Ink=(.008,.009,.014),Night=(.014,.045,.09),LightWire=(.98,.92,.7),LightSky=(.61,.8,.85),LightSun=(1,.71,.27),Magenta=(1,.009,.32),Wine=(.32,.022,.11),Leather=(.28,.084,.036),Wood=(.62,.35,.17),LightCloud=(1,.91,.75))
D={}
def add(c,V,F):
 v,f=D.setdefault(c,([],[]));off=len(v)//3
 v.extend(round(x,6) for p in V for x in p)
 for face in F:
  for i in range(2,len(face)):f.extend(off+k for k in (face[0],face[i-1],face[i]))
def box(c,x,y,z,a,b,d):
 add(c,[(x+i*a/2,y+j*b/2,z+k*d/2) for k in [-1,1] for i,j in [(-1,-1),(1,-1),(1,1),(-1,1)]],[(3,2,1,0),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)])
def sub(a,b):return [i-j for i,j in zip(a,b)]
def unit(a):return [i/hypot(*a) for i in a]
def cross(a,b):return [a[i-2]*b[i-1]-a[i-1]*b[i-2] for i in range(3)]
def rod(c,A,B,r,q=None,n=8):
 e=unit(sub(B,A));u=unit(cross(e,[0,1,0] if abs(e[1])<.9 else [1,0,0]));v=cross(e,u)
 V=[[p[i]+w*(u[i]*cos(t*tau/n)+v[i]*sin(t*tau/n)) for i in range(3)] for p,w in [(A,r),(B,r if q==None else q)] for t in range(n)]
 add(c,V,[tuple(reversed(range(n))),tuple(range(n,2*n))]+[(i,(i+1)%n,n+(i+1)%n,n+i) for i in range(n)])
def line(c,P,r=.002):
 for a,b in zip(P,P[1:]):rod(c,a,b,r,n=5)
def ball(c,x,y,z,r):
 for i in range(7):
  a=-pi/2+i*pi/7;b=a+pi/7
  rod(c,(x,y+r*sin(a),z),(x,y+r*sin(b),z),r*cos(a),r*cos(b),12)
def wire(x,y,z,a,b,d,c='LightWire'):
 for i in range(3):
  for j in [-1,1]:
   for k in [-1,1]:
    p=[x,y,z];s=[a,b,d];p[i-1]+=j*s[i-1]/2;p[i-2]+=k*s[i-2]/2
    A=p.copy();A[i]-=s[i]/2;p[i]+=s[i]/2;rod(c,A,p,.0018,n=4)
def ring(c,x,y,z,r,tilt=0,thick=.002):
 line(c,[(x+r*cos(i*tau/48),y+r*sin(i*tau/48)*cos(tilt),z+r*sin(i*tau/48)*sin(tilt)) for i in range(49)],thick)
def arch(x,y,z,w,h,d,c='Ivory'):
 r=w*.382; top=y+h*.91
 for a in [-1,1]:box(c,x+a*(w/2+r)/2,y+(h*.91-r)/2,z,w/2-r,h*.91-r,d)
 for i in range(14):
  P=[(x+r*cos(a),top-r+r*sin(a)) for a in (pi*(1-i/14),pi*(1-(i+1)/14))]
  add(c,[(X,Y,Z) for Z in (z-d/2,z+d/2) for X,Y in [P[0],P[1],(P[1][0],y+h),(P[0][0],y+h)]],[(3,2,1,0),(4,5,6,7),(0,1,5,4),(2,3,7,6)])
 for a in [-1,1]:box(c,x+a*(w/2+r)/2,y+h*.955,z,w/2-r,h*.09,d)
def orbits(x,y,z,r):
 for i,t in enumerate([.13,.64,1.17,1.9]):
  R=r*(1-i*.115);ring('Gold',x,y,z,R,t,.0028)
  a=i*2+.4;ball(['Red','Gold','Ivory','Gold'][i],x+R*cos(a),y+R*sin(a)*cos(t),z+R*sin(a)*sin(t),r*.074)
 ball('Gold',x,y,z,r*.22)
def wheel(x,y,z,r):
 for Z in [z-.012,z+.012]:ring('Ivory',x,y,Z,r,0,.003)
 for i in range(12):
  a=i*pi/6;X=x+r*cos(a);Y=y+r*sin(a)
  rod('Wood',(x,y,z),(X,Y,z),.0014);box('Gold' if i%3 else 'Red',X,Y-.013,z,.019,.021,.024)
 for j in [-1,1]:rod('Ivory',(x,y,z+.02),(x+j*r*.52,y-r*1.33,z+.02),.005)
C.update(Plaster=(.34,.42,.39),BoardOak=(.44,.23,.083),BoardDark=(.055,.07,.062),Water=(.075,.205,.205),LightMist=(.52,.68,.65),LightBay=(.24,.43,.47),LightHull=(.084,.165,.19),LightSky=(1,.92,.73),Red=(.68,.024,.008))
box('Slate',0,-.055,0,10,.1,9)
box('Plaster',0,.35,-1.15,9,.7,.12)
for x in [-3.93,2.42]:box('Plaster',x,2,-1.15,4,2.6,.12)
box('Plaster',0,2.89,-1.15,9,.92,.12)
box('BoardWhite',-.75,.71,-1,2.55,.07,.4)
for x in [-1.92,-1.32,-.73,-.14,.42]:box('Board',x,1.56,-1.06,.038,1.76,.1)
for y in [.77,1.78,2.4]:box('Board',-.75,y,-1.06,2.4,.04,.09)
box('LightSky',0,2,-9,32,15,.02)
for i,c in enumerate(['LightMist','LightBay','LightHull']):
 for j in range(130):
  x=j*.12-11
  def H(x):return 1.05-i*.42+.26*sin(x*2+i)+.11*sin(x*4)+.028*sin(x*27)
  z=-6+i
  add(c,[(x,-4,z),(x+.12,-4,z),(x+.12,H(x+.12),z),(x,H(x),z)],[(0,1,2,3)])
for x in [-2.88,-2.47,-1.33]:
 y=U(1,1.42)
 line('LightHull',[(x,0,-3.8),(x,y,-3.8),(x+.6,y-.12,-3.8),(x-.25,y-.12,-3.8),(x,y,-3.8)],.011)
 rod('LightHull',(x+.46,y-.1,-3.8),(x+.46,.52,-3.8),.004)
box('BoardOak',0,.77,0,2.34,.06,.9)
for x in [-.88,.84]:
 for a in [-1,1]:
  for b in [-1,1]:rod('Wood',(x+a*.12,0,b*.42),(x+a*.12,.74,b*.17),.039,n=4)
  box('BoardOak',x,.26,a*.33,.38,.035,.04)
 box('BoardOak',x,.7,0,.36,.08,.52)
box('BoardOak',0,.37,-.27,2,.06,.04)
# cut contours folded over the edge
for k in range(13):
 for side in [-1,1]:
  V=[];F=[]
  for j in range(101):
   t=j*.016
   u=min(pi/2,max(0,(t-.765)/.064))
   r=.064+k*.009
   y=.739+r*cos(u)-max(0,t-.765-.064*pi/2)
   z=min(t,.765)-.37+r*sin(u)
   m=-.45+.081*sin(t*7)+.033*cos(t*16)
   for w in [.016+k*.016*(1+.32*sin(12*t+k*.09+side)),.394+.034*sin(17*t+side)-k*.006]:
    V.append((m+side*w,y,z))
   if j:F.append((2*j-2,2*j,2*j+1,2*j-1)[::side])
  add(['White','Board','Ivory','White','Rose','White'][k%6],V,F)
box('Water',-.2,.009,.55,3.64,.018,2.7)
for j in range(6):ring('Mint',-.42,.019,.57,.19+j*.058,pi/2,.001)
for i in range(28):
 x=U(-.78,-.19);z=U(-.33,.11);h=U(.99,1.38)
 rod('Slate',(x,.81,z),(x,h,z),.002)
 if i%4==0:box('Red',x+.024,h-.013,z,.048,.026,.002)
for i in range(4):
 x=.15+i*.085
 wire(x,1.04,-.2,.18,.48,.27,'Wood')
for i in range(10):box('Ivory' if i%3 else 'Board',.61+U(-.02,.02),.806+i*.009,-.205,.42,.009,.29)
for y,c,h in [(.805,'Wine',.01),(.825,'Ivory',.03),(.845,'Red',.01)]:box(c,.59,y,.21,.32,h,.39)
box('Red',.43,.825,.21,.012,.05,.39)
line('Red',[(.66,.829,.41),(.67,.81,.46),(.69,.71,.49),(.65,.43,.51),(.7,.03,.58),(.87,.025,.8),(1.09,.025,.77)],.006)
for x in [1.46,2.06]:box('BoardDark',x,1,.53,.055,2,.63)
for y in [.1,.55,1,1.45,1.9]:
 box('BoardDark',1.76,y,.53,.66,.04,.66)
 for j in range(8):box(random.choice(['Leather','Slate','Board','Wood']),1.53+j*.06,y+.18,.61,.052,.32,.32)
for i in range(30):
 x=U(-1.4,-1);h=U(.7,1.72)
 line('Wood',[(-1.26,0,.17),(x,h*.65,.17),(x+(x+1.26)*.87,h,.22)],.002)
 rod('Board',(x+(x+1.26)*.87,h,.22),(x+(x+1.26)*.93,h+.08,.22),.013,.001)
out=Path('assets/'+sys.argv[1]+'.json')
out.with_suffix('.tmp').write_text(json.dumps([[c,C[c],v,f] for c,(v,f) in D.items()],separators=(',',':')))
out.with_suffix('.tmp').replace(out)
