"""Run blender -b -t 7 -P scripts/studio.py -- 0 1 2 3 4"""
import bpy as b, math as m, random as r, sys, os
from mathutils import Vector
from math import sin,cos,pi
b.ops.wm.read_factory_settings(use_empty=True)
s=b.context.scene
s.render.engine='CYCLES'
s.cycles.samples=20
s.cycles.use_denoising=False
s.cycles.max_bounces=5
s.render.resolution_x=1080
s.render.resolution_y=810
s.render.resolution_percentage=int(os.getenv('PCT','100'))
s.render.image_settings.file_format='PNG'
s.view_settings.view_transform='AgX'
s.view_settings.look='AgX - Medium High Contrast'
s.world=b.data.worlds.new('Sky')
s.world.color=(.38,.41,.46)
r.seed(8)
def material(name,c,wood=False):
 a=b.data.materials.new(name);a.diffuse_color=(*c,1);a.use_nodes=True
 n=a.node_tree.nodes;l=a.node_tree.links;p=n.get('Principled BSDF')
 p.inputs['Base Color'].default_value=(*c,1)
 if wood or name=='linen':
  v=n.new('ShaderNodeVectorMath');v.operation='MULTIPLY';v.inputs[1].default_value=(2,25,5) if wood else (1,1,1)
  l.new(n.new('ShaderNodeTexCoord').outputs['Generated'],v.inputs[0])
  t=n.new('ShaderNodeTexNoise');t.inputs['Scale'].default_value=5 if wood else 120;t.inputs['Detail'].default_value=3
  l.new(v.outputs[0],t.inputs[0]);g=n.new('ShaderNodeValToRGB')
  for i,f in enumerate([.5,1.45] if wood else [.65,1.15]):
   g.color_ramp.elements[i].color=(*(x*f for x in c),1)
  l.new(t.outputs[0],g.inputs[0]);l.new(g.outputs[0],p.inputs[0])
 return a
oak=material('Oak',(.48,.26,.105),True);wal=material('Walnut',(.18,.075,.032),True)
wall=material('Plaster',(.72,.63,.51));iv=material('Porcelain',(.88,.82,.72))
black=material('Bronze',(.034,.026,.02));cloth=material('linen',(.86,.85,.84))
clay=material('Clay',(.36,.11,.048));green=material('Olive',(.094,.14,.043))
rug=material('Wool',(.51,.43,.32))
def finish(a,mat,be=0):
 a.data.materials.append(mat)
 if be:
  mod=a.modifiers.new('Round','BEVEL');mod.width=be;mod.segments=6
  a.modifiers.new('Normals','WEIGHTED_NORMAL')
 return a
def box(pos,dim,mat,be=0,angle=0):
 b.ops.mesh.primitive_cube_add(size=1,location=pos)
 a=b.context.object;a.dimensions=dim;b.ops.object.transform_apply(location=False,rotation=False,scale=True);a.rotation_euler.z=angle
 return finish(a,mat,be)
def ball(pos,dim,mat):
 b.ops.mesh.primitive_uv_sphere_add(segments=32,ring_count=16,location=pos)
 a=b.context.object;a.scale=dim
 for f in a.data.polygons:f.use_smooth=True
 return finish(a,mat)
def rod(start,end,rad,mat,top=None,be=.002):
 v=Vector(end)-Vector(start)
 b.ops.mesh.primitive_cone_add(vertices=64,radius1=rad,radius2=top if top!=None else rad,depth=v.length,location=Vector(start)+v*.5)
 a=b.context.object;a.rotation_euler=v.to_track_quat('Z','Y').to_euler()
 return finish(a,mat,be)
def cyl(x,y,z,h,w,mat,be=.004):return rod((x,y,z),(x,y,z+h),w,mat,be=be)
box((0,2.18,1.6),(11,.1,4),wall)
box((0,2.105,.065),(10,.05,.13),iv,.007)
for j in range(41):box((0,(j-30)*.21,-.026),(12,.209,.05),oak,.002)
cyl(0,0,0,.014,1.51,rug)
for i in range(3):
 b.ops.mesh.primitive_torus_add(major_radius=1.43+i*.018,minor_radius=.002,location=(0,0,.014));finish(b.context.object,iv)
# Window and drapes
for i in range(21):
 ball((-2.12+sin(i*1.6)*.04,2-i*.102,1.62),(.09,.083,2.28),iv)
for y in [-.32,-1.32,-2.32]:box((-2.32,y,1.6),(.08,.05,3.4),iv)
box((-2.32,-1.1,1.03),(.08,3,.052),iv)
# Floating sideboard and framed print
box((1.24,1.81,.42),(2.16,.53,.64),wal,.016)
for i in range(4):box((.437+i*.536,1.535,.42),(.529,.036,.63),oak,.008)
for x in [.28,2.2]:cyl(x,1.62,0,.14,.029,black)
box((1.17,2.067,1.58),(1.31,.055,1.43),wal,.005)
box((1.17,2.031,1.58),(1.28,.02,1.40),iv)
ball((1.29,2.009,1.76),(.395,.008,.395),clay)
box((1.03,1.994,1.32),(.77,.012,.45),wall)
ball((.90,1.975,1.38),(.22,.01,.22),black)
for i in range(3):box((1.76,1.8,.778+.061*i),(.41,.29,.058),[iv,clay,wall][i],.006,i*.15)
def vase(x,y,z,k):
 ball((x,y,z+.114*k),(.115*k,.115*k,.125*k),iv);cyl(x,y,z+.18*k,.08*k,.048*k,iv)
 for i in range(7):
  st=Vector((x,y,z+.24*k));v=Vector((r.uniform(-.26,.26),r.uniform(-.14,.14),r.uniform(.24,.5)))*k
  rod(st,st+v,.0024*k,wal)
  for j in range(8):
   d=Vector(((-1)**j*.045,r.uniform(-.035,.035),r.uniform(.014,.05)))*k
   leaf=ball(st+v*(.32+j*.095)+d/2,(.013*k,.005*k,.038*k),green)
   leaf.rotation_euler=d.to_track_quat('Z','Y').to_euler()
