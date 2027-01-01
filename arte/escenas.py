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
if quien=='portada':
    n=W.node_tree;tc=n.nodes.new('ShaderNodeTexCoord');sp=n.nodes.new('ShaderNodeSeparateXYZ');cr=n.nodes.new('ShaderNodeValToRGB');cr.color_ramp.elements[0].color=(.16,.2,.36,1);cr.color_ramp.elements[1].color=(.012,.014,.045,1);cr.color_ramp.elements[0].position=.02;cr.color_ramp.elements[1].position=.5;n.links.new(tc.outputs['Generated'],sp.inputs[0]);n.links.new(sp.outputs[2],cr.inputs[0]);n.links.new(cr.outputs[0],bg.inputs[0]);bg.inputs[1].default_value=.8
    estadio(48,7000,80,True,13);cesped(12,70000,[('y',1.2,.12)],(0,2));focos((0,2,0),.8);camara((0,-4.9,.8),(0,20,6.6),24,(0,.6,.3),4,1400,1000)
    balon((2.15,1.1,.86),(.25,.1,-.5))
if quien=='partidos':
    estadio(45,3400,60);cesped(9,75000,[('y',-.95,.14)]);balon((.55,.3,.88),(.35,.12,-.55));focos();camara((-.4,-5.4,1.0),(-.1,0,1.0),50,(.4,-.4,.9),1.4)
if quien=='equipos':
    estadio(45,3400,60);cesped(10,75000);casco((-1.55,.2,.95),(0,0,math.radians(62)),ROJO,.98);casco((1.55,.2,.95),(0,0,math.radians(-62)),AZUL,.98);focos((0,0,1),1.1);camara((0,-7.2,1.35),(0,0,1.45),50,(0,-.4,1),1.6)
if quien=='jugadores':
    cielo((.03,.04,.08),.3);estadio(40,2800,50);casco((.7,0,1.2),(math.radians(4),0,math.radians(-28)),ROJO,1.15);luz((-4,3,4),(0,0,1.2),1300,1.2,(1,.55,.3));luz((4.5,3,3),(0,0,1.2),1200,1.2,(.6,.75,1));luz((-2,-6,4),(0,0,1.2),330,2.5,(1,.95,.9));camara((0,-6,1.1),(0,0,1.55),52,(.4,-1.1,1.2),1.8)
if quien=='clasificacion':
    estadio(42,3600,60);P=vacio((2.0,0,0),(0,0,.4),.92)
    cop=[(.75,0),(.78,.08),(.72,.16),(.5,.22),(.42,.34),(.24,.5),(.17,.8),(.26,.92),(.17,1.04),(.2,1.18),(.45,1.32),(.72,1.6),(.86,1.98),(.92,2.36),(.98,2.42),(.93,2.45),(.86,2.38),(.75,1.98),(.5,1.55),(.001,1.42)]
    o=torno('copa',cop,ORO,96);o.parent=P
    for s in(-1,1): tubo([(s*.86,0,2.2),(s*1.35,0,2.35),(s*1.5,0,1.9),(s*1.05,0,1.5),(s*.55,0,1.42)],.075,ORO,P,[1,1,1,1,.8])
    for k in range(12):
        t=2*math.pi*k/12;pincho((.93*math.cos(t),.93*math.sin(t),2.33),(math.cos(t),math.sin(t),.25),.06,.24,ORO,P)
    b=balon((2.0,0,2.75),(.3,.25,.5),.62)
    bpy.ops.mesh.primitive_cylinder_add(radius=1.0,depth=.5,vertices=96,location=(2.0,0,-.25));q=bpy.context.object;q.data.materials.append(NEGRO);q.modifiers.new('b','BEVEL').width=.05
    luz((-3,3.5,5),(2,0,1.5),1100,1.5,(1,.75,.45));luz((6,3,4),(2,0,1.5),1000,1.5,(.7,.82,1));luz((-1,-6,5),(2,0,1.5),500,2.5,(1,.94,.85));cielo((.12,.03,.03),.5);bpy.ops.mesh.primitive_plane_add(size=300,location=(0,0,-.5));bpy.context.object.data.materials.append(mat('s',(.035,.016,.012),.35,0,.15,2,(.06,.02,.016)));camara((0,-9.4,1.5),(0.1,0,1.5),46,(2,-.7,1.7),2,1300,760)
