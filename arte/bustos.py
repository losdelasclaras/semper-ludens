import bpy,math,random,sys
from mathutils import Vector
quien=sys.argv[1];esc=float(sys.argv[2]);sam=int(sys.argv[3]);random.seed(4)
bpy.ops.wm.read_factory_settings(use_empty=True)
S=bpy.context.scene;S.render.threads_mode="FIXED";S.render.threads=2;S.render.engine='CYCLES';S.cycles.samples=sam;S.cycles.use_denoising=True;S.cycles.max_bounces=6
S.view_settings.view_transform='AgX';S.view_settings.look='AgX - Medium High Contrast'
W=bpy.data.worlds.new('w');S.world=W;W.use_nodes=True;bg=W.node_tree.nodes.get('Background') or W.node_tree.nodes.new('ShaderNodeBackground')
def cielo(c,f): bg.inputs[0].default_value=(*c,1);bg.inputs[1].default_value=f
cielo((.05,.09,.2),.5)
def mat(n,c,r=.5,m=0,bump=0,esc_=20,c2=None,emi=0,coat=0):
    M=bpy.data.materials.new(n);M.use_nodes=True;t=M.node_tree;b=t.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value=(*c,1);b.inputs['Roughness'].default_value=r;b.inputs['Metallic'].default_value=m;b.inputs['Coat Weight'].default_value=coat
    if emi: b.inputs['Emission Color'].default_value=(*c,1);b.inputs['Emission Strength'].default_value=emi
    if bump or c2:
        co=t.nodes.new('ShaderNodeTexCoord');no=t.nodes.new('ShaderNodeTexNoise');no.inputs['Scale'].default_value=esc_;no.inputs['Detail'].default_value=8;t.links.new(co.outputs['Object'],no.inputs['Vector'])
        if bump:
            bu=t.nodes.new('ShaderNodeBump');bu.inputs['Strength'].default_value=bump;bu.inputs['Distance'].default_value=.05;t.links.new(no.outputs[0],bu.inputs['Height']);t.links.new(bu.outputs[0],b.inputs['Normal'])
        if c2:
            r_=t.nodes.new('ShaderNodeValToRGB');r_.color_ramp.elements[0].color=(*c,1);r_.color_ramp.elements[1].color=(*c2,1);r_.color_ramp.elements[0].position=.38;r_.color_ramp.elements[1].position=.62;t.links.new(no.outputs[0],r_.inputs[0]);t.links.new(r_.outputs[0],b.inputs['Base Color'])
    return M
ORO=mat('oro',(1,.7,.24),.3,1,.08,9);ACERO=mat('acero',(.62,.63,.66),.28,1,.12,14);HIERRO=mat('hierro',(.16,.16,.18),.42,1,.3,16)
CUERO=mat('cuero',(.23,.065,.022),.45,0,.35,60,(.33,.1,.035));BLANCO=mat('blanco',(.85,.82,.74),.6,0,.2,30);HUESO=mat('hueso',(.75,.63,.42),.45,0,.4,7,(.42,.29,.15))
ROJO=mat('rojo',(.5,.012,.02),.3,.1,.1,9,(.36,.006,.012),coat=.6);AZUL=mat('azul',(.012,.05,.3),.3,.1,.1,9,(.008,.03,.2),coat=.6);NEGRO=mat('negro',(.015,.012,.012),.7)
def malla(n,v,f,m,suave=True,sub=0):
    me=bpy.data.meshes.new(n);me.from_pydata(v,[],f);me.update();o=bpy.data.objects.new(n,me);S.collection.objects.link(o);o.data.materials.append(m)
    if suave:
        for p in me.polygons:p.use_smooth=True
    if sub: o.modifiers.new('s','SUBSURF').render_levels=sub;o.modifiers['s'].levels=sub
    return o
def torno(n,perf,m,seg=64,sub=0):
    v=[(r*math.cos(2*math.pi*k/seg),r*math.sin(2*math.pi*k/seg),z) for r,z in perf for k in range(seg)]
    f=[(i*seg+k,i*seg+(k+1)%seg,(i+1)*seg+(k+1)%seg,(i+1)*seg+k) for i in range(len(perf)-1) for k in range(seg)]
    return malla(n,v,f,m,True,sub)
def tubo(pts,r,m,p,puntas=None):
    c=bpy.data.curves.new('t','CURVE');c.dimensions='3D';c.bevel_depth=r;c.bevel_resolution=6;c.resolution_u=16;c.use_fill_caps=True
    s=c.splines.new('BEZIER');s.bezier_points.add(len(pts)-1)
    for i,q in enumerate(pts):
        b=s.bezier_points[i];b.co=q;b.handle_left_type=b.handle_right_type='AUTO'
        if puntas:b.radius=puntas[i]
    o=bpy.data.objects.new('t',c);S.collection.objects.link(o);c.materials.append(m);o.parent=p;return o
def pincho(pos,dir_,r,h,m,p):
    o=torno('p',[(r*1.25,0),(r*1.2,h*.1),(r*.8,h*.18),(r*.35,h*.62),(.001,h)],m,24);o.location=pos;o.rotation_mode='QUATERNION';o.rotation_quaternion=Vector(dir_).to_track_quat('Z','Y');o.parent=p;return o
def vacio(l=(0,0,0),r=(0,0,0),e=1):
    o=bpy.data.objects.new('e',None);S.collection.objects.link(o);o.location=l;o.rotation_euler=r;o.scale=(e,)*3;return o
def balon(l,r,e=1):
    P=vacio(l,r,e);L=1.45;R=.86
    perf=[(max(.001,R*math.cos(a)**1.25 if math.cos(a)>0 else .001),L*math.sin(a)) for a in [math.pi*(i/40-.5) for i in range(41)]]
    b=torno('b',perf,CUERO,96);b.rotation_euler=(0,math.pi/2,0);b.parent=P
    rad=lambda x:R*max(0,math.cos(math.asin(max(-1,min(1,x/L)))))**1.25
    for x in(-.92,.92):
        a=torno('a',[(rad(x-.07)+.012,x-.07),(rad(x-.07)+.03,x-.05),(rad(x+.07)+.03,x+.05),(rad(x+.07)+.012,x+.07)],HIERRO,96);a.rotation_euler=(0,math.pi/2,0);a.parent=P
    for x,n,d in((-.45,6,.0),(.45,6,.5),(0,6,.25)):
        for k in range(n):
            t=2*math.pi*(k+d)/n+.3
            if x==0 and math.sin(t)>.8: continue
            pincho((x,(rad(x)-.02)*math.cos(t),(rad(x)-.02)*math.sin(t)),(x*.35,math.cos(t),math.sin(t)),.085,.34,ACERO,P)
    for i in range(6):
        x=-.3+i*.12;tubo([(x,-.13,rad(x)*.985),(x,0,rad(x)+.035),(x,.13,rad(x)*.985)],.022,BLANCO,P)
    tubo([(-.38,0,rad(.38)+.02),(0,0,R+.03),(.38,0,rad(.38)+.02)],.022,BLANCO,P)
    return P
def casco(l,r,col,e=1,cuernos=True,cresta='pinchos',franja=None,pcol=None):
    P=vacio(l,r,e);n1,n2=64,96;v=[];idx={}
    # cascarón orientado hacia -Y
    def pt(i,j):
        th=math.pi*i/n1;ph=2*math.pi*j/n2;x=math.sin(th)*math.sin(ph);y=-math.sin(th)*math.cos(ph);z=math.cos(th);return x*.93,y*1.12,z*1.0
    f=[]
    for i in range(n1+1):
        for j in range(n2): idx[i,j]=len(v);v.append(pt(i,j))
    for i in range(n1):
        for j in range(n2):
            x,y,z=pt(i+.5,j+.5)
            if z<-.72: continue
            if y<-.28 and z<.3 : continue
            if y<.05 and z<-.62: continue
            f.append((idx[i,j],idx[i+1,j],idx[i+1,(j+1)%n2],idx[i,(j+1)%n2]))
    o=malla('c',v,f,col);o.parent=P;franja=franja or BLANCO;so=o.modifiers.new('g','SOLIDIFY');so.thickness=.075;so.offset=-1;o.modifiers.new('b','BEVEL').width=.012
    # franja y cresta de pinchos
    ar=[(0,-1.12*math.sin(a),math.cos(a)) for a in [math.radians(g) for g in range(-122,73,6)]]
    fv=[(sx*.13,y*1.012,z*1.012) for _,y,z in ar for sx in(-1,1)]
    fr=malla('f',fv,[(2*i,2*i+1,2*i+3,2*i+2) for i in range(len(ar)-1)],franja);fr.parent=P;fr.modifiers.new('g','SOLIDIFY').thickness=.03
    if cresta=='pluma':
        for i in range(420):
            a=math.radians(random.uniform(-72,95));h=random.uniform(.5,.66)*(1-.25*abs(a-.1));d=Vector((random.uniform(-.09,.09),-math.sin(a),math.cos(a)));q=Vector((random.uniform(-.05,.05),-1.1*math.sin(a),math.cos(a)))
            tubo([q,q+d*h*.55+Vector((0,.03,0)),q+d*h+Vector((0,.12,0))],.028,pcol or ROJO,P,[1,.9,.15])
    for g in (range(-85,56,28) if cresta=='pinchos' else range(-95,85,18) if cresta=='espina' else ()):
        a=math.radians(g);pincho((0,-1.12*math.sin(a),math.cos(a)),(0,-math.sin(a),math.cos(a)),.085,.33,ACERO,P)
    # borde de la visera
    tubo([(-.89,-.3,-.62),(-.9,-.3,.05),(-.72,-.72,.3),(0,-1.1,.32),(.72,-.72,.3),(.9,-.3,.05),(.89,-.3,-.62)],.05,HIERRO,P)
    for z,k in((-.12,1),(-.4,1.03),(-.66,.96)):
        tubo([(-.9,-.3,z+.05),(-.74*k,-1.0,z),(0,-1.42*k,z-.02),(.74*k,-1.0,z),(.9,-.3,z+.05)],.052,ACERO,P)
    for x in(-.42,0,.42): tubo([(x,-1.02 if x else -1.1,.32),(x*1.05,-1.33 if x else -1.44,-.12),(x*1.02,-1.36 if x else -1.47,-.4),(x*.95,-1.24 if x else -1.36,-.68)],.045,ACERO,P)
    for s in(-1,1):
        if cuernos: tubo([(s*.8,.0,.42),(s*1.25,.02,.62),(s*1.62,-.12,1.05),(s*1.6,-.42,1.6)],.2,HUESO,P,[1.05,.9,.55,.04])
        an=torno('an',[(.27,0),(.29,.05),(.25,.12),(.2,.14)],HIERRO);an.location=(s*.74,0,.38);an.rotation_mode='QUATERNION';an.rotation_quaternion=Vector((s,.0,.42)).to_track_quat('Z','Y');an.parent=P
        ro=torno('ro',[(.17,0),(.17,.05),(.12,.08),(.001,.08)],HIERRO);ro.location=(s*.9,.12,-.25);ro.rotation_euler=(0,s*math.pi/2,0);ro.parent=P
    ca=bpy.data.meshes.new('x');bpy.ops.mesh.primitive_uv_sphere_add(radius=.84);h=bpy.context.object;h.data.materials.append(NEGRO);h.parent=P;h.scale=(.95,1,1);h.location=(0,.08,0)
    return P
