import os, sys, math
from PIL import Image, ImageDraw, ImageFont

out_dir = sys.argv[1] if len(sys.argv) > 1 else '.'
os.makedirs(out_dir, exist_ok=True)

F_COND = '/System/Library/Fonts/Supplemental/DIN Condensed Bold.ttf'
F_ALT = '/System/Library/Fonts/Supplemental/DIN Alternate Bold.ttf'
F_BLK = '/System/Library/Fonts/Supplemental/Arial Black.ttf'
F_ITAL = '/System/Library/Fonts/Supplemental/Arial Bold Italic.ttf'

def font(path, size):
    try: return ImageFont.truetype(path, size)
    except Exception: return ImageFont.load_default()

NAVY = (11, 24, 54, 255)
NAVY_DEEP = (6, 12, 28, 255)
NAVY_LIGHT = (24, 48, 96, 255)
SAFFRON = (242, 138, 22, 255)
SAFFRON_HI = (255, 180, 48, 255)
WHITE = (244, 241, 234, 255)

def draw_tracked(draw, pos, text, fnt, fill, track=4, shadow=None):
    x, y = pos
    if shadow:
        sx, sy = x + 2, y + 2
        for ch in text:
            draw.text((sx, sy), ch, font=fnt, fill=shadow)
            sx += draw.textlength(ch, font=fnt) + track
    for ch in text:
        draw.text((x, y), ch, font=fnt, fill=fill)
        x += draw.textlength(ch, font=fnt) + track

def paint_side_band(h=410):
    # Right-side orientation: x=0 is rear (-Z/tail), x=1024 is front (+Z/nose)
    band = Image.new('RGBA', (1024, h), NAVY)
    d = ImageDraw.Draw(band)
    for y in range(h):
        t = y / float(h - 1)
        r = int(NAVY_LIGHT[0]*(1-t*0.65) + NAVY_DEEP[0]*(t*0.65))
        g = int(NAVY_LIGHT[1]*(1-t*0.65) + NAVY_DEEP[1]*(t*0.65))
        b = int(NAVY_LIGHT[2]*(1-t*0.65) + NAVY_DEEP[2]*(t*0.65))
        d.line([(0, y), (1023, y)], fill=(r, g, b, 255))
    # Sweeping saffron speed band (rear high -> nose low)
    d.polygon([(0, int(h*.32)), (330, int(h*.41)), (740, int(h*.66)), (1024, int(h*.72)),
               (1024, int(h*.87)), (680, int(h*.84)), (300, int(h*.72)), (0, int(h*.64))], fill=SAFFRON)
    d.polygon([(0, int(h*.315)), (330, int(h*.405)), (740, int(h*.655)), (1024, int(h*.715)),
               (1024, int(h*.735)), (740, int(h*.675)), (330, int(h*.425)), (0, int(h*.335))], fill=SAFFRON_HI)
    # Crisp white pinstripes
    d.polygon([(0, int(h*.28)), (330, int(h*.37)), (740, int(h*.62)), (1024, int(h*.68)),
               (1024, int(h*.70)), (740, int(h*.64)), (330, int(h*.39)), (0, int(h*.30))], fill=WHITE)
    d.polygon([(0, int(h*.66)), (300, int(h*.74)), (680, int(h*.86)), (1024, int(h*.89)),
               (1024, int(h*.91)), (680, int(h*.88)), (300, int(h*.76)), (0, int(h*.68))], fill=WHITE)
    # Shark-fin flash
    d.polygon([(60, int(h*.09)), (310, int(h*.19)), (250, int(h*.28)), (36, int(h*.20))], fill=SAFFRON)
    d.polygon([(56, int(h*.07)), (318, int(h*.175)), (310, int(h*.195)), (48, int(h*.095))], fill=WHITE)
    # Dark floor skirt band
    d.rectangle([0, int(h*.92), 1024, h], fill=(10, 12, 16, 255))
    # Subtle checkered accent near rear
    for i in range(5):
        y0 = int(h*.34) + i * int(h*.055)
        d.rectangle([10 + (i%2)*14, y0, 22 + (i%2)*14, y0 + int(h*.045)], fill=NAVY_DEEP if i%2==0 else WHITE)
    # Text on RIGHT side (shifted slightly toward rear of sidepod so it clears the intake lip!)
    draw_tracked(d, (218, int(h*.505)), 'GARAM CHAI', font(F_COND, 54), NAVY_DEEP, track=3)
    draw_tracked(d, (272, int(h*.635)), 'RACING', font(F_COND, 34), WHITE, track=10, shadow=(8, 14, 30, 220))
    d.text((112, int(h*.06)), '7', font=font(F_ITAL, 100), fill=NAVY_DEEP)
    d.text((106, int(h*.045)), '7', font=font(F_ITAL, 100), fill=WHITE)
    draw_tracked(d, (802, int(h*.735)), 'GCR-07', font(F_ALT, 32), NAVY_DEEP, track=2)
    return band