if quien in('documentos','acta'):
    ma=mat('madera',(.09,.035,.014),.5,0,.3,3,(.19,.085,.035));ma.node_tree.nodes['Noise Texture'].inputs['Distortion'].default_value=1.5
    bpy.ops.mesh.primitive_plane_add(size=14);t=bpy.context.object;t.data.materials.append(ma);t.scale=(1,.25,1);t.scale=(1,1,1)
    P=mat('papel',(.8,.75,.62),.85);nt=P.node_tree;im=nt.nodes.new('ShaderNodeTexImage');im.image=bpy.data.images.load('/tmp/3d/times.png' if quien=='documentos' else '/tmp/3d/hoja_acta.png');mx=nt.nodes.new('ShaderNodeMix');mx.data_type='RGBA';mx.blend_type='MULTIPLY';mx.inputs[0].default_value=1;nt.links.new(im.outputs[0],mx.inputs[6]);mx.inputs[7].default_value=(.86,.77,.58,1);nt.links.new(mx.outputs[2],nt.nodes['Principled BSDF'].inputs['Base Color'])
    for l,r,z in(((-.7,.7,0),.42,.012),((.5,-.1,0),-.16,.03)) if quien=='documentos' else (((.1,.15,0),.13,.03),):
        bpy.ops.mesh.primitive_grid_add(x_subdivisions=30,y_subdivisions=40,size=2,calc_uvs=True,location=(l[0],l[1],z),rotation=(0,0,r));g=bpy.context.object;g.scale=(1.35,1.91,1) if quien=='documentos' else (2.05,1.45,1);g.data.materials.append(P)
        for v_ in g.data.vertices:v_.co.z=.035*math.sin(v_.co.x*2.1+1)*math.cos(v_.co.y*1.7)+.03
        for p in g.data.polygons:p.use_smooth=True
    if quien=='acta':
        LP=mat('lapiz',(.75,.3,.02),.35,coat=.6);MD=mat('mina',(.75,.5,.28),.7);A=Vector((.1,-.75,.13));B=Vector((1.55,.05,.3));u=(B-A).normalized()
        tubo([A+u*.3,B],.085,LP,None);tubo([A,A+u*.3],.085,MD,None,[.12,1]);tubo([A-u*.01,A+u*.07],.03,NEGRO,None,[.3,1]);tubo([B,B+u*.12],.09,METAL if 'METAL' in globals() else BLANCO,None);tubo([B+u*.12,B+u*.26],.085,ROJO,None)
    for l,r,m in(((-1.15,-1.0,.27),(.0,0,.5),ROJO),((-.45,-1.35,.27),(0,0,1.1),BLANCO)) if quien=='documentos' else (((-1.5,-.75,.27),(0,0,.4),ROJO),):
        bpy.ops.mesh.primitive_cube_add(size=.46,location=l,rotation=r);c=bpy.context.object;c.data.materials.append(m);b_=c.modifiers.new('b','BEVEL');b_.width=.05;b_.segments=5
        pt=NEGRO if m is BLANCO else BLANCO
        for fx,fy in((-.12,-.12),(.12,.12),(0,0)):
            for eje in(0,1):
                bpy.ops.mesh.primitive_uv_sphere_add(radius=.04);d=bpy.context.object;d.data.materials.append(pt);d.parent=c;d.location=(fx,fy,.226) if eje==0 else (fx,-.226,fy);d.scale=(1,1,.3) if eje==0 else(1,.3,1)
    if quien=='documentos': balon((1.95,1.35,.6),(.2,.1,.7),.62)
    luz((-3,3,4),(0,0,0),420,1,(1,.72,.42));luz((3,-3,5),(0,0,0),160,3,(.75,.85,1));cielo((.05,.03,.02),.6);camara((-.1,-4.1,3.0),(.05,.1,.1),42,(0,-.6,.1),3.5)
