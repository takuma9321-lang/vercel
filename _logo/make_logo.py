"""NS ロゴの元データ。3つの太さの SVG / 透明 PNG と、サイトのアイコンをここから作る。
使い方（リポジトリ直下で）: python _logo/make_logo.py    必要なもの: pip install playwright pillow / playwright install chromium
ロゴの形: 46 x 34 の枠。縦2本＋斜め線＝N、横2本＋同じ斜め線＝S。横棒と縦棒のすき間は太さに関係なく 7。"""
import asyncio, io, math, os
from PIL import Image
from playwright.async_api import async_playwright
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE)
WEIGHT = {'regular': 2, 'bold': 3.75, 'light': .75}  # 線の太さ（高さ 34 に対して）= 5.9% / 11% / 2.2%

def mark(w, h, t, gap, ox=0, oy=0):
    """w x h の枠に、太さ t・すき間 gap（棒の先から向かいの縦棒の内側まで）で描いたパス"""
    L = math.hypot(w, h); a = t / 2 * L / h; b = t / 2 * L / w; e = w - t - gap
    P = [[(0, 0), (t, 0), (t, h), (0, h)], [(w - t, 0), (w, 0), (w, h), (w - t, h)], [(0, 0), (e, 0), (e, t), (0, t)],
         [(w - e, h - t), (w, h - t), (w, h), (w - e, h)], [(0, 0), (a, 0), (w, h - b), (w, h), (w - a, h), (0, b)]]
    f = lambda v: f'{v:.2f}'.rstrip('0').rstrip('.')
    return ''.join('M' + 'L'.join(f'{f(x + ox)} {f(y + oy)}' for x, y in p) + 'Z' for p in P)

def svg(name, color='#fff'):
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 46 34"><path fill="{color}" d="{mark(46, 34, WEIGHT[name], 7)}"/></svg>'

async def shot(b, s, w, h):
    pg = await b.new_page(viewport={'width': w, 'height': h})
    await pg.set_content(f'<style>body{{margin:0;background:transparent}}svg{{display:block;width:{w}px;height:{h}px}}</style>{s}')
    r = await pg.screenshot(omit_background=True); await pg.close(); return Image.open(io.BytesIO(r)).convert('RGBA')

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch()
        for n in WEIGHT:
            for c, x in (('white', '#fff'), ('black', '#050505')):
                open(os.path.join(HERE, f'ns-logo-{n}-{c}.svg'), 'w').write(svg(n, x) + '\n')
                (await shot(b, svg(n, x), 2300, 1700)).save(os.path.join(HERE, f'ns-logo-{n}-{c}.png'), optimize=True)
        # アイコンは太い版。小さい寸法では線がにじまないよう、縦横を整数のドットに合わせる（比率が 1% ほど変わる）
        bg = lambda n, r, d: f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {n} {n}"><rect width="{n}" height="{n}" rx="{r}" fill="#050505"/><path fill="#fff" d="{d}"/></svg>'
        fav = bg(64, 12, mark(48, 36, 4, 8, 8, 14)); open(os.path.join(ROOT, 'favicon.svg'), 'w').write(fav + '\n')
        i16 = await shot(b, bg(16, 3, mark(14, 10, 1.15, 2.45, 1, 3)), 16, 16); i32 = await shot(b, fav, 32, 32)
        i48 = await shot(b, bg(48, 9, mark(36, 27, 3, 6, 6, 10)), 48, 48)
        i48.save(os.path.join(ROOT, 'favicon.ico'), sizes=[(16, 16), (32, 32), (48, 48)], append_images=[i16, i32])
        k = 116 / 46
        (await shot(b, bg(180, 0, mark(116, 34 * k, 3.75 * k, 7 * k, 32, (180 - 34 * k) / 2)), 180, 180)).convert('RGB').save(os.path.join(ROOT, 'apple-touch-icon.png'))
        await b.close()

if __name__ == '__main__':
    asyncio.run(main())
