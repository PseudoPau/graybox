"""D083 Tide 04. Blender 4.3.2, from a clean output folder:
blender -b -t 9 --python-exit-code 1 -P /path/to/Estuary.py
N=8 P=25 for proof. Writes Estuary.blend and Estuary.png.
Standalone snapshot of 0d65589 with shifted harbour cranes.
Offline look development only. Book and Orrery are material batches.
"""
from math import *
import random,json,sys
from pathlib import Path
random.seed(61)
U=random.uniform
C=dict(Board=(.87,.73,.52),BoardWhite=(.95,.9,.76),Ivory=(.94,.87,.7),White=(1,.97,.86),Clay=(.82,.38,.24),Rose=(.94,.59,.44),Mint=(.39,.7,.64),Lake=(.15,.52,.51),Water=(.19,.67,.67),Red=(.93,.044,.012),Gold=(1,.55,.065),Slate=(.105,.16,.16),Ink=(.008,.009,.014),Night=(.014,.045,.09),LightWire=(.98,.92,.7),LightSky=(.61,.8,.85),LightSun=(1,.71,.27),Magenta=(1,.009,.32),Wine=(.32,.022,.11),Leather=(.28,.084,.036),Wood=(.62,.35,.17),LightCloud=(1,.91,.75))
D={}
group=""
def add(c,V,F):
 v,f=D.setdefault(group+c,([],[]));off=len(v)//3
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
box('Plaster',-3.44,1.6,1,.12,3.2,4.2)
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
for x in [-3.66,-3.02,-1.33]:
 y=U(1,1.42)
 line('LightHull',[(x,0,-3.8),(x,y,-3.8),(x+.6,y-.12,-3.8),(x-.25,y-.12,-3.8),(x,y,-3.8)],.011)
 rod('LightHull',(x+.46,y-.1,-3.8),(x+.46,.52,-3.8),.004)
box('BoardOak',0,.77,0,2.34,.06,.9)
for x in [-.88,.84]:
 for a in [-1,1]:
  for b in [-1,1]:rod('Wood',(x+a*.12,0,b*.42),(x+a*.12,.74,b*.17),.039,n=4)
  box('BoardOak',x,.26,a*.33,.38,.035,.04)
 box('BoardOak',x,.7,0,.36,.08,.52)
# Braced trestles with bolted cross rails
for x in [-.88,.84]:
 for k in [-1,1]:
  rod('Wood',(x+k*.12,.26,-.33),(x+k*.12,.26,.33),.026,n=4)
  for side in [-1,1]:
   rod('Gold',(x+k*.12,.26,side*.35),(x+k*.12,.26,side*.37),.011)
box('BoardOak',-.02,.26,-.29,1.83,.044,.044)
# Cabinet at the left of the shared window
for y in [.88,1.28,1.68,2.08]:
 box('BoardOak',-2.65,y,-.93,1.29,.032,.31)
 for x in [-3.1,-2.21]:
  rod('Slate',(x,y-.019,-.8),(x,y-.21,-1.09),.009)
for i in range(4):
 box('Board' if i%2 else 'Ivory',-2.39,.913+i*.034,-.935,.424,.034,.243)
for i in range(3):
 rod('Ivory',(-2.80+i*.089,.94,-1.065),(-2.80+i*.089,.94,-.781),.043,n=16)
 rod('Wood',(-2.80+i*.089,.94,-.781),(-2.80+i*.089,.94,-.78),.026,n=16)
for i in range(7):
 box(['Ivory','Wood','Board','Slate'][i%4],-2.35+i*.044,1.428,-.94,.041,.264,.2)