if quien.startswith('j_'):
    E={'alfonso':((.3,.035,.015),(.12,.1,.09),1,'pinchos'),'cebo':((.3,.13,.04),(.03,.06,.12),1,'pinchos'),'chuster':((.13,.05,.35),(.45,.4,.65),0,'pluma'),'corte':((.07,.05,.09),(.3,.27,.2),0,'espina'),
    'jaime':((.16,.3,.02),(.5,.42,.05),1,'pinchos'),'jesus':((.02,.06,.24),(.75,.06,.2),0,'espina'),'keko':((.035,.03,.03),(.7,.13,.01),1,'pinchos'),'miguel':((.06,.02,.12),(.75,.38,.03),0,'espina'),
    'nico':((.7,.68,.65),(.45,.01,.015),1,'pinchos'),'pedro':((.015,.12,.045),(.7,.42,.08),0,'pluma'),'pizo':((.04,.22,.05),(.8,.25,.01),0,'pluma'),'rober':((.012,.03,.12),(.6,.42,.14),0,'pluma'),
    'tnt':((.4,.02,.015),(.75,.62,.35),1,'pinchos'),'victor':((.5,.01,.01),(.02,.02,.02),1,'espina'),'xose':((.1,.12,.05),(.55,.48,.33),0,'pinchos'),'yoni':((.04,.06,.11),(.5,.02,.03),0,'pluma'),'general':((.24,.1,.07),(.8,.76,.55),1,'pinchos')}
    c1,c2,cu,cr=E[quien[2:]];cielo((.05,.06,.09),.6)
    bpy.ops.mesh.primitive_plane_add(size=60,location=(0,9,0),rotation=(math.pi/2,0,0));bpy.context.object.data.materials.append(mat('fondo',tuple(.05+.35*x for x in c1),.9,0,0,3,tuple(.02+.12*x for x in c1)))
    casco((0,0,1.0),(math.radians(3),0,math.radians(-30)),mat('c1',c1,.3,.15,.12,9,tuple(x*.6 for x in c1),coat=.6),1,bool(cu),cr,mat('c2',c2,.4,.1,.1,12),mat('pl',c2,.7))
    luz((-4,3,4),(0,0,1.2),900,1.2,(1,.72,.5));luz((4.5,2.5,3),(0,0,1.2),900,1.2,(.65,.8,1));luz((-2,-6,4),(0,0,1.2),520,2.5,(1,.95,.9));luz((0,6,1),(0,9,1.4),500,3);camara((0,-7,1.35),(0,0,1.28),50 if cu else 58,(.3,-1,1.2),2.8,480,480)
def chispas(c,n=140,r=3,col=(1,.6,.15),e=30,t=(.012,.035)):
    m=mat('ch',col,emi=e*.16);bpy.ops.mesh.primitive_ico_sphere_add(radius=1,subdivisions=1,location=(0,-400,0));b=bpy.context.object;b.data.materials.append(m)
    for _ in range(n):
        d=Vector((random.gauss(0,1),random.gauss(0,.7),abs(random.gauss(0,1)))).normalized()*r*random.random()**.6;o=bpy.data.objects.new('ch',b.data);S.collection.objects.link(o);o.location=Vector(c)+d
        k=random.uniform(*t)*.7;o.scale=(k,k,k*random.uniform(1,5));o.rotation_mode='QUATERNION';o.rotation_quaternion=d.to_track_quat('Z','Y')
if quien=='ev_t':
    estadio(45,3000,60,True,14);cesped(9,70000,[('y',.1,.16)]);balon((0,.1,1.42),(0,math.radians(-78),.5),1);chispas((0,.4,.2),260,3.6);focos((0,0,1.2),1);luz((0,3,.6),(0,0,1.2),700,1,(1,.5,.1));camara((0,-6.6,.75),(0,0,1.75),40,(0,-.7,1.3),2,900,900)
if quien=='ev_p':
    estadio(45,3000,60,True,14);cielo((.03,.05,.14),.6);balon((.45,0,2.5),(.3,-.42,.35),1);e=mat('estela',(.3,.6,1),emi=2.2)
    for k in range(26):
        a=random.uniform(0,6.28);q=random.uniform(.35,.9);w=Vector((0,q*math.cos(a),q*math.sin(a)));L=random.uniform(2.5,5);p0=Vector((-.6,.35,2.1))+w;u=Vector((-.86,-.22,-.45));tubo([p0,p0+u*L*.5+Vector((0,0,-.05)),p0+u*L+Vector((0,0,-.3))],random.uniform(.006,.022),e,None,[1,.6,0])
    focos((0,0,2.4),1.1);camara((0,-7,1.5),(0,0,2.25),40,(.3,-.7,2.5),2,900,900)
