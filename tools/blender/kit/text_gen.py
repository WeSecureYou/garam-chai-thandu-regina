"""Generate crisp Gujarati + English sign, menu, and sticker textures via HarfBuzz (hb-view)."""

import os
import subprocess
import tempfile
import bpy
import numpy as np

GU_FONT = "/System/Library/Fonts/KohinoorGujarati.ttc"
EN_FONT = "/System/Library/Fonts/Supplemental/Arial Bold.ttf"


def _render_hb(text, font, face_idx, size):
    """Render a single text line to an alpha mask (H, W) float32 0..1 using hb-view."""
    with tempfile.NamedTemporaryFile(suffix=".png", delete=False) as tf:
        tmp_path = tf.name
    try:
        cmd = [
            "hb-view",
            font,
            f"--face-index={face_idx}",
            f"--font-size={size}",
            "--margin=8",
            "--foreground=#ffffff",
            "--background=#000000",
            "-O", "png",
            "-o", tmp_path,
            text,
        ]
        subprocess.run(cmd, check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        img = bpy.data.images.load(tmp_path, check_existing=False)
        w, h = img.size[0], img.size[1]
        arr = np.array(img.pixels[:], dtype=np.float32).reshape(h, w, 4)
        bpy.data.images.remove(img)
        # Flip vertically so row 0 is top (numpy image top-down), and take luminance
        mask = arr[::-1, :, 0].copy()
        return mask
    finally:
        if os.path.exists(tmp_path):
            os.remove(tmp_path)


def _paste_text(canvas, text, font, face_idx, size, cx, cy, color, max_w=None, align="center"):
    """Composite anti-aliased shaped text onto RGBA float32 canvas (H, W, 4)."""
    mask = _render_hb(text, font, face_idx, size)
    mh, mw = mask.shape
    if max_w and mw > max_w:
        # Downsample cleanly by simple bilinear-like stride/area via numpy resize
        scale = max_w / mw
        nw = max(4, int(mw * scale))
        nh = max(4, int(mh * scale))
        ys = np.linspace(0, mh - 1, nh).astype(np.int32)
        xs = np.linspace(0, mw - 1, nw).astype(np.int32)
        mask = mask[np.ix_(ys, xs)]
        mh, mw = mask.shape

    ch, cw, _ = canvas.shape
    if align == "center":
        x0 = int(cx - mw // 2)
    elif align == "left":
        x0 = int(cx)
    else:
        x0 = int(cx - mw)
    y0 = int(cy - mh // 2)

    sx0 = max(0, -x0)
    sy0 = max(0, -y0)
    dx0 = max(0, x0)
    dy0 = max(0, y0)
    dx1 = min(cw, x0 + mw)
    dy1 = min(ch, y0 + mh)
    if dx1 <= dx0 or dy1 <= dy0:
        return
    m = mask[sy0:sy0 + (dy1 - dy0), sx0:sx0 + (dx1 - dx0), None]
    rgb = np.array(color[:3], dtype=np.float32)[None, None, :]
    canvas[dy0:dy1, dx0:dx1, :3] = canvas[dy0:dy1, dx0:dx1, :3] * (1.0 - m) + rgb * m
    canvas[dy0:dy1, dx0:dx1, 3:4] = np.maximum(canvas[dy0:dy1, dx0:dx1, 3:4], m)


def _save_canvas_image(name, canvas):
    """Store top-down float32 RGBA canvas into a packed Blender image."""
    h, w, _ = canvas.shape
    if name in bpy.data.images:
        bpy.data.images.remove(bpy.data.images[name])
    img = bpy.data.images.new(name, width=w, height=h, alpha=True, float_buffer=False)
    # Blender expects bottom-up pixels
    flat = np.clip(canvas[::-1, :, :], 0.0, 1.0).astype(np.float32).ravel()
    img.pixels.foreach_set(flat)
    img.pack()
    return img


def build_menu_image():
    """Create 512x768 chalkboard/painted menu board texture with Gujarati + English items."""
    W, H = 512, 768
    c = np.zeros((H, W, 4), dtype=np.float32)
    c[:, :, 3] = 1.0
    # Dark slate-green chalkboard with subtle grain and chalk smudge
    rng = np.random.default_rng(42)
    noise = rng.normal(0.0, 0.015, (H, W, 1)).astype(np.float32)
    base = np.array([0.075, 0.125, 0.095], dtype=np.float32)
    c[:, :, :3] = np.clip(base + noise, 0.02, 0.25)

    # Chalky smudge band in middle
    yy, xx = np.mgrid[0:H, 0:W]
    smudge = np.exp(-((yy - H * 0.55) ** 2) / (2 * (140 ** 2))) * 0.03
    c[:, :, :3] += smudge[:, :, None]

    # Warm marigold border
    c[14:22, 16:W - 16, :3] = [0.85, 0.58, 0.12]
    c[H - 22:H - 14, 16:W - 16, :3] = [0.85, 0.58, 0.12]
    c[14:H - 14, 16:24, :3] = [0.85, 0.58, 0.12]
    c[14:H - 14, W - 24:W - 16, :3] = [0.85, 0.58, 0.12]

    # Header banner
    c[32:142, 32:W - 32, :3] = [0.58, 0.11, 0.09]
    _paste_text(c, "મંગળ બજાર નાસ્તો", GU_FONT, 2, 42, W // 2, 68, (1.0, 0.92, 0.65), max_w=420)
    _paste_text(c, "MANGAL BAZAAR CHAI & SNACKS", EN_FONT, 0, 22, W // 2, 114, (0.98, 0.95, 0.88), max_w=420)

    items = [
        ("ગરમ કીટલી ચા", "Masala Kitli Chai", "$2", (1.0, 0.86, 0.45)),
        ("કચ્છી દાબેલી", "Kacchi Dabeli", "$4", (0.96, 0.95, 0.90)),
        ("સેવ ઉસળ પાંવ", "Sev Usal Pav", "$6", (0.96, 0.95, 0.90)),
        ("ગરમાગરમ ખમણ", "Steaming Khaman", "$5", (0.96, 0.95, 0.90)),
        ("ફાફડા જલેબી", "Fafda & Jalebi", "$5", (1.0, 0.82, 0.40)),
        ("તીખી પાણીપુરી", "Spicy Panipuri", "$4", (0.96, 0.95, 0.90)),
    ]
    y = 185
    for gu, en, pr, col in items:
        _paste_text(c, gu, GU_FONT, 2, 34, 44, y, col, max_w=310, align="left")
        _paste_text(c, en, EN_FONT, 0, 21, 46, y + 32, (0.76, 0.84, 0.78), max_w=300, align="left")
        _paste_text(c, pr, EN_FONT, 0, 34, W - 44, y + 12, (1.0, 0.84, 0.35), max_w=85, align="right")
        c[y + 52:y + 54, 44:W - 44, :3] = [0.22, 0.30, 0.25]
        y += 88

    _paste_text(c, "તાજું · ગરમ · ૨૪ કલાક  |  OPEN LATE", GU_FONT, 2, 22, W // 2, H - 46, (0.95, 0.78, 0.35), max_w=430)
    return _save_canvas_image("tex_menu_board", c)


def build_stall_signs_image():
    """1024x640 sheet of five painted name boards, top to bottom: food, tea, fruit, sarees, panipuri."""
    W, H = 1024, 640
    c = np.zeros((H, W, 4), dtype=np.float32)
    c[:, :, 3] = 1.0
    rng = np.random.default_rng(7)
    boards = [
        ((0.72, 0.07, 0.05), (1.0, 0.95, 0.72), "જલેબી ફાફડા", "FAFDA · JALEBI · KHAMAN"),
        ((0.03, 0.30, 0.36), (1.0, 0.92, 0.66), "રાજુ ચા સ્ટોલ", "RAJU TEA STALL"),
        ((0.96, 0.72, 0.06), (0.10, 0.30, 0.10), "તાજા ફળ શાકભાજી", "FRESH FRUIT & VEG"),
        ((0.55, 0.04, 0.32), (1.0, 0.86, 0.40), "લક્ષ્મી સાડી સેન્ટર", "LAXMI SAREE CENTRE"),
        ((0.08, 0.20, 0.58), (1.0, 0.88, 0.22), "શ્રી પાણીપુરી", "PANI PURI · BHEL"),
    ]
    for i, (bg, fg, gu, en) in enumerate(boards):
        y = i * 128
        c[y:y + 128, :, :3] = bg
        for t in (y + 7, y + 116):
            c[t:t + 5, 10:W - 10, :3] = fg
        _paste_text(c, gu, GU_FONT, 2, 58, W // 2, y + 46, fg, max_w=960)
        _paste_text(c, en, EN_FONT, 0, 34, W // 2, y + 95, (1.0, 1.0, 0.96) if sum(bg) < 1.5 else (0.45, 0.05, 0.03), max_w=960)
    # sun fade and street grime, heavier low down on each board
    grime = rng.random((H // 8, W // 8)).repeat(8, 0).repeat(8, 1)
    low = (np.arange(H) % 128 / 128.0)[:, None]
    c[:, :, :3] *= (1.0 - grime * low * 0.22)[:, :, None].astype(np.float32)
    return _save_canvas_image("tex_stall_signs", c)


def build_elec_stickers_image():
    """Create 512x512 weathered electrical box front face with danger badge + street stickers."""
    W, H = 512, 512
    c = np.zeros((H, W, 4), dtype=np.float32)
    c[:, :, 3] = 1.0
    rng = np.random.default_rng(77)
    # Industrial olive-grey painted steel with grime streaks
    base = np.array([0.31, 0.35, 0.32], dtype=np.float32)
    noise = rng.normal(0.0, 0.025, (H, W, 1)).astype(np.float32)
    c[:, :, :3] = np.clip(base + noise, 0.05, 0.9)

    # Vertical rain streaks
    for x in range(18, W - 18, 27):
        w = int(rng.integers(3, 10))
        y1 = int(rng.integers(120, H))
        c[:y1, x:x + w, :3] *= 0.84

    # High voltage danger plate (yellow + black + red)
    c[70:155, 165:345, :3] = [0.92, 0.72, 0.08]
    c[70:76, 165:345, :3] = [0.1, 0.1, 0.1]
    c[149:155, 165:345, :3] = [0.1, 0.1, 0.1]
    _paste_text(c, "ખતરો 440V", GU_FONT, 2, 30, 255, 100, (0.78, 0.08, 0.06), max_w=160)
    _paste_text(c, "DANGER HIGH VOLTAGE", EN_FONT, 0, 15, 255, 134, (0.08, 0.08, 0.08), max_w=164)

    # Sticker 1: Garba poster (magenta/yellow)
    c[185:285, 65:210, :3] = [0.72, 0.10, 0.36]
    _paste_text(c, "ગરબા નાઇટ", GU_FONT, 2, 28, 137, 222, (1.0, 0.88, 0.25), max_w=130)
    _paste_text(c, "SATURDAY 9PM", EN_FONT, 0, 16, 137, 258, (1.0, 1.0, 1.0), max_w=125)

    # Sticker 2: Tutoring / mobile repair flyer (cyan/blue)
    c[210:295, 260:435, :3] = [0.12, 0.42, 0.68]
    _paste_text(c, "મોબાઇલ રિપેર", GU_FONT, 2, 24, 347, 240, (1.0, 0.98, 0.88), max_w=155)
    _paste_text(c, "11TH AVE · FAST FIX", EN_FONT, 0, 15, 347, 272, (0.95, 0.85, 0.25), max_w=155)

    # Sticker 3: Small orange band sticker
    c[315:372, 110:260, :3] = [0.88, 0.38, 0.08]
    _paste_text(c, "REGINA DRIFT", EN_FONT, 0, 20, 185, 343, (0.1, 0.1, 0.1), max_w=135)

    # Torn white paper poster remnant at bottom right
    c[340:435, 290:415, :3] = [0.84, 0.81, 0.74]
    _paste_text(c, "રહેવા માટે રૂમ", GU_FONT, 2, 20, 352, 372, (0.18, 0.18, 0.20), max_w=110)
    _paste_text(c, "ROOM FOR RENT", EN_FONT, 0, 13, 352, 405, (0.55, 0.12, 0.12), max_w=110)

    return _save_canvas_image("tex_elec_stickers", c)
