import os,sys
from PIL import Image
D='/home/user/semper-ludens/web/img/figuras/';os.makedirs(D,exist_ok=True);n=0
for x in open('/tmp/3d/todas.txt').read().split():
    f=f'/tmp/3d/{x}.png'
    if os.path.exists(f):
        _,_,t,q=x.split('_');im=Image.open(f).convert('RGB');W=im.width;k=.03 if t in('pogo','chiflado','fanatico','bombardero','volador','bailarin','babosa','elfocaos','bruja') else .13;im=im.crop((int(W*k),int(W*(k*.75)),int(W*(1-k)),int(W*(1-k*1.25)))).resize((360,360),Image.LANCZOS);im=im.point([min(255,round(255*(v/255)**.78*1.04)) for v in range(256)]*3);im.save(f'{D}{q}-{t}.jpg',quality=84,optimize=True);n+=1
print(n)
