from pathlib import Path
import numpy as np, trimesh, json, math
from PIL import Image,ImageDraw,ImageFont
O=Path(__file__).resolve().parent; B=O.parent/'graybox-complete'; T=O.parent/'graybox-traverse'
src=(B/'build_world.py').read_text();exec(src[src.index('import math'):src.index('# ---------------- MS02')]);O=Path(__file__).resolve().parent
P.update({'ink':'#121416','olive2':'#53634b','charcoal':'#3e4445','grey':'#777b7b','peach':'#efb49f','coral':'#ee594b','orange':'#e77935','pink2':'#ed8ab8','mint':'#c4e0c8','lilac':'#c0b8d9','lime':'#c6cd48','blue2':'#3268a0','tile':'#255c50','light':'#f4e5b8','wood':'#a77a48'})
def bx(n,p,size,c,g):
 m=trimesh.creation.box(extents=size);return add(n,m.vertices+np.array(p),m.faces,c,g)
def oval(n,p,rx,rz,ri,c,g,axis='xz',d=.1):
 a=np.linspace(0,2*np.pi,97);V=[]
 for r,y in [(1,0),(ri,0),(ri,-d),(1,-d),(1,0)]:
  q=np.c_[rx*r*np.cos(a),np.full_like(a,y),rz*r*np.sin(a)];V.append(q[:,[0,2,1]]+p if axis=='xy' else q+p)
 return mesh(n,np.array(V),c,g)
def plate(n,pts,y,c,g,depth=0):
 m=poly(n,pts,y,c,g,depth);m.vertices=m.vertices[:,[0,2,1]];return m
old=trimesh.load(T/'graybox-traverse.glb',force='scene')
for node in old.graph.nodes_geometry:
 if not node.startswith(('MS01','MS02','T_','actor_')):continue
 tf,gn=old.graph[node];m=old.geometry[gn].copy();m.apply_transform(tf);col=m.visual.material.baseColorFactor;mm=add(node,m.vertices,m.faces,col[:3],'outer',alpha=float(col[3])/255);mm.visual.material.doubleSided=bool(m.visual.material.doubleSided)
# single solid unbroken front, no tear, no projected reveal. D032 square origin at x=0.
# Near face is z=3.4, crossed after s=0. This is a perceptual surface crossing, intentionally not a collision-free route.
bx('V2_black_square_full',[0,.42,2.72],[4.8,4.8,.36],'ink','outer')
# Low pale plinth; not a portal frame. The top of the black object remains unobscured.
bx('V2_square_base',[0,-2.11,2.7],[5.65,.26,2.0],'paper','outer')
# Remove central terrain overlap below the square (threshold datum is currently -1.25, higher than square base).
for n in ['T_threshold_datum']:
 if n in G:
  m=G[n];v=m.vertices.copy();v[:,1]-=1.25;add(n,v,m.faces,C[n],'outer')
# Clear the view of the entire lower edge: sculpt the approach itself, preserving its outer perimeter.
for n in list(G):
 if n.startswith('T_') and 'ground' in n or n in ('T_sedge','T_sediment','T_lichen'):
  m=G[n];v=m.vertices.copy();w=np.clip((18-v[:,2])/13,0,1)*np.clip((7-np.abs(v[:,0]))/4,0,1);v[:,1]-=.85*w;add(n,v,m.faces,C[n],'outer')
# replace terminal with two contrasting, spatially related parts. No landscape or front-stage image.
# -6 to -7: asymmetrical ribbed vault, two openings, water and tension fabric, not parallel tunnel walls.
# clear axis across x=y=0; large foreground is off-axis, actual open ceiling at right.
zs=np.array([-3.1,-3.7,-4.8,-6.0,-7.8,-9.7,-12.2,-15.0,-18.8,-21.0]);lx=np.array([-1.1,-1.6,-2.3,-2.8,-3.7,-4.1,-5.6,-6.4,-7.7,-8.9]);ry=np.array([1.2,1.9,2.8,3.8,5.1,5.8,7.5,8.9,9.8,10.5]);bot=np.array([-.9,-1.1,-1.3,-1.4,-1.65,-1.8,-2.2,-2.5,-3.0,-3.2]);L=PchipInterpolator(zs[::-1],lx[::-1]);H=PchipInterpolator(zs[::-1],ry[::-1]);D=PchipInterpolator(zs[::-1],bot[::-1]);z=np.linspace(-3.1,-21,128);a=np.linspace(-.03,1.40,57)
V=[]
for zz in z:
 xx=L(zz)+(H(zz)*.65)*(1-np.cos(a));yy=D(zz)+(H(zz)-D(zz))*np.sin(a);V.append(np.c_[xx,yy,np.full_like(a,zz)])
