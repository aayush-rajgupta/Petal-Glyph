/* Main Type Garden DCLogic component factory (lifecycle, layout, input, frame loop, view-model) */
window.TG = window.TG || {};

window.createGardenComponent = function createGardenComponent(DCLogic, React) {
  const CFG = window.TG.CONFIG;

  class Component extends DCLogic {
    cv = React.createRef();
    inp = React.createRef();
    pcv = React.createRef();

    LIVE = CFG.LIVE;
    FLOWERS = CFG.FLOWERS;
    TINTS = CFG.TINTS;
    SENT = CFG.SENT;
    F = CFG.F;
    C = CFG.C;
    PRESETS = CFG.PRESETS;
    PAL = CFG.PAL;
    FLOWER_TYPES = CFG.FLOWER_TYPES;
    POSTER_SIZES = CFG.POSTER_SIZES;
    state = { ...CFG.INITIAL_STATE };

    componentDidMount() {
      this.letters = [];
      this.uid = 1;
      this.cache = {};
      this.Sd = 0;
      this.St = 0;
      this.wrapped = false;
      this.t0 = performance.now();
      this.lastKey = 0;
      this.rand = Math.random;
      this.g = this.cv.current.getContext('2d');

      this.onResize = () => this.resize();
      window.addEventListener('resize', this.onResize);
      this.resize();

      this.onKey = e => this.key(e);
      window.addEventListener('keydown', this.onKey);

      this.onMenuOut = e => {
        if (this.state.openMenu && !(e.target && e.target.closest && e.target.closest('[data-tg-menu]'))) {
          this.setState({ openMenu: null });
        }
      };
      window.addEventListener('pointerdown', this.onMenuOut);

      this.fa = {};
      this.mx = null;
      this.flies = [];
      this.perch = [];
      this.onMove = e => { this.mx = e.clientX; this.my = e.clientY; };
      this.onLeave = () => { this.mx = null; };
      window.addEventListener('pointermove', this.onMove);

      // ---------- phone & touch ----------
      this.touch = !!(window.matchMedia && matchMedia('(pointer: coarse)').matches);
      if (this.touch) document.documentElement.setAttribute('data-touch', '');
      this.ptype = 'mouse';
      this.onPD = e => { this.ptype = e.pointerType || 'mouse'; };
      window.addEventListener('pointerdown', this.onPD, true);
      // Roses relax when the finger lifts
      this.onUp = e => { if (e.pointerType && e.pointerType !== 'mouse') this.mx = null; };
      window.addEventListener('pointerup', this.onUp);
      window.addEventListener('pointercancel', this.onUp);

      const fld = this.inp.current;
      this.iv = this.SENT;
      if (fld) fld.value = this.SENT;
      this.onCS = () => { this.composing = true; };
      this.onCE = () => {
        this.composing = false;
        setTimeout(() => {
          const f = this.inp.current;
          if (f && !this.composing) this.inputDiff(f);
        }, 0);
      };
      if (fld) {
        fld.addEventListener('compositionstart', this.onCS);
        fld.addEventListener('compositionend', this.onCE);
      }

      this.vv = window.visualViewport || null;
      this.vvMax = 0;
      this.onVV = () => this.syncVV();
      if (this.vv && this.touch) {
        this.vv.addEventListener('resize', this.onVV);
        this.vv.addEventListener('scroll', this.onVV);
        this.syncVV();
      }

      if (/[?&]tgtest/.test(location.search)) window.__tg = this;
      this.peers = new Map();
      this.gifts = [];
      this.liveInit();

      document.addEventListener('pointerleave', this.onLeave);
      if (document.fonts) {
        document.fonts.load(`700 100px ${this.F}`).then(() => {
          this.cache = {};
          this.layout();
          this.buildPoster();
        }).catch(() => {});
      }

      this.vmime = typeof MediaRecorder !== 'undefined'
        ? ['video/mp4;codecs=avc1.42E01E', 'video/mp4', 'video/webm;codecs=vp9', 'video/webm'].find(m => MediaRecorder.isTypeSupported(m))
        : null;
      this.buildPoster();

      const loop = () => {
        this.raf = requestAnimationFrame(loop);
        this.frame();
      };
      loop();

      if (!this.touch) setTimeout(() => this.inp.current && this.inp.current.focus({ preventScroll: true }), 50);
      this.forceUpdate();
    }

    componentWillUnmount() {
      cancelAnimationFrame(this.raf);
      window.removeEventListener('resize', this.onResize);
      window.removeEventListener('keydown', this.onKey);
      window.removeEventListener('pointerdown', this.onMenuOut);
      window.removeEventListener('pointermove', this.onMove);
      document.removeEventListener('pointerleave', this.onLeave);
      window.removeEventListener('pointerdown', this.onPD, true);
      window.removeEventListener('pointerup', this.onUp);
      window.removeEventListener('pointercancel', this.onUp);
      if (this.vv) {
        this.vv.removeEventListener('resize', this.onVV);
        this.vv.removeEventListener('scroll', this.onVV);
      }
      window.removeEventListener('pointerdown', this.onPlant);
      document.removeEventListener('mouseout', this.onOut);
      document.removeEventListener('visibilitychange', this.onVis);
      this.liveClose();
    }

    upd(patch) {
      this.setState(patch, () => this.buildPoster());
    }

    // ---------- layout ----------
    resize() {
      const c = this.cv.current;
      const r = c.getBoundingClientRect();
      const d = window.devicePixelRatio || 1;
      if (!r.width) return;
      this.W = r.width;
      this.H = r.height;
      this.dpr = d;
      c.width = Math.round(r.width * d);
      c.height = Math.round(r.height * d);
      this.layout(true);
    }

    mw(ch) {
      if (this.cache[ch] != null) return this.cache[ch];
      this.g.font = `700 100px ${this.F}`;
      let w = this.g.measureText(ch).width / 100;
      if (ch === ' ') w *= 1.4;
      return (this.cache[ch] = w);
    }

    // Sets tx/ty/tw on letters; keeps headroom for the garden above and below the type
    layoutCore(A, W, H, prevWrapped) {
      const maxW = W * 0.8;
      const S0 = H * 0.28;
      const LH = 2.1;
      const ws = A.map(l => this.mw(l.ch));
      const words = [];
      let cur = null;
      A.forEach((l, i) => {
        if (l.ch === ' ') {
          if (cur) { words.push(cur); cur = null; }
          words.push({ sp: true, idx: [i] });
        } else {
          if (!cur) cur = { idx: [] };
          cur.idx.push(i);
        }
      });
      if (cur) words.push(cur);

      const lineW = (li, S) => {
        let e = li.length;
        while (e > 0 && A[li[e - 1]].ch === ' ') e--;
        let w = 0;
        for (let k = 0; k < e; k++) w += ws[li[k]];
        return w * S;
      };

      const wrap = S => {
        const lines = [[]];
        let lw = 0;
        for (const w of words) {
          const ww = w.idx.reduce((s, i) => s + ws[i], 0) * S;
          if (!w.sp && lw > 0 && lw + ww > maxW) { lines.push([]); lw = 0; }
          lines[lines.length - 1].push(...w.idx);
          lw += ww;
        }
        return lines;
      };

      let lines = [A.map((_, i) => i)];
      const unit = lineW(lines[0], 1);
      let S = unit > 0 ? Math.min(S0, maxW / unit) : S0;
      const multi = words.filter(w => !w.sp).length > 1;
      let wrapped = multi && (S < H * 0.1 || (prevWrapped && S < H * 0.14));
      if (wrapped) {
        let lo = H * 0.03;
        let hi = H * 0.15;
        for (let k = 0; k < 22; k++) {
          const mid = (lo + hi) / 2;
          const ls = wrap(mid);
          const ok = ls.every(li => lineW(li, mid) <= maxW) && ls.length * LH * mid <= H * 0.82;
          if (ok) lo = mid; else hi = mid;
        }
        S = lo;
        lines = wrap(S);
        if (lines.length < 2) wrapped = false;
      }

      const n = lines.length;
      const lh = LH * S;
      lines.forEach((li, k) => {
        let x = W / 2 - lineW(li, S) / 2;
        const y = H / 2 + (k - (n - 1) / 2) * lh + 0.33 * S;
        li.forEach(i => {
          const l = A[i];
          const w = ws[i] * S;
          l.tx = x + w / 2;
          l.ty = y;
          l.tw = w;
          l.line = k;
          x += w;
        });
      });
      return { S, wrapped, n };
    }

    layout(snap) {
      if (!this.W) return;
      const A = this.letters.filter(l => !l.dead);
      const res = this.layoutCore(A, this.W, this.H, this.wrapped);
      this.wrapped = res.wrapped;
      A.forEach(l => { if (l.x == null) { l.x = l.tx; l.y = l.ty; } });
      const S = res.S;
      const last = A[A.length - 1];
      this.St = S;
      this.ctx_ = last ? last.tx + last.tw / 2 + 0.07 * S : this.W / 2;
      this.cty = last ? last.ty - 0.33 * S : this.H / 2;
      if (snap || !this.Sd) {
        this.Sd = S;
        this.cx = this.ctx_;
        this.cy = this.cty;
        A.forEach(l => { l.x = l.tx; l.y = l.ty; });
      }
    }

    // ---------- phone: keyboard + visible area ----------
    syncVV() {
      const vv = this.vv;
      if (!vv) return;
      const w = Math.round(vv.width);
      if (this.vvW !== w) { this.vvW = w; this.vvMax = 0; } // rotated: measure again
      this.vvMax = Math.max(this.vvMax, vv.height);
      const kb = this.vvMax - vv.height > 120;
      const de = document.documentElement;
      de.style.setProperty('--tg-top', vv.offsetTop + 'px');
      de.style.setProperty('--tg-h', vv.height + 'px');
      if (kb) de.setAttribute('data-kb', ''); else de.removeAttribute('data-kb');
      // Keyboard put away while the field kept focus (Android back gesture): let go, so the next tap brings it back
      if (!kb && this.kbWas && document.activeElement === this.inp.current) this.inp.current.blur();
      this.kbWas = kb;
      this.resize();
    }

    refocus() {
      if (this.ptype === 'mouse' && this.inp.current) {
        this.inp.current.focus({ preventScroll: true });
      }
    }

    liveText() {
      return (this.letters || []).filter(l => !l.dead).map(l => l.ch).join('').trim();
    }

    wither(now) {
      const A = this.letters.filter(l => !l.dead);
      const last = A[A.length - 1];
      if (!last) return;
      last.dead = now;
      const pv = A[A.length - 2];
      if (pv && pv.ch !== ' ') {
        pv.cut = null;
        pv.endEls = null;
        pv.tb = now;
      }
      this.layout();
    }

    // Phone keyboards often skip real key events and write into the field instead, rewriting whole words while
    // they predict: mirror the field and apply the difference; new letters grow and removed ones wither
    inputDiff(el) {
      const S = this.SENT;
      if (this._kd) {
        this.iv = this.composing ? el.value : S;
        if (!this.composing) el.value = S;
        return;
      }
      const old = this.iv == null ? S : this.iv;
      const cur = el.value;
      let p = 0;
      while (p < old.length && p < cur.length && old[p] === cur[p]) p++;
      let dels = old.length - p;
      if (p === 0 && old[0] === S && old.length > 1) dels -= 1; // the sentinel is not a letter
      const now = performance.now();
      this.lastKey = now;
      if (this.state.mode === 'poster') {
        let text = this.state.text || '';
        if (dels > 0) text = text.slice(0, Math.max(0, text.length - dels));
        for (const ch of cur.slice(p)) {
          if (ch === S) continue;
          if (ch.charCodeAt(0) === 10) text = '';
          else if (text.length < 40) text += ch;
        }
        if (text !== (this.state.text || '')) this.upd({ text });
      } else {
        for (let i = 0; i < dels; i++) this.wither(now);
        for (const ch of cur.slice(p)) {
          if (ch === S) continue;
          if (ch.charCodeAt(0) === 10) {
            this.letters = [];
            this.layout();
          } else {
            this.add(ch, now);
          }
        }
      }
      if (this.composing) this.iv = cur;
      else { el.value = S; this.iv = S; }
    }

    // ---------- input ----------
    key(e) {
      if (e.key === 'Escape' && this.state.openMenu) {
        this.setState({ openMenu: null }, () => this.refocus());
        return;
      }
      if (e.target && e.target.tagName === 'INPUT' && e.target !== this.inp.current) return;
      if (e.metaKey || e.ctrlKey || e.altKey) {
        if (this.state.mode === 'type' && (e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 's') {
          e.preventDefault();
          e.shiftKey ? this.saveSVG() : this.savePNG();
        }
        return;
      }
      if (e.target && e.target.tagName === 'BUTTON' && (e.key === 'Enter' || e.key === ' ')) return;
      if (this.state.mode === 'poster') {
        if (e.key === 'Backspace') {
          e.preventDefault();
          this.mark();
          this.upd({ text: (this.state.text || '').slice(0, -1) });
          return;
        }
        if (e.key === 'Enter') {
          e.preventDefault();
          this.mark();
          this.upd({ text: '' });
          return;
        }
        if (e.key.length !== 1) return;
        e.preventDefault();
        this.mark();
        const t = this.state.text || '';
        if (t.length < 40) this.upd({ text: t + e.key });
        return;
      }
      const now = performance.now();
      const A = this.letters.filter(l => !l.dead);
      const last = A[A.length - 1];
      if (e.key === 'Backspace') {
        e.preventDefault();
        this.mark();
        if (!last) return;
        last.dead = now;
        const pv = A[A.length - 2];
        if (pv && pv.ch !== ' ') {
          pv.cut = null;
          pv.endEls = null;
          pv.tb = now;
        }
        this.layout();
        return;
      }
      if (e.key === 'Enter') {
        e.preventDefault();
        this.mark();
        this.letters = [];
        this.layout();
        return;
      }
      if (e.key.length !== 1) return;
      e.preventDefault();
      this.mark();
      this.add(e.key, now);
    }

    mark() {
      this.lastKey = performance.now();
      this._kd = true;
      setTimeout(() => { this._kd = false; }, 0);
    }

    add(ch, now) {
      const A = this.letters.filter(l => !l.dead);
      const last = A[A.length - 1];
      if (ch === ' ') {
        if (last && last.ch !== ' ') {
          last.cut = now;
          this.genEnd(last, now - last.birth);
        }
        this.letters.push({ ch: ' ', id: this.uid++, birth: now, els: [] });
        this.layout();
        return;
      }
      const same = last && last.ch !== ' ';
      const l = {
        ch,
        id: this.uid++,
        birth: now,
        tb: now,
        ws: same ? last.ws : Math.floor(this.rand() * 1e9),
        wi: same ? last.wi + 1 : 0,
        prev: same ? last : null
      };
      this.gen(l);
      this.letters.push(l);
      this.layout();
    }

    // ---------- frame loop & palette ----------
    frame() {
      const now = performance.now();
      const dt = Math.min(64, now - (this.lt || now));
      this.lt = now;
      if (this.state.mode === 'poster') {
        const c = this.pcv.current;
        if (c && !this.state.busy) this.posterDraw(c.getContext('2d'), now - (this.pt0 || 0));
        return;
      }
      const k = 1 - Math.exp(-dt / 80);
      this.Sd += (this.St - this.Sd) * k;
      this.cx += (this.ctx_ - this.cx) * k;
      this.cy += (this.cty - this.cy) * k;
      for (const l of this.letters) {
        if (!l.dead && l.tx != null) {
          l.x += (l.tx - l.x) * k;
          l.y += (l.ty - l.y) * k;
        }
      }
      this.letters = this.letters.filter(l => !(l.dead && now - l.dead > 300));
      this.liveStep(now, dt);
      this.paint(now, true);
    }

    pal() {
      if (this.state.palette === -1 && Array.isArray(this.state.customPal)) {
        const c = this.state.customPal;
        return {
          name: 'Custom',
          bg: c[0],
          C: { red: c[1], blue: c[2], line: c[3], text: c[4], vein: c[0] }
        };
      }
      const p = this.PAL[this.state.palette] || this.PAL[0];
      return { name: p[0], bg: p[1], C: { red: p[2], blue: p[3], line: p[4], text: p[5], vein: p[1] } };
    }

    hslHex(h, s, l) {
      h = ((h % 360) + 360) % 360;
      s /= 100;
      l /= 100;
      const a = s * Math.min(l, 1 - l);
      const f = n => {
        const k = (n + h / 30) % 12;
        const c = l - a * Math.max(Math.min(k - 3, 9 - k, 1), -1);
        return Math.round(255 * c).toString(16).padStart(2, '0');
      };
      return '#' + f(0) + f(8) + f(4);
    }

    surprisePalette() {
      const dark = Math.random() < 0.72;
      const h0 = Math.floor(Math.random() * 360);
      const bg = dark ? this.hslHex(h0, 22 + Math.random() * 28, 6 + Math.random() * 7)
        : this.hslHex(h0, 28 + Math.random() * 25, 90 + Math.random() * 5);
      const fh = (h0 + 30 + Math.random() * 300) % 360;
      const flower = this.hslHex(fh, 74 + Math.random() * 22, dark ? 54 + Math.random() * 14 : 44 + Math.random() * 12);
      const stem = this.hslHex(fh + 115 + Math.random() * 50, 58 + Math.random() * 25, dark ? 48 + Math.random() * 16 : 30 + Math.random() * 14);
      const line = dark ? this.hslHex(fh + 18, 70, 82 + Math.random() * 10) : this.hslHex(fh + 18, 55, 88);
      const text = dark ? '#FFFFFF' : '#141414';
      this.setState({ palette: -1, customPal: [bg, flower, stem, line, text] }, () => this.refocus());
    }

    setCustomColor(idx, hex) {
      if (!/^#[0-9A-Fa-f]{6}$/.test(hex)) return;
      const next = (this.state.customPal || ['#0B0B10', '#FF4D6D', '#4CC9F0', '#FFE5EC', '#FFFFFF']).slice();
      next[idx] = hex;
      this.setState({ palette: -1, customPal: next });
    }

    toggleMenu(name, e) {
      if (e && e.stopPropagation) e.stopPropagation();
      this.setState({ openMenu: this.state.openMenu === name ? null : name });
    }

    toggleEffect(key, e) {
      if (e && e.stopPropagation) e.stopPropagation();
      const cur = this.state.effects || { petals: false, fireflies: false };
      this.setState({ effects: { ...cur, [key]: !cur[key] } }, () => this.refocus());
    }

    mainState() {
      return {
        letters: this.letters,
        S: this.Sd,
        C: this.pal().C,
        boil: this.props.boil ?? true,
        recoil: this.props.recoil ?? 20,
        speed: 1,
        wither: 260,
        face: true,
        flower: this.state.flower || 'rose'
      };
    }

    paint(now, caret) {
      const g = this.g;
      const d = this.dpr;
      g.setTransform(d, 0, 0, d, 0, 0);
      g.fillStyle = this.pal().bg;
      g.fillRect(0, 0, this.W, this.H);
      const B = this.backend(g);
      const st = this.mainState();
      this.render(B, now, st);
      this.drawFlies(B, now, st.C);
      this.drawEffects(B, this.W, this.H, now, 6000, this.state.seed, st.C, this.state.effects);
      if (caret && this.gifts && this.gifts.length) {
        const LIFE = 60000;
        this.gifts = this.gifts.filter(gf => now - gf.t0 < LIFE);
        for (const gf of this.gifts) {
          const age = now - gf.t0;
          const w = 1 - this.eo((age - (LIFE - 2200)) / 2200);
          g.globalAlpha = Math.max(0, w);
          this.rose(
            B,
            gf.x * this.W,
            gf.y * this.H + (1 - w) * this.Sd * 0.3,
            this.Sd * 0.24 * (0.65 + 0.35 * w),
            gf.rot + (1 - w) * 0.6,
            gf.e,
            age,
            null
          );
        }
        g.globalAlpha = 1;
      }
      if (caret) {
        if (!this.letters.length) {
          const label = 'try typing';
          g.font = `700 100px ${this.F}`;
          const unitW = g.measureText(label).width / 100 || 5;
          const ps = Math.min(this.H * 0.14, (this.W * 0.72) / unitW);
          g.save();
          g.globalAlpha = 0.35;
          g.font = `700 ${ps}px ${this.F}`;
          g.textAlign = 'center';
          g.textBaseline = 'middle';
          g.fillStyle = st.C.text;
          g.fillText(label, this.W / 2, this.H / 2);
          g.restore();
        } else {
          const S = this.Sd;
          const on = now - this.lastKey < 500 || Math.floor(now / 530) % 2 === 0;
          const hf = this.eo((now - this.t0) / 600);
          if (on && hf > 0) {
            const h = 0.8 * S * hf;
            const w = Math.max(2, S * 0.03);
            B.rect(this.cx - w / 2, this.cy - h / 2, w, h, st.C.text);
          }
        }
      }
    }

    // ---------- template view-model ----------
    renderVals() {
      const s = this.state;
      const isType = s.mode === 'type';
      const curPal = this.pal();
      const curFlower = this.FLOWER_TYPES.find(f => f.id === s.flower) || this.FLOWER_TYPES[0];
      const curSize = this.posterSize();
      const ef = s.effects || { petals: false, fireflies: false };
      const efCount = (ef.petals ? 1 : 0) + (ef.fireflies ? 1 : 0);
      const custom = s.customPal || ['#0B0B10', '#FF4D6D', '#4CC9F0', '#FFE5EC', '#FFFFFF'];
      const on = (v, a, b) => (v ? a : b);
      const stopPick = (e, fn) => {
        if (e && e.stopPropagation) e.stopPropagation();
        fn();
      };
      return {
        cv: this.cv,
        inp: this.inp,
        pcv: this.pcv,
        typeDisplay: isType ? 'block' : 'none',
        isPoster: !isType,
        showTypeHint: isType && (this.props.showHint ?? true),
        modes: [['type', 'Type'], ['poster', 'Poster']].map(([id, label]) => ({
          label,
          bg: on(s.mode === id, '#FFFFFF', 'transparent'),
          fg: on(s.mode === id, '#000000', '#BDBDBD'),
          pick: () => {
            if (id === 'poster' && s.mode !== 'poster') {
              this.setState({ mode: 'poster', openMenu: null, text: this.liveText() || s.text }, () => {
                this.buildPoster();
                this.refocus();
              });
            } else if (id === 'type') {
              this.setState({ mode: 'type', openMenu: null }, () => {
                this.resize();
                this.inp.current && this.inp.current.focus({ preventScroll: true });
              });
            }
          }
        })),
        focus: ev => {
          if (!this.inp.current) return;
          if (ev && ev.target && ev.target.closest && ev.target.closest('[data-tg-menu]')) return;
          const touch = ev && ev.pointerType && ev.pointerType !== 'mouse';
          const onStage = ev && (
            ev.target === this.cv.current ||
            ev.target === this.pcv.current ||
            (ev.target.closest && ev.target.closest('[data-tg="stage"]'))
          );
          // Touch: leave focus (and the keyboard) where it is while tapping; the tap's click opens the keyboard
          if (touch) {
            if (ev.cancelable && (onStage || (ev.target.closest && ev.target.closest('button')))) ev.preventDefault();
          } else {
            this.inp.current.focus({ preventScroll: true });
          }
          if (this.state.mode === 'type' && ev && ev.target === this.cv.current) {
            this.spawnFly(ev.clientX, ev.clientY);
          }
        },
        tapFocus: ev => {
          if (!this.inp.current || this.ptype === 'mouse') return;
          if (ev && ev.target && ev.target.closest && ev.target.closest('[data-tg-menu]')) return;
          const onStage = ev && (
            ev.target === this.cv.current ||
            ev.target === this.pcv.current ||
            (ev.target.closest && ev.target.closest('[data-tg="stage"]'))
          );
          if (onStage) this.inp.current.focus({ preventScroll: true });
        },
        onInput: e => this.inputDiff(e.target),
        savePNG: () => { this.setState({ openMenu: null }); this.savePNG(); this.refocus(); },
        saveSVG: () => { this.setState({ openMenu: null }); this.saveSVG(); this.refocus(); },
        reshuffle: () => this.setState({ seed: Math.floor(Math.random() * 1e6), openMenu: null }, () => { this.buildPoster(); this.refocus(); }),

        // Menu open states & triggers
        isFlowerOpen: s.openMenu === 'flower',
        isThemeOpen: s.openMenu === 'theme',
        isEffectsOpen: s.openMenu === 'effects',
        isSizeOpen: s.openMenu === 'size',
        toggleFlower: e => this.toggleMenu('flower', e),
        toggleTheme: e => this.toggleMenu('theme', e),
        toggleEffects: e => this.toggleMenu('effects', e),
        toggleSize: e => this.toggleMenu('size', e),

        flowerLabel: curFlower.label,
        flowerTypes: this.FLOWER_TYPES.map(f => ({
          label: f.label,
          bg: on(s.flower === f.id, '#FFFFFF', 'transparent'),
          fg: on(s.flower === f.id, '#000000', '#EDEDED'),
          border: on(s.flower === f.id, '#FFFFFF', '#2A2A2A'),
          pick: e => stopPick(e, () => this.setState({ flower: f.id, openMenu: null }, () => { this.buildPoster(); this.refocus(); }))
        })),

        themeLabel: curPal.name,
        themeBg: curPal.bg,
        themeFlower: curPal.C.red,
        themeStem: curPal.C.blue,
        palettes: this.PAL.map((p, i) => ({
          name: p[0],
          bg: p[1],
          flower: p[2],
          stem: p[3],
          text: p[5],
          border: on(s.palette === i, '#FFFFFF', '#2A2A2A'),
          scale: on(s.palette === i, 1.04, 1),
          pick: e => stopPick(e, () => this.setState({ palette: i }, () => this.refocus()))
        })),
        customColors: [
          ['Bg', 0],
          ['Flower', 1],
          ['Stem', 2],
          ['Line', 3],
          ['Text', 4]
        ].map(([label, idx]) => ({
          label,
          value: custom[idx],
          onPick: e => this.setCustomColor(idx, e.target.value)
        })),
        surprise: e => stopPick(e, () => this.surprisePalette()),

        effectsLabel: efCount ? `Effects (${efCount})` : 'Effects',
        effectToggles: [
          { id: 'petals', label: 'Falling petals' },
          { id: 'fireflies', label: 'Fireflies' }
        ].map(item => ({
          label: item.label,
          active: !!ef[item.id],
          bg: on(ef[item.id], '#FFFFFF', 'transparent'),
          fg: on(ef[item.id], '#000000', '#EDEDED'),
          border: on(ef[item.id], '#FFFFFF', '#2A2A2A'),
          stateText: ef[item.id] ? 'On' : 'Off',
          pick: e => this.toggleEffect(item.id, e)
        })),

        sizeLabel: curSize.label,
        posterW: curSize.w,
        posterH: curSize.h,
        posterRatio: `${curSize.w} / ${curSize.h}`,
        posterSizes: this.POSTER_SIZES.map(sz => ({
          label: sz.label,
          bg: on(curSize.id === sz.id, '#FFFFFF', 'transparent'),
          fg: on(curSize.id === sz.id, '#000000', '#EDEDED'),
          border: on(curSize.id === sz.id, '#FFFFFF', '#2A2A2A'),
          pick: e => stopPick(e, () => this.setState({ posterSize: sz.id, openMenu: null }, () => { this.buildPoster(); this.refocus(); }))
        })),

        presets: this.PRESETS.map(p => ({
          label: p.label,
          sub: p.sub,
          bg: on(s.preset === p.id, '#161616', 'transparent'),
          border: on(s.preset === p.id, '#FFFFFF', '#2A2A2A'),
          pick: () => this.setState({ preset: p.id, openMenu: null }, () => { this.buildPoster(); this.refocus(); })
        })),
        pageBg: curPal.bg,
        hintCol: curPal.C.text,
        busy: s.busy,
        videoLabel: this.vmime ? (s.busy ? 'Exporting…' : `Export ${this.vmime.includes('mp4') ? 'MP4' : 'WebM'} loop`) : 'Video export unavailable',
        exportVideo: () => { this.setState({ openMenu: null }); this.exportVideo(); },
        exportFrames: () => { this.setState({ openMenu: null }); this.exportFrames(); },
        status: s.status
      };
    }
  }

  Object.assign(
    Component.prototype,
    window.TG.botanyMethods,
    window.TG.liveMethods,
    window.TG.posterMethods,
    window.TG.exportMethods
  );

  return Component;
};
