# Narrow the scanned photos down to candidates for Claude to review.
# Run AFTER scan_photos.py has printed "done" (it needs _originals/_scan/index.csv and the sheets).
# Usage (in the portfolio folder):  python pick_candidates.py        (optional: python pick_candidates.py 4  = per-shoot limit)
# Reads only the small thumbnails in the sheets (not the originals), so it is quick.
# Output: _originals/_scan/cand/cand_001.jpg ... + cand.csv
import sys, os, csv, math
from PIL import Image, ImageDraw, ImageStat, ImageFilter
HERE = os.path.dirname(os.path.abspath(__file__)); SCAN = os.path.join(HERE, "_originals", "_scan"); OUT = os.path.join(SCAN, "cand")
os.makedirs(OUT, exist_ok=True)
PER = int(sys.argv[1]) if len(sys.argv) > 1 else 4
CELL, COLS, ROWS = 300, 6, 5; PERSHEET = COLS * ROWS

rows = list(csv.DictReader(open(os.path.join(SCAN, "index.csv"), encoding="utf-8")))
print(len(rows), "photos in index")
sheets = {}
def thumb(r):
    n = int(r["n"]); s = (n - 1) // PERSHEET + 1; j = (n - 1) % PERSHEET
    if s not in sheets:
        sheets.clear(); sheets[s] = Image.open(os.path.join(SCAN, f"sheet_{s:03d}.jpg")).convert("RGB")
    w, h = int(r["w"]), int(r["h"]); k = CELL / max(w, h); tw, th = max(1, round(w * k)), max(1, round(h * k))
    x, y = (j % COLS) * CELL + (CELL - tw) // 2, (j // COLS) * (CELL + 18) + (CELL - th) // 2
    return sheets[s].crop((x, y, x + tw, y + th))

def dhash(im):
    g = im.convert("L").resize((9, 8)); p = list(g.getdata())
    return sum(1 << i for i in range(64) if p[(i // 8) * 9 + i % 8] > p[(i // 8) * 9 + i % 8 + 1])
def feats(im):
    g = im.convert("L"); st = ImageStat.Stat(g); mean, sd = st.mean[0], st.stddev[0]
    hist = g.histogram(); n = sum(hist); clip = (sum(hist[:4]) + sum(hist[252:])) / n
    edges = ImageStat.Stat(g.filter(ImageFilter.FIND_EDGES)).stddev[0]          # detail / sharpness proxy
    # colourfulness (Hasler & Suesstrunk) on a small copy
    sm = im.resize((64, 64)); px = list(sm.getdata())
    a = [p[0] - p[1] for p in px]; yb = [(p[0] + p[1]) / 2 - p[2] for p in px]
    def ms(v):
        m = sum(v) / len(v); return m, math.sqrt(sum((x - m) ** 2 for x in v) / len(v))
    (ma, sa), (mb, sb) = ms(a), ms(yb)
    col = math.sqrt(sa * sa + sb * sb) + .3 * math.sqrt(ma * ma + mb * mb)
    return dict(mean=mean, sd=sd, clip=clip, edge=edges, col=col)

by = {}
for i, r in enumerate(rows):
    if i % 500 == 0: print("scoring", i)
    try: im = thumb(r)
    except Exception as e: print("skip", r["path"], e); continue
    f = feats(im); f["hash"] = dhash(im); f["r"] = r
    rating = int(r["rating"]) if str(r.get("rating", "")).lstrip("-").isdigit() else 0
    # exposure close to mid, good contrast, some colour, detail; heavy clipping penalised; star rating weighs most
    f["score"] = (-abs(f["mean"] - 115) / 40 + f["sd"] / 30 + f["col"] / 40 + f["edge"] / 25 - f["clip"] * 6 + rating * 3)
    f["rating"] = rating
    shoot = r["path"].replace("\\", "/").split("/")[0]
    by.setdefault(shoot, []).append(f)

picked = []
for shoot, fs in by.items():
    fs.sort(key=lambda f: f["r"]["path"])
    groups = []  # bursts: consecutive frames that look alike
    for f in fs:
        if groups and bin(groups[-1][-1]["hash"] ^ f["hash"]).count("1") <= 12: groups[-1].append(f)
        else: groups.append([f])
    best = [max(g, key=lambda f: f["score"]) for g in groups]
    best.sort(key=lambda f: -f["score"])
    keep = [f for f in best if f["rating"] >= 4] or []
    for f in best:
        if len(keep) >= max(PER, len([x for x in keep if x["rating"] >= 4])): break
        if f not in keep: keep.append(f)
    picked += [(shoot, f) for f in keep]
print(len(picked), "candidates from", len(by), "shoots")

with open(os.path.join(OUT, "cand.csv"), "w", newline="", encoding="utf-8") as fo:
    w = csv.writer(fo); w.writerow(["c", "shoot", "path", "score", "rating"])
    sheet = None; k = 0
    for c, (shoot, f) in enumerate(picked, 1):
        w.writerow([c, shoot, f["r"]["path"], round(f["score"], 2), f["rating"]])
        j = (c - 1) % PERSHEET
        if j == 0:
            if sheet: sheet.save(os.path.join(OUT, f"cand_{k:03d}.jpg"), quality=82)
            k += 1; sheet = Image.new("RGB", (COLS * CELL, ROWS * (CELL + 18)), (20, 20, 20)); dr = ImageDraw.Draw(sheet)
        im = thumb(f["r"]); x, y = (j % COLS) * CELL, (j // COLS) * (CELL + 18)
        sheet.paste(im, (x + (CELL - im.width) // 2, y + (CELL - im.height) // 2))
        dr.text((x + 4, y + CELL + 3), f"{c}", fill=(255, 220, 0))
    if sheet: sheet.save(os.path.join(OUT, f"cand_{k:03d}.jpg"), quality=82)
print("done:", k, "candidate sheets ->", OUT)
