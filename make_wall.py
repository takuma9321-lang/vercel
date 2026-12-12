# make_wall.py: square tiles for the "Enter the Gallery" wall on the top page
# reads images/thumbs/works/<genre>/*.webp, writes images/wall/wall (N).webp (256px, quality 72)
# and updates data-n on .gal-wall in index.html (the "64 WORKS INSIDE" count and the number of tiles).
# Called at the end of update_gallery.py; can also be run alone: python make_wall.py
import os,re,random
from PIL import Image
R=os.path.dirname(os.path.abspath(__file__))
src=os.path.join(R,'images','thumbs','works');dst=os.path.join(R,'images','wall');os.makedirs(dst,exist_ok=True)
fs=[]
for g in sorted(os.listdir(src)):
    d=os.path.join(src,g)
    if os.path.isdir(d):fs+=[os.path.join(d,f) for f in os.listdir(d) if f.endswith('.webp')]
random.Random(7).shuffle(fs)
for f in os.listdir(dst):
    if f.startswith('wall ('):os.remove(os.path.join(dst,f))
S=256
for i,f in enumerate(fs,1):
    im=Image.open(f).convert('RGB');w,h=im.size;s=min(w,h)
    x=(w-s)//2;y=int((h-s)*.35) if h>w else 0
    im.crop((x,y,x+s,y+s)).resize((S,S),Image.LANCZOS).save(os.path.join(dst,f'wall ({i}).webp'),quality=72,method=6)
p=os.path.join(R,'index.html');t=open(p,encoding='utf-8').read()
t=re.sub(r'(class="gal-wall"[^>]*data-n=")\d+',lambda m:m.group(1)+str(len(fs)),t)
# photos that continue under the top-page grid (.grid-more) are drawn from the cosplay thumbnails: keep their count current
nc=len([f for f in os.listdir(os.path.join(src,'cosplay')) if f.endswith('.webp')]) if os.path.isdir(os.path.join(src,'cosplay')) else 0
t=re.sub(r'(class="grid-more"[^>]*data-more-n=")\d+',lambda m:m.group(1)+str(nc),t)
open(p,'w',encoding='utf-8').write(t)
print(f'  ギャラリー入口のタイル: {len(fs)} 枚（images/wall、index.html の枚数も更新）')
