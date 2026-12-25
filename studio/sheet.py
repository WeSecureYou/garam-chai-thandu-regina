# Contact sheet of a capture. usage: python3 studio/sheet.py <tag>
import json, sys
from PIL import Image
d = f'shots/studio/{sys.argv[1]}'; ids = list(json.load(open(f'{d}/stats.json'))['stats'])
s = Image.new('RGB', (1280, 360 * ((len(ids) + 1) // 2)))
for i, n in enumerate(ids): s.paste(Image.open(f'{d}/{n}.png').convert('RGB').resize((640, 360)), (i % 2 * 640, i // 2 * 360))
s.save(f'{d}/sheet.jpg', quality=88)