V=np.array(V);v,f=grid(V);q=v[f].mean(1);gap=((q[:,2]<-9.0)&(q[:,2]>-12.4)&(q[:,1]>2.1)&(q[:,1]<4.5));add('V2_vault_left_woven_body',v,f[~gap],'charcoal','final')
# Stitched ribs and fine weft follow the actual loft; exposed opening remains visible.
for j in range(0,len(z),4):
 p=V[j];tube(f'V2_vault_rib_{j}',p,max(.012,abs(z[j])*.004),'grey','final',sides=5)
for j in range(1,len(a),4):
 p=V[:,j];tube(f'V2_vault_warp_{j}',p,np.linspace(.009,.029,len(p)),'#9a9b92','final',sides=5)
# Ground and still water, with curved shore/black oval puncture. Floor lifts into light room.
zz=np.linspace(-3,-29,100);u=np.linspace(-1,1,91);W=PchipInterpolator([-29,-20,-12,-6,-3],[12,10,6,3.4,1.8]);FY=PchipInterpolator([-29,-20,-12,-6,-3],[-3.2,-3,-2.1,-1.4,-.9]);V=np.array([np.c_[u*W(t),np.full_like(u,FY(t)),np.full_like(u,t)] for t in zz]);v,f=grid(V);q=v[f].mean(1);wet=np.abs(q[:,0]+.2*W(q[:,2]))<W(q[:,2])*.65;add('V2_vault_dry_edge',v,f[~wet],'grey','final');add('V2_still_blue_water',v,f[wet],'#89a6b0','final');oval('V2_dark_reflection',[-.7,-2.075,-12.5],1.65,2.35,.02,'ink','final',d=.025)
# tension diaphragm spanning diagonally off-axis. Actual root sampled from existing shell.
for j,(za,zb) in enumerate([(-4.7,-8.0),(-9.7,-15.3)]):
 v0=np.linspace(0,1,57);rows=[]
 for t in np.linspace(0,1,40):
  zz=za*(1-t)+zb*t;k=np.argmin(abs(z-zz));root=V[0] if False else None # use exact vault parameterisation
  theta=.97;rx=L(zz)+H(zz)*.65*(1-np.cos(theta));yy=D(zz)+(H(zz)-D(zz))*np.sin(theta);end=np.array([H(zz)*.60,yy*.73,zz-.55]);r=np.array([rx,yy,zz]);p=r[None,:]*(1-v0[:,None])+end[None,:]*v0[:,None];p[:,1]-=H(zz)*.19*np.sin(np.pi*v0)*np.sin(np.pi*t);rows.append(p)
 p=np.array(rows);mesh('V2_diaphragm_'+str(j),p,'paper','final',alpha=.95)
 for k in [0,-1]:tube(f'V2_diaphragm_edge_{j}_{k}',p[:,k],.018*(j+1),'coral','final',sides=6)
 for k in range(0,len(p),5):tube(f'V2_diaphragm_thread_{j}_{k}',p[k],.008*(j+1),'fiber','final',sides=5)
# a single orange soft body bears against the edge; no decorative random series.
for j,(p,r) in enumerate([([1.55,-1.0,-5.8],[.53,.48,1.8]),([3.9,-1.65,-12.7],[.95,.48,2.7])]):
 sph(f'V2_inflated_support_{j}',p,r,'orange','final',3)
 for t in [-.66,-.24,.21,.63]:
  a=np.linspace(0,2*np.pi,63);rr=np.sqrt(1-t*t);tube(f'V2_support_stitch_{j}_{t}',np.c_[p[0]+rr*r[0]*np.cos(a),p[1]+rr*r[1]*np.sin(a),np.full_like(a,p[2]+t*r[2])],.018*(j+1),'dark','final',sides=6)