orbits(-2.49,1.875,-.93,.158)
rod('Gold',(-2.49,1.696,-.93),(-2.49,1.875,-.93),.009)
# Repeat the harbour viaduct beyond the window
for i in range(9):arch(-5.6+i*.54,.14,-3.4,.54,.51,.11,'LightHull')
box('LightHull',-3.44,.67,-3.4,4.86,.044,.14)
# Removable harbour study on a basswood plinth
box('Wood',-.36,.817,0,1.34,.034,.718)
box('Lake',-.36,.837,0,1.31,.006,.69)
for i in range(16):
 h=.84+i*.012
 def shore(x):
  return .22-.023*i+.084*sin(7*x)+.036*sin(16*x)-.14*exp(-((x+.12)/.18)**2)
 for j in range(48):
  a=-1+j*1.26/48;b=a+1.26/48
  pts=[(a,-.332),(a,max(-.331,shore(a))),(b,max(-.331,shore(b))),(b,-.332)]
  add({1:'Lake',4:'Clay',7:'Rose',11:'Board',14:'Ivory'}.get(i,'White'),[(x,y,z) for y in (h,h+.012) for x,z in pts],
      [(3,2,1,0),(4,5,6,7),(1,2,6,5),(0,1,5,4),(2,3,7,6)])
# Beacon and lantern gallery
x,z=-.68,-.19
for a,b,r,q,c in [(0,.036,.089,.089,'Slate'),(.036,.17,.069,.051,'White'),(.17,.22,.051,.045,'Red'),(.22,.28,.045,.039,'White'),(.28,.293,.073,.073,'Slate'),(.293,.359,.039,.039,'Gold'),(.359,.4,.063,.001,'Red')]:
 rod(c,(x,1.032+a,z),(x,1.032+b,z),r,q,16)
for j in range(8):
 a=j*pi/4
 rod('Slate',(x+.066*cos(a),1.325,z+.066*sin(a)),(x+.066*cos(a),1.36,z+.066*sin(a)),.002)
ring('Slate',x,1.36,z,.066,pi/2)
for j in range(3):
 x=-.505+.098*j
 box('Slate',x,1.006,-.246,.088,.052,.126)
 box('Ivory',x,1.066,-.246,.085,.068,.123)
 for end in [-.3075,-.1845]:add("Ivory",[(x-.0425,1.1,end),(x+.0425,1.1,end),(x,1.139,end)],[(0,1,2)])
 for sign in [-1,1]:
  add('Clay',[(x,y,z) for x,y in [(x,1.139),(x+.048*sign,1.10)] for z in [-.314,-.178]],[(0,1,3,2)])
# Wharf
for i in range(15):box('Wood',-.47,.895,.075+i*.017,.093,.011,.016)
for x in [-.51,-.43]:
 for z in [.11,.21,.303]:rod('Wood',(x,.84,z),(x,.916,z),.005)
box('Water',-.2,.009,.55,3.64,.018,2.7)
# Toy sloop, hull straddles the waterline
x,z=-.47,.51
for sign in [-1,1]:
 for j in range(24):
  add('Red',[(x+.215*cos(t),y,z+sign*r*sin(t)) for y,r in [(-.003,.039),(.085,.092)] for t in [j*pi/24,(j+1)*pi/24]],[(0,1,3,2)])
add('Board',[(x+.215*cos(j*pi/24),.085,z+.092*sin(j*pi/24)) for j in range(48)],[tuple(range(48))])
rod('Wood',(x,.085,z),(x,.475,z),.006)
rod('Wood',(x-.166,.122,z),(x+.153,.122,z),.004)
for w,h in [(-.16,.449),(.139,.376)]:
 add('White' if w<0 else 'Board',[(x,.122,z),(x+w,.122,z),(x,h,z)],[(0,1,2)])
add('Red',[(x,.475,z),(x,.441,z),(x-.081,.464,z)],[(0,1,2)])
for i in range(5):box('Ivory' if i%3 else 'Board',.61+U(-.02,.02),.806+i*.009,-.205,.42,.009,.29)
# Hinged task lamp on the right rear corner
x,z=.993,-.186
rod('Red',(x,.8,z),(x,.838,z),.126,.112,32)
arm=[(x,.838,z),(x,1.006,z),(1.118,1.267,z),(.835,1.476,z)]
for offset in [-.022,.022]:
 line('Red',[(a,b,c+offset) for a,b,c in arm],.011)