def paint_side_band_left(h=410):
    # Left-side orientation: x=0 is FRONT (+Z/nose), x=1024 is REAR (-Z/tail)
    # Background stripes mirrored horizontally so swooshes sweep identically nose-low -> rear-high!
    band = Image.new('RGBA', (1024, h), NAVY)
    d = ImageDraw.Draw(band)
    for y in range(h):
        t = y / float(h - 1)
        r = int(NAVY_LIGHT[0]*(1-t*0.65) + NAVY_DEEP[0]*(t*0.65))
        g = int(NAVY_LIGHT[1]*(1-t*0.65) + NAVY_DEEP[1]*(t*0.65))
        b = int(NAVY_LIGHT[2]*(1-t*0.65) + NAVY_DEEP[2]*(t*0.65))
        d.line([(0, y), (1023, y)], fill=(r, g, b, 255))
    def mx(pts): return [(1024 - x, y) for x, y in pts]
    d.polygon(mx([(0, int(h*.32)), (330, int(h*.41)), (740, int(h*.66)), (1024, int(h*.72)),
                  (1024, int(h*.87)), (680, int(h*.84)), (300, int(h*.72)), (0, int(h*.64))]), fill=SAFFRON)
    d.polygon(mx([(0, int(h*.315)), (330, int(h*.405)), (740, int(h*.655)), (1024, int(h*.715)),
                  (1024, int(h*.735)), (740, int(h*.675)), (330, int(h*.425)), (0, int(h*.335))]), fill=SAFFRON_HI)
    d.polygon(mx([(0, int(h*.28)), (330, int(h*.37)), (740, int(h*.62)), (1024, int(h*.68)),
                  (1024, int(h*.70)), (740, int(h*.64)), (330, int(h*.39)), (0, int(h*.30))]), fill=WHITE)
    d.polygon(mx([(0, int(h*.66)), (300, int(h*.74)), (680, int(h*.86)), (1024, int(h*.89)),
                  (1024, int(h*.91)), (680, int(h*.88)), (300, int(h*.76)), (0, int(h*.68))]), fill=WHITE)
    d.polygon(mx([(60, int(h*.09)), (310, int(h*.19)), (250, int(h*.28)), (36, int(h*.20))]), fill=SAFFRON)
    d.polygon(mx([(56, int(h*.07)), (318, int(h*.175)), (310, int(h*.195)), (48, int(h*.095))]), fill=WHITE)
    d.rectangle([0, int(h*.92), 1024, h], fill=(10, 12, 16, 255))
    for i in range(5):
        y0 = int(h*.34) + i * int(h*.055)
        d.rectangle([1000 - (i%2)*14, y0, 1012 - (i%2)*14, y0 + int(h*.045)], fill=NAVY_DEEP if i%2==0 else WHITE)
    # Text reads NORMAL LEFT-TO-RIGHT on left sidepod!
    draw_tracked(d, (590, int(h*.505)), 'GARAM CHAI', font(F_COND, 54), NAVY_DEEP, track=3)
    draw_tracked(d, (644, int(h*.635)), 'RACING', font(F_COND, 34), WHITE, track=10, shadow=(8, 14, 30, 220))
    d.text((854, int(h*.06)), '7', font=font(F_ITAL, 100), fill=NAVY_DEEP)
    d.text((848, int(h*.045)), '7', font=font(F_ITAL, 100), fill=WHITE)
    draw_tracked(d, (112, int(h*.735)), 'GCR-07', font(F_ALT, 32), NAVY_DEEP, track=2)
    return band

