"""Choose how fast each class of car fills and sinks, with NVIDIA Warp, offline.

sh studio/mac.sh ~/.t3/garam-tools/warp/.venv/bin/python studio/motion/water/sink.py

The kernel is the same six-column car as src/float.js on calm water, at the same fixed step. It sweeps the size of the
openings (engine bay, door seals, open window, open door, boot) and how much the body displaces, and keeps the set that
matches the timing below. Real cars float for half a minute to two minutes with the windows shut and go down engine
first (University of Manitoba vehicle submersion tests, studied for the order of events only, no footage is used); the
game keeps that order and runs it about six times faster. Writes src/floatdata.js. Nothing of Warp goes into the game.
Uses NVIDIA Warp (Apache-2.0).
"""
import itertools, json, math, os, time
import numpy as np, warp as wp

HERE = os.path.dirname(os.path.abspath(__file__))
wp.config.quiet = True
wp.init()
DT = 1.0 / 120.0
STEPS = int(30.0 / DT)

# class: (length, width, height, seconds until the roof is under: shut, windows down, door open, waterline at rest in m)
CLASSES = {
    "car":   (4.7, 1.85, 1.45, 12.0, 8.0, 5.5, .62),
    "small": (3.0, 1.45, 1.60, 10.0, 7.0, 5.0, .62),
    "suv":   (4.8, 2.00, 1.85, 14.0, 9.0, 6.5, .72),
    "bus":   (11.0, 2.55, 3.10, 17.0, 11.0, 8.0, .95),
    "bike":  (1.9, 0.75, 1.15, 1.6, 1.6, 1.6, .9),
}


def mass(n, L, W, H):
    return 180 + L * 30 if n == "bike" else min(14000, L * W * H * 112)


