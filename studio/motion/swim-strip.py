# Draws strip.json of swim-strip.mjs: each stroke from the side, from above and from behind. Left limbs orange, right blue.
import json, sys
from PIL import Image, ImageDraw
D = json.load(open(sys.argv[1])); W, H, S = 200, 170, 78
img = Image.new('RGB', (W * 8, H * 2 * len(D)), (24, 40, 48)); d = ImageDraw.Draw(img)
BODY = [(0, 1), (1, 2), (2, 3), (3, 4)]; L = [(3, 5), (5, 6), (6, 7), (7, 8), (1, 13), (13, 14), (14, 15), (15, 16)]; R = [(3, 9), (9, 10), (10, 11), (11, 12), (1, 17), (17, 18), (18, 19), (19, 20)]
for r, row in enumerate(D):
    for i, P in enumerate(row['fr']):
        for v in (0, 1):
            y0 = (r * 2 + v) * H; ox = i * W + W / 2; oy = y0 + (H * .42 if not row.get('land') else H * .95)
            def at(p):
                if v == 0: return (ox + p[2] * S, oy - p[1] * S)            # side: forward is right
                return (ox + p[2] * S, y0 + H / 2 - p[0] * S) if not row.get('land') and row['mode'] not in ('tread', 'gasp') else (ox - p[0] * S, oy - p[1] * S)
            if v == 0 and not row.get('land'): d.line([(i * W, oy), (i * W + W, oy)], fill=(70, 130, 150))
            for bones, col in ((R, (90, 160, 255)), (BODY, (235, 235, 235)), (L, (255, 160, 70))):
                for a, b in bones:
                    if P[a] and P[b]: d.line([at(P[a]), at(P[b])], fill=col, width=4)
            x, y = at(P[4]); d.ellipse([x - 8, y - 8, x + 8, y + 8], outline=(255, 255, 255), width=2)
    d.text((6, r * 2 * H + 4), f"{row['mode']}  fastest joint {row['fastest']} rad/s", fill=(255, 255, 255))
img.save(sys.argv[2])