for a,b,c in arm[1:]:
 rod('Slate',(a,b,c-.042),(a,b,c+.042),.027)
 rod('Gold',(a,b,c+.042),(a,b,c+.048),.013)
rod('Red',arm[-1],(.764,1.405,z),.042)
rod('Red',(.764,1.405,z),(.686,1.327,z),.058,.137,32)
rod('Board',(.686,1.327,z),(.684,1.325,z),.131,n=32)
group='Book__'
for y,c,h in [(.805,'Wine',.01),(.825,'Ivory',.03),(.845,'Red',.01)]:box(c,.59,y,.21,.32,h,.39)
box('Red',.43,.825,.21,.012,.05,.39)
add('Red',[(x,y,z) for y,z in [(.829,.405),(.804,.449),(.798,.456),(.713,.459)] for x in [.644,.663]],[(0,1,3,2),(2,3,5,4),(4,5,7,6)])
# Lift-off orrery, its feet straddle the journal
group='Orrery__'
for x in [.413,.767]:
 box('Wood',x,.829,.208,.02,.058,.409)
# Recessed pull slot leaves the cloth marker free
for a,b in [(.423,.633),(.674,.757)]:
 box('Wood',(a+b)/2,.829,.418,b-a,.058,.012)
box('Wood',.6535,.849,.418,.041,.018,.012)
box('BoardDark',.59,.868,.208,.383,.02,.416)
box('Gold',.59,.88,.208,.377,.004,.41)
for y,r,h in [(.882,.145,.019),(.901,.109,.021),(.922,.033,.152)]:
 rod('Wood' if r>.11 else 'Gold',(.59,y,.208),(.59,y+h,.208),r,n=32)
orbits(.59,1.091,.208,.184)
rod('Gold',(.59,.915,.208),(.59,1.29,.208),.005)
group=''
# Brass rule and sharpened red pencil
box('Gold',-.24,.803,.401,.59,.006,.033)
for j in range(58):box('Slate',-.526+j*.01,.8064,.39,.001,.0005,.011 if j%5==0 else .005)
rod('Red',(.318,.808,.315),(.376,.808,.093),.008,n=6)
rod('Board',(.376,.808,.093),(.383,.808,.071),.008,.001)
for x in [1.46,2.06]:box('BoardDark',x,1,.53,.055,2,.63)
for y in [.1,.55,1,1.45,1.9]:
 box('BoardDark',1.76,y,.53,.66,.04,.66)
 for j in range(8):box(random.choice(['Leather','Slate','Board','Wood']),1.53+j*.06,y+.18,.61,.052,.32,.32)
batches=[[c,C[c.split("__")[-1]],v,f] for c,(v,f) in D.items()]
import bpy as b,random,os
from math import *
from mathutils import Vector
b.ops.wm.read_factory_settings(use_empty=True)
s=b.context.scene
s.render.engine='CYCLES';s.cycles.samples=int(os.getenv('N','192'));s.cycles.adaptive_threshold=.028;s.cycles.use_denoising=False;s.cycles.max_bounces=3;s.cycles.sample_clamp_indirect=2
s.render.resolution_x=1100;s.render.resolution_y=700;s.render.resolution_percentage=int(os.getenv('P','100'))
s.view_settings.look='AgX - Medium High Contrast'
s.world=b.data.worlds.new('Marine');s.world.color=(.17,.29,.42)
random.seed(74);u=random.uniform
def mat(name,c,scale=80,rough=.78,depth=.0004,stretch=(1,1,1),metal=0):
 m=b.data.materials.new(name);m.use_nodes=True;t=m.node_tree;new=t.nodes.new
 p=t.nodes.get('Principled BSDF');p.inputs['Roughness'].default_value=rough;p.inputs['Metallic'].default_value=metal
 def link(a,k,z,l):t.links.new(a.outputs[k],z.inputs[l])
 a=new('ShaderNodeTexCoord');a.location=(-1030,0)
 v=new('ShaderNodeVectorMath');v.operation='MULTIPLY';v.inputs[1].default_value=stretch;v.location=(-810,0);link(a,'Object',v,0)
 n=new('ShaderNodeTexNoise');n.location=(-590,0);n.inputs['Scale'].default_value=scale;n.inputs['Detail'].default_value=4;link(v,0,n,0)
 r=new('ShaderNodeValToRGB');r.location=(-355,200)
 contrast={"Plaster":.052,"Wood":.19,"BoardOak":.16,"Water":.12,"Gold":.2,"Red":.12}.get(name.split("__")[-1],.17)
 for i,e in enumerate(r.color_ramp.elements):e.position=.26+i*.48;e.color=(*(x*(.9+contrast*(2*i-1)) for x in c),1)
 link(n,0,r,0);link(r,0,p,0)
 h=new('ShaderNodeBump');h.location=(-192,-140);h.inputs['Distance'].default_value=depth;h.inputs['Strength'].default_value=.32;link(n,0,h,'Height');link(h,0,p,'Normal')
 return m