@wp.kernel
def sink(p: wp.array(dtype=wp.float32, ndim=2), size: wp.vec3, m: float, opened: int, out: wp.array(dtype=wp.float32, ndim=2)):
    i = wp.tid()
    hull, roof, ke, kb, ks, kw, kd = p[i, 0], p[i, 1], p[i, 2], p[i, 3], p[i, 4], p[i, 5], p[i, 6]
    L, W, H = size[0], size[1], size[2]
    low = 0.2
    A = L * W / 6.0 * 0.92
    zc = L * 0.055
    Ip = m * (L * L + H * H) / 12.0
    Ir = m * (W * W + H * H) / 8.0
    # float(...) makes a variable the loop may change
    y = float(0.0); vy = float(-1.0); pitch = float(0.05); pv = float(0.45); roll = float(0.0); rv = float(0.05)
    engine = float(0.0); cabin = float(0.0); boot = float(0.0)
    t_under = float(30.0); t_sill = float(30.0); pitch5 = float(0.0); y5 = float(0.0); peak = float(0.0); line = float(0.0)
    for n in range(STEPS):
        t = float(n) * DT
        F = float(-m * 9.81); Tp = float(0.0); Tr = float(0.0); wet = float(0.0)
        sp = wp.sin(pitch); sr = wp.sin(roll); up = wp.cos(pitch) * wp.cos(roll)
        h0 = float(0.0); h1 = float(0.0); h2 = float(0.0)
        for c in range(6):
            a = -1.0 if c % 2 == 0 else 1.0
            b = 1.0 - float(c // 2)
            x = a * W * 0.36; z = b * L * 0.33
            surf = 0.14
            yb = y + low * up - z * sp + x * sr
            tall = (H - low) * wp.max(0.3, up)
            h = wp.clamp(surf - yb, 0.0, tall)
            fill = engine if c < 2 else (cabin if c < 4 else boot)
            sill = tall * 0.5
            V = A * (wp.min(h, sill) * hull + wp.max(0.0, h - sill) * roof) * (1.0 - 0.965 * fill)
            v = vy - (z - zc) * pv + x * rv
            wetA = A * wp.min(1.0, h / 0.25)
            drag = -(v * 260.0 + v * wp.abs(v) * 520.0) * wetA
            f = 1000.0 * 9.81 * V + drag
            F += f; Tp -= f * (z - zc); Tr += drag * x + 9810.0 * V * x
            wet += h / tall / 6.0
            over = wp.max(0.0, surf - (y - z * sp + x * sr)) / 2.0
            if c < 2: h0 += over
            elif c < 4: h1 += over
            else: h2 += over
        vy += F / m * DT; pv += Tp / Ip * DT; rv += Tr / Ir * DT
        air = wp.exp(-DT * (0.5 + wet * 1.6)); pv *= air; rv *= air
        y += vy * DT
        pitch = wp.clamp(pitch + pv * DT, -0.5, 1.0); roll = wp.clamp(roll + rv * DT, -0.6, 0.6)
        engine = wp.min(1.0, engine + ke * wp.sqrt(19.62 * wp.max(0.0, h0 - 0.28)) * DT)
        boot = wp.min(1.0, boot + kb * wp.sqrt(19.62 * wp.max(0.0, h2 - 0.42)) * DT)
        q = ks * wp.sqrt(19.62 * wp.max(0.0, h1 - 0.36))
        if opened == 1: q += kw * wp.sqrt(19.62 * wp.max(0.0, h1 - H * 0.66))
        if opened == 2: q += kd * wp.sqrt(19.62 * wp.max(0.0, h1 - 0.4))
        q += kw * wp.sqrt(19.62 * wp.max(0.0, h1 - H * 0.97))
        cabin = wp.min(1.0, cabin + q * DT)
        if cabin > 0.8:
            boot = wp.min(1.0, boot + 0.09 * DT); engine = wp.min(1.0, engine + 0.09 * DT)
        if cabin > 0.45 and t_sill > 29.0: t_sill = t
        if 0.14 > y + H * 0.93 - 0.0 and t_under > 29.0: t_under = t
        if t > 1.9 and t < 2.0: line = 0.14 - y
        if t > 4.99 and t < 5.0: pitch5 = pitch; y5 = y
        if t < 2.0: peak = wp.max(peak, -y)
    out[i, 0] = t_under; out[i, 1] = t_sill; out[i, 2] = pitch5; out[i, 3] = y5; out[i, 4] = peak; out[i, 5] = line


def run(P, size, m, opened):
    p = wp.array(np.array(P, dtype=np.float32), dtype=wp.float32, ndim=2)
    out = wp.zeros((len(P), 6), dtype=wp.float32)
    wp.launch(sink, len(P), inputs=[p, wp.vec3(*size), float(m), opened, out])
    wp.synchronize()
    return out.numpy()


def main():
    t0, total, data, result = time.time(), 0, {}, {}
    for name, (L, W, H, shut, win, door, line) in CLASSES.items():
        m = mass(name, L, W, H)
        # shut: displacement and the slow leaks
        grid = list(itertools.product([.35, .45, .55, .65, .75], [.2, .35, .5], [.02, .035, .055, .085, .13], [.006, .014, .03],
                                      [.006, .012, .02, .032, .05, .08, .13, .3]))
        P = [(hu, ro, ke, kb, ks, .2, .5) for hu, ro, ke, kb, ks in grid]
        r = run(P, (L, W, H), m, 0)
        total += len(P)
        under, pitch5, atline = r[:, 0], r[:, 2], r[:, 5]
        score = ((under - shut) / shut) ** 2 * 8 + ((atline - line) / line) ** 2 * 3 + ((np.degrees(pitch5) - 17) / 17) ** 2 + .04 * np.abs(r[:, 4] - line - .25)
        j = int(np.argmin(score))
        best = list(P[j])
        for opened, want, col, choices in [(1, win, 5, [.01, .02, .035, .055, .08, .12, .18, .27, .4, .6, 1.0]),
                                           (2, door, 6, [.02, .05, .08, .12, .18, .27, .4, .6, 1.0, 1.6])]:
            Q = []
            for v in choices:
                q = list(best); q[col] = v; Q.append(q)
            u = run(Q, (L, W, H), m, opened)[:, 0]
            total += len(Q)
            best[col] = choices[int(np.argmin(np.abs(u - want)))]
        final = [run([best], (L, W, H), m, o)[0] for o in (0, 1, 2)]
        data[name] = dict(hull=best[0], roof=best[1], engine=best[2], boot=best[3], seal=best[4], window=best[5], door=best[6])
        result[name] = dict(mass=m, waterline=round(float(final[0][5]), 2), pitch_at_5s_deg=round(float(np.degrees(final[0][2])), 1),
                            roof_under_s=[round(float(f[0]), 1) for f in final], wanted=[shut, win, door], water_at_sill_s=round(float(final[0][1]), 1))
        print(f"{name:6s} waterline {final[0][5]:.2f}/{line}  nose down at 5 s {np.degrees(final[0][2]):.0f} deg  roof under "
              f"{final[0][0]:.1f}/{final[1][0]:.1f}/{final[2][0]:.1f} s (want {shut}/{win}/{door})")
    print(f"{total} cars in {time.time() - t0:.1f} s")
    with open(os.path.join(HERE, "result.json"), "w") as f:
        json.dump(result, f, indent=1)
    out = ["// Written by studio/motion/water/sink.py (NVIDIA Warp). Do not edit by hand: change the targets and sweep again.",
           "export const FLOAT = {"]
    out += [f"  {n}: {{ " + ", ".join(f"{k}: {v:g}" for k, v in d.items()) + " }," for n, d in data.items()]
    out += ["};", ""]
    with open(os.path.join(HERE, "..", "..", "..", "src", "floatdata.js"), "w") as f:
        f.write("\n".join(out))


if __name__ == "__main__":
    main()
