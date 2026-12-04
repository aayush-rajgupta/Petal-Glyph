/* Poster mode layout fitting and preset animation loop renderer */
window.TG = window.TG || {};

window.TG.posterMethods = {
  preset() {
    return this.PRESETS.find(p => p.id === this.state.preset) || this.PRESETS[0];
  },

  posterSize() {
    const list = this.POSTER_SIZES || [{ id: '1:1', label: '1:1', w: 1080, h: 1080 }];
    return list.find(s => s.id === this.state.posterSize) || list[0];
  },

  buildPoster() {
    if (!this.g) return;
    const s = this.state;
    const pr = this.preset();
    const sz = this.posterSize();
    const PW = sz.w;
    const PH = sz.h;
    const text = (s.text || '').slice(0, 40);
    if (!text.trim()) {
      this.P = { letters: [], S: Math.min(PW, PH) * 0.14, T: pr.T, preset: pr.id, W: PW, H: PH, empty: true };
      this.pt0 = performance.now();
      return;
    }
    this.rand = this.rng(s.seed * 7919 + 1);
    const L = [];
    let prev = null;
    let uid = 1;
    for (const ch of text) {
      if (ch === ' ') {
        const sp = { ch: ' ', id: 9000 + uid++, els: [] };
        L.push(sp);
        prev = sp;
        continue;
      }
      const same = prev && prev.ch !== ' ';
      const l = {
        ch,
        id: 9000 + uid++,
        ws: same ? prev.ws : Math.floor(this.rand() * 1e9),
        wi: same ? prev.wi + 1 : 0,
        prev: same ? prev : null
      };
      this.gen(l);
      L.push(l);
      prev = l;
    }
    const n = L.length;
    const step = pr.id === 'reference' ? 30 : pr.id === 'grow' ? Math.min(110, 3000 / n) : pr.id === 'typed' ? Math.min(85, 3600 / n) : 0;
    const off = pr.id === 'grow' ? 200 : pr.id === 'typed' ? 300 : 0;
    L.forEach((l, i) => { l.b = off + i * step; });
    if (pr.id === 'scatter') {
      const r = this.rng(s.seed * 31 + 5);
      L.forEach(l => { l.b = 150 + r() * 2400; });
    }
    const wd = Math.min(60, 900 / n);
    L.forEach((l, i) => {
      l.d = pr.id === 'scatter' ? 4700 + i * 8 : 4200 + (n - 1 - i) * wd;
      const nx = L[i + 1];
      l.cutRel = null;
      if (pr.id !== 'scatter' && l.ch !== ' ' && nx && nx.ch === ' ') {
        l.cutRel = Math.max(30, nx.b - l.b);
        this.genEnd(l, l.cutRel);
      }
    });
    this.rand = Math.random;
    const res = this.layoutCore(L, PW, PH, false);

    // Fit the whole garden (not just the type) inside a 6% margin
    const S = res.S;
    let x0 = 1e9;
    let y0 = 1e9;
    let x1 = -1e9;
    let y1 = -1e9;
    const addP = (l, x, y, r) => {
      const X = l.tx + x * S;
      const Y = l.ty + y * S;
      const R = (r || 0) * S;
      x0 = Math.min(x0, X - R);
      x1 = Math.max(x1, X + R);
      y0 = Math.min(y0, Y - R);
      y1 = Math.max(y1, Y + R);
    };
    for (const l of L) {
      if (l.ch === ' ') continue;
      addP(l, -l.tw / S / 2, -0.75);
      addP(l, l.tw / S / 2, 0.1);
      const all = [...l.els, ...(l.endEls || [])];
      for (const e of all) {
        if (e.t === 'stem') e.pts.forEach(q => addP(l, q[0], q[1], 0.02));
        else if (e.t === 'leaf') addP(l, e.x, e.y, e.L);
        else addP(l, e.x, e.y, e.R * 1.15);
      }
    }

    // Centre on the type itself; shrink just enough for the garden to clear the margins on every side
    let tx0 = 1e9;
    let tx1 = -1e9;
    let ty0 = 1e9;
    let ty1 = -1e9;
    for (const l of L) {
      if (l.ch !== ' ') {
        tx0 = Math.min(tx0, l.tx - l.tw / 2);
        tx1 = Math.max(tx1, l.tx + l.tw / 2);
        ty0 = Math.min(ty0, l.ty - 0.72 * S);
        ty1 = Math.max(ty1, l.ty);
      }
    }
    const halfX = PW * 0.44;
    const halfY = PH * 0.44;
    const bcx = (tx0 + tx1) / 2;
    const bcy = (ty0 + ty1) / 2;
    const k = Math.min(1.25, halfX / Math.max(1, bcx - x0, x1 - bcx), halfY / Math.max(1, bcy - y0, y1 - bcy));
    L.forEach(l => {
      l.tx = PW / 2 + (l.tx - bcx) * k;
      l.ty = PH / 2 + (l.ty - bcy) * k;
      l.tw *= k;
      l.x = l.tx;
      l.y = l.ty;
    });
    this.P = { letters: L, S: S * k, T: pr.T, preset: pr.id, W: PW, H: PH };
    this.pt0 = performance.now();
  },

  posterFly(B, tt, P, C) {
    const ps = this.perch.slice().sort((a, b) => a.x - b.x);
    if (!ps.length) return;
    const PW = P.W || 1080;
    const PH = P.H || 1080;
    const p1 = ps[Math.floor(ps.length * 0.25)];
    const p2 = ps[Math.min(ps.length - 1, Math.floor(ps.length * 0.75))];
    const A = [-80, PH * 0.28];
    const s1 = [p1.x, p1.y - p1.R * 0.55];
    const s2 = [p2.x, p2.y - p2.R * 0.55];
    const E = [PW + 80, PH * 0.24];
    const sz = Math.max(12, P.S * 0.09);
    const t = tt / 1000;
    const eo = v => this.eo(Math.max(0, Math.min(1, v)));
    const leg = (a, b, u, lift) => {
      const e = eo(u);
      return [a[0] + (b[0] - a[0]) * e, a[1] + (b[1] - a[1]) * e - Math.sin(e * Math.PI) * lift];
    };
    let p;
    let flying = true;
    let vx = 0;
    if (t < 1.8) { p = leg(A, s1, t / 1.8, 160); vx = 1; }
    else if (t < 3.4) { p = s1; flying = false; }
    else if (t < 4.6) { p = leg(s1, s2, (t - 3.4) / 1.2, 140); vx = s2[0] > s1[0] ? 1 : -1; }
    else if (t < 5.8) { p = s2; flying = false; }
    else { p = leg(s2, E, (t - 5.8) / 1.2, 60); vx = 1; }
    let o;
    let ang;
    if (flying) {
      o = Math.abs(Math.cos(t * 17));
      p = [p[0] + Math.sin(t * 7) * 6, p[1] + Math.sin(t * 13) * 4];
      ang = vx * 0.3;
    } else {
      const burst = (t > 2.4 && t < 2.8) || (t > 5 && t < 5.3);
      o = burst ? 0.2 + 0.8 * Math.abs(Math.cos(t * 9)) : 0.3 + 0.1 * Math.sin(t * 3);
      ang = 0;
    }
    this.butterfly(B, p[0], p[1], sz, ang, o, C);
  },

  drawBg(g, W, H) {
    g.fillStyle = this.pal().bg;
    g.fillRect(0, 0, W, H);
  },

  bars(B, P, st, spread, hf) {
    const S = P.S;
    const byLine = {};
    for (const l of P.letters) {
      if (l.ch === ' ') continue;
      const b = byLine[l.line] || (byLine[l.line] = { a: 1e9, z: -1e9, y: l.ty });
      b.a = Math.min(b.a, l.tx - l.tw / 2);
      b.z = Math.max(b.z, l.tx + l.tw / 2);
    }
    const w = Math.max(2, S * 0.035);
    const h = 1.0 * S * hf;
    for (const k in byLine) {
      const b = byLine[k];
      const cx = (b.a + b.z) / 2;
      const half = (b.z - b.a) / 2 + 0.14 * S;
      const cy = b.y - 0.33 * S;
      B.rect(cx - half * spread - w / 2, cy - h / 2, w, h, st.C.text);
      B.rect(cx + half * spread - w / 2, cy - h / 2, w, h, st.C.text);
    }
  },

  posterDraw(g, t) {
    const P = this.P;
    if (!P) return;
    const PW = P.W || 1080;
    const PH = P.H || 1080;
    const pc = this.pal();
    g.setTransform(1, 0, 0, 1, 0, 0);
    this.drawBg(g, PW, PH);
    if (P.empty) {
      const label = 'try typing';
      g.font = `700 100px ${this.F}`;
      const unitW = g.measureText(label).width / 100 || 5;
      const ps = Math.min(PH * 0.14, (PW * 0.72) / unitW);
      g.save();
      g.globalAlpha = 0.35;
      g.font = `700 ${ps}px ${this.F}`;
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillStyle = pc.C.text;
      g.fillText(label, PW / 2, PH / 2);
      g.restore();
      this.drawEffects(this.backend(g), PW, PH, t, P.T, this.state.seed, pc.C, this.state.effects);
      return;
    }
    const tt = ((t % P.T) + P.T) % P.T;
    const L = P.letters;
    const B = this.backend(g);
    const st = {
      letters: L,
      S: P.S,
      C: pc.C,
      boil: this.props.boil ?? true,
      recoil: this.props.recoil ?? 20,
      speed: 1,
      wither: 600,
      textAll: true,
      flower: this.state.flower || 'rose'
    };
    L.forEach(l => { l.x = l.tx; l.y = l.ty; l.dead = null; });
    const set = base => L.forEach(l => {
      l.birth = base + l.b;
      l.tb = l.birth;
      l.cut = l.cutRel != null ? l.birth + l.cutRel : null;
    });
    let bars = null;
    if (P.preset === 'reference') {
      if (tt < 1950) {
        set(-1e5);
        bars = 1;
      } else if (tt < 2050) {
        return;
      } else if (tt < 2600) {
        this.bars(B, P, st, 0, this.eo((tt - 2050) / 550));
        return;
      } else {
        const e = this.eo((tt - 2600) / 400);
        const lc = {};
        L.forEach(l => {
          if (l.ch === ' ') return;
          const b = lc[l.line] || (lc[l.line] = [1e9, -1e9]);
          b[0] = Math.min(b[0], l.tx - l.tw / 2);
          b[1] = Math.max(b[1], l.tx + l.tw / 2);
        });
        L.forEach(l => {
          const b = lc[l.line];
          const c = b ? (b[0] + b[1]) / 2 : PW / 2;
          l.x = c + (l.tx - c) * e;
        });
        set(3000);
        st.speed = 2.2;
        bars = e;
      }
    } else if (P.preset === 'breathe') {
      set(-1e5);
      const ph = tt / P.T * Math.PI * 2;
      const S = P.S;
      st.warp = (x, y, l) => {
        const h = Math.max(0, (l.y - y) / S);
        return [
          x + Math.sin(ph + l.x * 0.004 + h * 1.1) * S * 0.03 * h,
          y + Math.cos(ph + x * 0.003) * S * 0.008 * h
        ];
      };
      st.rotw = e => Math.sin(ph + e.id * 0.7) * 0.12;
    } else if (P.preset === 'grow' || P.preset === 'scatter') {
      set(0);
      L.forEach(l => { if (tt >= l.d) l.dead = l.d; });
    } else if (P.preset === 'wind') {
      set(-1e5);
      const S = P.S;
      const u = tt / P.T;
      const front = -0.35 + u * 1.9;
      st.warp = (x, y, l) => {
        const hh = Math.max(0, (l.y - y) / S);
        const d = l.x / PW - front;
        const g = d < 0 ? Math.exp(d * 2.2) * Math.cos(-d * 9) : Math.exp(-d * d * 30);
        const idle = Math.sin(tt / 1000 * 1.6 + l.x * 0.01) * 0.012;
        return [
          x + (g * 0.13 + idle) * S * hh * hh * 0.6 + (g * 0.13 + idle) * S * hh * 0.4,
          y + Math.abs(g) * 0.02 * S * hh
        ];
      };
      st.rotw = e => {
        const d = e.x / PW - front;
        return (d < 0 ? Math.exp(d * 2.2) * Math.cos(-d * 9) : Math.exp(-d * d * 30)) * 0.35;
      };
    } else if (P.preset === 'reach') {
      set(-1e5);
      const S = P.S;
      const ph = tt / P.T * Math.PI * 2;
      const lx = PW / 2 + Math.sin(ph) * (PW * 0.4);
      const ly = PH / 2 + Math.sin(ph * 2) * (PH * 0.24);
      this._light = [lx, ly];
      st.warp = (x, y, l) => {
        const dx = lx - l.x;
        const dy = ly - (l.y - S * 0.6);
        const d = Math.hypot(dx, dy) || 1;
        const w = Math.max(0, 1 - d / 560);
        const s = w * w * (3 - 2 * w);
        const hh = Math.min(2.5, Math.max(0, (l.y - y) / S));
        const f = hh * hh * 0.5 + hh * 0.5;
        return [x + dx / d * s * S * 0.12 * f, y + dy / d * s * S * 0.06 * f];
      };
      st.rotw = e => {
        const a = Math.atan2(ly - e.y, lx - e.x);
        return Math.sin(a) * 0.15;
      };
    } else if (P.preset === 'visit') {
      set(-1e5);
      st.perchOn = true;
      this.perch = [];
      const ph = tt / P.T * Math.PI * 2;
      st.warp = (x, y, l) => {
        const hh = Math.max(0, (l.y - y) / P.S);
        return [x + Math.sin(ph + l.x * 0.004 + hh) * P.S * 0.015 * hh, y];
      };
    } else {
      if (tt >= 4400) return;
      set(0);
      st.letters = L.filter(l => tt >= l.birth);
      st.textAll = false;
    }
    this.render(B, tt, st);
    this.drawEffects(B, PW, PH, tt, P.T, this.state.seed, st.C, this.state.effects);
    if (bars != null) this.bars(B, P, st, bars, 1);
    if (P.preset === 'reach') {
      const [lx, ly] = this._light;
      const r = P.S * 0.09;
      const pts = [];
      for (let k = 0; k < 20; k++) {
        const a = k / 20 * Math.PI * 2;
        pts.push([lx + Math.cos(a) * r, ly + Math.sin(a) * r]);
      }
      B.fill(pts, st.C.line);
    }
    if (P.preset === 'visit') this.posterFly(B, tt, P, st.C);
    if (P.preset === 'typed') {
      const born = st.letters;
      const last = born[born.length - 1];
      const S = P.S;
      if (Math.floor(tt / 400) % 2 === 0 || (last && tt - last.birth < 300)) {
        const x = last ? last.tx + last.tw / 2 + 0.07 * S : PW / 2;
        const y = last ? last.ty - 0.33 * S : PH / 2;
        const w = Math.max(2, S * 0.03);
        const h = 0.8 * S;
        B.rect(x - w / 2, y - h / 2, w, h, st.C.text);
      }
    }
  }
};