import json
s.render.resolution_x=1440;s.render.resolution_y=900
s.world.color=(.28,.38,.5)
for label,c,v,f in batches:
 k=label.split('__')[-1]
 if k=='Water':
  for i in range(0,len(v),3):v[i]*=3;v[i+2]*=3
 me=b.data.meshes.new(label);me.from_pydata([(x,-z,y) for x,y,z in zip(*[iter(v)]*3)],[],list(zip(*[iter(f)]*3)));me.update()
 o=b.data.objects.new(label,me);s.collection.objects.link(o)
 c={'Plaster':(.68,.64,.51),'Water':(.128,.41,.418),'BoardOak':(.58,.335,.153),'Gold':(.87,.48,.105),'BoardDark':(.065,.133,.14),'Red':(.8,.032,.009)}.get(k,c)
 settings={'Water':(6,.105,.002,(1,3,1),.48),'Wood':(5,.52,.001,(18,19,1)),'BoardOak':(5,.46,.001,(.65,25,29)),'Gold':(80,.26,.00012,(1,1,1),.84),'Red':(120,.31,.0001),'Plaster':(95,.84,.00045)}
 m=mat(label,c,*settings.get(k,(165,.78,.00055)));me.materials.append(m)
 bs=m.node_tree.nodes.get('Principled BSDF')
 if k.startswith('Light'):
  o.visible_shadow=False;bs.inputs['Emission Color'].default_value=(*c,1);bs.inputs['Emission Strength'].default_value=2.1 if k=='LightSky' else 1.25
 if k in ('BoardOak','Wood','BoardWhite','BoardDark','Board','Ivory'):
  mod=o.modifiers.new('Cut edge','BEVEL');mod.width=.0025;mod.segments=3;mod.harden_normals=True
 if k=='Water':
  for j in range(5):
   b.ops.mesh.primitive_torus_add(major_radius=.245+.064*j,minor_radius=.0018,major_segments=144,minor_segments=6,location=(-.47,-.51,.0176-.00028*j))
   b.context.object.scale.y=.68;b.context.object.data.materials.append(m)
def obj(o,m):
 o.data.materials.append(m);o.name=m.name;return o
def box(m,x,y,z,w,d,h,r=.002,a=0):
 b.ops.mesh.primitive_cube_add(size=1,location=(x,y,z));o=obj(b.context.object,m)
 for v in o.data.vertices:v.co.x*=w;v.co.y*=d;v.co.z*=h
 o.rotation_euler.z=a
 if r:
  q=o.modifiers.new('Edge','BEVEL');q.width=r;q.segments=3;q.harden_normals=True
 return o
def line(m,pts,r=.002):
 c=b.data.curves.new('Trace','CURVE');c.dimensions='3D';c.bevel_depth=r;c.bevel_resolution=1
 l=c.splines.new('POLY');l.points.add(len(pts)-1)
 for v,p in zip(l.points,pts):v.co=(*p,1)
 o=b.data.objects.new('Trace',c);s.collection.objects.link(o);return obj(o,m)
