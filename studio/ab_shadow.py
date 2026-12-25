# Sheet of a capture made with AB=1: without the tight shadows | with them | difference x5.
import json, sys
from PIL import Image, ImageChops
d = f'shots/studio/{sys.argv[1]}'; ids = list(json.load(open(f'{d}/stats.json'))['stats'])
s = Image.new('RGB', (1920, 360 * len(ids)))
for i, n in enumerate(ids):
    a, b = Image.open(f'{d}/{n}.off.png').convert('RGB'), Image.open(f'{d}/{n}.png').convert('RGB')
    diff = ImageChops.difference(a, b); h = diff.convert('L').histogram(); print(f'{n:9} changed pixels {100 * sum(h[12:]) / sum(h):5.1f}%')
    for k, im in enumerate((a, b, diff.point(lambda v: min(255, v * 5)))): s.paste(im.resize((640, 360)), (k * 640, i * 360))
s.save(f'{d}/shadow_ab.jpg', quality=88)
