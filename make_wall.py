# make_wall.py: square tiles for the "Enter the Gallery" wall on the top page
# reads images/thumbs/works/<genre>/*.webp, writes images/wall/wall (N).webp (256px, quality 72)
# and updates data-n on .gal-wall in index.html (the number of tiles).
# Called at the end of update_gallery.py; can also be run alone: python make_wall.py
#
# The result is the same on every computer: files are sorted by name before the fixed shuffle, and
# images/wall/wall.json remembers which photo each tile came from (and when), so a tile is only
# re-encoded when its photo changed. Re-running with no new photos leaves git status clean.
import os, re, random, json
from PIL import Image
R = os.path.dirname(os.path.abspath(__file__))
src = os.path.join(R, 'images', 'thumbs', 'works')
dst = os.path.join(R, 'images', 'wall')
os.makedirs(dst, exist_ok=True)

rel = []  # 'cosplay/cosplay (1).webp' ...
for g in sorted(os.listdir(src)):
    d = os.path.join(src, g)
    if os.path.isdir(d):
        rel += [g + '/' + f for f in sorted(os.listdir(d)) if f.endswith('.webp')]
rel.sort()
random.Random(7).shuffle(rel)

man_p = os.path.join(dst, 'wall.json')
try:
    old = json.load(open(man_p, encoding='utf-8'))
except Exception:
    old = {}

S = 256
new = {}
made = 0
for i, r in enumerate(rel, 1):
    sp = os.path.join(src, *r.split('/'))
    tp = os.path.join(dst, f'wall ({i}).webp')
    stamp = os.path.getsize(sp)  # size of the thumbnail: changes when the photo is replaced
    new[str(i)] = [r, stamp]
    if os.path.exists(tp) and old.get(str(i)) == [r, stamp]:
        continue  # same photo as last time: keep the existing tile untouched
    im = Image.open(sp).convert('RGB'); w, h = im.size; s = min(w, h)
    x = (w - s) // 2; y = int((h - s) * .35) if h > w else 0
    im.crop((x, y, x + s, y + s)).resize((S, S), Image.LANCZOS).save(tp, quality=72, method=6)
    made += 1

# tiles beyond the current count (photos were removed)
for f in os.listdir(dst):
    m = re.fullmatch(r'wall \((\d+)\)\.webp', f)
    if m and int(m.group(1)) > len(rel):
        os.remove(os.path.join(dst, f)); made += 1

if new != old:
    with open(man_p, 'w', encoding='utf-8', newline='\n') as fh:
        json.dump(new, fh, ensure_ascii=False, indent=0)
        fh.write('\n')

p = os.path.join(R, 'index.html')
t = open(p, encoding='utf-8', newline='').read()
t2 = re.sub(r'(class="gal-wall"[^>]*data-n=")\d+', lambda m: m.group(1) + str(len(rel)), t)
if t2 != t:
    open(p, 'w', encoding='utf-8', newline='').write(t2)
print(f'  ギャラリー入口のタイル: {len(rel)} 枚（作り直し {made} 枚）')
