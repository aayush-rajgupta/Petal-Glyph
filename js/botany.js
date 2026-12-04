/* Procedural math, botanical growth, layered rendering, and butterflies */
window.TG = window.TG || {};

window.TG.botanyMethods = {
  // ---------- math & geometry ----------
  h(n) {
    const x = Math.sin(n) * 43758.5453;
    return x - Math.floor(x);
  },

  spr(t, k = 7, w = 16) {
    if (t <= 0) return 0;
    return 1 - Math.exp(-t * k) * Math.cos(t * w);
  },

  eo(t) {
    if (t <= 0) return 0;
    if (t >= 1) return 1;
    return 1 - Math.pow(1 - t, 3);
  },

  eb(t) {
    if (t <= 0) return 0;
    if (t >= 1) return 1;
    const c1 = 1.70158;
    const c3 = c1 + 1;
    return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
  },

  rng(seed) {
    let s = seed | 0;
    return () => {
      s = (s + 0x6D2B79F5) | 0;
      let t = Math.imul(s ^ (s >>> 15), 1 | s);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  },

  bez(a, b, c, d, n) {
    const P = [];
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      const u = 1 - t;
      P.push([
        u * u * u * a[0] + 3 * u * u * t * b[0] + 3 * u * t * t * c[0] + t * t * t * d[0],
        u * u * u * a[1] + 3 * u * u * t * b[1] + 3 * u * t * t * c[1] + t * t * t * d[1]
      ]);
    }
    return P;
  },

  at(P, u) {
    const n = P.length;
    const i = Math.min(n - 2, Math.max(1, Math.round(u * (n - 1))));
    return [P[i], Math.atan2(P[i + 1][1] - P[i - 1][1], P[i + 1][0] - P[i - 1][0])];
  },

  jit(id, f, amp) {
    if (!amp) return [0, 0, 0];
    return [
      (this.h(id * 1.37 + f * 7.13) * 2 - 1) * amp,
      (this.h(id * 2.71 + f * 3.11) * 2 - 1) * amp,
      (this.h(id * 5.3 + f * 1.7) * 2 - 1) * 0.035
    ];
  },

  path(c, p, closed) {
    const n = p.length;
    if (n < 2) return;
    const m = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    if (closed) {
      const s = m(p[n - 1], p[0]);
      c.moveTo(s[0], s[1]);
      for (let i = 0; i < n; i++) {
        const q = m(p[i], p[(i + 1) % n]);
        c.quadraticCurveTo(p[i][0], p[i][1], q[0], q[1]);
      }
      c.closePath();
    } else {
      c.moveTo(p[0][0], p[0][1]);
      for (let i = 1; i < n - 1; i++) {
        const q = m(p[i], p[i + 1]);
        c.quadraticCurveTo(p[i][0], p[i][1], q[0], q[1]);
      }
      c.lineTo(p[n - 1][0], p[n - 1][1]);
    }
  },

  backend(g) {
    return {
      fill: (p, col) => {
        g.beginPath();
        this.path(g, p, true);
        g.fillStyle = col;
        g.fill();
      },
      stroke: (p, col, w) => {
        g.beginPath();
        this.path(g, p, false);
        g.strokeStyle = col;
        g.lineWidth = w;
        g.lineCap = 'round';
        g.lineJoin = 'round';
        g.stroke();
      },
      rect: (x, y, w, h, col) => {
        g.fillStyle = col;
        g.fillRect(x, y, w, h);
      },
      text: (ch, x, y, S, col) => {
        g.font = `700 ${S}px ${this.F}`;
        g.textAlign = 'center';
        g.textBaseline = 'alphabetic';
        g.fillStyle = col;
        g.fillText(ch, x, y);
      },
      dot: (x, y, r, col, alpha = 1) => {
        g.save();
        g.globalAlpha *= alpha;
        g.beginPath();
        g.arc(x, y, r, 0, Math.PI * 2);
        g.fillStyle = col;
        g.fill();
        g.restore();
      }
    };
  },

  vine(base, dir, len, amp, waves, ph, bend, n) {
    n = n || 40;
    const P = [[base[0], base[1]]];
    const step = len / n;
    let x = base[0];
    let y = base[1];
    for (let i = 1; i <= n; i++) {
      const u = i / n;
      const a = dir + bend * u + amp * Math.sin(u * Math.PI * waves + ph) * Math.min(1, u * 3);
      x += Math.cos(a) * step;
      y += Math.sin(a) * step;
      P.push([x, y]);
    }
    return P;
  },

  curl(P, sign, rad) {
    const n = P.length;
    const e = P[n - 1];
    const a = Math.atan2(e[1] - P[n - 2][1], e[0] - P[n - 2][0]);
    const c = [e[0] - Math.sin(a) * sign * rad, e[1] + Math.cos(a) * sign * rad];
    const a0 = Math.atan2(e[1] - c[1], e[0] - c[0]);
    for (let i = 1; i <= 14; i++) {
      const u = i / 14;
      const t = a0 + sign * u * Math.PI * 1.6;
      const rr = rad * (1 - 0.5 * u);
      P.push([c[0] + Math.cos(t) * rr, c[1] + Math.sin(t) * rr]);
    }
    return P;
  },

  weave(r, startLayer) {
    const cuts = [];
    const nc = 1 + Math.floor(r() * 3);
    for (let i = 0; i < nc; i++) cuts.push(0.15 + r() * 0.7);
    cuts.sort((a, b) => a - b);
    const segs = [];
    let u0 = 0;
    let layer = startLayer;
    for (const c of cuts) {
      if (c <= u0) continue;
      segs.push({ u0, u1: c, layer });
      if (r() < 0.3) {
        const g = 0.02 + r() * 0.03;
        u0 = Math.min(0.98, c + g);
      } else {
        u0 = c;
      }
      layer = 1 - layer;
    }
    segs.push({ u0, u1: 1, layer });
    return segs;
  },

  layerAt(segs, u) {
    for (const s of segs) if (u >= s.u0 && u <= s.u1) return s.layer;
    return segs[segs.length - 1].layer;
  },

  // ---------- ambient effects (deterministic & periodic for seamless loops) ----------
  effectParticles(seed) {
    const s = seed | 0;
    if (this._efCache && this._efCache.seed === s) return this._efCache;
    const r = this.rng(s * 9973 + 41);
    const petals = [];
    for (let i = 0; i < 24; i++) {
      petals.push({
        u0: r(),
        cycles: r() < 0.7 ? 1 : 2,
        x0: 0.04 + r() * 0.92,
        amp: 0.02 + r() * 0.04,
        swayN: 1 + Math.floor(r() * 3),
        ph: r() * Math.PI * 2,
        rot0: r() * Math.PI * 2,
        rotN: (r() < 0.5 ? -1 : 1) * (1 + Math.floor(r() * 2)),
        sz: 0.72 + r() * 0.65,
        alt: r() < 0.24
      });
    }
    const flies = [];
    for (let i = 0; i < 18; i++) {
      flies.push({
        cx: 0.08 + r() * 0.84,
        cy: 0.1 + r() * 0.8,
        rx: 0.04 + r() * 0.1,
        ry: 0.04 + r() * 0.09,
        fx: 1 + Math.floor(r() * 2),
        fy: 1 + Math.floor(r() * 3),
        px: r() * Math.PI * 2,
        py: r() * Math.PI * 2,
        pp: r() * Math.PI * 2,
        pulseN: 2 + Math.floor(r() * 2),
        sz: 0.75 + r() * 0.6
      });
    }
    return (this._efCache = { seed: s, petals, flies });
  },

  drawEffects(B, W, H, t, T, seed, C, effects) {
    if (!effects || (!effects.petals && !effects.fireflies) || !W || !H) return;
    const data = this.effectParticles(seed);
    const period = T || 6000;
    const u = (((t % period) + period) % period) / period;
    const base = Math.max(9, Math.min(W, H) * 0.013);

    if (effects.petals) {
      for (const pt of data.petals) {
        const p = (u * pt.cycles + pt.u0) % 1;
        const y = (-0.08 + p * 1.16) * H;
        const x = (pt.x0 + Math.sin(p * Math.PI * 2 * pt.swayN + pt.ph) * pt.amp) * W;
        const ang = pt.rot0 + p * Math.PI * 2 * pt.rotN;
        const ca = Math.cos(ang);
        const sa = Math.sin(ang);
        const pr = base * pt.sz;
        const pts = [];
        for (let k = 0; k < 12; k++) {
          const th = k / 12 * Math.PI * 2;
          const lx = Math.cos(th) * pr * 0.95;
          const ly = Math.sin(th) * pr * (0.48 + 0.15 * Math.cos(th));
          pts.push([x + lx * ca - ly * sa, y + lx * sa + ly * ca]);
        }
        B.fill(pts, pt.alt ? C.line : C.red);
        if (!pt.alt) {
          B.stroke(
            [[x - ca * pr * 0.45, y - sa * pr * 0.45], [x + ca * pr * 0.45, y + sa * pr * 0.45]],
            C.line,
            Math.max(0.7, pr * 0.1)
          );
        }
      }
    }

    if (effects.fireflies) {
      const ang = u * Math.PI * 2;
      for (const ff of data.flies) {
        const x = (ff.cx + Math.sin(ang * ff.fx + ff.px) * ff.rx) * W;
        const y = (ff.cy + Math.cos(ang * ff.fy + ff.py) * ff.ry) * H;
        const glow = 0.22 + 0.78 * Math.pow(0.5 + 0.5 * Math.sin(ang * ff.pulseN + ff.pp), 2);
        const r = Math.max(2.2, base * 0.24) * ff.sz;
        B.dot(x, y, r * 3.6, C.line, 0.12 * glow);
        B.dot(x, y, r * 1.9, C.line, 0.28 * glow);
        B.dot(x, y, r * 0.75, C.text, 0.92 * glow);
      }
    }
  },

  // ---------- butterflies ----------
  spawnFly(cx, cy) {
    if (this.flies.length >= 6) {
      const o = this.flies.find(f => f.st !== 'leave');
      if (o) this.flyOff(o);
    }
    const taken = new Set(this.flies.filter(f => f.st !== 'leave').map(f => f.pid));
    let best = null;
    let bd = 1e9;
    for (const p of this.perch) {
      if (taken.has(p.id)) continue;
      const d = Math.hypot(p.x - cx, p.y - cy);
      if (d < bd) { bd = d; best = p; }
    }
    const left = cx < this.W / 2;
    const sz = Math.max(9, this.Sd * 0.09);
    this.flies.push({
      x: left ? -40 : this.W + 40,
      y: cy + (Math.random() - 0.5) * this.H * 0.4,
      vx: 0,
      vy: 0,
      st: best ? 'fly' : 'wander',
      pid: best ? best.id : null,
      hx: cx,
      hy: cy,
      t0: performance.now(),
      ph: Math.random() * 6,
      sz,
      seed: Math.random() * 100,
      ang: 0
    });
  },

  flyOff(f) {
    f.st = 'leave';
    f.pid = null;
    f.ex = f.x < this.W / 2 ? -80 : this.W + 80;
    f.ey = f.y - this.H * 0.3;
  },

  drawFlies(B, now, C) {
    const dt = Math.min(48, now - (this._fl || now));
    this._fl = now;
    const byId = {};
    for (const p of this.perch) byId[p.id] = p;
    this.flies = this.flies.filter(f => {
      const t = (now - f.t0) / 1000;
      let tx;
      let ty;
      if (f.st === 'sit' || f.st === 'fly') {
        const p = byId[f.pid];
        if (!p) {
          this.flyOff(f);
        } else {
          tx = p.x + p.R * 0.05;
          ty = p.y - p.R * 0.55;
        }
      }
      if (f.st === 'wander') {
        tx = f.hx + Math.sin(t * 1.3 + f.seed) * 70;
        ty = f.hy + Math.sin(t * 2.1 + f.seed) * 40;
        if (t > 3.5) this.flyOff(f);
      }
      if (f.st === 'leave') {
        tx = f.ex;
        ty = f.ey;
      }
      if (f.st === 'sit') {
        f.x += (tx - f.x) * 0.35;
        f.y += (ty - f.y) * 0.35;
        f.ang *= 0.85;
        f.ph += dt * 0.004;
        const burst = Math.sin(now / 1000 * 0.9 + f.seed) > 0.75;
        f.open = burst ? 0.2 + 0.8 * Math.abs(Math.cos(now / 1000 * 9 + f.seed)) : 0.25 + 0.15 * Math.sin(f.ph);
      } else {
        const dx = tx - f.x;
        const dy = ty - f.y;
        const d = Math.hypot(dx, dy) || 1;
        const sp = f.st === 'leave' ? 0.42 : Math.min(0.34, 0.06 + d * 0.0016);
        const flut = Math.sin(t * 7 + f.seed) * 0.12;
        const wob = Math.cos(t * 4.3 + f.seed) * 0.1;
        const ax = (dx / d * sp + wob) - f.vx;
        const ay = (dy / d * sp + flut) - f.vy;
        f.vx += ax * 0.06 * dt / 16;
        f.vy += ay * 0.06 * dt / 16;
        f.x += f.vx * dt;
        f.y += f.vy * dt + Math.sin(t * 13 + f.seed) * 0.6;
        f.ang += (Math.max(-0.5, Math.min(0.5, f.vx * 1.4)) - f.ang) * 0.1;
        f.open = Math.abs(Math.cos(t * 17 + f.seed));
        if (f.st === 'fly' && d < 5) { f.st = 'sit'; f.ph = 0; }
        if (f.st === 'leave' && (f.x < -60 || f.x > this.W + 60 || f.y < -60)) return false;
      }
      this.butterfly(B, f.x, f.y, f.sz, f.ang, f.open, C);
      return true;
    });
  },

  butterfly(B, x, y, s, ang, o, C) {
    const ca = Math.cos(ang);
    const sa = Math.sin(ang);
    const T = (px, py) => [x + (px * ca - py * sa) * s, y + (px * sa + py * ca) * s];
    const wing = (cx, cy, rx, ry, a, side) => {
      const pts = [];
      const c = Math.cos(a);
      const sn = Math.sin(a);
      for (let k = 0; k < 22; k++) {
        const th = k / 22 * Math.PI * 2;
        const r = 1 + 0.08 * Math.sin(th * 3);
        const lx = Math.cos(th) * rx * r;
        const ly = Math.sin(th) * ry * r;
        pts.push(T(side * (cx + lx * c - ly * sn) * (0.12 + 0.88 * o), cy + lx * sn + ly * c));
      }
      return pts;
    };
    for (const sd of [-1, 1]) {
      B.fill(wing(0.46, 0.28, 0.36, 0.3, 0.5 * sd * sd, sd), C.text);
      B.fill(wing(0.55, -0.32, 0.55, 0.36, -0.55, sd), C.text);
      if (o > 0.35) B.fill(wing(0.66, -0.4, 0.13, 0.11, 0, sd), C.red);
    }
    const body = [];
    for (let k = 0; k < 18; k++) {
      const th = k / 18 * Math.PI * 2;
      body.push(T(Math.cos(th) * 0.08, Math.sin(th) * 0.48));
    }
    B.fill(body, C.blue);
    const lw = Math.max(0.8, s * 0.05);
    B.stroke([T(0, -0.42), T(-0.14, -0.72), T(-0.24, -0.86)], C.blue, lw);
    B.stroke([T(0, -0.42), T(0.14, -0.72), T(0.24, -0.86)], C.blue, lw);
  },

  faceTurn(e, x, y) {
    let wx = 0;
    let wy = 0;
    const A = this.near(x, y);
    if (A) {
      const dx = A[0] - x;
      const dy = A[1] - y;
      const d = Math.hypot(dx, dy);
      const reach = 300;
      if (d < reach && d > 0.001) {
        const w = 1 - d / reach;
        const s = w * w * (3 - 2 * w) * Math.min(1, d / 40);
        wx = dx / d * s;
        wy = dy / d * s;
      }
    }
    const c = this.fa[e.id] || [0, 0];
    c[0] += (wx - c[0]) * 0.09;
    c[1] += (wy - c[1]) * 0.09;
    this.fa[e.id] = c;
    return c;
  },

  // ---------- growth ----------
  wordParams(ws) {
    const r = this.rng(ws * 7 + 13);
    const dens = this.props.density ?? 1;
    return {
      roseP: 0.3 + r() * 0.3,
      leafy: (0.6 + r() * 0.8) * dens,
      dens,
      lean: (r() - 0.5) * 0.6,
      big: 0.85 + r() * 0.45,
      curvy: 0.8 + r() * 0.6,
      bridgeP: Math.min(0.95, (0.45 + r() * 0.35) * dens),
      w: 0.5
    };
  },

  grow(r, E, nid, p, o) {
    const tip = o.tip || (r() < p.roseP ? 'rose' : r() < 0.45 ? 'fan' : r() < 0.6 ? 'leaf' : 'curl');
    let P = o.pts || this.vine(o.base, o.dir, o.len, (0.35 + r() * 0.45) * p.curvy, 1 + r() * 1.6, r() * 6.28, (r() - 0.5) * 1.2, 40);
    if (tip === 'curl') P = this.curl(P, r() < 0.5 ? -1 : 1, 0.05 + r() * 0.05);
    const segs = this.weave(r, o.layer0 != null ? o.layer0 : (r() < 0.5 ? 0 : 1));
    const dur = Math.max(320, (o.len || 0.8) * 620);
    const thorns = [];
    const nt = Math.floor(r() * 2.5);
    for (let i = 0; i < nt; i++) thorns.push({ u: 0.15 + r() * 0.65, s: r() < 0.5 ? -1 : 1 });
    E.push({ t: 'stem', id: nid(), pts: P, segs, d0: o.d0, dur, w: o.depth ? 0.82 : 1, thorns });
    const nl = Math.floor(r() * 2.8 * p.leafy);
    let sd = r() < 0.5 ? -1 : 1;
    for (let i = 0; i < nl; i++) {
      const u = 0.25 + r() * 0.6;
      const [q, a] = this.at(P, u);
      sd = -sd;
      E.push({
        t: 'leaf',
        id: nid(),
        x: q[0],
        y: q[1],
        a: a + sd * (0.55 + r() * 0.5),
        L: (0.14 + r() * 0.2) * (o.depth ? 0.8 : 1),
        bend: (r() - 0.5) * 1.2,
        layer: this.layerAt(segs, u),
        d0: o.d0 + dur * u
      });
    }
    const [tp, ta] = this.at(P, 1);
    const td = o.d0 + dur * 0.8;
    const tl = this.layerAt(segs, 1);
    if (tip === 'rose') {
      const R = (0.13 + r() * 0.15) * p.big * (o.depth ? 0.75 : 1);
      // legibility: a rose sitting over the letter body mostly goes behind it
      const over = tp[1] > -0.78 && tp[1] < 0.05 && Math.abs(tp[0]) < p.w * 0.5;
      const layer = over ? (r() < 0.22 ? 1 : 0) : (r() < 0.6 ? 1 : tl);
      E.push({
        t: 'rose',
        id: nid(),
        x: tp[0],
        y: tp[1],
        R,
        rot: (r() - 0.5) * 1.0,
        ph1: r() * 6.28,
        ph2: r() * 6.28,
        turns: 1.8 + r() * 1,
        mixIdx: Math.floor(r() * 8),
        layer,
        d0: td
      });
      if (r() < 0.2) {
        const oo = ta + (r() < 0.5 ? 1 : -1) * 1.3;
        E.push({
          t: 'rose',
          id: nid(),
          x: tp[0] + Math.cos(oo) * R * 1.4,
          y: tp[1] + Math.sin(oo) * R * 1.4,
          R: R * (0.6 + r() * 0.3),
          rot: (r() - 0.5) * 1.2,
          ph1: r() * 6.28,
          ph2: r() * 6.28,
          turns: 1.8 + r(),
          mixIdx: Math.floor(r() * 8),
          layer,
          d0: td + 120
        });
      }
    } else if (tip === 'fan') {
      const spread = 0.6 + r() * 0.3;
      for (let j = 0; j < 2; j++) {
        E.push({
          t: 'leaf',
          id: nid(),
          x: tp[0],
          y: tp[1],
          a: ta + (j - 0.5) * spread,
          L: 0.2 + r() * 0.2,
          bend: (j - 0.5) * 0.8,
          layer: tl,
          d0: td + j * 60
        });
      }
    } else if (tip === 'leaf') {
      E.push({
        t: 'leaf',
        id: nid(),
        x: tp[0],
        y: tp[1],
        a: ta + (r() - 0.5) * 0.3,
        L: 0.16 + r() * 0.16,
        bend: r() - 0.5,
        layer: tl,
        d0: td
      });
    }
    if (!o.depth && r() < 0.3) {
      const u = 0.35 + r() * 0.35;
      const [q, a] = this.at(P, u);
      this.grow(r, E, nid, p, {
        base: q,
        dir: a + (r() < 0.5 ? -1 : 1) * (0.7 + r() * 0.4),
        len: (o.len || 0.8) * (0.35 + r() * 0.2),
        d0: o.d0 + dur * u,
        depth: 1,
        layer0: this.layerAt(segs, u)
      });
    }
    return P;
  },

  gen(l) {
    const r = this.rng((l.ws ^ Math.imul(l.wi + 1, 2654435761)) + Math.floor(this.rand() * 1e6));
    const p = this.wordParams(l.ws);
    const E = [];
    let k0 = 0;
    const nid = () => l.id * 100 + (k0++);
    const w = this.mw(l.ch);
    const inX = () => (r() - 0.5) * w * 0.7;
    p.w = w;
    const nUp = 1 + (r() < 0.45 * p.dens ? 1 : 0);
    for (let i = 0; i < nUp; i++) {
      this.grow(r, E, nid, p, {
        base: [inX(), -r() * 0.3],
        dir: -Math.PI / 2 + p.lean * 0.5 + (r() - 0.5) * 0.7,
        len: 0.6 + r() * 0.5,
        d0: 40 + i * 130,
        tip: l.wi === 0 && i === 0 ? 'rose' : null
      });
    }
    if (r() < 0.4 * p.dens) {
      this.grow(r, E, nid, p, {
        base: [inX(), -0.1 - r() * 0.35],
        dir: Math.PI / 2 + (r() - 0.5) * 0.8,
        len: 0.35 + r() * 0.35,
        d0: 160
      });
    }
    if (l.prev && r() < p.bridgeP) {
      const px = -(this.mw(l.prev.ch) + w) / 2;
      const a = [inX(), -0.05 - r() * 0.55];
      const b = [px + (r() - 0.5) * 0.25, -0.05 - r() * 0.55];
      const bulge = (r() < 0.55 ? -1 : 1) * (0.4 + r() * 0.4);
      const dx = b[0] - a[0];
      let P = this.bez(a, [a[0] + dx * 0.15, a[1] + bulge], [b[0] - dx * 0.15, b[1] + bulge * 0.9], b, 40);
      if (r() < 0.45) P = P.slice(0, Math.floor(P.length * (0.7 + r() * 0.2)));
      this.grow(r, E, nid, p, {
        pts: P,
        len: Math.abs(dx) + Math.abs(bulge),
        d0: 90,
        tip: r() < 0.5 ? 'curl' : r() < 0.5 ? 'leaf' : 'rose'
      });
    }
    if (l.wi === 0) {
      this.grow(r, E, nid, p, {
        base: [-w * 0.3, -0.15 - r() * 0.4],
        dir: Math.PI + (r() - 0.5) * 1.2,
        len: 0.45 + r() * 0.3,
        d0: 120,
        tip: 'curl'
      });
    }
    l.els = E;
    l.endEls = null;
    const T = [];
    const tr = this.rng(l.id * 977 + Math.floor(this.rand() * 1e6));
    this.grow(tr, T, () => l.id * 100 + 90 + T.length, p, {
      base: [w * 0.25, -0.1 - tr() * 0.45],
      dir: (tr() - 0.5) * 1.4,
      len: 0.45 + tr() * 0.25,
      d0: 0,
      tip: 'curl',
      depth: 1
    });
    l.tend = T.filter(e => e.t === 'stem').slice(0, 1);
  },

  genEnd(l, rel) {
    const r = this.rng(l.ws + l.wi * 31 + Math.floor(this.rand() * 1e6));
    const p = this.wordParams(l.ws);
    const E = [];
    let k0 = 50;
    const nid = () => l.id * 100 + (k0++);
    const w = this.mw(l.ch);
    const n = 1 + Math.floor(r() * 2.5);
    p.w = w;
    for (let i = 0; i < n; i++) {
      const dir = -Math.PI / 2 + 0.6 + (i - (n - 1) / 2) * 0.9 + (r() - 0.5) * 0.4;
      this.grow(r, E, nid, p, {
        base: [(r() - 0.2) * w * 0.6, -r() * 0.5],
        dir,
        len: 0.4 + r() * 0.45,
        d0: rel + 40 + i * 90,
        depth: 1,
        tip: i === 0 || r() < 0.5 ? 'rose' : 'fan'
      });
    }
    l.endEls = E;
  },

  // ---------- drawing primitives ----------
  strokeRange(B, P, a, b, col, w) {
    const n = P.length - 1;
    const ia = a * n;
    const ib = b * n;
    const lerp = t => {
      const i = Math.min(n - 1, Math.floor(t));
      const f = t - i;
      return [P[i][0] + (P[i + 1][0] - P[i][0]) * f, P[i][1] + (P[i + 1][1] - P[i][1]) * f];
    };
    const pts = [lerp(ia)];
    for (let i = Math.floor(ia) + 1; i < ib; i++) pts.push(P[i]);
    pts.push(lerp(ib));
    if (pts.length >= 2) B.stroke(pts, col, w);
  },

  thorn(B, P, u, s, S) {
    const [p, a] = this.at(P, u);
    const d = a + s * 2.3;
    const L = S * 0.045;
    B.stroke([p, [p[0] + Math.cos(d) * L, p[1] + Math.sin(d) * L]], this.cc.blue, S * 0.022);
  },

  leaf(B, bx, by, a, L, bend) {
    if (L < 0.5) return;
    const ca = Math.cos(a);
    const sa = Math.sin(a);
    const px = -sa;
    const py = ca;
    const ax = u => {
      const b = Math.sin(Math.PI * u) * bend * 0.15 * L;
      return [bx + ca * u * L + px * b, by + sa * u * L + py * b];
    };
    const hw = u => L * 0.18 * Math.sin(Math.PI * Math.pow(u, 0.8));
    const N = 12;
    const s1 = [];
    const s2 = [];
    for (let i = 0; i <= N; i++) {
      const u = i / N;
      const c = ax(u);
      const w = hw(u);
      s1.push([c[0] + px * w, c[1] + py * w]);
      s2.push([c[0] - px * w, c[1] - py * w]);
    }
    const tip = ax(1);
    const base = ax(0);
    B.fill([base, ...s1.slice(1, N), tip, tip, ...s2.slice(1, N).reverse(), base], this.cc.blue);
    if (L > 6) {
      const v = [];
      for (let i = 0; i <= 8; i++) v.push(ax(0.08 + 0.72 * i / 8));
      B.stroke(v, this.cc.vein, Math.max(0.8, L * 0.03));
    }
  },

  MIX_FLOWERS: ['rose', 'tulip', 'sunflower', 'daisy', 'cherry', 'lotus', 'lavender', 'hibiscus'],

  flowerTransform(cx, cy, R, rot, tl) {
    const cr = Math.cos(rot);
    const sr = Math.sin(rot);
    const tm = tl ? Math.hypot(tl[0], tl[1]) : 0;
    const ux = tm ? tl[0] / tm : 0;
    const uy = tm ? tl[1] / tm : 0;
    const sq = -0.28 * tm;
    return (x, y, z = 0) => {
      let dx = x * cr - y * sr;
      let dy = x * sr + y * cr;
      if (tm) {
        const k = (dx * ux + dy * uy) * sq;
        dx += k * ux + tl[0] * R * z;
        dy += k * uy + tl[1] * R * z;
      }
      return [cx + dx, cy + dy];
    };
  },

  drawFlower(B, kind, cx, cy, R, rot, e, a, tl) {
    if (kind === 'tulip') return this.tulip(B, cx, cy, R, rot, e, a, tl);
    if (kind === 'sunflower') return this.sunflower(B, cx, cy, R, rot, e, a, tl);
    if (kind === 'daisy') return this.daisy(B, cx, cy, R, rot, e, a, tl);
    if (kind === 'cherry') return this.cherry(B, cx, cy, R, rot, e, a, tl);
    if (kind === 'lotus') return this.lotus(B, cx, cy, R, rot, e, a, tl);
    if (kind === 'lavender') return this.lavender(B, cx, cy, R, rot, e, a, tl);
    if (kind === 'hibiscus') return this.hibiscus(B, cx, cy, R, rot, e, a, tl);
    return this.rose(B, cx, cy, R, rot, e, a, tl);
  },

  rose(B, cx, cy, R, rot, e, a, tl) {
    const T = this.flowerTransform(cx, cy, R, rot, tl);
    // petals, back to front: [cx, cy, rx, ry, angle, depth, edge]
    const P = [
      [0, -0.36, 0.56, 0.54, 0, 0, 0],
      [-0.5, -0.06, 0.6, 0.6, -0.35, 0, 0],
      [0.52, -0.06, 0.6, 0.6, 0.35, 0, 0],
      [-0.42, 0.3, 0.62, 0.48, 0.2, 0.12, 1],
      [0.47, 0.3, 0.62, 0.48, -0.2, 0.12, 1],
      [0.05, 0.42, 0.56, 0.38, 0, 0.14, 0]
    ];
    const ax0 = 0;
    const ay0 = 0.5;
    const lw = Math.max(0.8, R * 0.045);
    const st = 85;
    P.forEach((q, i) => {
      const s = this.spr((a - i * st) / 1000, 8, 14);
      if (s <= 0.001) return;
      const open = (1 - Math.min(1, s)) * (q[0] < 0 ? 0.5 : -0.5);
      const ang = q[4] + open;
      const ca = Math.cos(ang);
      const sa = Math.sin(ang);
      const pt = th => {
        const rr = 1 + 0.08 * Math.sin(3 * th + e.ph1 + i) + 0.04 * Math.sin(5 * th + e.ph2);
        const lx = Math.cos(th) * q[2] * rr;
        const ly = Math.sin(th) * q[3] * rr;
        const px = q[0] + lx * ca - ly * sa;
        const py = q[1] + lx * sa + ly * ca;
        return T((ax0 + (px - ax0) * s) * R, (ay0 + (py - ay0) * s) * R, q[5]);
      };
      const pts = [];
      for (let k = 0; k < 26; k++) pts.push(pt(k / 26 * Math.PI * 2));
      B.fill(pts, this.cc.red);
      if (q[6] && R >= 12 && s > 0.4) {
        const arc = [];
        for (let k = 0; k <= 14; k++) arc.push(pt(Math.PI * (1.18 + 0.64 * k / 14)));
        this.strokeRange(B, arc, 0, Math.min(1, (s - 0.4) / 0.5), this.cc.line, lw * 0.8);
      }
    });
    const fr = this.eo((a - P.length * st - 80) / 520);
    if (fr > 0 && R > 3) {
      const sp = [];
      const scl = [];
      const turns = R < 20 ? Math.min(e.turns, 1.3) : R < 32 ? e.turns * 0.8 : e.turns;
      for (let i = 0; i <= 70; i++) {
        const u = i / 70;
        const th = e.ph1 + u * turns * Math.PI * 2;
        const rr = R * (0.08 + 0.57 * u);
        sp.push(T(Math.cos(th) * rr * 1.05, Math.sin(th) * rr * 0.72 - 0.12 * R, 0.34 - 0.24 * u));
      }
      this.strokeRange(B, sp, 0, fr, this.cc.line, lw);
      if (R >= 14) {
        for (let i = 0; i <= 36; i++) {
          const u = i / 36;
          scl.push(T((-0.72 + 1.5 * u) * R, 0.36 * R + 0.16 * R * Math.abs(Math.sin(u * Math.PI * 3)), 0.18));
        }
        this.strokeRange(B, scl, 0, fr, this.cc.line, lw);
      }
    }
  },

  tulip(B, cx, cy, R, rot, e, a, tl) {
    const T = this.flowerTransform(cx, cy, R, rot, tl);
    const lw = Math.max(0.8, R * 0.045);
    const lobes = [
      { ox: 0, oy: -0.15, tilt: 0, w: 0.42, h: 0.92, d: 0, delay: 0, edge: false },
      { ox: -0.26, oy: -0.05, tilt: -0.28, w: 0.44, h: 0.88, d: 0.1, delay: 90, edge: true },
      { ox: 0.26, oy: -0.05, tilt: 0.28, w: 0.44, h: 0.88, d: 0.12, delay: 160, edge: true }
    ];
    lobes.forEach((p, idx) => {
      const s = this.spr((a - p.delay) / 1000, 8, 13);
      if (s <= 0.001) return;
      const open = (1 - Math.min(1, s)) * -p.tilt * 0.6;
      const ca = Math.cos(p.tilt + open);
      const sa = Math.sin(p.tilt + open);
      const pts = [];
      for (let k = 0; k < 24; k++) {
        const th = k / 24 * Math.PI * 2;
        const cup = 1 - 0.22 * Math.sin(th);
        const wob = 1 + 0.05 * Math.sin(3 * th + e.ph1 + idx);
        const lx = Math.cos(th) * p.w * cup * wob;
        const ly = (Math.sin(th) - 0.55) * p.h * wob;
        const px = p.ox + (lx * ca - ly * sa) * s;
        const py = 0.55 + (p.oy - 0.55 + lx * sa + ly * ca) * s;
        pts.push(T(px * R, py * R, p.d));
      }
      B.fill(pts, this.cc.red);
      if (p.edge && R >= 10 && s > 0.35) {
        const rim = [];
        for (let k = 0; k <= 12; k++) {
          const th = Math.PI * (1.1 + 0.8 * k / 12);
          const cup = 1 - 0.22 * Math.sin(th);
          const lx = Math.cos(th) * p.w * cup;
          const ly = (Math.sin(th) - 0.55) * p.h;
          const px = p.ox + (lx * ca - ly * sa) * s;
          const py = 0.55 + (p.oy - 0.55 + lx * sa + ly * ca) * s;
          rim.push(T(px * R, py * R, p.d));
        }
        this.strokeRange(B, rim, 0, Math.min(1, (s - 0.35) / 0.55), this.cc.line, lw * 0.85);
      }
    });
    const fr = this.eo((a - 240) / 420);
    if (fr > 0 && R > 4) {
      const stemCup = [T(-0.22 * R, 0.48 * R, 0.16), T(0, 0.6 * R, 0.16), T(0.22 * R, 0.48 * R, 0.16)];
      this.strokeRange(B, stemCup, 0, fr, this.cc.blue, lw * 1.15);
    }
  },

  sunflower(B, cx, cy, R, rot, e, a, tl) {
    const T = this.flowerTransform(cx, cy, R, rot, tl);
    const lw = Math.max(0.8, R * 0.04);
    const np = 14;
    for (let i = 0; i < np; i++) {
      const s = this.spr((a - (i % 5) * 55) / 1000, 8, 14);
      if (s <= 0.001) continue;
      const ang = e.ph1 + (i / np) * Math.PI * 2 + 0.06 * Math.sin(i * 2.3 + e.ph2);
      const ca = Math.cos(ang);
      const sa = Math.sin(ang);
      const pts = [];
      for (let k = 0; k < 16; k++) {
        const th = k / 16 * Math.PI * 2;
        const taper = 1 + 0.18 * Math.cos(th);
        const rx = 0.42 * s;
        const ry = 0.14 * taper * s;
        const rr = 0.38 + rx + Math.cos(th) * rx;
        const yy = Math.sin(th) * ry;
        const lx = rr * ca - yy * sa;
        const ly = rr * sa + yy * ca;
        pts.push(T(lx * R, ly * R, 0.05));
      }
      B.fill(pts, this.cc.red);
      if (R >= 14 && s > 0.5 && i % 2 === 0) {
        const mid = [T(ca * 0.46 * R, sa * 0.46 * R, 0.08), T(ca * 0.96 * R * s, sa * 0.96 * R * s, 0.08)];
        this.strokeRange(B, mid, 0, Math.min(1, (s - 0.5) / 0.5), this.cc.line, lw * 0.7);
      }
    }
    const cs = this.spr((a - 140) / 1000, 8, 12);
    if (cs > 0.01) {
      const disc = [];
      const cr = 0.44 * cs;
      for (let k = 0; k < 22; k++) {
        const th = k / 22 * Math.PI * 2;
        const wob = 1 + 0.05 * Math.sin(5 * th + e.ph1);
        disc.push(T(Math.cos(th) * cr * wob * R, Math.sin(th) * cr * wob * R, 0.22));
      }
      B.fill(disc, this.cc.blue);
      const fr = this.eo((a - 280) / 420);
      if (fr > 0 && R > 6) {
        const sp = [];
        for (let k = 0; k <= 32; k++) {
          const u = k / 32;
          const th = e.ph2 + u * Math.PI * 4;
          const rr = cr * (0.15 + 0.65 * u) * R;
          sp.push(T(Math.cos(th) * rr, Math.sin(th) * rr, 0.28));
        }
        this.strokeRange(B, sp, 0, fr, this.cc.line, lw * 0.85);
      }
    }
  },

  daisy(B, cx, cy, R, rot, e, a, tl) {
    const T = this.flowerTransform(cx, cy, R, rot, tl);
    const lw = Math.max(0.8, R * 0.04);
    const np = 12;
    for (let i = 0; i < np; i++) {
      const s = this.spr((a - (i % 4) * 60) / 1000, 8, 14);
      if (s <= 0.001) continue;
      const ang = e.ph1 + (i / np) * Math.PI * 2 + 0.08 * Math.sin(i * 1.9 + e.ph2);
      const ca = Math.cos(ang);
      const sa = Math.sin(ang);
      const pts = [];
      for (let k = 0; k < 18; k++) {
        const th = k / 18 * Math.PI * 2;
        const rr = 0.28 + 0.42 * s + Math.cos(th) * 0.42 * s;
        const yy = Math.sin(th) * (0.14 + 0.04 * Math.sin(th * 2)) * s;
        pts.push(T((rr * ca - yy * sa) * R, (rr * sa + yy * ca) * R, 0.06));
      }
      B.fill(pts, this.cc.red);
      if (R >= 12 && s > 0.45) {
        const vein = [T(ca * 0.34 * R, sa * 0.34 * R, 0.09), T(ca * 0.88 * R * s, sa * 0.88 * R * s, 0.09)];
        this.strokeRange(B, vein, 0, Math.min(1, (s - 0.45) / 0.55), this.cc.line, lw * 0.65);
      }
    }
    const cs = this.spr((a - 150) / 1000, 9, 13);
    if (cs > 0.01) {
      const btn = [];
      const cr = 0.29 * cs;
      for (let k = 0; k < 20; k++) {
        const th = k / 20 * Math.PI * 2;
        const wob = 1 + 0.06 * Math.sin(4 * th + e.ph2);
        btn.push(T(Math.cos(th) * cr * wob * R, Math.sin(th) * cr * wob * R, 0.24));
      }
      B.fill(btn, this.cc.line);
      if (R > 10) {
        const ring = [];
        for (let k = 0; k <= 16; k++) {
          const th = k / 16 * Math.PI * 2;
          ring.push(T(Math.cos(th) * cr * 0.55 * R, Math.sin(th) * cr * 0.55 * R, 0.26));
        }
        B.stroke(ring, this.cc.blue, lw * 0.7);
      }
    }
  },

  cherry(B, cx, cy, R, rot, e, a, tl) {
    const T = this.flowerTransform(cx, cy, R, rot, tl);
    const lw = Math.max(0.8, R * 0.04);
    for (let i = 0; i < 5; i++) {
      const s = this.spr((a - i * 65) / 1000, 8, 14);
      if (s <= 0.001) continue;
      const ang = e.ph1 + (i / 5) * Math.PI * 2;
      const ca = Math.cos(ang);
      const sa = Math.sin(ang);
      const pts = [];
      for (let k = 0; k < 24; k++) {
        const th = k / 24 * Math.PI * 2;
        // Sakura petal notch at outer tip (cos(th) > 0)
        const notch = Math.cos(th) > 0.65 ? 0.82 : 1;
        const rad = 0.14 + (0.44 + Math.cos(th) * 0.44 * notch) * s;
        const yy = Math.sin(th) * 0.36 * (0.65 + 0.35 * Math.cos(th)) * s;
        pts.push(T((rad * ca - yy * sa) * R, (rad * sa + yy * ca) * R, 0.08));
      }
      B.fill(pts, this.cc.red);
      if (R >= 10 && s > 0.45) {
        const crease = [T(ca * 0.18 * R, sa * 0.18 * R, 0.12), T(ca * 0.66 * R * s, sa * 0.66 * R * s, 0.12)];
        this.strokeRange(B, crease, 0, Math.min(1, (s - 0.45) / 0.55), this.cc.line, lw * 0.75);
      }
    }
    const fr = this.eo((a - 260) / 420);
    if (fr > 0 && R > 4) {
      for (let j = 0; j < 6; j++) {
        const th = e.ph2 + (j / 6) * Math.PI * 2;
        const len = (0.28 + 0.06 * Math.sin(j * 2.1)) * fr * R;
        const tip = T(Math.cos(th) * len, Math.sin(th) * len, 0.26);
        B.stroke([T(0, 0, 0.22), tip], this.cc.line, lw * 0.75);
        if (R > 9) {
          const dot = [];
          const dr = R * 0.055;
          for (let k = 0; k < 8; k++) {
            const dth = k / 8 * Math.PI * 2;
            dot.push([tip[0] + Math.cos(dth) * dr, tip[1] + Math.sin(dth) * dr]);
          }
          B.fill(dot, this.cc.line);
        }
      }
    }
  },

  lotus(B, cx, cy, R, rot, e, a, tl) {
    const T = this.flowerTransform(cx, cy, R, rot, tl);
    const lw = Math.max(0.8, R * 0.042);
    const layers = [
      { ox: -0.34, oy: 0.12, tilt: -0.78, w: 0.28, h: 0.76, z: 0, delay: 0, edge: true },
      { ox: 0.34, oy: 0.12, tilt: 0.78, w: 0.28, h: 0.76, z: 0, delay: 50, edge: true },
      { ox: -0.2, oy: 0.04, tilt: -0.4, w: 0.32, h: 0.88, z: 0.08, delay: 110, edge: true },
      { ox: 0.2, oy: 0.04, tilt: 0.4, w: 0.32, h: 0.88, z: 0.08, delay: 160, edge: true },
      { ox: 0, oy: -0.02, tilt: 0, w: 0.34, h: 0.96, z: 0.16, delay: 220, edge: true }
    ];
    layers.forEach((p, idx) => {
      const s = this.spr((a - p.delay) / 1000, 8, 13);
      if (s <= 0.001) return;
      const ang = p.tilt * (0.55 + 0.45 * Math.min(1, s));
      const ca = Math.cos(ang);
      const sa = Math.sin(ang);
      const pts = [];
      for (let k = 0; k < 22; k++) {
        const th = k / 22 * Math.PI * 2;
        const point = Math.sin(th) < 0 ? 1 - Math.abs(Math.sin(th)) * 0.45 : 1;
        const lx = Math.cos(th) * p.w * point * (1 + 0.04 * Math.sin(3 * th + e.ph1 + idx));
        const ly = (Math.sin(th) - 0.65) * p.h;
        const px = p.ox + (lx * ca - ly * sa) * s;
        const py = 0.56 + (p.oy - 0.56 + lx * sa + ly * ca) * s;
        pts.push(T(px * R, py * R, p.z));
      }
      B.fill(pts, this.cc.red);
      if (p.edge && R >= 11 && s > 0.4) {
        const arc = [];
        for (let k = 0; k <= 12; k++) {
          const th = Math.PI * (1.15 + 0.7 * k / 12);
          const point = Math.sin(th) < 0 ? 1 - Math.abs(Math.sin(th)) * 0.45 : 1;
          const lx = Math.cos(th) * p.w * point;
          const ly = (Math.sin(th) - 0.65) * p.h;
          const px = p.ox + (lx * ca - ly * sa) * s;
          const py = 0.56 + (p.oy - 0.56 + lx * sa + ly * ca) * s;
          arc.push(T(px * R, py * R, p.z + 0.02));
        }
        this.strokeRange(B, arc, 0, Math.min(1, (s - 0.4) / 0.5), this.cc.line, lw * 0.78);
      }
    });
  },

  lavender(B, cx, cy, R, rot, e, a, tl) {
    const T = this.flowerTransform(cx, cy, R, rot, tl);
    const lw = Math.max(0.8, R * 0.045);
    const stemFr = this.eo(a / 360);
    if (stemFr > 0) {
      const stalk = [T(0, 0.7 * R, 0), T(0.03 * Math.sin(e.ph1) * R, 0, 0.05), T(0, -0.85 * R, 0.1)];
      this.strokeRange(B, stalk, 0, stemFr, this.cc.blue, lw * 1.1);
    }
    const tiers = 6;
    for (let i = 0; i < tiers; i++) {
      const u = i / (tiers - 1);
      const s = this.spr((a - i * 75) / 1000, 8, 14);
      if (s <= 0.001) continue;
      const y = (0.48 - u * 1.28) * R;
      const wScale = (1 - u * 0.42) * s;
      for (const sd of [-1, 1]) {
        const bx = sd * 0.14 * wScale * R;
        const ang = sd * (0.42 + 0.08 * Math.sin(e.ph2 + i));
        const ca = Math.cos(ang);
        const sa = Math.sin(ang);
        const pts = [];
        for (let k = 0; k < 14; k++) {
          const th = k / 14 * Math.PI * 2;
          const lx = Math.cos(th) * 0.16 * wScale * R;
          const ly = Math.sin(th) * 0.23 * wScale * R;
          pts.push(T(bx + lx * ca - ly * sa, y + lx * sa + ly * ca, 0.12 + u * 0.08));
        }
        B.fill(pts, this.cc.red);
        if (R >= 12 && s > 0.5) {
          B.stroke([T(bx * 0.6, y + 0.08 * R, 0.18), T(bx * 1.25, y - 0.1 * R * wScale, 0.18)], this.cc.line, lw * 0.6);
        }
      }
    }
  },

  hibiscus(B, cx, cy, R, rot, e, a, tl) {
    const T = this.flowerTransform(cx, cy, R, rot, tl);
    const lw = Math.max(0.8, R * 0.042);
    for (let i = 0; i < 5; i++) {
      const s = this.spr((a - i * 70) / 1000, 8, 14);
      if (s <= 0.001) continue;
      const ang = e.ph1 + (i / 5) * Math.PI * 2;
      const ca = Math.cos(ang);
      const sa = Math.sin(ang);
      const pts = [];
      for (let k = 0; k < 24; k++) {
        const th = k / 24 * Math.PI * 2;
        const ruffle = 1 + 0.09 * Math.sin(4 * th + e.ph2 + i);
        const rad = (0.1 + (0.46 + Math.cos(th) * 0.46) * s) * ruffle;
        const yy = Math.sin(th) * 0.44 * (0.55 + 0.45 * Math.cos(th)) * s * ruffle;
        pts.push(T((rad * ca - yy * sa) * R, (rad * sa + yy * ca) * R, 0.08));
      }
      B.fill(pts, this.cc.red);
      if (R >= 11 && s > 0.4) {
        const vein = [T(ca * 0.16 * R, sa * 0.16 * R, 0.14), T(ca * 0.68 * R * s, sa * 0.68 * R * s, 0.14)];
        this.strokeRange(B, vein, 0, Math.min(1, (s - 0.4) / 0.5), this.cc.line, lw * 0.72);
      }
    }
    const cs = this.spr((a - 180) / 1000, 9, 13);
    if (cs > 0.01 && R > 4) {
      const throat = [];
      for (let k = 0; k < 14; k++) {
        const th = k / 14 * Math.PI * 2;
        throat.push(T(Math.cos(th) * 0.18 * cs * R, Math.sin(th) * 0.18 * cs * R, 0.2));
      }
      B.fill(throat, this.cc.blue);
      const fr = this.eo((a - 260) / 420);
      if (fr > 0) {
        const col = [
          T(0, 0, 0.24),
          T(0.18 * R * fr, -0.32 * R * fr, 0.3),
          T(0.42 * R * fr, -0.58 * R * fr, 0.36)
        ];
        this.strokeRange(B, col, 0, 1, this.cc.line, lw * 1.1);
        if (R >= 10) {
          for (let j = -1; j <= 1; j++) {
            const p = T((0.42 + j * 0.06) * R * fr, (-0.58 + Math.abs(j) * 0.05) * R * fr, 0.38);
            const dot = [];
            const dr = R * 0.05;
            for (let k = 0; k < 8; k++) {
              const dth = k / 8 * Math.PI * 2;
              dot.push([p[0] + Math.cos(dth) * dr, p[1] + Math.sin(dth) * dr]);
            }
            B.fill(dot, this.cc.line);
          }
        }
      }
    }
  },

  // ---------- layered render pipeline (shared by typing view + poster) ----------
  render(B, now, st) {
    const S = st.S;
    const L = st.letters;
    const act = L.filter(l => !l.dead);
    const sp = st.speed || 1;
    this.cc = st.C;
    this._now = now;
    if (st.face) this.perch = [];
    if (st.face) {
      for (const l of L) {
        let tx = 0;
        let ty = 0;
        const A = !l.dead && l.ch !== ' ' ? this.near(l.x, l.y - S * 0.6) : null;
        if (A) {
          const dx = A[0] - l.x;
          const dy = A[1] - (l.y - S * 0.6);
          const d = Math.hypot(dx, dy);
          const reach = Math.max(260, S * 3.2);
          if (d < reach && d > 1) {
            const w = 1 - d / reach;
            const s = w * w * (3 - 2 * w);
            tx = dx / d * s;
            ty = dy / d * s;
          }
        }
        const c = l.lean || (l.lean = [0, 0]);
        c[0] += (tx - c[0]) * 0.07;
        c[1] += (ty - c[1]) * 0.07;
      }
    }
    const f = st.boil ? Math.floor(now / 120) : 0;
    const amp = st.boil ? Math.max(0.8, S * 0.01) : 0;
    const kd = l => (l.dead ? 1 - this.eo((now - l.dead) / st.wither) : 1);
    const draw = layer => {
      for (const l of L) {
        if (l.ch === ' ' || !l.els) continue;
        const age = (now - l.birth) * sp;
        const kk = kd(l);
        const each = e => {
          if (e.t === 'stem') this.drawStem(B, e, l, age, kk, st, f, amp, layer);
          else if (e.layer === layer) this.drawEl(B, e, l, age, kk, st, f, amp);
        };
        l.els.forEach(each);
        if (l.endEls) l.endEls.forEach(each);
        const i = act.indexOf(l);
        const nx = i >= 0 ? act[i + 1] : null;
        if (l.tend && (l.dead || !nx || nx.ch === ' ')) {
          let fr = this.eo(((now - l.tb) * sp - 150) / 450);
          if (l.cut != null) fr *= 1 - this.eo((now - l.cut) * sp / 150) * Math.min(0.85, st.recoil / (0.6 * S));
          for (const e of l.tend) this.drawStem(B, e, l, age, kk, st, f, amp, layer, fr * kk);
        }
      }
    };
    draw(0);
    for (const l of L) if (l.ch !== ' ' && (st.textAll || !l.dead)) B.text(l.ch, l.x, l.y, S, st.C.text);
    draw(1);
  },

  wpt(st, l, x, y) {
    if (l.birth != null && this._now != null) {
      const t = (this._now - l.birth) * (st.speed || 1) / 1000;
      if (t > 0 && t < 2.5) {
        const hh = Math.max(0, (l.y - y) / st.S);
        const dmp = Math.exp(-t * 3.2);
        const dir = l.id % 2 ? 1 : -1;
        x += st.S * 0.07 * hh * dmp * Math.sin(t * 11) * dir;
        y += st.S * 0.035 * hh * dmp * Math.sin(t * 11 + 1.2);
      }
    }
    if (st.face && l.lean) {
      const hh = Math.min(2.5, Math.max(0, (l.y - y) / st.S));
      const f = hh * hh * 0.5 + hh * 0.5;
      x += l.lean[0] * st.S * 0.1 * f;
      y += l.lean[1] * st.S * 0.05 * f;
    }
    return st.warp ? st.warp(x, y, l) : [x, y];
  },

  drawStem(B, e, l, age, kk, st, f, amp, layer, frO) {
    const S = st.S;
    const fr = frO != null ? frO : this.eo((age - e.d0) / e.dur) * kk;
    if (fr <= 0) return;
    const j = this.jit(e.id, f, amp);
    const P = e.pts.map(p => this.wpt(st, l, l.x + p[0] * S + j[0], l.y + p[1] * S + j[1]));
    for (const sg of e.segs) {
      if (sg.layer !== layer) continue;
      const b = Math.min(sg.u1, fr);
      if (b <= sg.u0) continue;
      this.strokeRange(B, P, sg.u0, b, st.C.blue, S * 0.022 * (e.w || 1));
    }
    for (const th of e.thorns) {
      if (fr > th.u && this.layerAt(e.segs, th.u) === layer) this.thorn(B, P, th.u, th.s, S);
    }
  },

  drawEl(B, e, l, age, kk, st, f, amp) {
    const S = st.S;
    const j = this.jit(e.id, f, amp);
    const wx = (x, y) => this.wpt(st, l, l.x + x * S + j[0], l.y + y * S + j[1]);
    const rw = st.rotw ? st.rotw(e) : 0;
    if (e.t === 'leaf') {
      const sc = this.spr((age - e.d0) / 1000, 7, 15) * kk;
      if (sc <= 0) return;
      const p = wx(e.x, e.y);
      this.leaf(B, p[0], p[1], e.a + j[2] + rw, e.L * S * sc, e.bend);
    } else if (e.t === 'rose') {
      const a = age - e.d0;
      if (a < 0) return;
      if (kk <= 0.001) return;
      const p = wx(e.x, e.y);
      const tl = st.face ? this.faceTurn(e, p[0], p[1]) : null;
      if ((st.face || st.perchOn) && !l.dead && a > 700) {
        this.perch.push({ id: e.id, x: p[0], y: p[1], R: e.R * S * kk });
      }
      const kind = st.flower === 'mixed' ? this.MIX_FLOWERS[e.mixIdx || 0] : (st.flower || 'rose');
      this.drawFlower(B, kind, p[0], p[1], e.R * S * kk, e.rot + j[2] + rw + (tl ? tl[0] * 0.22 : 0), e, a, tl);
    }
  }
};
