"""Packs Poly Haven 1k maps into public/scan. usage: python3 tools/pack_scans.py <dir with <asset>.{d,n,r}.jpg>
Prints the sRGB value of each new colour map's linear mean, for the SRGB table in src/scans.js."""
import sys
from pathlib import Path
from PIL import Image, ImageStat

SRC, OUT = Path(sys.argv[1]), Path(__file__).resolve().parent.parent / 'public' / 'scan'
# layer -> asset, turned a quarter (grain must run along the boards), share of grey mixed in (paint, not timber, sets the colour)
NEW = {2: ('asphalt_04', False, 0), 7: ('white_stucco_02', False, 0), 12: ('fine_grained_wood', True, .8)}
ROUGH = {5: 'red_brick_03', 6: 'concrete_wall_008', 7: 'white_stucco_02', 8: 'grey_roof_01', 9: 'corrugated_iron_02', 12: 'fine_grained_wood'}
lin = lambda v: v / 12.92 if v <= .04045 else ((v + .055) / 1.055) ** 2.4
srgb = lambda v: v * 12.92 if v <= .0031308 else 1.055 * v ** (1 / 2.4) - .055

def load(asset, kind, turn, mode):
    im = Image.open(SRC / f'{asset}.{kind}.jpg').convert(mode)
    return im.transpose(Image.ROTATE_90) if turn else im

for k, (asset, turn, grey) in NEW.items():
    c = load(asset, 'd', turn, 'RGB')
    if grey: c = Image.blend(c, c.convert('L').convert('RGB'), grey)
    c.save(OUT / f'c{k}.webp', quality=78, method=6)
    hist = c.histogram()
    mean = [sum(n * lin(v / 255) for v, n in enumerate(hist[i * 256:(i + 1) * 256])) / (c.width * c.height) for i in range(3)]
    print(k, [round(srgb(m) * 255) for m in mean])
    x, y, _ = load(asset, 'n', turn, 'RGB').split()
    if turn: x, y = y.point(lambda v: 255 - v), x   # the normals turn with the picture
    blue = Image.new('L', x.size, 255)
    Image.merge('RGB', (x, y, blue)).resize((512, 512), Image.LANCZOS).save(OUT / f'n{k}.webp', quality=88, method=6)
    tall = Image.new('L', (1024, 2048)); tall.paste(x, (0, 0)); tall.paste(y, (0, 1024))
    tall.save(OUT / 'high' / f'n{k}.webp', quality=82, method=6)

# roughness, centred on 128 so the shader only adds the variation to each material's own value
for k, asset in ROUGH.items():
    turn = k in NEW and NEW[k][1]
    r = load(asset, 'r', turn, 'L').resize((512, 512), Image.LANCZOS)
    m = ImageStat.Stat(r).mean[0]
    r.point(lambda v: max(0, min(255, round(128 + v - m)))).save(OUT / f'r{k}.webp', quality=72, method=6)