# Source-related projection around -6; continues as printed/physical geometry at -8/-9.
p=np.array([[-.7,.54,-3.45],[-.3,.22,-3.65],[.48,.75,-3.9],[.77,.28,-4.12]])
tube('V2_measured_polyline',p,.008,'coral','final',sides=6)
for i,q in enumerate(p):
 oval(f'V2_measure_node_{i}',q,.066,.066,.8,'coral','final','xy',.005);rod(f'V2_measure_leader_{i}',q,q+[0,.24,-.1],.006,'coral','final')
# The domestic room is a different scale and typology. A skewed cutout plane, floor tile, smooth laminated shapes.
# Leave central travel opening until after the final camera; no reprinted outer landscape.
for n,c,x0,x1,y0,y1,z0,z1 in [('floor','lilac',-15,16,-3.2,-3.12,-71,-21),('left','mint',-15,-14.7,-3.2,13,-71,-25),('right','paper',15.7,16,-3.2,13,-71,-32),('ceiling','olive2',-15,16,12.5,12.7,-72,-35)]:
 bx('V2_room_'+n,[(x0+x1)/2,(y0+y1)/2,(z0+z1)/2],[x1-x0,y1-y0,z1-z0],c,'final')
# foreground stage wall with off-axis rounded aperture. Nonuniform boundary, not a corridor frame repeated.
for n,pts,c in [('left',[(-15,-3.2),(-7,-3.2),(-7.4,-1),(-6.7,5),(-5.5,7.5),(-3.5,8.1),(-3.5,13),(-15,13)],'paper'),('top',[(-3.5,8.1),(-.5,8.6),(5,7.9),(9,6.4),(16,6.4),(16,13),(-3.5,13)],'paper'),('right',[(9,6.4),(16,6.4),(16,-3.2),(8,-3.2),(7.8,1),(8.5,5.4)],'pink')]:poly('V2_screen_'+n,pts,-34,c,'final',.2)
# real wood door, pink standing tube, blue offset table with soft leg. Everyday recognition against collage.
bx('V2_wood_door',[-11.7,2.4,-43],[5.4,11.2,.5],'wood','final');rod('V2_pink_rod',[7.5,-3.2,-45],[7.5,10.6,-45],.45,'pink2','final');bx('V2_offaxis_table',[-5,-1.3,-46],[9,.36,5.7],'lilac','final');sph('V2_table_cushion_leg',[-6,-2.3,-46],[1.8,1.2,1.8],'lime','final',3);sph('V2_table_shell',[-3.2,-.8,-46],[.85,.4,.55],'paper','final',3)
# -9: calm but materially implausible still life. Real low tray and physical color inlay. Back wall shows measured diagram, not landscape.
bx('V2_terminal_back',[0,4.5,-68.5],[30,15.4,.35],'mint','final');bx('V2_sample_tray',[0,-2.6,-62],[23,.45,10],'paper','final');
for name,pts,c in [('red',[(-10,-64),(-7,-61),(-3,-61),(-4,-58),(0,-57),(2,-60),(0,-65),(-6,-66)],'coral'),('green',[(5,-66),(10,-66),(11,-62),(7,-60),(3,-63)],'lime')]:plate('V2_inlay_'+name,pts,-2.34,c,'final')
oval('V2_pink_ring',[-5,-2.06,-60],3.6,2.3,.48,'pink2','final',d=.26);oval('V2_blue_disc',[6,-2.05,-63],3.2,2.2,.045,'blue2','final',d=.16)
for i,(p,r,c) in enumerate([([-9,-1.65,-61],[1.35,.9,.9],'paper'),([1,-1.8,-64],[.95,.64,1.1],'olive2'),([8,-1.55,-60],[1.3,.8,1.0],'peach')]):
 m=trimesh.creation.icosphere(subdivisions=3);a=m.vertices.copy();a*= (1+.14*np.sin(a[:,0]*8+a[:,2]*4))[:,None];a=a*np.array(r)+p;add('V2_irregular_sample_'+str(i),a,m.faces,c,'final')
