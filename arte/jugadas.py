"""Una imagen por cada jugada suelta del directo. Usa las piezas y los personajes de bustos.py.
   python jugadas.py o_esq 1 48   ->  /tmp/3d/o_esq.png"""
import os
exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'bustos.py'),encoding='utf8').read().split("if quien.startswith('g_'):")[0])
escena=lambda *a,**k:None   # los personajes montan su propio retrato; aquí el plató es otro
R=lambda *g:tuple(math.radians(x) for x in g)
def posar(f,pos,rot=(0,0,0),e=1):
    """Construye una figura y la coloca entera."""
    antes=set(S.objects);f();G=vacio(pos,R(*rot),e)
    for o in set(S.objects)-antes-{G}:
        if o.parent is None:o.parent=G
    return G
def figura(tipo,c1,c2,**mas):
    def h():
        if tipo in('linea','blitzer','lanzador','grandote'):return orco(c1,c2,tipo)
        if tipo in('saurio','eslizon','kroxigor'):return lagarto(c1,c2,tipo)
        f,o=FIG[tipo];f(c1,c2,dict(o,**mas))
    return h
ROJ=((.45,.012,.012),(.7,.62,.45));AZU=((.02,.06,.3),(.75,.5,.08));VER=((.03,.2,.05),(.75,.4,.05));MOR=((.13,.04,.32),(.7,.6,.2));NAR=((.5,.13,.01),(.06,.05,.05));NEG=((.05,.05,.06),(.5,.02,.02))
def chispas(c,n=140,r=3,col=(1,.6,.15),e=30,t=(.012,.035)):
    m=mat('ch',col,emi=e*.16);bpy.ops.mesh.primitive_ico_sphere_add(radius=1,subdivisions=1,location=(0,-400,0));b=bpy.context.object;b.data.materials.append(m)
    for _ in range(n):
        d=Vector((random.gauss(0,1),random.gauss(0,.7),abs(random.gauss(0,1)))).normalized()*r*random.random()**.6;o=bpy.data.objects.new('ch',b.data);S.collection.objects.link(o);o.location=Vector(c)+d
        k=random.uniform(*t)*.7;o.scale=(k,k,k*random.uniform(1,5));o.rotation_mode='QUATERNION';o.rotation_quaternion=d.to_track_quat('Z','Y')
def terrones(c,n=70,r=2.2,col=(.05,.028,.012),t=(.03,.1),arriba=1.2):
    m=mat('tierra2',col,.95,0,.6,9);bpy.ops.mesh.primitive_ico_sphere_add(radius=1,subdivisions=2,location=(0,-400,0));b=bpy.context.object;b.data.materials.append(m)
    for _ in range(n):
        d=Vector((random.gauss(0,1),random.gauss(0,.6),abs(random.gauss(0,arriba)))).normalized()*r*random.random()**.7;o=bpy.data.objects.new('te',b.data);S.collection.objects.link(o);o.location=Vector(c)+d;k=random.uniform(*t);o.scale=(k,k*random.uniform(.6,1),k*random.uniform(.6,1.3));o.rotation_euler=(random.random()*3,random.random()*3,0)
def salpica(c,n=60,r=2,t=(.02,.07),dir_=None):
    """Goterones de sangre en el aire."""
    m=mat('goteron',(.2,.002,.003),.1,coat=1);bpy.ops.mesh.primitive_uv_sphere_add(radius=1,segments=16,ring_count=10,location=(0,-400,0));b=bpy.context.object;b.data.materials.append(m)
    for p in b.data.polygons:p.use_smooth=True
    for _ in range(n):
        d=Vector((random.gauss(0,1),random.gauss(0,.7),random.gauss(.5,.8)))
        if dir_:d=d*.45+Vector(dir_)
        d=d.normalized()*r*random.random()**.7;o=bpy.data.objects.new('go',b.data);S.collection.objects.link(o);o.location=Vector(c)+d;k=random.uniform(*t);o.scale=(k,k,k*random.uniform(1,2.6));o.rotation_mode='QUATERNION';o.rotation_quaternion=d.to_track_quat('Z','Y')
