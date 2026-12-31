import sys
from PIL import Image,ImageFilter,ImageChops
for n in sys.argv[1:]:
    i=Image.open(f'/tmp/3d/{n}.png').convert('RGB');w=i.width
    a=i.point(lambda v:max(0,v-165)*2.4)
    o=i
    for r,k in((w/90,.75),(w/22,.55)):
        o=ImageChops.screen(o,a.filter(ImageFilter.GaussianBlur(r)).point(lambda v:min(255,v*k*1.4)))
    o.save(f'/tmp/3d/{n}_f.png')