paper=b.data.materials['White'];red=b.data.materials['Red'];ink=b.data.materials['Slate'];oak=b.data.materials['BoardOak']
# Survey sheets: nested contour traces and registration marks
for i,(x,z,w,h) in enumerate([(.81,1.945,.48,.62),(1.28,1.83,.36,.46),(1.62,1.98,.28,.4)]):
 box(paper,x,1.074,z,w,.004,h,0)
 for j in range(8):
  line(red if j==4 else ink,[(x+w*(.15+.021*j+.037*sin(3*t))*cos(t),1.07,z+h*(.14+.023*j)*sin(t+.29*cos(t*3+i))) for t in [n*pi/40 for n in range(81)]],.00135)
 for j in [-1,1]:box(red,x+j*w*.39,1.067,z+.44*h,.022,.009,.024)
 for j in range(3):box(ink,x-.18*w,1.067,z-h*.39+j*.009,.32*w,.003,.002,0)
# Harbour skyline beneath the cranes
random.seed(83)
for i in range(33):
 x=-6.4+i*.195;h=.25+random.random()*.32
 if i%9==3:h+=.34
 mat0=b.data.materials['LightBay' if i%3 else 'LightHull']
 box(mat0,x,4.28,.46+h/2,.176,.2,h,0).visible_shadow=False
 for j in range(3):
  box(b.data.materials['LightSky'],x-.055+j*.053,4.17,.46+h-.08,.022,.01,.047,0).visible_shadow=False
for i in range(8):
 box(paper,-2.85+i*.041,.95,1.441+i*.008,.036,.215,.29+.016*i,.001)
 box(red if i==1 else oak,-2.85+i*.041,.838,1.375,.036,.009,.016,0)
for i in range(6):
 box(paper,1.49+i*.065,-.773,1.245,.047,.002,.048,0)
for j in range(3):
 line(red if j==1 else ink,[(.438+i*.015,.176+.045*j+.022*sin(i*.57),.847) for i in range(22)],.0016)
b.ops.object.light_add(type='SPOT',location=(.653,.186,1.29))
lamp=b.context.object;lamp.data.energy=14;lamp.data.color=(1,.57,.24);lamp.data.spot_size=1.54;lamp.data.spot_blend=.76;lamp.data.shadow_soft_size=.065
lamp.rotation_euler=Vector((-.48,-.21,-1)).to_track_quat('-Z','Y').to_euler()
b.ops.object.camera_add(location=(1.16,-3.86,1.59));s.camera=b.context.object;s.camera.data.lens=36;s.camera.rotation_euler=(Vector((-.12,0,.91))-s.camera.location).to_track_quat('-Z','Y').to_euler()
b.ops.object.light_add(type='SUN',location=(-3.25,4.53,3.4));l=b.context.object;l.rotation_euler=(-l.location).to_track_quat('-Z','Y').to_euler();l.data.energy=7.2;l.data.color=(1,.79,.54);l.data.angle=.045
b.ops.object.light_add(type="AREA",location=(-1.55,-1.12,2.02));a=b.context.object;a.data.energy=32;a.data.size=2.1;a.data.color=(.77,.89,1);a.rotation_euler=(Vector((0,0,.65))-a.location).to_track_quat("-Z","Y").to_euler()
s.use_nodes=True;t=s.node_tree;t.nodes.clear()
r=t.nodes.new('CompositorNodeRLayers');g=t.nodes.new('CompositorNodeGlare');g.glare_type='FOG_GLOW';g.threshold=1.2;g.size=7;g.mix=-.74
out=t.nodes.new('CompositorNodeComposite');t.links.new(r.outputs[0],g.inputs[0]);t.links.new(g.outputs[0],out.inputs[0])
s.render.filepath='//Estuary.png'
b.ops.wm.save_as_mainfile(filepath=os.path.abspath('Estuary.blend'),compress=True)
b.ops.render.render(write_still=True)
