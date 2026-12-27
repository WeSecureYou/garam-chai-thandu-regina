// The chase camera rides on soft springs: it is left behind on launch and catches up on the brakes,
// swings a little to the outside of a bend, rises a touch over a kerb and trembles very slightly at
// speed. Every move is small and critically damped: nothing here may make anyone sick.
const clamp = (x, m) => x > m ? m : x < -m ? -m : x;
const to = (c, k, v, target, w, dt) => { const x = c[k] - target, u = c[v] + w * x, e = Math.exp(-w * dt); c[k] = target + (x + u * dt) * e; c[v] = (c[v] - w * u * dt) * e; };

export class ChaseSpring {
  constructor() { this.reset(); }
  reset(car) { this.car = car; this.back = this.backV = this.side = this.sideV = this.lift = this.liftV = 0; }
  // cam already looks at the car from its usual place; room: how far it may still drop back before a wall
  apply(cam, car, dt, room, time) {
    if (car !== this.car) this.reset(car);
    dt = Math.min(dt, .05); if (!(dt > 0)) return;
    to(this, 'back', 'backV', clamp((car.gx || 0) * .06, .55), 4.5, dt);
    to(this, 'side', 'sideV', clamp((car.gy || 0) * .034, .34), 3.6, dt);
    to(this, 'lift', 'liftV', clamp((car.heave || 0) * .45, .09), 9, dt);
    const v = Math.abs(car.speed), fast = Math.max(0, Math.min(1, (v - 22) / 40)), t = time * 2 * Math.PI;
    cam.translateZ(Math.min(this.back, room));
    // outside of the bend: a left turn (gy > 0) carries the camera to the right
    cam.translateX(this.side);
    cam.translateY(this.lift + (Math.sin(t * 9.3) + .6 * Math.sin(t * 13.7 + 2)) * .0035 * fast);
    cam.rotateZ(this.side * .022 + Math.sin(t * 7.1 + 1) * .0005 * fast);
  }
}