def campo(rojo=.56,lineas=(),pelos=60000):
    cesped(10,pelos,lineas);mezcla(bpy.data.materials['hierba'],mancha(1.1,rojo,rojo+.03,(1,1,.2),random.uniform(0,9)),acabado((.15,.003,.003),.3))
def noche(k=1,cal=(1,.72,.45),fri=(.5,.7,1),p=(0,0,1.2),cie=((.03,.05,.13),.5),grada=True):
    cielo(*cie)
    if grada:estadio(45,2600,60,True,14)
    luz((-4.5,3.5,4),p,1300*k,1.2,cal);luz((4.5,3.5,3.4),p,1300*k,1.2,fri);luz((-2.5,-6,4.5),p,640*k,2,(1,.94,.86))
def toma(l=(0,-7,1.4),a=(0,0,1.5),mm=40,foco=(0,-.8,1.4),f=2.6): camara(l,a,mm,foco,f,900,900)
def estela(p,u,n=22,col=(.5,.75,1),a=.8):
    e=mat('estela',col,emi=2)
    for _ in range(n):
        w=Vector((random.uniform(-.2,.2),random.uniform(-a,a),random.uniform(-a,a)));q=Vector(p)+w;v=Vector(u)*random.uniform(.5,1);tubo([q,q+v*.5,q+v],random.uniform(.008,.024),e,None,[1,.6,0])
def bota(P=None):
    """Bota de tacos, con la puntera de acero hacia -Y."""
    L=mat('botac',(.07,.035,.02),.5,0,.5,12,(.03,.016,.01),coat=.3);g=F((-.8,-1.7,-.7),(.8,.9,2.6),150).C((0,.25,.0),(0,-.85,-.1),.4,.38,.15).C((0,.3,.1),(0,.38,2.4),.42,.56,.2).E((0,-.95,-.05),(.46,.5,.36),.1);g.raja((-.6,-.28,.42),(.6,-.28,.42),.03,.03,.1);g.malla(L,P)
    for z in(.6,1.15,1.7): t=torno('co',[(.5,-.07),(.56,-.05),(.56,.05),(.5,.07)],HIERRO,48);t.parent=P;t.location=(0,.33,z);t.scale=(.93+.08*z,.95+.08*z,1)
    esfera((0,-1.02,-.02),.5,ACERO,P,(.98,.86,.74));o=torno('su',[(.001,-.06),(.5,-.06),(.54,0),(.5,.06),(.001,.06)],HIERRO,64);o.parent=P;o.location=(0,-.4,-.44);o.scale=(.92,1.9,1)
    for x in(-.28,.28):
        for y in(-1.1,-.6,-.1,.35): pincho((x,y,-.48),(0,0,-1),.1,.34,ACERO,P)
    for x in(-.2,0,.2): pincho((x,-1.42,.02),(x*.8,-1,.1),.09,.42,ACERO,P)
def entero(tipo,c1,c2,brazos=((1.9,-.5,-.3),(-2.0,-.3,-.6)),piernas=((.75,-.5,-3.9),(-.8,.5,-3.8)),pie=(-20,35),pel=((.4,.18,.1),(.28,.1,.06)),**mas):
    """Personaje de cuerpo entero: el busto, más brazos y piernas."""
    def h():
        figura(tipo,c1,c2,**mas)();SK=piel('pe2',*pel,5);T=mat('malla',tuple(x*.55+.02 for x in c1),.7,0,.3,20)
        for s_,b in zip((1,-1),brazos):
            a=Vector((s_*1.0,.05,-1.35));b=Vector(b);m=(a+b)/2+Vector((s_*.25,.1,-.3));tubo([a,m,b],.24,SK,None,[1.1,1.15,.8]);esfera(b,.34,SK,None,(1,.9,1));t=torno('mu',[(.25,-.14),(.3,-.1),(.3,.1),(.25,.14)],HIERRO,40);t.location=b*.75+m*.25;t.rotation_mode='QUATERNION';t.rotation_quaternion=(b-m).to_track_quat('Z','Y')
        for s_,b,g in zip((1,-1),piernas,pie):
            a=Vector((s_*.42,.12,-2.75));b=Vector(b);m=(a+b)/2+Vector((s_*.12,-.3,0));tubo([a,m,b],.36,T,None,[1.15,1.1,.85]);posar(bota,b+Vector((0,-.1,-.75)),(g,0,0),.68)
    return h
