# Do sound onsets land on the beats? usage: python3 hit_check.py mix.wav timing.json
import array, json, subprocess, sys
raw = subprocess.run(['ffmpeg', '-nostdin', '-loglevel', 'error', '-i', sys.argv[1], '-ac', '1', '-ar', '8000', '-f', 's16le', '-'], check=True, capture_output=True).stdout
a = array.array('h', raw); win = 40  # 5 ms
e = [max(map(abs, a[i:i + win]), default=0) for i in range(0, len(a), win)]
T = json.load(open(sys.argv[2])); frame = 1 / T['fps']; bad = 0
for b in T['beats']:
    if 'sfx' not in b: continue
    i0, i1 = max(0, int((b['t'] - .15) * 200)), min(len(e), int((b['t'] + .2) * 200))
    if i1 - i0 < 2: print(b['id'], 'beyond the audio'); bad = 1; continue
    on = max(range(i0 + 1, i1), key=lambda i: e[i] - e[i - 1]) / 200; late = (on - b['t']) / frame
    ok = -.25 <= late <= 1.25; bad |= not ok; print(f"{b['id']:12} beat {b['t']:.3f}s onset {on:.3f}s  {late:+.1f} frames  {'ok' if ok else 'CHECK'}")
sys.exit(bad)
