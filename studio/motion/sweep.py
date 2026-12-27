"""Choose every car class's spring, damper, anti-roll and pitch numbers with NVIDIA Warp, offline.

sh studio/mac.sh ~/.t3/garam-tools/warp/.venv/bin/python studio/motion/sweep.py
The kernel is the same seven-degree-of-freedom car as src/suspension.js, at the same fixed step.
Writes src/motiondata.js and studio/motion/result.json. Nothing of Warp goes into the game.
Uses NVIDIA Warp (Apache-2.0).
"""
import json, math, os, time
import numpy as np, warp as wp

HERE = os.path.dirname(os.path.abspath(__file__))
wp.config.quiet = True
wp.init()
DT = 1.0 / 240.0
G0 = 9.81
FW, MU, TRAVEL = {"f1": 22.0, "lorry": 10.0, "bus": 10.0, "bike": 11.0}, {"f1": .12, "sports": .13, "gt": .14}, {"f1": .03, "sports": .075, "gt": .085, "sedan": .11, "suv": .13, "truck": .13, "van": .11, "rickshaw": .09, "bus": .11, "lorry": .12, "bike": .10}


@wp.struct
class Car:
    k: wp.vec4; cb: wp.vec4; cr: wp.vec4; W: wp.vec4; x: wp.vec4; z: wp.vec4
    barf: float; barr: float; hr: float; hp: float; kp2: float; kr2: float; mu: float; kt: float; ct: float; travel: float


@wp.struct
class State:
    q: wp.vec3; v: wp.vec3; u: wp.vec4; du: wp.vec4


@wp.func
def step(c: Car, s: State, ax: float, ay: float, damp: float) -> State:
    h, th, ph = s.q[0], s.q[1], s.q[2]
    d = wp.vec4(h - th * c.z[0] + ph * c.x[0] - s.u[0], h - th * c.z[1] + ph * c.x[1] - s.u[1],
                h - th * c.z[2] + ph * c.x[2] - s.u[2], h - th * c.z[3] + ph * c.x[3] - s.u[3])
    Fh = float(0.0); Mp = float(0.0); Mr = float(0.0)
    u = s.u; du = s.du
    for i in range(4):
        x = c.x[i]; z = c.z[i]
        ds = s.v[0] - s.v[1] * z + s.v[2] * x - s.du[i]
        cd = c.cr[i]
        if ds < 0.0:
            cd = c.cb[i]
        fs = -c.k[i] * d[i]
        if i == 0: fs -= c.barf * (d[0] - d[1])
        if i == 1: fs -= c.barf * (d[1] - d[0])
        if i == 2: fs -= c.barr * (d[2] - d[3])
        if i == 3: fs -= c.barr * (d[3] - d[2])
        over = wp.abs(d[i]) - c.travel
        if over > 0.0:
            fs -= c.k[i] * 6.0 * over * wp.sign(d[i])
        ft = wp.max(-c.W[i], c.kt * (0.0 - s.u[i]) - c.ct * s.du[i])
        cv = cd * damp
        # the damper is solved for the wheel's new speed, as in suspension.js
        du[i] = (s.du[i] + (ft - fs + cv * (s.du[i] + ds)) / c.mu * DT) / (1.0 + cv / c.mu * DT)
        u[i] = s.u[i] + du[i] * DT
        f = fs - cv * (s.v[0] - s.v[1] * z + s.v[2] * x - du[i])
        Fh += f; Mp -= f * z; Mr += f * x
    v = wp.vec3(s.v[0] + Fh * DT, s.v[1] + (Mp - ax * c.hp) / c.kp2 * DT, s.v[2] + (Mr + ay * c.hr) / c.kr2 * DT)
    r = State()
    r.q = s.q + v * DT; r.v = v; r.u = u; r.du = du
    return r


@wp.kernel
def brake_and_bounce(cars: wp.array(dtype=Car), freq: wp.array(dtype=float), dive: wp.array(dtype=float),
                     over: wp.array(dtype=float), second: wp.array(dtype=float), settle: wp.array(dtype=float)):
    i = wp.tid()
    c = cars[i]
    # bounce: lift the body 3 cm, no damping, time the crossings
    s = State()
    s.q = wp.vec3(0.03, 0.0, 0.0)
    first = float(-1.0); last = float(-1.0); n = int(0); prev = float(0.03)
    for k in range(int(4.0 / DT)):
        s = step(c, s, 0.0, 0.0, 0.0)
        h = s.q[0]
        if h * prev < 0.0:
            t = (float(k) + h / (h - prev) * -1.0 + 1.0) * DT
            if first < 0.0: first = t
            last = t; n += 1
        prev = h
    freq[i] = float(n - 1) * 0.5 / (last - first)
    # brake at 0.8 g for 3 s, then the car stops and the force is gone at once
    s = State()
    total = float(0.0); m = int(0)
    for k in range(int(3.0 / DT)):
        t = float(k) * DT
        s = step(c, s, -0.8 * 9.81 * wp.min(t / 0.15, 1.0), 0.0, 1.0)
        if t > 2.7: total += s.q[1]; m += 1
    a = total / float(m)
    dive[i] = a * 57.29578 / 0.8
    low = float(0.0); high = float(0.0); still = float(0.0)
    for k in range(int(3.0 / DT)):
        s = step(c, s, 0.0, 0.0, 1.0)
        p = s.q[1]
        if p < low: low = p; high = 0.0
        if low < 0.0 and p > high: high = p
        if wp.abs(p) > 0.05 * a: still = float(k) * DT
    over[i] = -low / a; second[i] = high / a; settle[i] = still


