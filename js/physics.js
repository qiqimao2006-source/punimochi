/* Lightweight circle physics for the mochi jar (Y-down canvas coordinates).
   Tuned to SpriteKit values from GameScene.swift:
   gravity 11 m/s² * 150 pt/m, restitution 0.12, friction 0.35,
   linearDamping 0.15, angularDamping 0.45, density 1. */
(function (global) {
  "use strict";

  const GRAVITY = 11 * 150; // px/s² downward
  const MAX_SPEED = 1600;
  const ITERATIONS = 8;
  const PERCENT = 0.7;
  const SLOP = 0.15;

  class Body {
    constructor(x, y, radius) {
      this.x = x;
      this.y = y;
      this.vx = 0;
      this.vy = 0;
      this.angle = 0;
      this.omega = 0;
      this.radius = radius;
      this.mass = Math.PI * radius * radius;
      this.invMass = 1 / this.mass;
      this.inertia = 0.5 * this.mass * radius * radius;
      this.invI = 1 / this.inertia;
      this.restitution = 0.12;
      this.friction = 0.35;
      this.linearDamping = 0.15;
      this.angularDamping = 0.45;
      this.alive = true;
    }
  }

  class PhysicsWorld {
    constructor() {
      this.bodies = [];
      this.gravity = GRAVITY;
      this.left = 0;
      this.right = 0;
      this.floor = 0;
      this.cornerR = 20;
      this.wallTop = -400;
      this.wallRestitution = 0.05;
      this.wallFriction = 0.4;
    }

    setJar(left, right, floor, cornerR, wallTop) {
      this.left = left;
      this.right = right;
      this.floor = floor;
      this.cornerR = cornerR;
      this.wallTop = wallTop;
    }

    add(body) {
      this.bodies.push(body);
    }

    remove(body) {
      const i = this.bodies.indexOf(body);
      if (i >= 0) this.bodies.splice(i, 1);
    }

    clear() {
      this.bodies.length = 0;
    }

    step(dt) {
      if (dt <= 0) return [];
      const bodies = this.bodies;
      for (let i = 0; i < bodies.length; i++) {
        const b = bodies[i];
        if (!b.alive) continue;
        b.vy += this.gravity * dt;
        const lin = Math.exp(-b.linearDamping * dt);
        const ang = Math.exp(-b.angularDamping * dt);
        b.vx *= lin;
        b.vy *= lin;
        b.omega *= ang;
        let sp = Math.hypot(b.vx, b.vy);
        if (sp > MAX_SPEED) {
          const s = MAX_SPEED / sp;
          b.vx *= s;
          b.vy *= s;
        }
        b.x += b.vx * dt;
        b.y += b.vy * dt;
        b.angle += b.omega * dt;
      }

      const contacts = [];
      for (let iter = 0; iter < ITERATIONS; iter++) {
        for (let i = 0; i < bodies.length; i++) {
          if (bodies[i].alive) this._collideWalls(bodies[i]);
        }
        for (let i = 0; i < bodies.length; i++) {
          const a = bodies[i];
          if (!a.alive) continue;
          for (let j = i + 1; j < bodies.length; j++) {
            const b = bodies[j];
            if (!b.alive) continue;
            if (this._collideCircles(a, b) && iter === 0) contacts.push([a, b]);
          }
        }
      }
      return contacts;
    }

    _applyContact(body, nx, ny, px, py, restitution, friction, invMassB, invIB) {
      // Wall / static collider: invMassB = 0
      const rrx = px - body.x;
      const rry = py - body.y;
      const vpx = body.vx - body.omega * rry;
      const vpy = body.vy + body.omega * rrx;
      const velN = vpx * nx + vpy * ny;
      const rn = rrx * ny - rry * nx;
      const inv = body.invMass + body.invI * rn * rn + invMassB + (invIB || 0);
      if (inv <= 0) return;

      if (velN < 0) {
        const j = -(1 + restitution) * velN / inv;
        const jx = j * nx;
        const jy = j * ny;
        body.vx += jx * body.invMass;
        body.vy += jy * body.invMass;
        body.omega += (rrx * jy - rry * jx) * body.invI;

        // friction
        const vpx2 = body.vx - body.omega * rry;
        const vpy2 = body.vy + body.omega * rrx;
        let vtx = vpx2 - (vpx2 * nx + vpy2 * ny) * nx;
        let vty = vpy2 - (vpx2 * nx + vpy2 * ny) * ny;
        const vt = Math.hypot(vtx, vty);
        if (vt > 1e-6) {
          vtx /= vt;
          vty /= vt;
          const rt = rrx * vty - rry * vtx;
          const invT = body.invMass + body.invI * rt * rt;
          let jt = -vt / invT;
          const maxF = Math.abs(j) * friction;
          if (jt < -maxF) jt = -maxF;
          else if (jt > maxF) jt = maxF;
          body.vx += jt * vtx * body.invMass;
          body.vy += jt * vty * body.invMass;
          body.omega += (rrx * (jt * vty) - rry * (jt * vtx)) * body.invI;
        }
      }
    }

    _push(body, nx, ny, overlap, restitution, friction) {
      const corr = Math.max(overlap - SLOP, 0) * PERCENT;
      body.x += nx * corr;
      body.y += ny * corr;
      const px = body.x - nx * body.radius;
      const py = body.y - ny * body.radius;
      this._applyContact(body, nx, ny, px, py, restitution, friction, 0, 0);
    }

    _collideWalls(b) {
      const r = b.radius;
      const cr = this.cornerR;
      const L = this.left;
      const R = this.right;
      const F = this.floor;
      const e = this.wallRestitution;
      const f = this.wallFriction;

      // Left / right tall walls (open top)
      if (b.x - r < L && b.y <= F - cr + r) {
        const overlap = L - (b.x - r);
        this._push(b, 1, 0, overlap, e, f);
      }
      if (b.x + r > R && b.y <= F - cr + r) {
        const overlap = b.x + r - R;
        this._push(b, -1, 0, overlap, e, f);
      }

      // Floor (middle span)
      if (b.x >= L + cr && b.x <= R - cr) {
        if (b.y + r > F) {
          const overlap = b.y + r - F;
          this._push(b, 0, -1, overlap, e, f);
        }
        return;
      }

      // Rounded bottom corners
      if (b.y > F - cr - r) {
        const cx = b.x < (L + R) / 2 ? L + cr : R - cr;
        const cy = F - cr;
        const dx = b.x - cx;
        const dy = b.y - cy;
        const dist = Math.hypot(dx, dy) || 1e-6;
        // Interior of the jar in the corner is inside the circle of radius cr.
        // Mochi center must stay at dist <= cr - r (when r < cr).
        if (r < cr) {
          const maxDist = cr - r;
          // Only constrain when the center is in the outer quadrant (towards the sharp corner)
          const outer = (cx < (L + R) / 2 ? dx < 0 : dx > 0) || dy > 0;
          if (outer && dist > maxDist) {
            const nx = -dx / dist;
            const ny = -dy / dist;
            const overlap = dist - maxDist;
            this._push(b, nx, ny, overlap, e, f);
          }
        } else {
          // Too big to use the fillet: clamp to the inset box.
          if (b.x - r < L) this._push(b, 1, 0, L - (b.x - r), e, f);
          if (b.x + r > R) this._push(b, -1, 0, b.x + r - R, e, f);
          if (b.y + r > F) this._push(b, 0, -1, b.y + r - F, e, f);
        }
      }
    }

    _collideCircles(a, b) {
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const minDist = a.radius + b.radius;
      const d2 = dx * dx + dy * dy;
      if (d2 > minDist * minDist || d2 === 0) return false;
      const dist = Math.sqrt(d2) || 1e-6;
      const nx = dx / dist;
      const ny = dy / dist;
      const overlap = minDist - dist;

      const inv = a.invMass + b.invMass;
      const corr = (Math.max(overlap - SLOP, 0) * PERCENT) / inv;
      a.x -= nx * corr * a.invMass;
      a.y -= ny * corr * a.invMass;
      b.x += nx * corr * b.invMass;
      b.y += ny * corr * b.invMass;

      const rax = nx * a.radius, ray = ny * a.radius;
      const rbx = -nx * b.radius, rby = -ny * b.radius;
      const avx = a.vx - a.omega * ray, avy = a.vy + a.omega * rax;
      const bvx = b.vx - b.omega * rby, bvy = b.vy + b.omega * rbx;
      const relx = bvx - avx, rely = bvy - avy;
      const velN = relx * nx + rely * ny;
      if (velN < 0) {
        const raN = rax * ny - ray * nx;
        const rbN = rbx * ny - rby * nx;
        const invN = inv + a.invI * raN * raN + b.invI * rbN * rbN;
        const e = Math.min(a.restitution, b.restitution);
        const j = -(1 + e) * velN / invN;
        const jx = j * nx, jy = j * ny;
        a.vx -= jx * a.invMass;
        a.vy -= jy * a.invMass;
        b.vx += jx * b.invMass;
        b.vy += jy * b.invMass;
        a.omega -= raN * j * a.invI;
        b.omega += rbN * j * b.invI;

        const avx2 = a.vx - a.omega * ray, avy2 = a.vy + a.omega * rax;
        const bvx2 = b.vx - b.omega * rby, bvy2 = b.vy + b.omega * rbx;
        const relx2 = bvx2 - avx2, rely2 = bvy2 - avy2;
        let tx = relx2 - velN * nx; // use updated tangential from new rel, minus old normal is messy
        tx = relx2 - (relx2 * nx + rely2 * ny) * nx;
        let ty = rely2 - (relx2 * nx + rely2 * ny) * ny;
        const vt = Math.hypot(tx, ty);
        if (vt > 1e-6) {
          tx /= vt;
          ty /= vt;
          const raT = rax * ty - ray * tx;
          const rbT = rbx * ty - rby * tx;
          const invT = inv + a.invI * raT * raT + b.invI * rbT * rbT;
          let jt = -vt / invT;
          const mu = Math.min(a.friction, b.friction);
          const maxF = Math.abs(j) * mu;
          if (jt < -maxF) jt = -maxF;
          else if (jt > maxF) jt = maxF;
          a.vx -= jt * tx * a.invMass;
          a.vy -= jt * ty * a.invMass;
          b.vx += jt * tx * b.invMass;
          b.vy += jt * ty * b.invMass;
          a.omega -= raT * jt * a.invI;
          b.omega += rbT * jt * b.invI;
        }
      }
      return true;
    }
  }

  global.PM = global.PM || {};
  global.PM.Body = Body;
  global.PM.PhysicsWorld = PhysicsWorld;
  global.PM.GRAVITY = GRAVITY;
})(window);
