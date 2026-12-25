# usage: python3 studio/check.py <tag> [--against <tag>]
import json, os, sys
from PIL import Image, ImageChops, ImageFilter, ImageStat

def measure(path):
    im = Image.open(path).convert('RGB')
    l = im.convert('L'); h = l.histogram(); n = sum(h)
    # flat = 16 px tiles with almost no tonal variation in the lower two thirds (ground, walls, trees; not sky)
    W, H = l.size; tiles = flat = 0
    for y in range(H // 3, H - 15, 16):
        for x in range(0, W - 15, 16):
            tiles += 1; flat += ImageStat.Stat(l.crop((x, y, x + 16, y + 16))).stddev[0] < 3
    return dict(white=100 * sum(h[253:]) / n, black=100 * sum(h[:3]) / n, flat=100 * flat / tiles,
                detail=ImageStat.Stat(l.filter(ImageFilter.FIND_EDGES)).mean[0],
                sat=ImageStat.Stat(im.convert('HSV')).mean[1] / 2.55)

tag = sys.argv[1]; base = sys.argv[3] if '--against' in sys.argv else None
d = f'shots/studio/{tag}'; S = json.load(open(f'{d}/stats.json'))
bad = [f'error: {e[:200]}' for e in S['errors']]
print('shot      tris(M) calls white% black% flat%  detail sat%')
for k, v in S['stats'].items():
    m = measure(f'{d}/{k}.png')
    print(f"{k:9} {v['tris']/1e6:6.2f} {v['calls']:5} {m['white']:6.2f} {m['black']:6.2f} {m['flat']:5.1f} {m['detail']:7.2f} {m['sat']:5.1f}")
    B = S.get("budget") or {}
    if v["tris"] > B.get("tris", 1e12) or v["calls"] > B.get("calls", 1e12): bad.append(f"{k}: over budget")
    if m['white'] > 1 or m['black'] > 1: bad.append(f'{k}: clipped')
    if base and os.path.exists(f'shots/studio/{base}/{k}.png'):
        o = measure(f'shots/studio/{base}/{k}.png')
        if m['flat'] > o['flat'] + 1: bad.append(f"{k}: flatter than {base} ({o['flat']:.1f} -> {m['flat']:.1f})")
print('\n'.join(bad) or 'PASS'); sys.exit(bool(bad))