if quien=='ev_i':
    estadio(45,3000,60,True,14);casco((-.15,1.1,2.0),(math.radians(8),0,math.radians(-12)),AZUL,1.35);balon((.35,-.75,1.05),(.2,.25,.35),.82);chispas((.2,-.3,1.3),120,2,(.4,.7,1),25);luz((-4,3,4),(0,0,1.8),1300,1.2,(.4,.6,1));luz((4.5,3,3),(0,0,1.6),1200,1.2,(1,.75,.5));luz((-2,-6,4),(0,0,1.5),520,2.5,(1,.95,.9));camara((0,-7.6,1.6),(0,0,1.75),42,(0,-.6,1.5),2.4,900,900)
if quien=='ev_h':
    estadio(45,1800,60,False,14);cielo((.12,.01,.01),.5);cesped(9,70000);casco((0,.1,.98),(math.radians(-16),math.radians(38),math.radians(-24)),ROJO,1.1);chispas((0,.2,.3),120,2.8,(1,.12,.04),25)
    luz((-4,3.5,3),(0,0,.8),1500,1.2,(1,.08,.04));luz((4.5,3,3),(0,0,.8),700,1.2,(1,.3,.15));luz((-2,-6,5),(0,0,.8),420,2,(1,.85,.75));camara((0,-6.4,1.5),(0,0,1.35),40,(0,-.8,1.1),2.2,900,900)
if quien=='ev_x':
    cielo((.03,.09,.05),.5);cesped(10,70000);G=mat('piedra',(.2,.21,.2),.85,0,.8,5,(.09,.1,.09));pr=[(-.95,0),(.95,0),(.95,1.75)]+[(.95*math.cos(a),1.75+.95*math.sin(a)) for a in [math.pi*k/24 for k in range(1,24)]]+[(-.95,1.75)];n=len(pr)
    l=malla('lapida',[(x,-.2,z) for x,z in pr]+[(x,.2,z) for x,z in pr],[list(range(n)),list(range(2*n-1,n-1,-1))]+[(k,k+n,(k+1)%n+n,(k+1)%n) for k in range(n)],G,False);l.modifiers.new('b','BEVEL').width=.05;l.rotation_euler=(math.radians(-5),math.radians(4),math.radians(10));l.location=(0,.4,-.05)
    c=bpy.data.curves.new('rip','FONT');c.body='RIP';c.size=.85;c.align_x='CENTER';c.extrude=.03;c.bevel_depth=.008;o=bpy.data.objects.new('rip',c);S.collection.objects.link(o);c.materials.append(NEGRO);o.parent=l;o.location=(0,-.2,1.25);o.rotation_euler=(math.pi/2,0,0)
    casco((.95,-.75,.5),(math.radians(-10),math.radians(-20),math.radians(-30)),mat('cn',(.05,.055,.06),.4,.4,.2,8,(.02,.02,.025)),.62)
    luz((-4,4,3),(0,0,1.2),1500,1.5,(.15,1,.4));luz((4,4,4),(0,0,1.2),900,1.5,(.3,.9,.7));luz((-2.5,-6,4),(0,0,1.2),420,2,(.8,.95,.9));chispas((0,.8,.2),90,3,(.3,1,.5),14,(.01,.025));bpy.ops.mesh.primitive_uv_sphere_add(radius=5,location=(-14,60,24));bpy.context.object.data.materials.append(mat('luna',(.75,.9,.8),emi=2.2));camara((0,-7,1.1),(0,0,1.65),40,(0,-.1,1.4),2.8,900,900)
