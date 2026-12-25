# Median lit colour of a hero against its brand hex. usage: python3 probe.py still.png D97757 [x0 y0 x1 y1]
import colorsys, sys
from PIL import Image
im = Image.open(sys.argv[1]).convert('RGB')
if len(sys.argv) > 3: im = im.crop(tuple(map(int, sys.argv[3:7])))
im.thumbnail((640, 640))
t = tuple(int(sys.argv[2].lstrip('#')[i:i + 2], 16) / 255 for i in (0, 2, 4)); th, ts, _ = colorsys.rgb_to_hsv(*t)
def near(p):
    h, s, v = colorsys.rgb_to_hsv(*(c / 255 for c in p))
    return abs((h - th + .5) % 1 - .5) * 360 < 14 and s > ts * .45 and v > .25
px = sorted((p for p in im.getdata() if near(p)), key=max)
if len(px) < 50: sys.exit('too few matching pixels: pass a box around the hero')
lit = px[int(len(px) * .4):]; med = [sorted(c)[len(lit) // 2] for c in zip(*lit)]
print('target #%s  lit median #%02X%02X%02X' % (sys.argv[2].lstrip('#').upper(), *med))
print('albedo scale: ' + ' '.join(f'{c} x{t[i] * 255 / max(med[i], 1):.3f}' for i, c in enumerate('RGB')))