vase(.51,1.8,.74,1.18)
# Round fluted dining table
rod((0,0,.014),(0,0,.718),.257,oak,.164,.012)
for i in range(64):
 a=i*pi/32
 rod((.252*sin(a),.252*cos(a),.025),(.16*sin(a),.16*cos(a),.71),.012,oak,.008)
cyl(0,0,.708,.055,.61,oak,.021)
vase(-.08,.045,.763,.75)
rod((.22,-.06,.765),(.22,-.06,.82),.084,wal,.15,.01)
for i in range(4):ball((.22+.059*sin(i*1.57),-.06+.059*cos(i*1.57),.835),(.046,.046,.043),green)
cyl(0,0,1.65,1.9,.006,black)
ball((0,0,1.68),(.39,.39,.105),iv)
cyl(0,0,1.74,.095,.046,wal)
def light(pos,target,power,size,kind='AREA'):
 b.ops.object.light_add(type=kind,location=pos);a=b.context.object
 a.rotation_euler=(Vector(target)-a.location).to_track_quat('-Z','Y').to_euler();a.data.energy=power
 if kind=='AREA':a.data.shape='DISK';a.data.size=size
 else:a.data.angle=size
light((-2.6,-1.45,2.54),(0,0,.6),380,2.4)
light((1,-3,2.6),(0,0,.45),95,3.5)
light((-5,-4,3.6),(0,0,0),2.1,.076,'SUN')
b.ops.object.camera_add(location=(.56,-3.92,1.57))
cam=b.context.object;s.camera=cam;cam.data.lens=47
cam.rotation_euler=(Vector((0,0,.76))-cam.location).to_track_quat('-Z','Y').to_euler()
def chair(k,a):
 def pt(x,y,z):return (cos(a)*x+sin(a)*(y+.79),-sin(a)*x+cos(a)*(y+.79),z)
 def pad(x,y,z,w,d,h,mat=cloth,be=.04,turn=0):
  return box(pt(x,y,z),(w,d,h),mat,be,-a+turn)
 frame=[wal,black,oak,wal,black][k]
 for x in [-1,1]:
  for y in [-1,1]:
   rod(pt(.211*x,.201*y,.014),pt(.165*x,.145*y,.435),.013 if k in [1,4] else .018,frame,.021 if k in [1,4] else .029)
 pad(0,0,.41,.444,.407,.055,frame,.026)
 pad(0,0,.467,.495,.465,.097,cloth,.047)
 for x in [-1,1]:
  rod(pt(.181*x,.166,.415),pt(.186*x,.217,.789 if k!=2 else .85),.016,frame,.021)
 if k==0:pad(0,.216,.731,.50,.108,.319,cloth,.052)
 if k==1:
  part=ball(pt(0,.216,.758),(.246,.059,.207),cloth);part.rotation_euler.z=-a
 if k==2:
  pad(0,.218,.842,.516,.076,.088,oak,.034)
  for i in range(-3,4):rod(pt(.044*i,.188,.473),pt(.048*i,.22,.829),.010,oak)
 if k==3:
  pad(0,.18,.67,.54,.134,.35,cloth,.065)
  for x in [-1,1]:pad(.223*x,.003,.575,.10,.434,.24,cloth,.049)
 if k==4:
  for i in range(-3,4):pad(.069*i,.22-.005*i*i,.716,.077,.107,.445-.005*i*i,cloth,.038,.09*i)
base=set(s.objects)
s.view_layers[0].use_pass_object_index=True
s.use_nodes=True;n=s.node_tree.nodes;l=s.node_tree.links;n.clear()
rl=n.new('CompositorNodeRLayers');out=n.new('CompositorNodeComposite');l.new(rl.outputs['Image'],out.inputs[0])
mask=n.new('CompositorNodeIDMask');mask.index=1;mask.use_antialiasing=True;l.new(rl.outputs['IndexOB'],mask.inputs[0])
alpha=n.new('CompositorNodeSetAlpha');l.new(mask.outputs[0],alpha.inputs[1])
f=n.new('CompositorNodeOutputFile');f.base_path='/tmp/nms/';f.format.color_mode='RGBA';l.new(alpha.outputs[0],f.inputs[0])
for k in map(int,sys.argv[sys.argv.index('--')+1:]):
 for a in list(set(s.objects)-base):b.data.objects.remove(a,do_unlink=True)
 for j in range(4):chair(k,j*pi/2+pi/4)
 for a in set(s.objects)-base:
  if a.active_material==cloth:a.pass_index=1
 f.file_slots[0].path='alpha'+str(k)+'_'
 s.render.filepath='/tmp/nms/'+str(k)+'.png'
 b.ops.render.render(write_still=True)