# giant pale graphic has a real contour cut and measured projection from vault, not a photo.
poly('V2_wall_cream_cutout',[(-12,-1),(-2,-1),(-2,.6),(4,.6),(4,3.4),(10,3.4),(10,8.8),(3,8.8),(-1,7),(-8,8),(-12,6)],-68.25,'paper','final',.045)
# project sampled section profile of left vault onto wall; red registration points attached to same diagram.
a=np.linspace(.04,1.32,100);zz=-9.7;x=L(zz)+H(zz)*.65*(1-np.cos(a));y=D(zz)+(H(zz)-D(zz))*np.sin(a);q=np.c_[(x-x.min())*2.6-8,(y-y.min())*.77+.05,np.full_like(a,-68.14)];tube('V2_wall_actual_vault_section',q,.055,'charcoal','final',sides=6)
for i in [11,44,81]:
 p=q[i];oval('V2_wall_register_'+str(i),p,.22,.22,.83,'coral','final','xy',.02);rod('V2_wall_projection_'+str(i),p,p+[3.0,0,0],.025,'coral','final')
# tile band and asymmetrical lamp establish scale and uneasy stillness.
for i in range(22):
 bx('V2_tile_'+str(i),[-13.65+i*1.3,-2.8,-68.19],[1.27,.77,.10],'tile','final')
rod('V2_final_lamp_stem',[8.9,12.5,-60],[8.9,5.4,-60],.055,'dark','final');sph('V2_final_lamp_shade',[8.9,5.35,-60],[1.3,.38,1.3],'light','final',3)
# Revision: new spatial events, rather than the final wall visible unchanged in every shot.
# A soft black side flap occupies the left near field, with an irregular edge and a printed reverse.
for k,(za,zb,x0,x1,h) in enumerate([(-4.0,-5.9,-1.15,-.34,1.3),(-11.0,-16.2,2.2,.95,3.7)]):
 rows=[];u=np.linspace(0,1,55)
 for t in np.linspace(0,1,43):
  x=x0+(x1-x0)*np.sin(t*np.pi*.9);yy=-.45+h*u;zz=za+(zb-za)*t+.45*np.sin(np.pi*u)*np.sin(np.pi*t);rows.append(np.c_[np.full_like(u,x)+.15*np.sin(u*4+t*3),yy,zz])
 m=mesh('V2_near_flap_'+str(k),np.array(rows),'charcoal' if k==0 else 'lilac','final');
 for j in range(3,50,7):tube(f'V2_flap_fibre_{k}_{j}',np.array(rows)[:,j],.007*(k+1),'grey','final',sides=5)
# off-axis relief structure at -7, visible behind the first diaphragm. Cut ribs intersect the dark wall,
# visually framing, not repeating, the final room.
for j in range(7):
 zz=-9.6-j*.36; a=np.linspace(.04,1.17,68);x=L(zz)+H(zz)*.65*(1-np.cos(a));y=D(zz)+(H(zz)-D(zz))*np.sin(a);tube(f'V2_relief_rib_{j}',np.c_[x+.16,y,np.full_like(a,zz)],.065,'#8b8880','final',sides=6)
# strong colorful hanging textile along the wall, physically creased, not loose panels in the center.
u=np.linspace(0,1,44);v=np.linspace(0,1,58);rows=[]
for t in v:
 zz=-11.8-2.1*t;rows.append(np.c_[np.full_like(u,L(zz)+.34)+.16*np.sin(u*10+t*3),-.1+3.6*u,np.full_like(u,zz)])
v,f=grid(np.array(rows));q=v[f].mean(1);k=(np.sin(q[:,1]*3+q[:,2]*2)>0.35);add('V2_wall_textile_base',v,f[~k],'#a8c1b5','final');add('V2_wall_textile_pattern',v,f[k],'#b85347','final');tube('V2_wall_textile_edge',np.array(rows)[:,0],.035,'orange','final',sides=6)
# domestic opening: mismatched flat mint cut plane and precise foreground objects, readable only when close.
poly('V2_mint_screen',[(3,-3.2),(12,-3.2),(12,11),(6.5,11),(6.5,6),(5.5,4),(3,3),(2.2,.8)],-42,'mint','final',.18)
# A drawing as a physical composite: actual vault curves at three distinct sections and sample registration.
for j,zz in enumerate([-6.,-9.7,-13.8]):
 a=np.linspace(.04,1.3,78);x=L(zz)+H(zz)*.65*(1-np.cos(a));y=D(zz)+(H(zz)-D(zz))*np.sin(a);q=np.c_[(x-x.min())*2.05-7.8+j*.75,(y-y.min())*.63+.2,np.full_like(a,-68.06+j*.008)];tube(f'V2_wall_compare_{j}',q,.024,['#ac6b61','#6a8587','#354b45'][j],'final',sides=5)