def moneda(l,r=(0,0,0),e=.3):
    o=torno('mo',[(.001,-.09),(.86,-.09),(1,-.11),(1.03,0),(1,.11),(.86,.09),(.001,.09)],ORO,40);o.location=l;o.rotation_euler=r;o.scale=(e,)*3;return o
def dado(l,r,e,caras):
    """Caras: qué número va en -Y, +X, +Z (las que se ven); el resto, lo que toque."""
    M=mat('marfil',(.8,.75,.62),.35,0,.1,8,coat=.5);N=mat('punto',(.5,.004,.006),.35,coat=.6);P=vacio(l,r,e)
    o=malla('d',[(x,y,z) for x in(-.5,.5) for y in(-.5,.5) for z in(-.5,.5)],[(0,1,5,4),(4,5,7,6),(6,7,3,2),(2,3,1,0),(1,3,7,5),(2,0,4,6)],M,False);o.parent=P;b=o.modifiers.new('b','BEVEL');b.width=.09;b.segments=6
    D={1:[(0,0)],2:[(-1,1),(1,-1)],3:[(-1,1),(0,0),(1,-1)],4:[(-1,-1),(1,1),(-1,1),(1,-1)],5:[(-1,-1),(1,1),(-1,1),(1,-1),(0,0)],6:[(-1,-1),(-1,0),(-1,1),(1,-1),(1,0),(1,1)]}
    for n,(w,u,v) in zip(caras,(((0,-1,0),(1,0,0),(0,0,1)),((1,0,0),(0,1,0),(0,0,1)),((0,0,1),(1,0,0),(0,1,0)))):
        for a,c in D[n]:
            q=Vector(w)*.5+Vector(u)*a*.25+Vector(v)*c*.25;k=.17 if n==1 else .1;esfera(q,1,N,P,tuple(.02 if w[i] else k for i in range(3)))
if quien=='o_esq':
    posar(entero('bailarin',*VER,pel=ELFO,brazos=((2.1,-.7,-.5),(-2.1,-.6,.4)),piernas=((1.1,-.9,-3.7),(-.9,.7,-3.9)),pie=(-35,40)),(.75,-.2,1.45),(22,58,20),.6);ensangrienta(.8);campo(.62);terrones((0,-.3,.1),120,2.2);salpica((.9,-.6,1.6),35,1.4);noche();toma(a=(0,0,1.45),mm=38,foco=(-.6,-.8,1.3),f=4)
if quien=='o_forz':
    posar(entero('renegado',*NAR,brazos=((1.2,-1.0,1.3),(-1.5,-.9,1.2)),piernas=((.7,-.3,-4.0),(-.7,.6,-3.8)),pie=(50,70),boca=1.5),(-.55,-.3,1.35),(0,-74,26),.6);ensangrienta(.8);campo(.62,[('y',-1.2,.13)]);terrones((-1.1,-.6,.1),110,1.8,arriba=.8);estela((1.5,.1,1.7),(2.6,.5,.5),26,a=.6);noche();toma(a=(0,0,1.5),mm=39,foco=(-.5,-.7,1.3),f=4)