# Assemble 1024x1024 livery atlas:
# PIL y=0..410   (Blender V=0.60..1.00): RIGHT side (-X)
# PIL y=410..820 (Blender V=0.20..0.60): LEFT side (+X)
# PIL y=820..1024, x=0..512   (Blender V=0.00..0.20, U=0.00..0.50): TOP-DOWN
# PIL y=820..1024, x=512..1024(Blender V=0.00..0.20, U=0.50..1.00): WING ACCENT
img = Image.new('RGBA', (1024, 1024), NAVY)
img.paste(paint_side_band(410), (0, 0))
img.paste(paint_side_band_left(410), (0, 410))

d = ImageDraw.Draw(img)
# Top-down panel (x=0..512, y=820..1024; PIL y=820 is nose, y=1024 is rear)
for x in range(512):
    dist = abs(x - 256) / 256.0
    r = int(NAVY_LIGHT[0]*(1-dist*0.55) + NAVY_DEEP[0]*(dist*0.55))
    g = int(NAVY_LIGHT[1]*(1-dist*0.55) + NAVY_DEEP[1]*(dist*0.55))
    b = int(NAVY_LIGHT[2]*(1-dist*0.55) + NAVY_DEEP[2]*(dist*0.55))
    d.line([(x, 820), (x, 1023)], fill=(r, g, b, 255))
d.polygon([(208, 820), (242, 820), (232, 1024), (176, 1024)], fill=SAFFRON)
d.polygon([(270, 820), (304, 820), (336, 1024), (280, 1024)], fill=SAFFRON)
d.polygon([(198, 820), (204, 820), (168, 1024), (160, 1024)], fill=WHITE)
d.polygon([(308, 820), (314, 820), (352, 1024), (344, 1024)], fill=WHITE)
d.polygon([(156, 820), (356, 820), (256, 872)], fill=SAFFRON)
d.polygon([(148, 820), (160, 820), (256, 876), (352, 820), (364, 820), (256, 882)], fill=WHITE)
f7 = font(F_BLK, 68)
tw = d.textlength('7', font=f7)
d.text((256 - tw/2 + 2, 880), '7', font=f7, fill=NAVY_DEEP)
d.text((256 - tw/2, 878), '7', font=f7, fill=WHITE)

# Wing accent panel (x=512..1024, y=820..1024)
d.rectangle([512, 820, 1023, 1023], fill=SAFFRON)
d.rectangle([512, 820, 1023, 848], fill=NAVY)
d.rectangle([512, 848, 1023, 856], fill=WHITE)
d.rectangle([512, 990, 1023, 998], fill=WHITE)
d.rectangle([512, 998, 1023, 1023], fill=NAVY)
draw_tracked(d, (592, 878), 'GARAM CHAI', font(F_COND, 82), NAVY_DEEP, track=4)
draw_tracked(d, (680, 948), 'RACING - 7', font(F_COND, 38), WHITE, track=6)

img.convert('RGB').save(os.path.join(out_dir, 'livery.png'), optimize=True)

