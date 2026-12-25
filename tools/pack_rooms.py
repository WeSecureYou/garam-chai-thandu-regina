"""Packs the eight rendered shop rooms (tools/blender/shop_rooms.py) into one picture, four across and two down.
usage: python3 tools/pack_rooms.py <dir with room0.png .. room7.png>"""
import sys
from pathlib import Path
from PIL import Image

src, out = Path(sys.argv[1]), Path(__file__).resolve().parent.parent / 'public' / 'models' / 'kit' / 'rooms.webp'
atlas = Image.new('RGB', (528 * 4, 360 * 2))
for n in range(8):
    atlas.paste(Image.open(src / f'room{n}.png').convert('RGB'), (n % 4 * 528, n // 4 * 360))
atlas.save(out, quality=82, method=6)
print(out, out.stat().st_size)