if quien=='o_dob':
    dado((-.95,-.1,1.15),R(20,-14,20),1.5,(1,3,2));dado((1.05,.5,1.0),R(16,12,-28),1.5,(1,5,4));ensangrienta(.75);bpy.ops.mesh.primitive_plane_add(size=60);bpy.context.object.data.materials.append(mat('mesa',(.03,.012,.01),.3,0,.2,2,(.06,.02,.016)));salpica((0,-.2,.9),70,2.3);chispas((0,.5,.3),60,3,(1,.15,.05),22);noche(1,(1,.25,.12),(1,.5,.3),cie=((.1,.01,.015),.4),grada=False);toma(l=(0,-7,2.3),a=(0,0,1.25),mm=42,foco=(0,-.9,1.2))
if quien=='o_rec':
    posar(figura('goblin',*MOR),(-.35,1.5,1.75),(10,0,16),1.05);ensangrienta(.5);balon((.95,-1.0,1.0),(.3,-.7,.5),.62);campo(.63);terrones((.9,-.8,.1),60,1.5);noche();toma(a=(0,0,1.6),foco=(.6,-1.3,1.2),f=4)
if quien=='o_pf':
    balon((.1,0,.95),R(12,58,20),1);ensangrienta(.45);campo(.63);terrones((.1,-.1,.1),170,2.6);estela((-.5,.1,2.3),(-2.4,1.5,3.2),26,(1,.45,.2),.5);noche();toma(a=(0,0,1.6),foco=(0,-.8,1))
if quien=='o_rob':
    posar(figura('saurio',*AZU),(.55,.5,2.05),(6,0,-14),1.05);balon((-.62,-1.35,1.42),(.5,.3,-.35),.58);ensangrienta(.9);campo(.6);salpica((-.6,-1.2,1.3),60,1.5);noche();toma(a=(0,0,1.7),mm=39,foco=(-.4,-1.4,1.6),f=4)
if quien=='o_per':
    b=balon((0,0,.42),(.12,.06,.45),1.15);b.scale=(1.25,1.3,.5);ensangrienta(1.1);campo(.5);salpica((0,0,.4),50,1.9);bo=posar(lambda:casco((0,0,0),(0,0,0),AZUL,.8),(2.3,3.2,.6),(-20,40,-30));noche(.9,(1,.3,.2));toma(l=(0,-7,2.2),a=(0,0,.85),foco=(0,-.7,.6))
if quien=='o_fal':
    posar(lambda:casco((0,0,0),(0,0,0),ROJO,1.05,True),(-.1,.1,.72),(-28,28,-20));posar(bota,(.35,-.15,2.25),(-22,-8,16),1.0);ensangrienta(1);campo(.55);salpica((0,-.4,1.3),110,2.2);terrones((0,0,.1),50,2);noche(1,(1,.3,.15));toma(a=(0,0,1.8),mm=38,foco=(0,-.9,1.4),f=4)
if quien=='o_exp':
    posar(figura('troll',*NEG),(.55,1.9,1.7),(4,0,10),1.15);ro=mat('tarj',(.75,.01,.012),.35,0,.06,8,coat=.5);G=vacio((-.75,-1.1,1.75),R(-8,12,14));o=malla('ta',[(x,y,z) for x in(-.68,.68) for y in(-.035,.035) for z in(-1,1)],[(0,1,3,2),(4,6,7,5),(0,4,5,1),(2,3,7,6),(0,2,6,4),(1,5,7,3)],ro,False);o.parent=G;b=o.modifiers.new('b','BEVEL');b.width=.03;b.segments=3
    g=F((-1,-.6,-1.9),(1,.6,.1),120).C((-.1,.12,-1.0),(0,.2,-1.8),.3,.34)
    for k in range(4):g.C((-.33+.21*k,-.13,-.72-.05*abs(k-1.5)),(-.3+.2*k,.12,-1.1),.1,.12,.05)
    g.C((.38,.05,-1.15),(.2,-.17,-.78),.13,.1,.06).malla(piel('gu',(.35,.16,.1),(.25,.08,.05),5),G);ensangrienta(.75);campo(.62);noche(1,(1,.35,.2));toma(a=(0,0,1.6),foco=(-.6,-1.4,1.8),f=3.2)