# 2. CARBON FIBRE 2x2 TWILL WEAVE (256x256 tileable)
carb = Image.new('RGB', (256, 256), (18, 20, 25))
px = carb.load()
cell = 8
for y in range(256):
    for x in range(256):
        cx = x // cell; cy = y // cell
        lx = (x % cell) / float(cell); ly = (y % cell) / float(cell)
        if ((cx + cy) % 4) < 2:
            shade = 20 + int(22 * math.sin(lx * math.pi)) + (4 if (cy % 2 == 0) else 0)
        else:
            shade = 13 + int(16 * math.sin(ly * math.pi)) + (3 if (cx % 2 == 0) else 0)
        px[x, y] = (shade, shade + 2, shade + 6)
carb.save(os.path.join(out_dir, 'carbon.png'), optimize=True)

# 3. TYRE SIDEWALL (512x512 radial, center 256,256; corners are pure dark rubber for tread!)
tyre = Image.new('RGB', (512, 512), (20, 21, 24))
tp = tyre.load()
for y in range(512):
    for x in range(512):
        dx = x - 256.0; dy = y - 256.0
        r = math.hypot(dx, dy) / 256.0
        grain = int(3 * math.sin(r * 180.0) + 2 * math.sin(math.atan2(dy, dx) * 32.0))
        base = 20 + grain if r > 0.91 else (26 + grain if r > 0.72 else (22 + grain if r > 0.50 else 16))
        base = max(10, min(46, base))
        tp[x, y] = (base, base + 1, base + 2)
td = ImageDraw.Draw(tyre)
for start_a, end_a in [(-32, 32), (148, 212)]:
    td.arc([48, 48, 464, 464], start=start_a, end=end_a, fill=(242, 138, 22), width=13)
td.ellipse([78, 78, 434, 434], outline=(70, 74, 82), width=2)
def draw_curved_text(base_img, text, radius, center_deg, step_deg, fnt, fill, flip=False):
    n = len(text)
    for i, ch in enumerate(text):
        off = (i - (n - 1) / 2.0) * step_deg
        ang_deg = center_deg + (-off if flip else off)
        ang = math.radians(ang_deg)
        tx = int(256 + math.cos(ang) * radius)
        ty = int(256 + math.sin(ang) * radius)
        tmp = Image.new('RGBA', (64, 64), (0, 0, 0, 0))
        tmd = ImageDraw.Draw(tmp)
        bb = tmd.textbbox((0, 0), ch, font=fnt)
        w, h = bb[2] - bb[0], bb[3] - bb[1]
        tmd.text((32 - w/2 - bb[0], 32 - h/2 - bb[1]), ch, font=fnt, fill=fill)
        rot = tmp.rotate(-(ang_deg + (-90 if flip else 90)), resample=Image.BICUBIC)
        base_img.paste(rot, (tx - 32, ty - 32), rot)
tf = font(F_COND, 38)
draw_curved_text(tyre, 'GARAM CHAI', 202, -90, 9.0, tf, (242, 148, 30, 255), flip=False)
draw_curved_text(tyre, 'GCR SLICK 18', 202, 90, 8.8, tf, (238, 236, 230, 255), flip=True)
tyre.save(os.path.join(out_dir, 'tyre.png'), optimize=True)

# 4. RIM (256x256 radial gunmetal + saffron lip ring)
rim = Image.new('RGB', (256, 256), (48, 52, 60))
rp = rim.load()
for y in range(256):
    for x in range(256):
        dx = x - 128.0; dy = y - 128.0
        r = math.hypot(dx, dy) / 128.0
        a = math.atan2(dy, dx)
        br = int(8 * math.sin(r * 90.0) + 4 * math.sin(a * 20.0))
        if 0.86 < r < 0.96:
            rp[x, y] = (232, 134, 24)
        elif r < 0.24:
            rp[x, y] = (205, 42, 32) if (dx >= 0) else (28, 72, 168)
        else:
            v = max(28, min(105, 58 + br))
            rp[x, y] = (v, v + 3, v + 9)
rim.save(os.path.join(out_dir, 'rim.png'), optimize=True)
print('Generated F1 textures v2 in', out_dir)
