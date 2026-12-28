"""Lays any pictures side by side to look at. usage: python3 studio/grid.py out.jpg cols width a.png b.png ..."""
import sys
from PIL import Image
out, cols, w, files = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]), sys.argv[4:]
ims = [Image.open(f).convert('RGB') for f in files]; h = round(w * ims[0].height / ims[0].width)
rows = -(-len(ims) // cols); s = Image.new('RGB', (cols * w, rows * h))
for i, m in enumerate(ims): s.paste(m.resize((w, h), Image.LANCZOS), (i % cols * w, i // cols * h))
s.save(out, quality=90)