if quien=='o_pub':
    posar(entero('hobgoblin',*NAR,pel=((.2,.15,.04),(.27,.17,.05)),brazos=((2.0,-.6,-.2),(-2.0,-.5,.3)),piernas=((1.1,-.7,-3.7),(-1.0,.3,-3.9)),pie=(-30,30)),(.15,.3,2.25),(20,112,16),.56);ensangrienta(.9)
    ms=[mat('cam%d'%i,c,.8,0,.3,9) for i,c in enumerate(((.1,.008,.008),(.01,.02,.07),(.012,.05,.016),(.08,.05,.01),(.035,.012,.055)))];pi=[mat('pi%d'%i,c,.6,0,.3,7) for i,c in enumerate(((.14,.06,.035),(.045,.1,.018),(.15,.1,.08),(.09,.04,.025)))]
    for i in range(15):
        x=-3+.43*i+random.uniform(-.1,.1);y=random.uniform(-1.6,-.6);z=random.uniform(-.1,.3);m=random.choice(ms);q=random.choice(pi);esfera((x,y,z),.27,q,None,(1,.95,1.15));esfera((x,y,z-.75),.5,m,None,(1,.7,1))
        for s_ in(-1,1): pincho((x+s_*.2,y,z+.18),(s_*.7,0,1),.07,.3,HUESO,None) if i%3==0 else esfera((x+s_*.27,y,z),.08,q,None)
        h=random.uniform(.6,1.1);p=(x+random.uniform(.15,.4),y,z+h);tubo([(x+.38,y,z-.5),(x+.5,y-.05,z+.15),p],.1,q,None,[1.2,1,.8]);esfera(p,.14,q,None)
        if i%4==1:
            a=vacio(p);tubo([(0,0,-.6),(0,0,.7)],.03,HIERRO,a)
            for s_ in(-.16,0,.16):tubo([(0,0,.6),(s_,0,.75),(s_,0,1.1)],.03,ACERO,a,[1,1,.2])
    salpica((0,0,1.9),60,2);noche(1.1);luz((0,1.5,-.5),(0,0,2),500,2,(1,.4,.15));toma(l=(0,-7.4,1.5),a=(0,0,1.85),mm=39,foco=(0,0,2.3),f=3)
if quien=='o_seg':
    def medio(s):
        b=[(.12,1.3),(-.14,.8),(.16,.35),(-.12,-.1),(.14,-.55),(-.1,-.95),(.08,-1.3)];arc=[(s*1.3*math.sin(a),1.3*math.cos(a)) for a in [math.pi*k/30 for k in range(1,30)]];pr=arc+b[::-1];n=len(pr)
        o=malla('m',[(x,-.14,z) for x,z in pr]+[(x,.14,z) for x,z in pr],[list(range(n)),list(range(2*n-1,n-1,-1))]+[(k,k+n,(k+1)%n+n,(k+1)%n) for k in range(n)],ORO,False);b_=o.modifiers.new('b','BEVEL');b_.width=.035
        tubo([(s*1.2*math.sin(a),-.16,1.2*math.cos(a)) for a in [math.pi*k/12 for k in range(1,12)]],.05,ORO,None)
        tubo([(s*.82*math.sin(a),-.16,.82*math.cos(a)) for a in [math.pi*k/12 for k in range(2,11)]],.085,NEGRO,None);k=2 if s>0 else 10;a=math.pi*k/12;pincho((s*.82*math.sin(a),-.16,.82*math.cos(a)),(-s*math.cos(a)*(1 if s>0 else -1),0,(1 if s>0 else -1)*abs(math.sin(a))),.24,.5,NEGRO,None)
    posar(lambda:medio(-1),(-.35,0,1.6),(0,-13,10));posar(lambda:medio(1),(.4,-.1,1.45),(0,16,-8));ensangrienta(.7);campo(.62);chispas((0,0,1.5),110,2.4,(1,.7,.2),26);noche();toma(a=(0,0,1.6),foco=(0,-.3,1.5))
