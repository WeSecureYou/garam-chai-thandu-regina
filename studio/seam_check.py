# Is the loop's last-to-first jump bigger than a normal step? usage: python3 seam_check.py frames_dir
import glob, sys
from PIL import Image, ImageChops, ImageStat
F = [Image.open(f).convert('RGB').reduce(4) for f in sorted(glob.glob(sys.argv[1] + '/*.png'))]
if len(F) < 3: sys.exit('need at least 3 frames')
d = lambda a, b: sum(ImageStat.Stat(ImageChops.difference(a, b)).mean) / 3
steps = sorted(d(a, b) for a, b in zip(F, F[1:])); seam = d(F[-1], F[0]); p90 = steps[int(.9 * (len(steps) - 1))]
print(f'neighbour p90 {p90:.2f}  seam {seam:.2f}'); print('OK' if seam <= p90 else 'CHECK: the seam jumps'); sys.exit(seam > p90)