@wp.kernel
def corner(cars: wp.array(dtype=Car), roll: wp.array(dtype=float)):
    i = wp.tid()
    c = cars[i]
    s = State()
    total = float(0.0); m = int(0)
    for k in range(int(3.0 / DT)):
        t = float(k) * DT
        s = step(c, s, 0.0, 0.5 * 9.81 * wp.min(t / 0.3, 1.0), 1.0)
        if t > 2.7: total += s.q[2]; m += 1
    roll[i] = total / float(m) * 57.29578 / 0.5


def build(name, T, scale, z, arb, hr, hp):
    wb, tw, nose, width = T["geo"]
    a, b = wb * (1 - nose), wb * nose
    c = Car()
    mu = MU.get(name, .16) / 4
    fw = FW.get(name, 12.0)
    k, cb, cr, W = [], [], [], []
    for i in range(4):
        share = (nose if i < 2 else 1 - nose) / 2
        w = 2 * math.pi * T["ride"][0 if i < 2 else 1] * scale
        cd = 2 * z * share * w
        k.append(share * w * w); cb.append(.7 * cd); cr.append(1.3 * cd); W.append((share + mu) * G0)
    c.k, c.cb, c.cr, c.W = wp.vec4(*k), wp.vec4(*cb), wp.vec4(*cr), wp.vec4(*W)
    c.x = wp.vec4(tw, -tw, tw, -tw); c.z = wp.vec4(a, a, -b, -b)
    c.barf = arb * k[0] / 2; c.barr = arb * k[2] / 2
    c.hr = hr; c.hp = hp; c.kp2 = a * b; c.kr2 = (.36 * width) ** 2
    c.mu = mu; c.kt = mu * (2 * math.pi * fw) ** 2; c.ct = 2 * .08 * mu * 2 * math.pi * fw; c.travel = TRAVEL[name]
    return c


def run(kernel, cars, n_out):
    arr = wp.array(cars, dtype=Car)
    out = [wp.zeros(len(cars), dtype=float) for _ in range(n_out)]
    wp.launch(kernel, len(cars), inputs=[arr, *out])
    wp.synchronize()
    return [o.numpy() for o in out]


def main():
    targets = json.load(open(os.path.join(HERE, "targets.json")))
    result, data, t0, total = {}, {}, time.time(), 0
    for name, T in targets.items():
        if name.startswith("_"):
            continue
        ride = sum(T["ride"]) / 2
        zt = T["z"]
        want_over = math.exp(-math.pi * zt / math.sqrt(1 - zt * zt))
        want_settle = 3.0 / (zt * 2 * math.pi * ride)
        grid = [(sc, z, hp) for sc in np.linspace(.96, 1.44, 13) for z in zt * np.linspace(.75, 1.5, 13) for hp in np.linspace(.02, 1.8, 46)]
        freq, dive, over, second, settle = run(brake_and_bounce, [build(name, T, sc, z, 0.0, .4, hp) for sc, z, hp in grid], 5)
        score = (4 * ((freq - ride) / ride) ** 2 + 3 * ((dive - T["dive"]) / T["dive"]) ** 2
                 + (over - want_over) ** 2 + .3 * ((settle - want_settle) / want_settle) ** 2 + 4 * np.maximum(second - .1, 0) ** 2)
        j = int(np.argmin(np.where(np.isfinite(score), score, np.inf)))
        sc, z, hp = grid[j]
        grid2 = [(arb, hr) for arb in np.linspace(0, 2.0, 11) for hr in np.linspace(.0, 1.8, 91)]
        roll, = run(corner, [build(name, T, sc, z, arb, hr, hp) for arb, hr in grid2], 1)
        # many pairs give the same gradient: take the one with a believable bar (0.6) and roll arm (0.35 m)
        score2 = ((roll - T["roll"]) / T["roll"]) ** 2 * 100 + .02 * (np.array([g[0] for g in grid2]) - .6) ** 2 + .05 * (np.array([g[1] for g in grid2]) - .35) ** 2
        j2 = int(np.argmin(np.where(np.isfinite(score2), score2, np.inf)))
        arb, hr = grid2[j2]
        total += len(grid) + len(grid2)
        data[name] = dict(ff=round(float(T["ride"][0] * sc), 3), fr=round(float(T["ride"][1] * sc), 3), z=round(float(z), 3), arb=round(float(arb), 3),
                          hr=round(float(hr), 3), hp=round(float(hp), 3), fw=FW.get(name, 12.0), mu=MU.get(name, .16), travel=TRAVEL[name])
        result[name] = dict(ride=float(freq[j]), dive=float(dive[j]), roll=float(roll[j2]), over=float(over[j]), second=float(second[j]), settle=float(settle[j]),
                            want=dict(ride=ride, dive=T["dive"], roll=T["roll"], over=want_over, settle=want_settle))
        r = result[name]
        print(f"{name:9s} ride {r['ride']:.2f}/{ride:.2f} Hz  roll {r['roll']:.2f}/{T['roll']} deg/g  dive {r['dive']:.2f}/{T['dive']} deg/g  "
              f"rock back {r['over']*100:.0f}% then {r['second']*100:.0f}%  settle {r['settle']:.2f}/{want_settle:.2f} s")
    print(f"{total} setups in {time.time()-t0:.1f} s")
    with open(os.path.join(HERE, "result.json"), "w") as f:
        json.dump(result, f, indent=1)
    out = ["// Written by studio/motion/sweep.py (NVIDIA Warp). Do not edit by hand: change targets.json and sweep again.",
           "export const CLASSES = {"]
    out += [f"  {n}: {{ " + ", ".join(f"{k}: {v:g}" for k, v in d.items()) + " }," for n, d in data.items()]
    out += ["};", ""]
    with open(os.path.join(HERE, "..", "..", "src", "motiondata.js"), "w") as f:
        f.write("\n".join(out))


if __name__ == "__main__":
    main()