if quien=='o_arb':
    posar(figura('siervo',(.75,.74,.7),(.02,.02,.022),boca=1.5,casco=0),(-.55,1.2,1.75),(0,0,12),1.1)
    def pito():
        t=torno('pi',[(.001,-.3),(.5,-.3),(.56,-.26),(.56,.26),(.5,.3),(.001,.3)],ORO,72);t.rotation_euler=(math.pi/2,0,0);o=malla('bo',[(x,y,z) for x in(-1.25,0) for y in(-.27,.27) for z in(.18,.55)],[(0,1,3,2),(4,6,7,5),(0,4,5,1),(2,3,7,6),(0,2,6,4),(1,5,7,3)],ORO,False);o.modifiers.new('b','BEVEL').width=.05
        h=malla('hu',[(x,y,z) for x in(-.45,-.2) for y in(-.2,.2) for z in(.5,.565)],[(0,1,3,2),(4,6,7,5),(0,4,5,1),(2,3,7,6),(0,2,6,4),(1,5,7,3)],NEGRO,False);a=torno('ar',[(.13,-.03),(.17,0),(.13,.03),(.1,0),(.13,-.03)],ACERO,32);a.location=(.62,0,-.1);a.rotation_euler=(math.pi/2,0,0);tubo([(.75,0,-.15),(1.3,.2,-.7),(1.9,.2,-.9),(2.8,.4,-.6)],.05,CUERO,None)
    posar(pito,(.75,-1.5,1.05),(-10,14,18),.85);ensangrienta(.7);campo(.63);chispas((.1,-1.4,1.6),50,1.3,(1,.9,.5),20);noche();toma(a=(0,0,1.65),foco=(.6,-1.9,1.2),f=4.5)
if quien=='o_sob':
    sa=mat('saco',(.2,.11,.05),.85,0,.7,16,(.12,.06,.025))
    F((-1.4,-1.4,-.1),(1.4,1.4,2.9),150).E((0,0,.85),(1.05,.95,.9),.1).C((0,0,1.4),(0,0,2.05),.62,.25,.25).E((0,0,2.45),(.5,.45,.28),.12).malla(sa,vacio((-.35,.6,.02),R(0,-6,0)))
    t=torno('cu',[(.27,-.07),(.35,0),(.27,.07)],CUERO,40);t.location=(-.53,.6,2.1)
    for i in range(95):
        a=random.uniform(0,6.28);r_=random.uniform(.2,2.1)*random.random()**.4;x,y=.5+r_*math.cos(a),-.5+.7*r_*math.sin(a);moneda((x,y,.18+max(0,.75-.38*r_)*random.random()),(random.uniform(-.5,.5),random.uniform(-.5,.5),0),.27)
    for i in range(9): moneda((random.uniform(-1.6,2),random.uniform(-1,.6),random.uniform(1.4,3)),(random.uniform(0,3),random.uniform(0,3),0),.24)
    ensangrienta(.65);campo(.6);chispas((.3,0,.8),60,2.2,(1,.75,.25),22);noche(1,(1,.7,.35));toma(l=(0,-7,2),a=(0,0,1.3),foco=(0,-.7,.9))
if quien=='o_ko':
    posar(figura('blitzer',*ROJ),(.0,.3,1.45),(-20,24,4),1.1);ensangrienta(.7);campo(.62);pt=[((1 if k%2==0 else .42)*math.sin(math.pi*k/5),(1 if k%2==0 else .42)*math.cos(math.pi*k/5)) for k in range(10)]
    for i in range(7):
        a=2*math.pi*i/7+.25;e=malla('es',[(x,0,z) for x,z in pt]+[(0,-.24,0),(0,.24,0)],[(k,(k+1)%10,10) for k in range(10)]+[((k+1)%10,k,11) for k in range(10)],ORO,False);e.location=(.35+1.35*math.cos(a),.2+1.1*math.sin(a),2.75-.3*math.sin(a));e.scale=(.3,)*3;e.rotation_euler=(0,random.uniform(-.4,.4),random.uniform(-.6,.6))
    chispas((.3,.2,2.7),50,1.9,(1,.8,.3),22);noche();toma(a=(0,0,1.7),mm=42,foco=(0,-.7,1.6),f=4)
