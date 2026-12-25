# Blind A/B sheets. usage: python3 studio/ab.py <old> <new>. Do not show key.json to the reviewer.
import json, os, random, sys
from PIL import Image, ImageDraw
old, new = sys.argv[1:3]; out = f'shots/studio/ab_{new}'; os.makedirs(out, exist_ok=True); key = {}
for f in sorted(os.listdir(f'shots/studio/{new}')):
    if not f.endswith('.png') or not os.path.exists(f'shots/studio/{old}/{f}'): continue
    pair = [old, new]; random.shuffle(pair); key[f[:-4]] = {'A': pair[0], 'B': pair[1]}
    sheet = Image.new('RGB', (1280, 1440), 'black')
    for i, t in enumerate(pair):
        sheet.paste(Image.open(f'shots/studio/{t}/{f}').convert('RGB').resize((1280, 720)), (0, 720 * i))
        ImageDraw.Draw(sheet).text((12, 720 * i + 12), 'AB'[i], fill='red', font_size=48)
    sheet.save(f'{out}/{f[:-4]}.jpg', quality=90)
json.dump(key, open(f'{out}.key.json', 'w'), indent=1); print(out)
