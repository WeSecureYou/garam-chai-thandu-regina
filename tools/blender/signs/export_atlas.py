"""Export final 4096px + 1536px WebP sign atlases (< 1.6 MB each), signs.json, and 1:1 inspection crops."""
import argparse
import json
import subprocess
from pathlib import Path

import numpy as np
from PIL import Image

SCRIPT_DIR = Path(__file__).resolve().parent
LAYOUT_JSON = SCRIPT_DIR / "layout_data.json"
REPO_ROOT = SCRIPT_DIR.parents[2]
OUT_DIR = REPO_ROOT / "public" / "models" / "street"
MAX_BYTES = int(1.58 * 1024 * 1024)  # Strictly under 1.6 MB


def srgb_to_linear(arr):
    a = arr.astype(np.float32) / 255.0
    return np.where(a <= 0.04045, a / 12.92, ((a + 0.055) / 1.055) ** 2.4)


def encode_webp_under_limit(src_png, dst_webp, max_bytes=MAX_BYTES, start_q=82, min_q=66):
    q = start_q
    while q >= min_q:
        cmd = ["cwebp", "-quiet", "-q", str(q), "-m", "6", "-sharp_yuv", str(src_png), "-o", str(dst_webp)]
        subprocess.run(cmd, check=True)
        sz = dst_webp.stat().st_size
        print(f"  {dst_webp.name}: q={q} -> {sz / 1024:.1f} KB ({sz / (1024*1024):.3f} MB)")
        if sz <= max_bytes:
            return q, sz
        q -= 3
    return q, dst_webp.stat().st_size


def main():
    p = argparse.ArgumentParser()
    p.add_argument("--night-png", required=True)
    p.add_argument("--day-png", required=True)
    p.add_argument("--crops-dir", default="")
    args = p.parse_args()

    OUT_DIR.mkdir(parents=True, exist_ok=True)
    night_png = Path(args.night_png)
    day_png = Path(args.day_png)

    layout = json.loads(LAYOUT_JSON.read_text())
    signs = layout["signs"]

    night_im = Image.open(night_png).convert("RGB")
    day_im = Image.open(day_png).convert("RGB")
    assert night_im.size == (4096, 4096), f"Expected 4096x4096 night image, got {night_im.size}"
    assert day_im.size == (4096, 4096), f"Expected 4096x4096 day image, got {day_im.size}"

    # Encode 4096px WebPs under 1.6 MB
    print("Encoding 4096px WebPs...")
    encode_webp_under_limit(night_png, OUT_DIR / "signs_night.webp", start_q=82)
    encode_webp_under_limit(day_png, OUT_DIR / "signs_day.webp", start_q=82)

    # Create 1536px phone WebPs
    print("Encoding 1536px phone WebPs...")
    tmp_ns = night_png.parent / "_tmp_night_1536.png"
    tmp_ds = day_png.parent / "_tmp_day_1536.png"
    night_im.resize((1536, 1536), Image.Resampling.LANCZOS).save(tmp_ns)
    day_im.resize((1536, 1536), Image.Resampling.LANCZOS).save(tmp_ds)
    encode_webp_under_limit(tmp_ns, OUT_DIR / "signs_night_s.webp", max_bytes=900 * 1024, start_q=82)
    encode_webp_under_limit(tmp_ds, OUT_DIR / "signs_day_s.webp", max_bytes=900 * 1024, start_q=82)
    tmp_ns.unlink(missing_ok=True)
    tmp_ds.unlink(missing_ok=True)

    # Measure exact glow RGB (linear 0-1 normalized to max 1) and lit (0-1) from rendered night image!
    night_arr = np.array(night_im)
    night_lin = srgb_to_linear(night_arr)
    # Perceived linear luminance
    lum = 0.2126 * night_lin[..., 0] + 0.7152 * night_lin[..., 1] + 0.0722 * night_lin[..., 2]

    raw_lit = []
    out_meta = []
    for s in signs:
        x, y, w, h = s["x"], s["y"], s["w"], s["h"]
        # Stay 6 px inside cell border when sampling
        crop = night_lin[y + 6 : y + h - 6, x + 6 : x + w - 6]
        crop_lum = lum[y + 6 : y + h - 6, x + 6 : x + w - 6]
        # Weighted average of emitted light (power 1.35 emphasizes glowing tubes/spill over dark metal)
        weights = np.clip(crop_lum - 0.03, 0.0, None) ** 1.35
        wsum = float(weights.sum())
        if wsum > 1e-4:
            avg_rgb = (crop * weights[..., None]).sum(axis=(0, 1)) / wsum
        else:
            avg_rgb = crop.mean(axis=(0, 1))
        mx = float(max(avg_rgb.max(), 1e-5))
        glow = [round(float(c / mx), 4) for c in avg_rgb]
        # Mean luminance captures total emitted energy per unit area (light boxes & dense marquee signs glow brightest)
        cell_power = float(crop_lum.mean())
        raw_lit.append(cell_power)
        out_meta.append({
            "id": s["id"],
            "kind": s["kind"],
            "x": x, "y": y, "w": w, "h": h,
            "text": s["text"],
            "glow": glow,
            "lit": cell_power,
        })

    # Normalize lit into sensible 0..1 range (brightest sign = 1.0, faintest thin tube still >= 0.22)
    max_p = max(raw_lit) if raw_lit else 1.0
    for m in out_meta:
        m["lit"] = round(float(min(1.0, max(0.0, (m["lit"] / max(max_p, 1e-5)) ** 0.65))), 3)

    json_path = OUT_DIR / "signs.json"
    json_path.write_text(json.dumps(out_meta, ensure_ascii=False, indent=2) + "\n")
    print(f"Wrote {json_path} ({len(out_meta)} signs, {json_path.stat().st_size // 1024} KB)")

    # Save 1:1 inspection crops if requested
    if args.crops_dir:
        cdir = Path(args.crops_dir)
        cdir.mkdir(parents=True, exist_ok=True)
        # Wide Gujarati+Latin, rusty enamel, lightbox, thin skeleton neon, tall conjuncts, square icons
        crop_boxes = [
            ("crop_w_top_night.png", night_im, (0, 0, 2048, 640)),
            ("crop_w_mid_night.png", night_im, (1024, 960, 3072, 1600)),
            ("crop_tall_gu_night.png", night_im, (0, 2944, 1600, 3968)),
            ("crop_icons_night.png", night_im, (3200, 1920, 4096, 3968)),
            ("crop_w_top_day.png", day_im, (0, 0, 2048, 640)),
            ("crop_w_rust_day.png", day_im, (1024, 1280, 3072, 1920)),
            ("crop_icons_day.png", day_im, (3200, 1920, 4096, 3968)),
        ]
        for name, im, box in crop_boxes:
            im.crop(box).save(cdir / name)
        print(f"Saved {len(crop_boxes)} 1:1 inspection crops to {cdir}")


if __name__ == "__main__":
    main()