# saturated flat forms intersect a deliberately cut paper edge, unlike the natural terrain.
poly('V2_wall_pink_fragment',[(3.2,2.0),(8.6,2.0),(9.8,3.4),(7.5,4.9),(5.2,4.5)],-68.08,'pink2','final',.04)
oval('V2_wall_ochre_ring',[9,6.5,-67.98],.9,.9,.6,'ochre','final','xy',.08)
# real still life: one cut wedge and one irregular blade, with a black opening on the tray.
plate('V2_tray_black_inset',[(-1.5,-61),(.4,-61),(1.2,-62.7),(-.7,-63.4)],-2.30,'ink','final')
poly('V2_standing_sample',[(2.5,-2.1),(4.1,-2.1),(4.9,-.65),(3.3,.25),(2.9,-.8)],-61,'#c0b8d9','final',.27)
# slight contact and tension mark: the red leader physically reaches the sample tray edge.
rod('V2_tray_tension',[8.9,5.0,-60],[10.2,-2.1,-58.5],.022,'coral','final')
# Export only replacement regions; original runtime remains authoritative at -1..-5.
scene=trimesh.Scene()
for n,m in G.items():scene.add_geometry(m,node_name=n,geom_name=n)
(O/'graybox-v2-patch.glb').write_bytes(scene.export(file_type='glb',include_normals=True));print('mesh',len(G),sum(len(m.faces) for m in G.values()),flush=True)
# Actual VTK model views. Original middle is not faked in this renderer.
render=src[src.index('ren=vtk.vtkRenderer()'):src.index("if __name__=='__main__':")];render=render.replace('win.SetSize(1000,625)','win.SetSize(1200,750)').replace('ren.SetUseSSAO(True)','ren.SetUseSSAO(False)').replace('ren.SetBackground(.91,.92,.91);ren.SetBackground2(.81,.86,.89)','ren.SetBackground(.91,.87,.90);ren.SetBackground2(.78,.79,.89)').replace('win.Render();f=vtk.vtkWindowToImageFilter()',"\n for nm,ac in actors.items():ac.SetVisibility(groups[nm]==('outer' if s>=0 else 'final'))\n if s<0:ren.SetBackground(.68,.72,.73);ren.SetBackground2(.48,.52,.54)\n else:ren.SetBackground(.91,.87,.90);ren.SetBackground2(.78,.79,.89)\n win.Render();f=vtk.vtkWindowToImageFilter()")
exec(render)
for s in [9,8,7,6,5,4,3,2,1,0,-6,-6.5,-7,-7.5,-8,-8.5,-9]:capture(s);print('view',s,flush=True)
win.Finalize()
# contact sheets of real renders only
for name,scales,cols in [('square-review',[2,1,0],3),('ending-review',[-6,-6.5,-7,-7.5,-8,-8.5,-9],3),('outer-review',list(range(9,-1,-1)),5)]:
 w,h=560,378;sheet=Image.new('RGB',(w*cols,h*math.ceil(len(scales)/cols)),(244,240,232));d=ImageDraw.Draw(sheet);ft=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',24)
 for i,s in enumerate(scales):
  im=Image.open(O/f'view-{s:g}.png').convert('RGB');im.thumbnail((w-12,h-36));x=i%cols*w+6;y=i//cols*h+6;sheet.paste(im,(x,y));d.text((x,y+h-37),f'{s:+g}',font=ft,fill=(46,49,46))
 sheet.save(O/(name+'.jpg'),quality=94)
(O/'manifest.json').write_text(json.dumps({'nodes':len(G),'triangles':sum(len(m.faces) for m in G.values()),'regions':'outer +9..0 / replacement final -6..-9; original runtime -1..-5 is deliberately not exported','cameras':[{ 'scale':s,'position':[0,0,rail(s)] } for s in range(9,-10,-1)],'threshold':'solid black face z=2.90; intentional perceptual crossing; no cut in +2,+1,0','source':'a1059774933054591d21e47e8e7be0781c864eb6 original middle, prior Traverse outer'},indent=2))
