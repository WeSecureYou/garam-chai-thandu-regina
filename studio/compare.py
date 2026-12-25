# Our frame beside the closest reference frame, same size. usage: python3 studio/compare.py <tag>
import json, os, sys
from PIL import Image

d = f'shots/studio/{sys.argv[1]}'
ids = list(json.load(open(f'{d}/stats.json'))['stats'])
REF = {'drive': 'nyc_ride_full', 'golden': 'nyc_evening_full', 'night': 'nyc_evening_full', 'bluehour': 'nyc_evening_full'}
s = Image.new('RGB', (1284, 364 * len(ids)), (255, 255, 255))
for i, n in enumerate(ids):
    for x, path in ((0, f'{d}/{n}.png'), (644, f"shots/ref/{REF.get(n, 'nyc_street_full')}.jpg")):
        im = Image.open(path).convert('RGB'); im.thumbnail((640, 360))
        s.paste(im, (x + (640 - im.width) // 2, i * 364 + (360 - im.height) // 2))
s.save(f'{d}/compare.jpg', quality=88)
print(f'{d}/compare.jpg  (ours left, reference right: {", ".join(ids)})')