def cesped(tam=9,pelos=60000,lineas=(),centro=(0,0)):
    bpy.ops.mesh.primitive_grid_add(x_subdivisions=60,y_subdivisions=60,size=tam,location=(*centro,0));g=bpy.context.object
    t=mat('tierra',(.012,.03,.008),.95,0,.5,5,(.035,.022,.01));g.data.materials.append(t)
    h=mat('hierba',(.02,.105,.012),.55);h2=mat('cal',(.8,.82,.76),.8);g.data.materials.append(h);g.data.materials.append(h2)
    b=h.node_tree.nodes['Principled BSDF'];b.inputs['Subsurface Weight'].default_value=.0
    hi=h.node_tree.nodes.new('ShaderNodeHairInfo');ra=h.node_tree.nodes.new('ShaderNodeValToRGB');ra.color_ramp.elements[0].color=(.012,.06,.006,1);ra.color_ramp.elements[1].color=(.06,.2,.02,1);h.node_tree.links.new(hi.outputs['Random'],ra.inputs[0]);h.node_tree.links.new(ra.outputs[0],b.inputs['Base Color'])
    def pelo(nombre,slot,n,filtro):
        vg=g.vertex_groups.new(name=nombre)
        for vv in g.data.vertices:
            w=filtro(vv.co.x+centro[0],vv.co.y+centro[1]);vg.add([vv.index],w,'REPLACE')
        md=g.modifiers.new(nombre,'PARTICLE_SYSTEM');ps=md.particle_system;s=ps.settings;s.type='HAIR';s.count=n;s.hair_length=.2;s.root_radius=.9;s.tip_radius=.1;s.radius_scale=.012;s.brownian_factor=.035;s.length_random=.6;s.material=slot;s.use_advanced_hair=True;s.child_type='SIMPLE';s.rendered_child_count=5;s.child_radius=.09;s.roughness_2=.05;ps.vertex_group_density=nombre
    linea=lambda x,y:any(abs((x if e=='x' else y)-c)<a for e,c,a in lineas)
    pelo('v',2,pelos,lambda x,y:0 if linea(x,y) else 1)
    if lineas: pelo('c',3,pelos//4,lambda x,y:1 if linea(x,y) else 0)
    bpy.ops.mesh.primitive_plane_add(size=400,location=(0,0,-.02));bpy.context.object.data.materials.append(mat('lejos',(.018,.085,.012),.9,0,.6,3,(.028,.12,.018)))
def luz(l,a,en,tam,c=(1,1,1),tipo='AREA'):
    d=bpy.data.lights.new('l',tipo);d.energy=en;d.color=c
    if tipo=='AREA':d.size=tam
    o=bpy.data.objects.new('l',d);S.collection.objects.link(o);o.location=l;o.rotation_euler=(Vector(a)-Vector(l)).to_track_quat('-Z','Y').to_euler();return o
def estadio(y=70,n=1500,ancho=75,focos=True,alto=16):
    # grada oscura con público iluminado y torres de focos: desenfocado queda como una foto nocturna
    cs=[((1,.75,.45),3),((1,.25,.15),2.2),((.55,.7,1),2.2),((1,.9,.75),4)];ms=[mat('e%d'%i,c,emi=e) for i,(c,e) in enumerate(cs)]
    bpy.ops.mesh.primitive_plane_add(size=1,location=(0,y+10,alto*.55));g=bpy.context.object;g.scale=(ancho*3,alto*1.6,1);g.rotation_euler=(math.radians(60),0,0);g.data.materials.append(mat('grada',(.03,.024,.03),.9,0,.8,3,(.07,.045,.045)))
    b=[]
    for m in ms:
        bpy.ops.mesh.primitive_ico_sphere_add(radius=.15,subdivisions=1);o=bpy.context.object;o.data.materials.append(m);o.location=(0,-500,0);b.append(o)
    for _ in range(n):
        h=random.random();o=bpy.data.objects.new('p',random.choice(b).data);S.collection.objects.link(o);o.location=(random.uniform(-ancho,ancho),y+h*alto*1.15-1,.6+h*alto*1.05);o.scale=(random.uniform(.4,1.3),)*3
    if focos:
        F=mat('foco',(1,.95,.86),emi=60)
        for x in(-ancho*.62,-ancho*.24,ancho*.24,ancho*.62):
            for i in range(5):
                for k in range(3):
                    bpy.ops.mesh.primitive_uv_sphere_add(radius=.55,segments=12,ring_count=8,location=(x+(i-2)*1.7,y+14,alto+9+k*1.7));bpy.context.object.data.materials.append(F)
            bpy.ops.mesh.primitive_cylinder_add(radius=.35,depth=alto+9,location=(x,y+15,(alto+9)/2));bpy.context.object.data.materials.append(HIERRO)
def camara(l,a,mm,foco=None,f=2.8,w=1000,h=700):
    c=bpy.data.cameras.new('c');o=bpy.data.objects.new('c',c);S.collection.objects.link(o);S.camera=o;o.location=l;o.rotation_euler=(Vector(a)-Vector(l)).to_track_quat('-Z','Y').to_euler();c.lens=mm
    if foco: c.dof.use_dof=True;c.dof.focus_distance=(Vector(foco)-Vector(l)).length;c.dof.aperture_fstop=f
    S.render.resolution_x=w;S.render.resolution_y=h;S.render.resolution_percentage=int(esc*100)
def focos(p=(0,0,.6),k=1):
    luz((-5,4.5,5),p,900*k,1.5,(1,.86,.66));luz((5.5,4,4.5),p,900*k,1.5,(.72,.83,1));luz((-3,-6,6),p,420*k,3,(1,.95,.88))

# ---------- Bustos de jugadores: volumen por funciones de distancia y malla por marching cubes ----------
import numpy as np
from skimage.measure import marching_cubes
class F:
    """Suma suave de formas; cada una es una función de distancia sobre la rejilla."""
    def __init__(s,lo,hi,n=150):
        s.lo=np.array(lo,float);s.h=max(np.array(hi)-s.lo)/n;d=np.ceil((np.array(hi)-s.lo)/s.h).astype(int)+1
        s.X,s.Y,s.Z=np.meshgrid(*[s.lo[k]+s.h*np.arange(d[k]) for k in range(3)],indexing='ij');s.d=np.full(s.X.shape,9.)
    def _u(s,q,k):
        h=np.clip(.5+.5*(s.d-q)/k,0,1);s.d=s.d*(1-h)+q*h-k*h*(1-h)
    def _r(s,q,k):
        h=np.clip(.5-.5*(s.d+q)/k,0,1);s.d=s.d*(1-h)-q*h+k*h*(1-h)
    def elip(s,c,r): 
        r=np.array(r,float);x,y,z=(s.X-c[0])/r[0],(s.Y-c[1])/r[1],(s.Z-c[2])/r[2];k0=np.sqrt(x*x+y*y+z*z)+1e-9;k1=np.sqrt((x/r[0])**2+(y/r[1])**2+(z/r[2])**2)+1e-9;return k0*(k0-1)/k1
    def caps(s,a,b,ra,rb):
        a=np.array(a,float);b=np.array(b,float);u=b-a;t=np.clip(((s.X-a[0])*u[0]+(s.Y-a[1])*u[1]+(s.Z-a[2])*u[2])/u.dot(u),0,1)
        return np.sqrt((s.X-a[0]-t*u[0])**2+(s.Y-a[1]-t*u[1])**2+(s.Z-a[2]-t*u[2])**2)-(ra+(rb-ra)*t)
    def E(s,c,r,k=.12,par=False):
        for m in((1,-1) if par else (1,)): s._u(s.elip((c[0]*m,c[1],c[2]),r),k)
        return s
    def C(s,a,b,ra,rb,k=.12,par=False):
        for m in((1,-1) if par else (1,)): s._u(s.caps((a[0]*m,a[1],a[2]),(b[0]*m,b[1],b[2]),ra,rb),k)
        return s
    def quita(s,c,r,k=.06,par=False):
        for m in((1,-1) if par else (1,)): s._r(s.elip((c[0]*m,c[1],c[2]),r),k)
        return s
    def raja(s,a,b,ra,rb,k=.05,par=False):
        for m in((1,-1) if par else (1,)): s._r(s.caps((a[0]*m,a[1],a[2]),(b[0]*m,b[1],b[2]),ra,rb),k)
        return s
    def malla(s,m,P=None):
        v,f,_,_=marching_cubes(s.d,0,spacing=(s.h,)*3);v+=s.lo;o=malla('sdf',v.tolist(),f[:,::-1].tolist(),m);o.parent=P;return o
def piel(n,c,c2,esc_=9,esca=0,r=.5,sub=.12):
    """Piel con manchas; con esca, relieve de escamas."""
    M=mat(n,c,r,0,.25,esc_,c2,coat=.15);t=M.node_tree;b=t.nodes['Principled BSDF'];b.inputs['Subsurface Weight'].default_value=sub;b.inputs['Subsurface Radius'].default_value=(.12,.05,.03);b.inputs['Subsurface Scale'].default_value=.12
    if not esca:
        no2=t.nodes.new('ShaderNodeTexNoise');no2.inputs['Scale'].default_value=34;no2.inputs['Detail'].default_value=6;bu=t.nodes.new('ShaderNodeBump');bu.inputs['Strength'].default_value=.55;bu.inputs['Distance'].default_value=.02;t.links.new(no2.outputs[0],bu.inputs['Height']);t.links.new(b.inputs['Normal'].links[0].from_socket,bu.inputs['Normal']);t.links.new(bu.outputs[0],b.inputs['Normal'])
    if esca:
        co=t.nodes.new('ShaderNodeTexCoord');vo=t.nodes.new('ShaderNodeTexVoronoi');vo.feature='DISTANCE_TO_EDGE';vo.inputs['Scale'].default_value=esca;ra=t.nodes.new('ShaderNodeValToRGB');ra.color_ramp.elements[1].position=.16
        bu=t.nodes.new('ShaderNodeBump');bu.inputs['Strength'].default_value=.75;bu.inputs['Distance'].default_value=.03;t.links.new(co.outputs['Object'],vo.inputs['Vector']);t.links.new(vo.outputs[0],ra.inputs[0]);t.links.new(ra.outputs[0],bu.inputs['Height']);t.links.new(bu.outputs[0],b.inputs['Normal'])
        ba=b.inputs['Base Color'].links[0].from_socket;mx=t.nodes.new('ShaderNodeMix');mx.data_type='RGBA';mx.blend_type='MULTIPLY';mx.inputs[0].default_value=.65;t.links.new(ba,mx.inputs[6]);t.links.new(ra.outputs[0],mx.inputs[7]);t.links.new(mx.outputs[2],b.inputs['Base Color'])
    return M
def esfera(c,r,m,P,e=(1,1,1)):
    bpy.ops.mesh.primitive_uv_sphere_add(radius=r,segments=48,ring_count=32,location=c);o=bpy.context.object;o.data.materials.append(m);o.parent=P;o.scale=e
    for p in o.data.polygons:p.use_smooth=True
    return o
def ojos(c,r,iris,P,mira=(0,-1,-.05),pup=(.35,.35),blanco=(.8,.77,.66)):
    B=mat('ob',blanco,.15,coat=1);I=mat('oi',iris,.2,emi=.5,coat=1);N=mat('on',(.004,.004,.004),.1,coat=1)
    for s in(-1,1):
        p=Vector((c[0]*s,c[1],c[2]));d=Vector((mira[0]*s,mira[1],mira[2])).normalized();esfera(p,r,B,P);q=d.to_track_quat('Z','Y')
        for k,m,e in((.62,I,(1,1,.55)),(.9,N,(pup[0],pup[1],.22))):
            o=esfera(p+d*r*(.62 if k<.8 else .86),r*(.72 if k<.8 else .8),m,P,e);o.rotation_mode='QUATERNION';o.rotation_quaternion=q
def diente(p,d,l,r,P,m=None): pincho(p,d,r,l,m or HUESO,P)
def hombreras(P,m,m2,x=1.12,z=-1.35,r=.72,pin=3,y=.05):
    """Hombreras del color del equipo, con ribete y púas."""
    for s in(-1,1):
        Q0=vacio((s*x,y,z),(math.radians(8),s*math.radians(26),0));Q0.parent=P;Q0.scale=(1.1,1.05,1)
        for k,(e,mm) in enumerate(((1,m),(.8,m2))):
            pf=[(r*e*math.cos(a),r*e*math.sin(a)*.78) for a in [math.radians(g) for g in range(0,91,6)]];pf[-1]=(.001,pf[-1][1]);o=torno('ho',pf,mm,72);o.parent=P;o.location=(s*(x+.02*k),y-.02*k,z+.20*k);o.rotation_euler=(math.radians(8),s*math.radians(26),0);o.scale=(1.1,1.05,1);o.modifiers.new('g','SOLIDIFY').thickness=.05
            bo=torno('bo',[(r*e-.03,-.05),(r*e+.05,-.04),(r*e+.05,.05),(r*e-.03,.06)],ACERO,72);bo.parent=o.parent;bo.location=o.location;bo.rotation_euler=o.rotation_euler;bo.scale=o.scale
        for i in range(pin):
            a=math.radians(-62+124*i/max(1,pin-1)) if pin>1 else 0;b_=math.radians(50);d_=Vector((math.cos(b_)*math.cos(a)*s,math.cos(b_)*math.sin(a),math.sin(b_)*.95));q_=pincho((d_.x*r*.98,d_.y*r*.98,d_.z*r*.8),d_,.11,.5,ACERO,o);q_.parent=None;q_.parent=Q0
def peto(P,m,m2,z=-2.1,a=1.05):
    o=esfera((0,.12,z),1,m,P,(a,.66,1.0));t=torno('cu',[(.60,-.08),(.70,-.03),(.68,.08),(.58,.1)],m2,72);t.parent=P;t.location=(0,.1,z+.86);t.scale=(1.0,.85,1)
def gorro(P,c,r,m,m2,corte=.05,ang=-14,pin=3,visera=True):
    """Casco abierto: media cáscara del color del equipo, franja y púas."""
    n1,n2=40,96;v=[];f=[]
    for i in range(n1+1):
        for j in range(n2):
            th=math.pi*.56*i/n1;ph=2*math.pi*j/n2;v.append((r[0]*math.sin(th)*math.cos(ph),r[1]*math.sin(th)*math.sin(ph),r[2]*math.cos(th)))
    for i in range(n1):
        for j in range(n2): f.append((i*n2+j,(i+1)*n2+j,(i+1)*n2+(j+1)%n2,i*n2+(j+1)%n2))
    Q=vacio(c,(math.radians(ang),0,0),1);Q.parent=P;o=malla('go',v,f,m);o.parent=Q;s=o.modifiers.new('g','SOLIDIFY');s.thickness=.06;s.offset=1
    th=math.pi*.56;b=[(1.03*r[0]*math.sin(th)*math.cos(a),1.03*r[1]*math.sin(th)*math.sin(a),r[2]*math.cos(th)) for a in [2*math.pi*k/24 for k in range(25)]];tubo(b,.055,ACERO,Q)
    fr=[(0,-r[1]*1.05*math.sin(a),r[2]*1.05*math.cos(a)) for a in [math.radians(g) for g in range(-96,97,8)]];w=malla('fr',[(x,y,z) for _,y,z in fr for x in(-.12,.12)],[(2*i,2*i+1,2*i+3,2*i+2) for i in range(len(fr)-1)],m2);w.parent=Q;w.modifiers.new('g','SOLIDIFY').thickness=.04
    for i in range(pin):
        a=math.radians(-50+i*100/max(1,pin-1));pincho((0,-r[1]*1.06*math.sin(a),r[2]*1.06*math.cos(a)),(0,-math.sin(a),math.cos(a)),.1,.4,ACERO,Q)
def escena(c1,c2,mm=52,z=-.35,y=-7.4,esc_=(0,-1,-.1)):
    cielo((.04,.05,.08),.35);bpy.ops.mesh.primitive_plane_add(size=60,location=(0,9,0),rotation=(math.pi/2,0,0));bpy.context.object.data.materials.append(mat('fondo',tuple(.02+.26*x for x in c1),.9,0,0,3,tuple(.006+.06*x for x in c1)))
    luz((-4,3.2,2.6),(0,0,0),1500,1,(1,.62,.35));luz((4.4,2.8,2),(0,0,0),1500,1,(.45,.68,1));luz((-3.4,-5,4),(0,0,-.2),560,.8,(1,.9,.8));luz((3.5,-5,-1),(0,0,-.4),35,3,(.7,.8,1));luz((0,6,1),(0,9,.4),420,3);camara((0,y,.1),(0,0,z),mm,esc_,2.8,480,480)
def mezcla(M,fac,B):
    """Pone el acabado B sobre el material M donde fac(t) vale 1."""
    t=M.node_tree;out=next(n for n in t.nodes if n.type=='OUTPUT_MATERIAL');a=out.inputs[0].links[0].from_socket;mx=t.nodes.new('ShaderNodeMixShader');t.links.new(a,mx.inputs[1]);t.links.new(B(t),mx.inputs[2]);t.links.new(fac(t),mx.inputs[0]);t.links.new(mx.outputs[0],out.inputs[0])
def acabado(c,r,m=0,coat=0):
    def B(t):
        b=t.nodes.new('ShaderNodeBsdfPrincipled');b.inputs['Base Color'].default_value=(*c,1);b.inputs['Roughness'].default_value=r;b.inputs['Metallic'].default_value=m;b.inputs['Coat Weight'].default_value=coat;return b.outputs[0]
    return B
def mancha(esc_,a,b,est=(1,1,1),des=0,rug=.55):
    def f(t):
        g=t.nodes.new('ShaderNodeNewGeometry');m=t.nodes.new('ShaderNodeMapping');m.inputs['Scale'].default_value=est;m.inputs['Location'].default_value=(des,des*1.7,des*.6);n=t.nodes.new('ShaderNodeTexNoise');n.inputs['Scale'].default_value=esc_;n.inputs['Detail'].default_value=7;n.inputs['Roughness'].default_value=rug
        r=t.nodes.new('ShaderNodeMapRange');r.inputs[1].default_value=a;r.inputs[2].default_value=b;t.links.new(g.outputs['Position'],m.inputs[0]);t.links.new(m.outputs[0],n.inputs['Vector']);t.links.new(n.outputs[0],r.inputs[0]);return r.outputs[0]
    return f
def gotas(esc_,r0,des=0):
    def f(t):
        g=t.nodes.new('ShaderNodeNewGeometry');m=t.nodes.new('ShaderNodeMapping');m.inputs['Location'].default_value=(des,des,des);v=t.nodes.new('ShaderNodeTexVoronoi');v.inputs['Scale'].default_value=esc_;c=t.nodes.new('ShaderNodeSeparateColor');k=t.nodes.new('ShaderNodeMath');k.operation='MULTIPLY_ADD';k.inputs[1].default_value=r0*2;k.inputs[2].default_value=-r0
        l=t.nodes.new('ShaderNodeMath');l.operation='LESS_THAN';t.links.new(g.outputs['Position'],m.inputs[0]);t.links.new(m.outputs[0],v.inputs['Vector']);t.links.new(v.outputs['Color'],c.inputs[0]);t.links.new(c.outputs[0],k.inputs[0]);t.links.new(v.outputs['Distance'],l.inputs[0]);t.links.new(k.outputs[0],l.inputs[1]);return l.outputs[0]
    return f
SANGRE=acabado((.16,.002,.003),.14,0,.8)
def ensangrienta(n=1.):
    """Charcos, regueros y salpicaduras sobre todo menos los ojos y el fondo."""
    d=random.uniform(0,40)
    for M in list(bpy.data.materials):
        if not M.users or M.name.split('.')[0] in('ob','oi','on','fondo','negro','brillo') or not M.use_nodes: continue
        mezcla(M,mancha(1.5,.615-.045*n,.63-.045*n,(1,1,.8),d),SANGRE);mezcla(M,mancha(2.6,.64-.03*n,.65-.03*n,(3.4,3.4,.42),d+5),SANGRE);mezcla(M,gotas(9,.36*n,d),SANGRE);mezcla(M,gotas(21,.33*n,d+3),SANGRE)
def equipo(c1,c2):
    a,b=mat('c1',c1,.36,.15,.35,7,tuple(x*.5 for x in c1),coat=.4),mat('c2',c2,.45,.1,.3,9)
    for M in(a,b): mezcla(M,mancha(5,.63,.66,(.5,3,1.4),3,.75),acabado((.3,.29,.28),.38,1));mezcla(M,mancha(3,.62,.72,(1,1,1),9,.7),acabado((.03,.022,.018),.8))
    return a,b

def lagarto(c1,c2,tipo):
    m,m2=equipo(c1,c2);P=vacio((0,0,0),(math.radians(4),0,math.radians(-34)))
    if tipo in('eslizon','camaleon'):
        S=piel('pe',*(((.03,.32,.36),(.02,.55,.42)) if tipo=='eslizon' else ((.5,.4,.03),(.1,.35,.04))),7,26,.38)
        g=F((-1.3,-1.6,-1.9),(1.3,1.2,1.1)).E((0,.05,.1),(.52,.62,.46)).C((0,-.25,.02),(0,-1.02,-.12),.36,.2,.18).C((0,-.1,-.25),(0,-.85,-.36),.24,.13,.1).E((.36,-.14,.2),(.22,.26,.22),.1,True).C((.2,-.55,.24),(.12,-.95,.02),.07,.05,.08,True).C((0,.25,-.2),(0,.3,-1.9),.34,.46,.22)
        g.raja((-.5,-.55,-.2),(.5,-.55,-.2),.012,.012,.03).raja((.42,-.3,-.2),(.02,-1.25,-.235),.035,.03,.03,True).quita((.09,-1.17,.0),(.045,.05,.035),.03,True);g.malla(S,P)
        ojos((.47,-.24,.25),.18,(1,.45,.02),P,(.75,-.75,.05),(.16,.75))
        A=mat('cresta',(.85,.12,.02),.45,0,.2,10,(1,.5,.03))
        for i in range(9):
            a=math.radians(-28+i*17);h=.95-.05*abs(i-3)**1.4;tubo([(0,-.62*math.sin(a)*.4+.1,.42*math.cos(a)+.06),(0,.1+(.2+h*.9)*-math.sin(a)*-1*.9 if 0 else .1+h*math.sin(a),.1+(.42+h*.75)*math.cos(a))],.05,HUESO,P,[1,.2])
        pt=[(0,.1+r_*math.sin(math.radians(-32+q*8.2)),.1+(.1+r_*.92)*math.cos(math.radians(-32+q*8.2))) for q in range(19) for r_ in(.3,.98+.07*math.cos(q*math.pi))]
        w=malla('ab',pt,[(2*k,2*k+1,2*k+3,2*k+2) for k in range(18)],A);w.parent=P;w.modifiers.new('g','SOLIDIFY').thickness=.05
        hombreras(P,m,m2,.92,-1.16,.6,2);peto(P,m,m2,-1.98,1.0);escena(c1,c2,82,.0,-7.4,(-.3,-.8,.1))
    else:
        k=tipo=='kroxigor';S=piel('pe',(.03,.17,.2) if not k else (.05,.14,.06),(.05,.3,.27) if not k else (.12,.2,.05),6,15 if not k else 11,.42)
        g=F((-1.7,-2.2,-2.4),(1.7,1.5,1.3),170).E((0,.1,.0),(.68,.72,.58)).C((0,-.35,.0),(0,-1.42,-.1),.5,.31,.2).E((0,-1.52,-.02),(.34,.24,.24),.12).C((0,-.0,-.52),(0,-1.2,-.78),.4,.2,.12).C((.48,-.18,.42),(.3,-.95,.24),.15,.08,.07,True).E((.52,.02,-.32),(.24,.4,.3),.15,True).C((0,.35,-.3),(0,.5,-2.3),.72,1.0,.3)
        g.raja((.62,-.1,-.42),(.33,-1.0,-.44),.05,.12,.05,True).quita((0,-1.15,-.47),(.36,.75,.15),.06).quita((.14,-1.72,.06),(.06,.07,.05),.03,True).quita((.5,-.5,.22),(.15,.2,.1),.06,True);g.malla(S,P)
        esfera((0,-.85,-.52),.3,mat('len',(.5,.05,.06),.3,coat=.8),P,(.75,1.9,.35))
        ojos((.45,-.5,.21),.115,(1,.62,.02) if not k else (1,.18,.02),P,(.6,-.8,.0),(.16,.85),(.8,.5,.05))
        for s in(-1,1):
            for i in range(8):
                t=i/7;diente((s*(.43-.17*t),-.72-.86*t,-.33+.02*math.sin(i)),(s*.12,-.1,-1),.2+.09*(i%2),.055,P)
                if i<7: diente((s*(.31-.17*t),-.62-.66*t,-.58-.07*t),(s*.15,-.05,1),.17+.06*((i+1)%2),.05,P)
        for i in range(8):
            a=math.radians(-20+i*20);pincho((0,.12+.7*math.sin(a),.56*math.cos(a)-.02),(0,math.sin(a),math.cos(a)),.13,.5-.03*i if not k else .36,HUESO,P)
        for s in(-1,1):
            for i in range(4): pincho((s*(.52+.03*i),-.02+.2*i,.32-.17*i),(s,.35,.35-.1*i),.09,.3,HUESO,P)
        if k:
            for s in(-1,1): tubo([(s*.45,.25,.35),(s*.95,.45,.7),(s*1.15,.2,1.15)],.17,HUESO,P,[1,.75,.05])
        hombreras(P,m,m2,1.42,-1.2,.92,3);peto(P,m,m2,-2.0,1.45);escena(c1,c2,70 if not k else 63,-.16 if not k else .02,-7.8,(-.7,-1,.1))
def orco(c1,c2,tipo):
    m,m2=equipo(c1,c2);P=vacio((0,0,0),(math.radians(3),0,math.radians(-26)));G=tipo=='grandote'
    S=piel('pe',(.035,.13,.02) if not G else (.03,.075,.02),(.085,.21,.035) if not G else (.06,.13,.035),5,0,.6,.06)
    g=F((-1.7,-1.6,-2.3),(1.7,1.3,1.2),170).E((0,.05,.12),(.66,.72,.6)).C((.54,-.42,.3),(.02,-.76,.1),.17,.16,.08,True).E((.66,-.0,-.42),(.2,.34,.3),.16,True).E((0,-.38,-.5),(.62 if not G else .72,.52,.36),.16).E((.42,-.38,-.14),(.24,.24,.2),.12,True).E((0,-.72,-.12),(.17,.2,.17),.08).E((.13,-.72,-.18),(.1,.12,.09),.05,True).E((0,-.8,-.62),(.34,.18,.16),.14).C((.62,.05,.05),(1.22,.2,.32),.17,.03,.1,True).C((0,.3,-.4),(0,.4,-2.3),.66,.95,.3)
    g.raja((-.4,-.86,-.44),(.4,-.86,-.44),.035,.035,.06).quita((.25,-.74,-.0),(.14,.15,.07),.04,True).quita((.075,-.93,-.2),(.04,.06,.035),.02,True).raja((.74,-.02,.08),(1.05,.1,.24),.06,.02,.05,True).raja((.2,-.72,.24),(.05,-.75,.12),.02,.02,.04,True);g.malla(S,P)
    ojos((.25,-.6,-.0),.08,(1,.35,.02),P,(.05,-1,-.05),(.32,.32),(.8,.35,.03))
    for s in(-1,1):
        diente((s*.27,-.86,-.5),(s*.25,-.35,1),.42 if not G else .6,.085,P);diente((s*.12,-.92,-.5),(s*.05,-.25,1),.17,.045,P)
    an=torno('aro',[(.1,-.02),(.12,0),(.1,.02),(.08,0),(.1,-.02)],ORO,32);an.parent=P;an.location=(1.05,.1,.02);an.rotation_euler=(math.pi/2,0,.3)
    if tipo=='lanzador':
        n=P;[tubo([(random.uniform(-.1,.1),.35+random.uniform(-.1,.2),.6),(random.uniform(-.2,.2),.6,1.1),(random.uniform(-.35,.35),1.1,.9+random.uniform(-.3,.3))],.035,NEGRO,P,[1,.8,.1]) for _ in range(70)]
        w=torno('ci',[(1,-.09),(1.05,-.04),(1.05,.05),(1,.1)],m,72);w.parent=P;w.location=(0,.03,.42);w.scale=(.56,.62,1.2);w.rotation_euler=(math.radians(-6),0,0)
    elif tipo!='linea': gorro(P,(0,.07,.2),(.84,.9,.7),m,m2,ang=-10,pin=3 if not G else 0)
    if G:
        for s in(-1,1): tubo([(s*.6,.05,.5),(s*1.15,.0,.68),(s*1.4,-.25,1.2)],.19,HUESO,P,[1,.8,.05])
    hombreras(P,m,m2,1.36 if not G else 1.5,-1.02,.86 if not G else 1.02,3);peto(P,m,m2,-1.92,1.4 if not G else 1.6);escena(c1,c2,70 if not G else 61,-.06 if not G else .02,-7.6,(-.2,-.8,.1))
def hebras(l,r,m,P,puntas=(1,.8,.1)):
    """Muchos pelos en una sola curva: l es una lista de recorridos."""
    c=bpy.data.curves.new('h','CURVE');c.dimensions='3D';c.bevel_depth=r;c.bevel_resolution=1;c.resolution_u=4
    for pts in l:
        s=c.splines.new('BEZIER');s.bezier_points.add(len(pts)-1)
        for i,q in enumerate(pts): b=s.bezier_points[i];b.co=q;b.handle_left_type=b.handle_right_type='AUTO';b.radius=puntas[min(i,len(puntas)-1)]
    o=bpy.data.objects.new('h',c);S.collection.objects.link(o);c.materials.append(m);o.parent=P;return o
def pelaje(o,m,P,n,largo,fuera,cae=(0,.5,-.7),r=.012):
    """Pelo corto repartido por la malla, menos donde fuera(v) sea cierto."""
    vs=o.data.vertices;l=[];top=max(vs,key=lambda v:v.co.z);MAL=top.normal.z<0;print('NORMAL',MAL)
    for _ in range(n*4):
        v=vs[random.randrange(len(vs))]
        if len(l)>=n: break
        if fuera(v.co): continue
        q=v.co.copy();d=-v.normal if MAL else v.normal;k=largo*random.uniform(.6,1.3);w=Vector(cae)+Vector([random.uniform(-.35,.35) for _ in range(3)]);l.append([q,q+(d*.6+w*.35)*k,q+(d*.6+w)*k])
    return hebras(l,r,m,P)
def melena(P,m,estilo,c=(0,.08,.2),r=(.52,.62,.56),n=420):
    l=[]
    for _ in range(n):
        if estilo=='cresta':
            a=math.radians(random.uniform(-52,100));h=random.uniform(.5,.75);q=Vector((random.uniform(-.07,.07),c[1]-r[1]*math.sin(-a) if 0 else c[1]+r[1]*math.sin(a),c[2]+r[2]*math.cos(a)));d=Vector((random.uniform(-.12,.12),math.sin(a)+.15,math.cos(a)));l.append([q,q+d*h*.5,q+d*h+Vector((0,.1,-.03))]);continue
        a=random.uniform(0,2*math.pi);b=random.uniform(.0,1.45);d=Vector((math.sin(b)*math.cos(a),math.sin(b)*math.sin(a),math.cos(b)))
        if d.y<-.35 and d.z<.86: continue
        q=Vector([c[i]+r[i]*d[i]*.98 for i in range(3)]);j=lambda k:Vector([random.uniform(-k,k) for _ in range(3)])
        if estilo=='largo': l.append([q,Vector((q.x*1.18,q.y*.9+.16,q.z+.02))+j(.05),Vector((q.x*1.3+.06*math.copysign(1,q.x),.32+.2*d.y,-.55))+j(.09),Vector((q.x*1.35+.12*math.copysign(1,q.x),.25+.25*d.y,-1.25))+j(.14)])
        elif estilo=='atras': l.append([q,q+d*.09+Vector((0,.14,.02))+j(.03),q+Vector((0,.5,-.1))+d*.05+j(.08)])
        elif estilo=='tieso': l.append([q,q+d*.2+j(.05),q+d*random.uniform(.35,.55)+j(.12)])
        elif estilo=='ralo':
            if random.random()<.75: continue
            l.append([q,q+d*.1+j(.05),q+Vector((d.x*.25,d.y*.2+.05,-.5))+j(.12)])
    if estilo=='coleta':
        for _ in range(220): x,y=random.gauss(0,.06),random.gauss(0,.06);l.append([(x,.3+y,.74),(x*2,.5+y*2,1.12),(x*5+.1,.95+y*2,1.0),(x*6+.25,1.15+y*2,.35)])
    return hebras(l,.021 if estilo!='largo' else .024,m,P,(1,1,.8,.15) if estilo=='largo' else (1,.8,.12))
def barba(P,m,largo=.9,n=380,c=(0,-.25,-.35),r=(.44,.42,.3)):
    l=[]
    for _ in range(n):
        a=random.uniform(-1.75,1.75);b=random.uniform(-.2,1);q=Vector((c[0]+r[0]*math.sin(a),c[1]-r[1]*math.cos(a),c[2]-r[2]*b));k=largo*(.45+.55*math.cos(a*.7))*random.uniform(.75,1.1)
        l.append([q,q+Vector((q.x*.15,-.13,-k*.45)),q+Vector((-q.x*.35+random.uniform(-.06,.06),-.1+random.uniform(-.08,.05),-k))])
    for s_ in(-1,1): l+=[[(s_*.03+random.uniform(-.02,.02),-.74,-.2),(s_*.2,-.76,-.28+random.uniform(-.04,.04)),(s_*random.uniform(.3,.42),-.62,-.62+random.uniform(-.1,.1))] for _ in range(50)]
    return hebras(l,.024,m,P,(1,1,.2))
def capa(P,m,z=-1.05):
    """Cuello de piel o de tela alrededor de los hombros."""
    l=[]
    for _ in range(900):
        a=random.uniform(0,2*math.pi);q=Vector((.95*math.cos(a)*random.uniform(.8,1.1),.15+.62*math.sin(a)*random.uniform(.8,1.1),z+random.uniform(-.12,.12)));l.append([q,q+Vector((math.cos(a)*.18,math.sin(a)*.14,.08)),q+Vector((math.cos(a)*.34,math.sin(a)*.28,-.12))+Vector([random.uniform(-.08,.08) for _ in range(3)])])
    hebras(l,.02,m,P)
def puntos(P,l,m=None):
    """Costuras: una raya con grapas."""
    m=m or NEGRO;l=[Vector(q) for q in l];tubo(l,.014,m,P)
    for a,b in zip(l,l[1:]):
        for k in(.25,.75): q=a.lerp(b,k);d=(b-a).normalized().cross(Vector((0,-1,0))).normalized()*.065;tubo([q-d+Vector((0,.02,0)),q+Vector((0,-.02,0)),q+d+Vector((0,.02,0))],.011,m,P)
def cara(c1,c2,o):
    """Cabezas humanoides. o: opciones de cada puesto."""
    g_=lambda k,d:o.get(k,d);m,m2=equipo(c1,c2);P=vacio((0,0,0),(math.radians(g_('cab',3)),0,math.radians(g_('gira',-24))));a=g_('ancho',1);j=g_('quijada',1);co=g_('cejas',1);na=g_('nariz',1);or_=g_('oreja',.12);hu=g_('hundida',0);bo=g_('boca',1)
    p1,p2=g_('piel',((.42,.2,.12),(.33,.12,.07)));SK=piel('pe',p1,p2,5,g_('esca',0),.5,.1)
    g=F((-1.7,-1.5,-2.3),(1.7,1.3,1.2),165).E((0,.08,.2),(.52*a,.62,.56)).E((0,-.24,-.27),(.36*a*j,.38,.36),.14).E((0,-.5,-.55*(.9+.1*j)),(.17*j,.14,.13),.1).E((.33*a,-.4,-.02),(.15,.15,.11),.08,True)
    g.C((.4*a,-.42,.29+.05*co),(.05,-.62,.17),.08+.05*co,.07+.05*co,.06,True).C((0,-.56,.14),(0,-.66-.12*na,-.07-.05*(na-1)),.06*na,.085*na,.05).E((.07*na,-.63-.05*na,-.09),(.055*na,.075,.05*na),.03,True)
    if or_: g.C((.49*a,.02,.04),(.49*a+or_*.8,.16+.2*or_,.08+or_*g_('orejaz',.75)),.11+.07*min(or_,.6),.025,.06,True).raja((.56*a,-.04,.05),(.49*a+or_*.65,.1+.17*or_,.07+or_*.6*g_('orejaz',.75)),.05,.015,.03,True)
    cu=g_('cuello',1);g.C((0,.14,-.35),(0,.25,-1.9),.33*cu,.6*cu,.16).C((.2,-.08,-.5),(.07,-.22,-1.25),.09,.08,.08,True)
    if hu: g.quita((.36*a,-.42,-.27),(.14,.2,.2*hu),.1,True).quita((.4*a,-.35,.32),(.1,.16,.12),.1,True)
    g.quita((.2*a,-.67,.07),(.14,.16,.085),.05,True)
    for s_ in(-1,1): g.raja((s_*.1,-.72,-.03),(s_*.27*a,-.62,-.36),.012,.012,.05)
    if bo: g.quita((0,-.68,-.35),(.25*a,.3,.13*bo),.04)
    else: g.raja((-.2*a,-.68,-.33),(.2*a,-.68,-.33),.018,.018,.04)
    for q,w in g_('bultos',()): g.E(q,(w,w,w),.05)
    ob=g.malla(SK,P)
    if bo:
        esfera((0,-.42,-.35),.2,mat('boc',(.05,.003,.004),.4,coat=.6),P,(1.15*a,.9,.8))
        for i in range(9):
            x=-.2+.05*i;x*=a;y=-.66+1.4*x*x/a;k=g_('colm',0) if i in(2,6) else 0;di=g_('dien',.1)
            if i in g_('falta',()): continue
            diente((x,y,-.35+.115*bo),(0,-.05,-1),di+k,.032,P,BLANCO if di<.12 else HUESO);
            if i%8: diente((x*.93,y+.02,-.35-.12*bo),(0,-.05,1),di*.85+(g_('colmb',0) if i in(2,6) else 0),.03+(.03 if g_('colmb',0) and i in(2,6) else 0),P,BLANCO if di<.12 else HUESO)
    elif g_('colm',0):
        for s_ in(-1,1): diente((s_*.1,-.68,-.31),(0,-.1,-1),g_('colm',0),.03,P,BLANCO)
    if g_('colmb',0) and not bo:
        for s_ in(-1,1): diente((s_*.16,-.62,-.34),(s_*.2,-.4,1),g_('colmb',0),.06,P)
    ojos((.2*a,-.5,.075),.095,g_('ojo',(.25,.4,.6)),P,(.04,-1,-.04),g_('pup',(.36,.36)),g_('blanco',(.8,.74,.66)))
    if g_('parpado',1):
        for s_ in(-1,1): esfera((s_*.2*a,-.49,.115),.104,SK,P,(1.08,1,.72)).rotation_euler=(math.radians(14),s_*math.radians(-20),0)
    if g_('cicatriz',1):
        CI=mat('cic',(.3,.03,.025),.35,coat=.5);x=g_('cicatriz',1);tubo([(x*.33*a,-.56,.36),(x*.24*a,-.66,.2)],.017,CI,P,[.4,1]);tubo([(x*.24*a,-.665,-.04),(x*.31*a,-.6,-.22),(x*.3*a,-.52,-.4)],.018,CI,P,[1,1,.3])
    if g_('pintura',None):
        PI=mat('pin',g_('pintura',None),.5);
        for M in(SK,):
            def fz(t):
                q=t.nodes.new('ShaderNodeTexCoord');sp=t.nodes.new('ShaderNodeSeparateXYZ');t.links.new(q.outputs['Object'],sp.inputs[0]);mr=t.nodes.new('ShaderNodeMapRange');u=t.nodes.new('ShaderNodeMath');u.operation='SUBTRACT';u.inputs[1].default_value=.07;ab=t.nodes.new('ShaderNodeMath');ab.operation='ABSOLUTE';t.links.new(sp.outputs[2],u.inputs[0]);t.links.new(u.outputs[0],ab.inputs[0]);mr.inputs[1].default_value=.105;mr.inputs[2].default_value=.085;t.links.new(ab.outputs[0],mr.inputs[0]);return mr.outputs[0]
            mezcla(M,fz,acabado(g_('pintura',None),.55))
    pe=mat('pel',g_('pelo',(.02,.015,.012)),.72);R=(.53*a,.63,.57)
    for e in g_('melena','').split(): melena(P,pe,e,r=R)
    if g_('barba',0): barba(P,pe,g_('barba',0),r=(.42*a*j,.42,.3))
    if g_('casco',0): gorro(P,(0,.08,.27),(.66*a,.76,.58),m,m2,ang=g_('cascoang',-8),pin=g_('pin',3))
    if g_('cinta',0):
        w=torno('ci',[(1,-.07),(1.05,-.03),(1.05,.05),(1,.09)],m2,72);w.parent=P;w.location=(0,.07,.37);w.scale=(.52*a,.63,1.1);w.rotation_euler=(math.radians(-8),0,0)
    if g_('cuernos',0):
        k=g_('cuernos',0)
        for s_ in(-1,1): tubo([(s_*.5*a,.08,.52),(s_*(.5*a+.4*k),.06,.66),(s_*(.5*a+.62*k),-.12,.66+.55*k)],.13+.03*k,HUESO,P,[1,.8,.05])
    if g_('extra',None): o['extra'](P,m,m2,pe)
    x=g_('hombro',1);hombreras(P,m,m2,1.0*x,-1.05,.7*x,g_('pinh',3)) if g_('hombro',1) else None;peto(P,m,m2,-1.9,1.05*max(x,.9));escena(c1,c2,g_('mm',80),g_('cz',-.08),-7.4,(-.2,-.7,.1))
def bestia(c1,c2,o):
    """Cabezas con hocico: lobos, ratas, cabras, toros y demonios."""
    g_=lambda k,d:o.get(k,d);m,m2=equipo(c1,c2);P=vacio((0,0,0),(math.radians(g_('cab',4)),0,math.radians(g_('gira',-36))));L=g_('hocico',.85);w=g_('morro',.18);a=g_('ancho',1);ab=g_('abre',.3);or_=g_('oreja',.5);y1=-.35-L
    p1,p2=g_('piel',((.12,.08,.06),(.05,.035,.03)));SK=piel('pe',p1,p2,6,0,.55,.05)
    g=F((-1.7,-2.0,-2.3),(1.7,1.4,1.4),170).E((0,.1,.1),(.56*a,.64,.55)).C((0,-.3,.02),(0,y1,-.12),.36*a,w,.18).C((0,-.05,-.36),(0,y1+.16,-.36-ab),.27*a,w*.66,.12).E((.36*a,-.25,-.05),(.2,.26,.2),.12,True).C((.42*a,-.36,.33),(.08,-.68,.2),.12,.07,.07,True).C((0,.25,-.3),(0,.35,-2.2),.5,.85*a,.25)
    if g_('orejar',0): g.E((.5*a,.12,.6),(.3,.1,.33),.06,True).quita((.52*a,.0,.62),(.2,.09,.23),.04,True)
    elif or_: g.C((.36*a,.16,.45),(.36*a+or_*g_('orejax',.35),.2,.45+or_*g_('orejaz',1)),.17,.03,.06,True).raja((.37*a,.03,.5),(.36*a+or_*.8*g_('orejax',.35),.12,.45+or_*.8*g_('orejaz',1)),.08,.02,.04,True)
    g.quita((0,y1+L*.35,-.25-ab*.55),(w*1.0+.06,L*.72,.07+ab*.33),.05).quita((w*.5,y1-w*.86,-.06),(.045,.07,.035),.03,True).quita((.28*a,-.6,.17),(.13,.12,.075),.05,True)
    for i in range(4): g.raja((-w*.7,y1+.15+.13*i,.02+.045*i),(w*.7,y1+.15+.13*i,.02+.045*i),.012,.012,.04)
    ob=g.malla(SK,P)
    if g_('trufa',1): esfera((0,y1-w*.62,-.02),w*.62,mat('tru',(.012,.01,.01),.2,coat=1),P,(1.15,.8,.75))
    esfera((0,y1+L*.45,-.27-ab*.8),.17,mat('len',(.42,.03,.045),.25,coat=.9),P,(w*4.2,L*2.3,.35))
    for s_ in(-1,1):
        for i in range(8):
            t=i/7;x=(w*.85+(.27*a-w*.85)*t);y=y1+.02+L*.72*t;z=-.21+.01*i-(.0 if not g_('trufa',1) else 0);k=.3 if i==1 else .12+.05*(i%2)
            if g_('dientes',1)==2:
                if i==0: diente((s_*.045,y1+.0,-.2),(0,-.1,-1),.36,.06,P)
                continue
            if g_('dientes',1)==3: k*=.55
            diente((s_*x,y,z),(s_*.12,-.1,-1),k*g_('dl',1),.045,P)
            if i<7: diente((s_*x*.72,y+.17,-.29-ab*(1-.72*t)),(s_*.15,-.05,1),(k*.85 if i!=0 else .26)*g_('dl',1),.04,P)
    ojos((.29*a,-.49,.17),.095,g_('ojo',(1,.5,.03)),P,(.35,-.95,-.02),g_('pup',(.3,.3)),(.7,.45,.1))
    PE=mat('pel',g_('pelo',(.09,.06,.045)),.55);n=g_('pelaje',5200)
    if n: pelaje(ob,PE,P,n,g_('largo',.2),lambda v:v.y<g_('limpio',-.62) and v.z>-.9 or v.z<-1.5 or abs(abs(v.x)-.29*a)<.13 and -.75<v.y<-.36 and abs(v.z-.17)<.12)
    if g_('barba',0): hebras([[(random.uniform(-.1,.1),y1+.3+random.uniform(-.1,.1),-.5-ab),(random.uniform(-.1,.1),y1+.25,-.8-ab),(random.uniform(-.06,.06),y1+.35,-1.0-ab-random.uniform(0,.25))] for _ in range(120)],.018,PE,P)
    cu=g_('cuernos','')
    for s_ in(-1,1):
        if cu=='toro': tubo([(s_*.45*a,.1,.42),(s_*1.0,.05,.55),(s_*1.38,-.25,.8),(s_*1.35,-.6,1.2)],.2,HUESO,P,[1,.85,.5,.04])
        if cu=='cabra': tubo([(s_*.28,-.1,.55),(s_*.5,.2,1.0),(s_*.85,.5,.85),(s_*1.0,.35,.4),(s_*1.05,.0,.35)],.16,HUESO,P,[1,.9,.7,.45,.05])
        if cu=='alto': tubo([(s_*.28,-.08,.5),(s_*.55,.1,.95),(s_*.5,.05,1.35)],.17,HUESO,P,[1,.7,.05])
        if g_('bigotes',0): hebras([[(s_*w*.8,y1+.08,-.08),(s_*(w+.3),y1-.05,-.02+q),(s_*(w+.62),y1+.05,-.1+2.2*q)] for q in(-.1,-.04,.03,.09)],.008,BLANCO,P)
    if g_('aro',0): an=torno('aro',[(.13,-.03),(.16,0),(.13,.03),(.1,0),(.13,-.03)],ORO,40);an.parent=P;an.location=(0,y1-w*.95,-.2);an.rotation_euler=(math.pi/2-.2,0,0)
    CI=mat('cic',(.3,.03,.025),.35,coat=.5)
    for q in range(3): tubo([(-.3-.07*q,-.62+.08*q,.02-.02*q),(-.33-.06*q,-.5+.08*q,-.28-.02*q)],.017,CI,P,[.4,1.2])
    if g_('extra',None): o['extra'](P,m,m2,PE)
    x=g_('hombro',1.15);hombreras(P,m,m2,1.08*x,-1.12,.76*x,3);peto(P,m,m2,-1.95,1.12*x);escena(c1,c2,g_('mm',70),g_('cz',-.08),-7.7,(-.4,-.9,.1))
def yelmo(c1,c2,o):
    """Guerreros con el casco cerrado."""
    g_=lambda k,d:o.get(k,d);m,m2=equipo(c1,c2);P=vacio((0,0,0),(math.radians(4),0,math.radians(-28)));M=g_('metal',None) or m
    g=F((-1.2,-1.4,-1.2),(1.2,1.2,1.2),190).E((0,.05,.12),(.66,.72,.66)).C((0,-.05,-.1),(0,-.12,-.62),.58,.46,.1).E((0,-.62,-.2),(.24,.26,.42),.14)
    if g_('tipo','caos')=='caos':
        g.C((.5,-.42,.34),(.05,-.82,.1),.09,.08,.05,True).raja((.44,-.68,.17),(.13,-.9,.0),.06,.085,.02,True).C((0,-.72,.72),(0,-.9,-.05),.06,.075,.03)
        for i in range(4): g.raja((.1+.1*i,-.95+.05*i,-.3),(.09+.08*i,-.9+.06*i,-.55),.022,.022,.02,True)
    else:
        g.raja((.62,-.42,.13),(.04,-.88,.13),.075,.075,.02,True).C((0,-.72,.65),(0,-.93,-.6),.05,.05,.03)
        for i in range(3):
            for k in range(3): g.quita((.14+.11*i,-.84+.05*i,-.22-.13*k),(.03,.12,.03),.01,True)
    ob=g.malla(M,P);esfera((0,-.02,.1),.58,NEGRO,P,(1,1.05,1))
    if 1:
        e=mat('brillo',g_('ojo',(1,.05,.01)),emi=9)
        for s_ in(-1,1): esfera((s_*.27,-.7 if g_('tipo','caos')=='caos' else -.6,.07 if g_('tipo','caos')=='caos' else .12),.075 if g_('tipo','caos')=='caos' else .05,e,P,(1.4,.6,.7))
    bo=torno('bo',[(.54,-.05),(.62,-.03),(.62,.05),(.54,.07)],ACERO,72);bo.parent=P;bo.location=(0,-.1,-.68);bo.scale=(.92,.98,1)
    for y,z in((-.3,.72),(.05,.8),(.4,.7)) if g_('pin',1) else(): pincho((0,y,z-.02),(0,y,z),.1,.4,ACERO,P)
    k=g_('cuernos',1)
    for s_ in((-1,1) if k==1 else (1,) if k==2 else ()): tubo([(s_*.55,.05,.42),(s_*1.0,.05,.62),(s_*1.2,-.2,1.2)],.17,HUESO,P,[1,.8,.05])
    if g_('pluma',0): hebras([[(random.uniform(-.06,.06),.05+random.uniform(-.1,.1),.74),(random.uniform(-.14,.14),.3+random.uniform(-.1,.1),1.2),(random.uniform(-.25,.25),.8+random.uniform(-.15,.15),1.05),(random.uniform(-.3,.3),1.0,.3+random.uniform(-.3,.2))] for _ in range(380)],.022,mat('plu',c2,.6),P,(1,1,.9,.2))
    if g_('extra',None): o['extra'](P,m,m2,None)
    x=g_('hombro',1.2);hombreras(P,m,m2,1.05*x,-1.12,.78*x,3);peto(P,m,m2,-1.95,1.15*x);escena(c1,c2,g_('mm',70),g_('cz',0),-7.5,(-.2,-.8,.1))

# ---------- Extras ----------
def sombrero(P,m,m2,pe):
    t=torno('so',[(.62,.0),(.66,.05),(.6,.12),(.52,.5),(.6,1.0),(.66,1.08),(.001,1.1)],m,72);t.parent=P;t.location=(0,.1,.42);t.scale=(1,1.08,.95);t.rotation_euler=(math.radians(-8),0,0)
    for z,r in((.08,.67),(1.0,.63)): b=torno('ri',[(r,-.04),(r+.05,0),(r,.05),(r-.04,0)],ORO,72);b.parent=t;b.location=(0,0,z)
    pincho((0,-.56,.55),(0,-1,.1),.16,.2,ORO,t)
def tuercas(P,m,m2,pe):
    for s_ in(-1,1): t=torno('tu',[(.001,.3),(.12,.3),(.12,.2),(.06,.2),(.06,0)],HIERRO,8);t.parent=P;t.location=(s_*.34,.12,-.72);t.rotation_euler=(0,s_*math.pi/2,0)
    puntos(P,[(-.42,-.36,.52),(-.15,-.53,.5),(.2,-.52,.46),(.45,-.34,.5)]);puntos(P,[(.42,-.5,-.02),(.45,-.36,-.28),(.34,-.4,-.5)])
def costuras(P,m,m2,pe): puntos(P,[(-.36,-.48,.42),(-.2,-.62,.3),(-.05,-.66,.36)]);puntos(P,[(.3,-.52,-.1),(.4,-.36,-.3)])
def gafas(P,m,m2,pe):
    for s_ in(-1,1):
        t=torno('ga',[(.12,0),(.17,.0),(.17,.12),(.12,.14)],ORO,40);t.parent=P;t.location=(s_*.21,-.38,.48);t.rotation_euler=(math.radians(72),0,0);v=esfera((s_*.21,-.46,.505),.12,mat('vid',(.05,.2,.1),.05,coat=1),P,(1,.4,1))
    w=torno('ci',[(1,-.05),(1.04,0),(1,.05)],CUERO,72);w.parent=P;w.location=(0,.09,.46);w.scale=(.5,.55,1)
def bomba(P,m,m2,pe):
    b=esfera((-1.0,-.75,-.62),.36,mat('bom',(.02,.02,.022),.3,.6,.2,12),P);tubo([(-1.0,-.75,-.27),(-.95,-.78,-.05),(-.78,-.8,.05)],.03,CUERO,P);esfera((-.77,-.8,.07),.06,mat('brillo',(1,.5,.08),emi=30),P)
    luz((-1.4,-1.6,.4),(-.6,-.5,.1),25,.2,(1,.5,.15));gafas(P,m,m2,pe)
def cadena(P,m,m2,pe):
    b=esfera((-1.05,-.65,.55),.3,HIERRO,P)
    for i in range(16): d=Vector((math.sin(i*2.4)*math.sqrt(1-(1-2*(i+.5)/16)**2),math.cos(i*2.4)*math.sqrt(1-(1-2*(i+.5)/16)**2),1-2*(i+.5)/16));pincho(Vector((-1.05,-.65,.55))+d*.29,d,.05,.2,ACERO,P)
    for i in range(6):
        t=torno('es',[(.07,-.02),(.09,0),(.07,.02),(.05,0),(.07,-.02)],ACERO,24);t.parent=P;t.location=(-1.05+.02*i,-.62+.03*i,.16-.13*i);t.rotation_euler=(math.pi/2,0,math.pi/2*(i%2));t.scale=(1,1.4,1)
def alas(P,m,m2,pe):
    for s_ in(-1,1):
        w=malla('al',[(s_*x,.45+y,z) for x,y,z in((.35,0,.0),(.8,.15,.9),(1.5,.25,1.05),(1.35,.2,.45),(1.55,.25,.1),(1.1,.15,-.1),(1.0,.12,-.5),(.6,.05,-.45))],[(0,1,2,3),(0,3,4,5),(0,5,6,7)],mat('tel',(.2,.12,.06),.8,0,.5,9),False);w.parent=P;w.modifiers.new('g','SOLIDIFY').thickness=.03
        for q in((.8,.9,.15),(1.5,1.05,.25),(1.55,.1,.25),(1.0,-.5,.12)): tubo([(s_*.35,.44,0),(s_*q[0],.43+q[2],q[1])],.03,HUESO,P,[1,.5])
def motosierra(P,m,m2,pe):
    b=malla('es',[(x,y,z) for y in(-.05,.05) for x,z in((-.14,0),(.14,0),(.14,1.2),(.0,1.36),(-.14,1.2))],[(0,1,2,3,4),(9,8,7,6,5)]+[(k,k+5,(k+1)%5+5,(k+1)%5) for k in range(5)],ACERO,False);b.parent=P;b.location=(-1.0,-.65,-.55);b.rotation_euler=(0,math.radians(-14),math.radians(20))
    for s_ in(-1,1):
        for i in range(8): pincho((s_*.13,0,.1+.145*i),(s_,0,.35),.05,.13,HIERRO,b)
    c=esfera((-.95,-.62,-.72),.3,m2,P,(1,.7,.8))
def muelle(P,m,m2,pe):
    l=[Vector((-1.05+.16*math.cos(t*.9),-.6+.16*math.sin(t*.9),-1.0+.055*t)) for t in range(34)];tubo(l,.035,ACERO,P);tubo([(-1.4,-.6,.95),(-.7,-.6,.95)],.07,CUERO,P);gafas(P,m,m2,pe)
def capucha(P,m,m2,pe):
    g=F((-1.1,-1.2,-1.5),(1.1,1.3,1.25),170).E((0,.12,.18),(.74,.8,.74)).C((0,.3,.6),(0,.75,.75),.3,.08,.2).C((0,.1,-.3),(0,.2,-1.5),.6,.95,.2).quita((0,-.55,.02),(.5,.75,.62),.08);T=mat('tela',tuple(.25*x+.01 for x in m2.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value[:3]),.85,0,.5,16);g.malla(T,P)
def moscas(P,m,m2,pe):
    for _ in range(14):
        a=random.uniform(0,6.28);q=(1.0*math.cos(a)*random.uniform(.7,1.2),-.5+random.uniform(-.4,.3),.35+random.uniform(-.3,.75));esfera(q,.026,NEGRO,P,(1,1.6,1))
def trapos(P,m,m2,pe):
    T=mat('ven',(.5,.42,.28),.9,0,.6,18)
    for z,g_ in((.42,6),(.31,-5),(.53,-9)): w=torno('ve',[(1,-.07),(1.04,-.05),(1.04,.05),(1,.07)],T,72);w.parent=P;w.location=(0,.08,z);w.scale=(.52*(1.1-z*.12),.62*(1.08-z*.1),1);w.rotation_euler=(math.radians(g_),math.radians(g_*1.3),0)
def antifaz(P,m,m2,pe): capucha(P,m,m2,pe)
def alitas(P,m,m2,pe):
    for s_ in(-1,1):
        for i in range(6): tubo([(s_*.6,.08,.22+.03*i),(s_*(.78+.02*i),.25+.06*i,.5+.1*i),(s_*(.72-.02*i),.42+.12*i,.85+.09*i-.02*i*i)],.055,BLANCO,P,[.6,1,.2])
def hojas(P,m,m2,pe):
    V=mat('hoj',(.05,.2,.02),.5,0,.3,9,(.2,.24,.02))
    for i in range(18):
        a=math.radians(-150+i*17.5);q=Vector((.55*math.sin(a),.07-.66*math.cos(a),.38+.05*(i%2)));d=Vector((math.sin(a),-math.cos(a),1.1+.4*(i%2))).normalized();o=esfera(q+d*.13,.17,V,P,(.42,.14,1));o.rotation_mode='QUATERNION';o.rotation_quaternion=d.to_track_quat('Z','Y')

VERDE=((.07,.17,.02),(.13,.24,.04));PALIDO=((.5,.42,.4),(.38,.27,.27));HUM=((.4,.2,.12),(.3,.11,.07));MUERTO=((.2,.24,.13),(.12,.1,.07));ELFO=((.5,.32,.25),(.4,.22,.17));OSCURO=((.4,.36,.42),(.28,.23,.32))
GOB=dict(piel=VERDE,ancho=1.02,quijada=.8,nariz=1.9,oreja=1.05,orejaz=.35,ojo=(.9,.12,.02),blanco=(.85,.75,.3),dien=.15,colm=.06,cejas=.8,cuello=.75,hombro=.88,mm=78,cz=.0,pup=(.22,.22),boca=1.15)
VAM=dict(piel=PALIDO,quijada=.86,nariz=1.05,oreja=.32,orejaz=1,ojo=(1,.04,.01),colm=.17,hundida=.8,cejas=.9,cuello=.85,pelo=(.012,.01,.012))
ELF=dict(piel=ELFO,ancho=.92,quijada=.74,nariz=.8,oreja=.72,orejaz=.7,cejas=.55,cuello=.8,boca=.7,dien=.07,hundida=.3,ojo=(.1,.6,.15))
DRU=dict(ELF,piel=OSCURO,ojo=(.55,.1,.9),boca=.8,dien=.09,cejas=.75)
ENA=dict(piel=((.4,.17,.1),(.28,.08,.05)),ancho=1.12,quijada=1.2,nariz=1.6,cejas=1.5,barba=1.15,pelo=(.02,.014,.012),colmb=.32,boca=0,ojo=(.9,.25,.02),hombro=1.1,mm=66,cz=.12,oreja=.2)
Z=dict(piel=MUERTO,hundida=1,dien=.12,falta=(3,6),ojo=(.75,.75,.6),blanco=(.6,.6,.35),pup=(.12,.12),nariz=.7,cuello=.72,boca=1.25)
FIG={
 'enano':(cara,dict(ENA,extra=sombrero)),'hobgoblin':(cara,dict(GOB,piel=((.2,.15,.04),(.27,.17,.05)),oreja=.7,ancho=.92,quijada=.95,nariz=1.7,hundida=.6,melena='coleta',cinta=1)),
 'centauro':(cara,dict(ENA,piel=((.42,.1,.05),(.28,.05,.03)),cuernos=1.05,melena='tieso',barba=.95,colmb=.45,boca=0,aro=1,mm=63,cz=.05,hombro=1.25)),
 'minotauro':(bestia,dict(hocico=.62,morro=.3,ancho=1.15,abre=.26,cuernos='toro',aro=1,oreja=.55,orejax=.9,orejaz=-.1,trufa=0,dientes=3,piel=((.1,.045,.025),(.05,.02,.012)),pelo=(.05,.022,.012),largo=.24,ojo=(1,.12,.01),hombro=1.35,mm=59,cz=.02)),
 'vblitzer':(cara,dict(VAM,melena='atras',casco=0,hombro=1.12,boca=1.2,cinta=1)),'vcorredor':(cara,dict(VAM,melena='largo',cicatriz=-1,ancho=.94,boca=.9)),'vlanzador':(cara,dict(VAM,melena='atras',barba=.28,pelo=(.55,.52,.48),cicatriz=0,boca=0,colm=.2)),
 'siervo':(cara,dict(piel=((.42,.24,.18),(.3,.13,.09)),melena='ralo',falta=(2,3,5),dien=.09,hundida=1,ojo=(.4,.45,.35),nariz=1.3,oreja=.18,boca=1.1,cuello=.75,hombro=.92,casco=0,pinh=2,extra=trapos)),
 'yeti':(bestia,dict(hocico=.3,morro=.34,ancho=1.15,abre=.34,cuernos='toro',oreja=0,trufa=0,dl=1.35,piel=((.16,.22,.3),(.1,.13,.2)),pelo=(.72,.75,.78),largo=.42,pelaje=7000,limpio=-.52,ojo=(.1,.6,1),hombro=1.35,mm=60,cz=.02)),
 'lobo':(bestia,dict(hocico=.8,morro=.17,abre=.42,oreja=.55,pelo=(.09,.07,.06),largo=.26,pelaje=6500,ojo=(1,.55,.03),cz=.02)),'lobogris':(bestia,dict(hocico=.8,morro=.17,abre=.42,oreja=.55,piel=((.12,.12,.13),(.05,.05,.06)),pelo=(.22,.22,.24),largo=.3,pelaje=6500,ojo=(1,.2,.02),cz=.02)),
 'valkyria':(cara,dict(piel=ELFO,ancho=.93,quijada=.78,nariz=.75,cejas=.5,cuello=.8,boca=.95,dien=.075,oreja=.1,melena='largo',pelo=(.55,.3,.08),casco=1,pin=0,pintura=(.02,.06,.25),extra=alitas,ojo=(.1,.4,.9))),
 'nordico':(cara,dict(piel=HUM,quijada=1.15,cejas=1.2,nariz=1.15,barba=.75,pelo=(.4,.14,.03),casco=1,pin=0,cuernos=.95,boca=1.1,falta=(5,),dien=.085,ojo=(.15,.45,.8),mm=72)),
 'ogro':(cara,dict(piel=((.4,.2,.12),(.27,.1,.07)),ancho=1.3,quijada=1.45,cejas=1.6,nariz=1.6,boca=1.3,dien=.13,falta=(2,4),colmb=.14,cuello=1.6,melena='coleta',cuernos=.5,hombro=1.4,mm=57,cz=.02,ojo=(.9,.5,.05),pelo=(.03,.02,.015))),
 'rataogro':(bestia,dict(hocico=.75,morro=.23,ancho=1.12,abre=.42,orejar=1,dl=1.2,piel=((.3,.14,.12),(.16,.07,.06)),pelo=(.07,.05,.045),largo=.15,pelaje=3800,ojo=(1,.05,.02),hombro=1.38,mm=60,bigotes=1,extra=lambda P,m,m2,pe:puntos(P,[(.0,-.6,.36),(.02,-.42,.56),(.0,-.15,.66)]))),
 'skaven':(bestia,dict(hocico=.72,morro=.13,ancho=.92,abre=.24,orejar=1,dientes=2,bigotes=1,piel=((.32,.18,.15),(.18,.1,.08)),pelo=(.13,.075,.04),largo=.15,ojo=(1,.06,.02),hombro=1.0,mm=78,cz=.02)),
 'elfocaos':(cara,dict(DRU,melena='cresta',pelo=(.35,.01,.02),cicatriz=-1)),'orcocaos':('orco','blitzer'),'goblincaos':(cara,dict(GOB,casco=1,cuernos=.6,pin=0)),
 'renegado':(cara,dict(piel=HUM,quijada=1.12,cejas=1.35,boca=1.2,melena='cresta',pelo=(.02,.015,.012),pintura=(.35,.01,.01),dien=.085,falta=(3,),ojo=(.8,.7,.3),cuello=1.15,hombro=1.12,mm=74)),
 'golem':(cara,dict(piel=((.2,.26,.2),(.24,.16,.15)),ancho=1.2,quijada=1.4,cejas=1.7,nariz=1.1,boca=1,cuello=1.5,falta=(1,4,5),extra=tuercas,melena='ralo',ojo=(.8,.85,.3),pup=(.18,.18),hombro=1.35,mm=60,cz=-.02)),
 'espectro':(cara,dict(piel=((.2,.42,.4),(.08,.2,.22)),hundida=1.2,ancho=.95,quijada=.8,nariz=.35,boca=1.7,dien=.12,oreja=0,ojo=(.2,1,.8),blanco=(.2,1,.8),pup=(.01,.01),extra=capucha,cicatriz=0,cuello=.7)),
 'necrofago':(cara,dict(Z,piel=((.3,.22,.17),(.2,.1,.09)),oreja=.45,ojo=(1,.4,.03),dien=.16,colm=.08,boca=1.45,melena='ralo',nariz=.6)),
 'zombi':(cara,dict(Z,melena='ralo',extra=costuras,cab=9,oreja=.12)),
 'bretlinea':(cara,dict(piel=HUM,nariz=1.4,falta=(2,4,6),dien=.08,casco=1,pin=0,barba=.3,pelo=(.16,.08,.03),hundida=.6,cascoang=-4)),'escudero':(cara,dict(piel=HUM,quijada=1.05,cejas=1.1,melena='largo',pelo=(.2,.1,.035),casco=1,pin=1,boca=1,dien=.08,barba=0,hombro=1.05)),
 'caballero':(yelmo,dict(tipo='breton',metal='acero',ojo=(.9,.85,.7),cuernos=0,pin=0,pluma=1,hombro=1.15,cz=.06)),
 'troll':(cara,dict(piel=((.1,.17,.16),(.05,.1,.08)),ancho=1.25,quijada=1.5,nariz=2.9,oreja=.75,orejaz=.25,cejas=1.7,boca=1.35,dien=.17,colmb=.26,cuello=1.5,hombro=1.4,mm=57,cz=-.02,melena='cresta',pelo=(.25,.08,.01),ojo=(1,.6,.02),bultos=(((.3,-.45,.42),.07),((-.42,-.3,.3),.09),((.45,-.35,-.3),.07)))),
 'nurgle':(yelmo,dict(metal='oxido',cuernos=2,ojo=(.5,1,.05),hombro=1.3,mm=64,extra=moscas)),
 'pestigor':(bestia,dict(hocico=.72,morro=.21,abre=.3,cuernos='cabra',oreja=.5,orejax=1,orejaz=-.25,trufa=0,dientes=3,barba=1,piel=((.2,.2,.08),(.12,.08,.04)),pelo=(.12,.11,.05),largo=.2,ojo=(.75,1,.1),extra=moscas,mm=66)),
 'putrefacto':(cara,dict(Z,piel=((.28,.3,.08),(.22,.1,.05)),bultos=(((.32,-.48,.36),.09),((-.36,-.42,-.12),.1),((.2,-.62,-.55),.07),((-.15,-.6,.42),.06)),melena='ralo',extra=moscas,cuernos=.4,oreja=.15,ancho=1.08)),
 'dblitzer':(cara,dict(DRU,casco=1,pin=5,melena='largo',pelo=(.02,.015,.025),hombro=1.05)),'dcorredor':(cara,dict(DRU,melena='atras coleta',pelo=(.6,.58,.62),cicatriz=-1)),
 'bruja':(cara,dict(DRU,ancho=.88,quijada=.66,cejas=.35,nariz=.65,boca=1.15,melena='largo tieso',pelo=(.35,.012,.02),pintura=(.2,.004,.01),dien=.08,cuello=.68,hombro=.9,cicatriz=0)),
 'asesino':(cara,dict(DRU,extra=capucha,oreja=0,hundida=.9,ojo=(.9,.05,.05),hombro=.95)),'dlinea':(cara,dict(DRU,melena='largo',pelo=(.5,.48,.55),boca=.8,cinta=1)),
 'slinea':(cara,dict(ELF,casco=1,pin=1,melena='largo',pelo=(.35,.14,.03),boca=.8,dien=.07)),'slanzador':(cara,dict(ELF,melena='largo',pelo=(.5,.36,.12),cinta=1)),'bailarin':(cara,dict(ELF,melena='cresta',pelo=(.5,.09,.01),pintura=(.03,.16,.05),boca=1.05,dien=.075)),'receptor':(cara,dict(ELF,melena='atras',pelo=(.12,.05,.02),extra=hojas,cicatriz=-1)),
 'sanguinario':(bestia,dict(hocico=.62,morro=.24,ancho=1.15,abre=.5,cuernos='toro',oreja=.4,orejax=1,orejaz=.2,trufa=0,dl=1.5,piel=((.35,.012,.01),(.14,.004,.005)),pelaje=0,ojo=(1,.65,.05),hombro=1.38,mm=58,extra=alas)),
 'khorne':(yelmo,dict(metal='hierro',cuernos=1,ojo=(1,.06,.01),hombro=1.3,mm=64)),
 'khorngor':(bestia,dict(hocico=.72,morro=.2,abre=.36,cuernos='cabra',oreja=.5,orejax=1,orejaz=-.2,trufa=0,barba=1,dl=.9,piel=((.25,.05,.03),(.12,.02,.015)),pelo=(.1,.02,.015),largo=.2,ojo=(1,.3,.02),mm=66)),
 'barbaro':(cara,dict(piel=((.42,.17,.1),(.28,.08,.05)),quijada=1.25,cejas=1.5,boca=1.35,melena='tieso',pelo=(.03,.018,.014),pintura=(.3,.006,.008),dien=.09,ojo=(.9,.6,.2),cuello=1.3,hombro=1.18,mm=72,falta=(6,))),
 'goblin':(cara,dict(GOB,casco=1,pin=1)),'fanatico':(cara,dict(GOB,boca=1.5,extra=cadena,ojo=(1,.8,.05),pup=(.1,.1),melena='cresta',pelo=(.5,.02,.02))),'volador':(cara,dict(GOB,extra=lambda P,m,m2,pe:(gafas(P,m,m2,pe),alas(P,m,m2,pe)),mm=66)),'hooligan':(cara,dict(GOB,pintura=(.5,.42,.05),melena='cresta',pelo=(.55,.4,.02),cinta=1)),
 'chiflado':(cara,dict(GOB,extra=motosierra,melena='tieso',pelo=(.08,.03,.02),boca=1.4)),'pogo':(cara,dict(GOB,extra=muelle,casco=0)),'bombardero':(cara,dict(GOB,extra=bomba,casco=0)),
}
def babosa(c1,c2,tipo):
    """Bestia de Nurgle: una masa con tentáculos."""
    m,m2=equipo(c1,c2);P=vacio((0,0,-.15),(math.radians(3),0,math.radians(-22)));SK=piel('pe',(.22,.25,.06),(.24,.09,.07),4,0,.3,.15)
    g=F((-1.7,-1.6,-2.2),(1.7,1.3,1.3),170).E((0,.0,.1),(.85,.75,.75)).E((0,.1,-1.0),(1.35,.95,1.0),.3).E((0,-.55,-.35),(.6,.4,.35),.15).quita((0,-.85,-.3),(.52,.42,.2),.08).quita((.28,-.72,.32),(.17,.15,.13),.06,True)
    for q,w in(((.6,-.45,.45),.13),((-.65,-.4,.1),.16),((.75,-.6,-.75),.2),((-.5,-.85,-.95),.17),((.1,-.7,.66),.09),((-.25,-.55,.72),.12)): g.E(q,(w,w,w),.06)
    g.malla(SK,P);ojos((.28,-.62,.32),.14,(.8,.9,.05),P,(.1,-1,0),(.2,.5),(.75,.7,.3));esfera((0,-.55,-.3),.4,mat('boc',(.06,.004,.005),.3,coat=.8),P,(1.15,.8,.55))
    for i in range(13): x=-.45+.075*i;y=-.95+.9*x*x;diente((x,y,-.14),(0,-.1,-1),.16+.1*(i%3==1),.045,P);diente((x*.95,y+.03,-.5),(0,-.1,1),.14+.08*(i%3==0),.045,P)
    tubo([(0,-.7,-.42),(.1,-1.2,-.6),(.35,-1.35,-1.05),(.25,-1.3,-1.35)],.13,mat('len',(.45,.05,.07),.2,coat=1),P,[1,1,.8,.3])
    for s_ in(-1,1):
        for k in range(3): tubo([(s_*(.35+.15*k),.05,.65-.15*k),(s_*(.6+.3*k),-.05,1.15-.12*k),(s_*(.95+.3*k),-.25,1.0-.2*k),(s_*(1.0+.35*k),-.45,1.25-.3*k)],.12,SK,P,[1,.8,.5,.15])
    moscas(P,m,m2,None);t=torno('cu',[(.98,-.1),(1.06,-.05),(1.06,.1),(.98,.14)],m,72);t.parent=P;t.location=(0,.08,-.78);t.scale=(1.08,.86,1)
    for i in range(9): a=math.radians(-170+i*20);pincho((1.13*math.cos(a),.08+.9*math.sin(a),-.76),(math.cos(a),math.sin(a),.1),.1,.32,ACERO,P)
    escena(c1,c2,60,-.12,-7.6,(-.1,-.9,.2))
if quien.startswith('g_'):
    _,raza,tipo,eq=quien.split('_');E={'alfonso':((.3,.035,.015),(.12,.1,.09)),'cebo':((.3,.13,.04),(.03,.06,.12)),'chuster':((.13,.05,.35),(.45,.4,.65)),'corte':((.07,.05,.09),(.3,.27,.2)),'jaime':((.16,.3,.02),(.5,.42,.05)),'jesus':((.02,.06,.24),(.75,.06,.2)),'keko':((.035,.03,.03),(.7,.13,.01)),'miguel':((.06,.02,.12),(.75,.38,.03)),
    'nico':((.7,.68,.65),(.45,.01,.015)),'pedro':((.015,.12,.045),(.7,.42,.08)),'pizo':((.04,.22,.05),(.8,.25,.01)),'rober':((.012,.03,.12),(.6,.42,.14)),'tnt':((.4,.02,.015),(.75,.62,.35)),'victor':((.5,.01,.01),(.02,.02,.02)),'xose':((.1,.12,.05),(.55,.48,.33)),'yoni':((.04,.06,.11),(.5,.02,.03))}
    if raza in('lagarto','orco'): globals()[raza](*E[eq],tipo)
    elif tipo=='babosa': babosa(*E[eq],tipo)
    else:
        f,o=FIG[tipo]
        if f=='orco': orco(*E[eq],o)
        else:
            if o.get('metal')=='oxido': o['metal']=mat('oxi',(.1,.12,.05),.6,.6,.5,6,(.2,.08,.025))
            elif o.get('metal')=='acero': o['metal']=mat('ace',(.45,.46,.48),.32,1,.35,7,(.2,.2,.22))
            elif o.get('metal'): o['metal']=mat('hie',(.13,.1,.08),.4,.9,.5,8,(.05,.03,.025))
            f(*E[eq],o)
    ensangrienta()
S.render.image_settings.file_format='PNG';S.render.filepath=f'/tmp/3d/{quien}.png';bpy.ops.render.render(write_still=True)