if quien=='o_vue':
    def vendado():
        figura('barbaro',*AZU,melena='ralo',boca=1.5)();v=mat('venda',(.72,.66,.55),.9,0,.6,26)
        for z,g,a in((.42,8,1.0),(.56,-7,.95),(.3,-16,1.03)):
            t=torno('ve',[(1,-.09),(1.03,-.05),(1.03,.05),(1,.09)],v,72);t.location=(0,.08,z);t.scale=(.62*a,.72*a,1);t.rotation_euler=R(-6,g,0)
    posar(vendado,(0,.3,1.75),(-6,0,8),1.12);ensangrienta(.9);campo(.63);chispas((0,1,1.2),170,3.4,(1,.55,.15),28);noche(1.15);luz((0,3,1),(0,0,2),1100,1.5,(1,.45,.1));toma(a=(0,0,1.75),foco=(0,-.7,2),f=3)
if quien=='o_pat':
    posar(bota,(.75,.1,1.35),(-38,0,-80),1.05);balon((-1.25,-.1,2.1),(.3,-.5,.3),.8);ensangrienta(.6);campo(.63,[('y',1.6,.12)]);terrones((.5,0,.1),110,2.3);chispas((-.5,-.2,1.7),80,1.5,(1,.7,.2),26);noche();toma(a=(0,0,1.75),mm=38,foco=(-.3,-.7,1.8),f=4)
if quien=='o_grada':
    # Público de todas las razas, para la presentación del partido.
    T=[('blitzer',-1.75,-.6,.95,14,ROJ,.95),('enano',0,-.9,.75,0,AZU,.9),('saurio',1.8,-.6,1.0,-16,MOR,.95),
       ('skaven',-2.6,1,2.25,18,VER,.9),('bruja',-.95,.9,2.3,6,NEG,.9),('golem',.85,1,2.3,-4,NAR,.95),('pestigor',2.65,1,2.25,-16,VER,.9),
       ('troll',-1.9,2.7,3.65,12,ROJ,.95),('lobo',0,2.7,3.7,0,NEG,.95),('yeti',1.95,2.7,3.65,-12,AZU,.95)]
    for k,(t,x,y,z,g,c,e) in enumerate(T): posar(figura(t,*c),(x,y,z),(random.uniform(-10,4),random.uniform(-9,9),g+random.uniform(-10,10)),e)
    ensangrienta(.55)
    for k in range(26):
        x=random.uniform(-3.4,3.4);y=random.uniform(-.5,4.5);z=1+y*.62+random.uniform(1.0,1.5);a=mat('confeti%d'%(k%4),((.8,.1,.1),(.9,.7,.1),(.8,.8,.8),(.1,.3,.8))[k%4],.5);o=malla('cf',[(-.05,0,-.03),(.05,0,-.03),(.05,0,.03),(-.05,0,.03)],[(0,1,2,3)],a,False);o.location=(x,y-1,z);o.rotation_euler=(random.uniform(0,3),random.uniform(0,3),0)
    noche(1.25,p=(0,1,2.4),cie=((.03,.05,.14),.7));luz((0,-5,6),(0,1,2.4),500,3,(1,.8,.6));camara((0,-9.2,3.1),(0,1,2.75),38,(0,-.3,1.6),5.6,900,1250)
S.render.image_settings.file_format='PNG';S.render.filepath=f'/tmp/3d/{quien}.png';bpy.ops.render.render(write_still=True)