if quien=='cementerio':
    cielo((.03,.08,.07),.5);cesped(12,70000);G=mat('piedra',(.22,.23,.22),.85,0,.8,5,(.09,.1,.09))
    def lapida(x,y,rx,ry,rz,e=1,cruz=False):
        if cruz: pr=[(-.22,0),(.22,0),(.22,1.35),(.8,1.35),(.8,1.8),(.22,1.8),(.22,2.5),(-.22,2.5),(-.22,1.8),(-.8,1.8),(-.8,1.35),(-.22,1.35)]
        else: pr=[(-.75,0),(.75,0),(.75,1.4)]+[(.75*math.cos(a),1.4+.75*math.sin(a)) for a in [math.pi*k/24 for k in range(1,24)]]+[(-.75,1.4)]
        n=len(pr);l=malla('l',[(a,-.17,z) for a,z in pr]+[(a,.17,z) for a,z in pr],[list(range(n)),list(range(2*n-1,n-1,-1))]+[(k,k+n,(k+1)%n+n,(k+1)%n) for k in range(n)],G,False);l.modifiers.new('b','BEVEL').width=.045
        l.rotation_euler=[math.radians(v) for v in(rx,ry,rz)];l.location=(x,y,-.06);l.scale=(e,)*3;return l
    for x,y,rx,ry,rz,e,k in((1.5,0,-5,3,8,1.15,0),(3.6,1.6,-3,-6,-12,1.1,1),(-1.1,2.2,-6,-4,14,1.1,0),(5.6,3.6,-4,5,-8,1.1,0),(1.6,4.4,-3,3,4,1.15,1),(-3.6,4.2,-5,6,16,1.1,1),(-.9,7,-3,-3,3,1.2,0),(3.9,7.4,-4,4,-6,1.2,0),(-5.6,7.6,-3,-5,10,1.2,0),(7.6,7.8,-3,-4,-9,1.2,1)): lapida(x,y,rx,ry,rz,e,k)
    casco((2.55,-.75,.5),(math.radians(-10),math.radians(-20),math.radians(-30)),ROJO,.66);casco((-.2,1.35,.45),(math.radians(-8),math.radians(16),math.radians(24)),AZUL,.6)
    luz((-5,6,4),(0,2,1),2200,2,(.15,1,.45));luz((7,6,5),(2,2,1),1500,2,(.3,.8,.9));luz((-2,-6,5),(1.5,0,1.1),620,2,(.85,.95,.9));chispas((1,1.5,.2),130,5,(.3,1,.5),14,(.01,.025))
    bpy.ops.mesh.primitive_uv_sphere_add(radius=5,location=(16,70,21));bpy.context.object.data.materials.append(mat('luna',(.8,.92,.85),emi=2.2));camara((0,-8,1.5),(.6,0,1.75),36,(1.5,-.2,1.3),3.2,1200,800)
if quien=='ev_k':
    cielo((.1,.01,.015),.4);bpy.ops.mesh.primitive_plane_add(size=60);bpy.context.object.data.materials.append(mat('me',(.03,.012,.01),.3,0,.2,2,(.06,.02,.016)));M=mat('dado',(.8,.76,.65),.35,coat=.5);t=M.node_tree;im=t.nodes.new('ShaderNodeTexImage');im.image=bpy.data.images.load('/tmp/3d/cal.png');t.links.new(im.outputs[0],t.nodes['Principled BSDF'].inputs['Base Color'])
    for l_,r_,e_ in(((0,0,1.35),(math.radians(24),math.radians(-20),math.radians(24)),1.9),((-1.9,2.2,.6),(0,0,.5),1.15),((2.2,2.6,.6),(0,0,-.35),1.15)):
        ob=malla('d',[(x,y,z) for x in(-.5,.5) for y in(-.5,.5) for z in(-.5,.5)],[(0,4,5,1),(4,6,7,5),(6,2,3,7),(2,0,1,3),(1,5,7,3),(2,6,4,0)],M,False);uv=ob.data.uv_layers.new()
        for k in range(24): uv.data[k].uv=((0,0),(1,0),(1,1),(0,1))[k%4]
        ob.location=l_;ob.rotation_euler=r_;ob.scale=(e_,)*3;b_=ob.modifiers.new('b','BEVEL');b_.width=.07;b_.segments=5
    chispas((0,.5,.3),120,3,(1,.15,.05),22);luz((-4,3,4),(0,0,1.2),1300,1.2,(1,.2,.1));luz((4.5,3,3.5),(0,0,1.2),700,1.2,(1,.5,.3));luz((-2,-6,5),(0,0,1.3),650,2,(1,.93,.85));camara((0,-7,2.1),(0,0,1.55),42,(0,-1,1.5),2.4,900,900)
