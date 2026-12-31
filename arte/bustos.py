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
    cielo((.04,.05,.08),.35);bpy.ops.mesh.primitive_plane_add(size=60,location=(0,9,0),rotation=(math.pi/2,0,0));bpy.context.object.data.materials.append(mat('fondo',tuple(.04+.35*x for x in c1),.9,0,0,3,tuple(.015+.12*x for x in c1)))
    luz((-4,3.2,2.6),(0,0,0),1500,1,(1,.62,.35));luz((4.4,2.8,2),(0,0,0),1500,1,(.45,.68,1));luz((-3.4,-5,4),(0,0,-.2),620,1.1,(1,.94,.86));luz((3.5,-5,-1),(0,0,-.4),60,3,(.7,.8,1));luz((0,6,1),(0,9,.4),420,3);camara((0,y,.1),(0,0,z),mm,esc_,2.8,480,480)
def equipo(c1,c2): return mat('c1',c1,.32,.15,.12,9,tuple(x*.6 for x in c1),coat=.6),mat('c2',c2,.4,.1,.1,12)

def lagarto(c1,c2,tipo):
    m,m2=equipo(c1,c2);P=vacio((0,0,0),(math.radians(4),0,math.radians(-34)))
    if tipo=='eslizon':
        S=piel('pe',(.03,.32,.36),(.02,.55,.42),7,26,.38)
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
    else: gorro(P,(0,.07,.2),(.84,.9,.7),m,m2,ang=-10,pin=3 if not G else 0)
    if G:
        for s in(-1,1): tubo([(s*.6,.05,.5),(s*1.15,.0,.68),(s*1.4,-.25,1.2)],.19,HUESO,P,[1,.8,.05])
    hombreras(P,m,m2,1.36 if not G else 1.5,-1.02,.86 if not G else 1.02,3);peto(P,m,m2,-1.92,1.4 if not G else 1.6);escena(c1,c2,70 if not G else 61,-.06 if not G else .02,-7.6,(-.2,-.8,.1))
if quien.startswith('g_'):
    _,raza,tipo,eq=quien.split('_');E={'miguel':((.06,.02,.12),(.75,.38,.03)),'jesus':((.02,.06,.24),(.75,.06,.2)),'alfonso':((.3,.035,.015),(.12,.1,.09))}
    globals()[raza](*E[eq],tipo)
S.render.image_settings.file_format='PNG';S.render.filepath=f'/tmp/3d/{quien}.png';bpy.ops.render.render(write_still=True)
