"""Enlarged pieces of captures. usage: python3 studio/crop.py out.jpg cols width file:x,y,w,h ..."""
import sys
from PIL import Image
out, cols, W = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]); ims = []
for a in sys.argv[4:]:
    f, b = a.rsplit(':', 1); x, y, w, h = map(int, b.split(',')); m = Image.open(f).convert('RGB').crop((x, y, x + w, y + h)); ims.append(m.resize((W, round(W * h / w)), Image.LANCZOS))
H = max(i.height for i in ims); rows = -(-len(ims) // cols); s = Image.new('RGB', (cols * W, rows * H))
for i, m in enumerate(ims): s.paste(m, (i % cols * W, i // cols * H))
s.save(out, quality=90)