if quien=='ev_m':
    estadio(42,3400,60);cop=[(.75,0),(.78,.08),(.72,.16),(.5,.22),(.42,.34),(.24,.5),(.17,.8),(.26,.92),(.17,1.04),(.2,1.18),(.45,1.32),(.72,1.6),(.86,1.98),(.92,2.36),(.98,2.42),(.93,2.45),(.86,2.38),(.75,1.98),(.5,1.55),(.001,1.42)];P=vacio((0,0,0),(0,0,.3),.95);o=torno('copa',cop,ORO,96);o.parent=P
    for s_ in(-1,1): tubo([(s_*.86,0,2.2),(s_*1.35,0,2.35),(s_*1.5,0,1.9),(s_*1.05,0,1.5),(s_*.55,0,1.42)],.075,ORO,P,[1,1,1,1,.8])
    pt=[((1 if k%2==0 else .42)*math.sin(math.pi*k/5),(1 if k%2==0 else .42)*math.cos(math.pi*k/5)) for k in range(10)];e=malla('es',[(x,-.0,z) for x,z in pt]+[(0,-.24,0),(0,.24,0)],[(k,(k+1)%10,10) for k in range(10)]+[((k+1)%10,k,11) for k in range(10)],ORO,False);e.location=(0,0,3.15);e.scale=(.85,)*3;e.rotation_euler=(0,0,.18)
    chispas((0,.3,1.6),260,3.4,(1,.7,.2),30);luz((-3,3.5,5),(0,0,1.8),1100,1.5,(1,.75,.45));luz((4,3,4),(0,0,1.8),1000,1.5,(.7,.82,1));luz((-1,-6,5),(0,0,1.8),620,2.5,(1,.94,.85));camara((0,-9.2,1.5),(0,0,1.75),44,(0,-.6,2),2.4,900,900)
if quien=='fama':
    # sala de trofeos: casco de oro en su pedestal, entre dos copas, con cortina roja al fondo
    cielo((.09,.03,.02),.45);TELA=mat('tela',(.2,.008,.014),.8,0,.1,6);N=240
    malla('cortina',[(-14+28*i/N,5+.28*math.sin(i*1.05)+.1*math.sin(i*.37),z) for z in(-1,9) for i in range(N+1)],[(i,i+1,i+N+2,i+N+1) for i in range(N)],TELA)
    bpy.ops.mesh.primitive_plane_add(size=300,location=(0,0,-.5));bpy.context.object.data.materials.append(mat('s',(.035,.016,.012),.28,0,.1,2,(.06,.02,.016)))
    def peana(x,y,r,h):
        bpy.ops.mesh.primitive_cylinder_add(radius=r,depth=h,vertices=96,location=(x,y,h/2-.5));q=bpy.context.object;q.data.materials.append(NEGRO);q.modifiers.new('b','BEVEL').width=.05
        torno('aro',[(r+.005,0),(r+.03,.03),(r+.005,.06)],ORO,96).location=(x,y,h-.72)
    cop=[(.75,0),(.78,.08),(.72,.16),(.5,.22),(.42,.34),(.24,.5),(.17,.8),(.26,.92),(.17,1.04),(.2,1.18),(.45,1.32),(.72,1.6),(.86,1.98),(.92,2.36),(.98,2.42),(.93,2.45),(.86,2.38),(.75,1.98),(.5,1.55),(.001,1.42)]
    for x,m in((-2.5,ACERO),(2.5,mat('bronce',(.62,.26,.1),.3,1,.08,9))):
        peana(x,.9,.85,.9);P=vacio((x,.9,.4),(0,0,.3),.72);torno('copa',cop,m,96).parent=P
        for s_ in(-1,1): tubo([(s_*.86,0,2.2),(s_*1.35,0,2.35),(s_*1.5,0,1.9),(s_*1.05,0,1.5),(s_*.55,0,1.42)],.075,m,P,[1,1,1,1,.8])
    peana(0,0,1.05,1.3);casco((0,0,1.72),(0,0,math.radians(-26)),ORO,1)
    chispas((0,.6,1.6),110,3.4,(1,.7,.25),14,(.008,.02))
    luz((0,1.5,7),(0,0,1.6),900,1,(1,.8,.5));luz((-4.5,2.5,4.5),(0,0,1.5),900,1.3,(1,.7,.42));luz((4.5,2.5,4.5),(0,0,1.5),900,1.3,(1,.8,.6));luz((-2,-6,4.5),(0,0,1.5),520,2.5,(1,.94,.85));luz((0,2,7),(0,5,3),700,3,(1,.5,.35))
    camara((0,-9.6,2.0),(0,0,1.75),44,(0,-1,1.7),2.4,1200,800)
S.render.image_settings.file_format='PNG';S.render.filepath=f'/tmp/3d/{quien}.png';bpy.ops.render.render(write_still=True)
