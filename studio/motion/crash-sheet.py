# strips out of the frames of crash-test.mjs: python3 crash-sheet.py <folder> <tag> <out.jpg> [kinds]
import sys, os
from PIL import Image, ImageDraw
d, tag, out = sys.argv[1:4]; kinds = (sys.argv[4] if len(sys.argv) > 4 else 'head side rear pole parked').split()
rows = [f'{k}-{v}' for k in kinds for v in (30, 60, 100)] + ['after']; rows = [r for r in rows if os.path.exists(f'{d}/{tag}-{r}-0.jpg')]
W, H = 330, 186; sheet = Image.new('RGB', (W * 6, H * len(rows))); g = ImageDraw.Draw(sheet)
for y, r in enumerate(rows):
    for x in range(6):
        f = f'{d}/{tag}-{r}-{x}.jpg'
        if os.path.exists(f): sheet.paste(Image.open(f).resize((W, H)), (x * W, y * H))
    g.text((6, y * H + 4), f'{tag} {r}', fill='white', stroke_width=2, stroke_fill='black')
sheet.save(out, quality=86); print(out, sheet.size)
