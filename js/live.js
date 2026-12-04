/* Live multiplayer presence, shared cursors, and planted rose gifts */
window.TG = window.TG || {};

window.TG.liveMethods = {
  liveInit() {
    const pick = a => a[Math.floor(Math.random() * a.length)];
    this.me = {
      id: Math.random().toString(36).slice(2, 10),
      n: pick(this.FLOWERS),
      c: pick(this.TINTS)
    };
    this.others = 0;
    this.lastSend = 0;
    this.sentX = null;
    this.sentY = null;
    this.roster = {};

    // double-click / double-tap on the garden leaves a rose for everyone
    this.onPlant = e => {
      if (this.state.mode !== 'type' || e.target !== this.cv.current) return;
      const now = performance.now();
      const lp = this.lastTap;
      this.lastTap = { t: now, x: e.clientX, y: e.clientY };
      if (lp && now - lp.t < 340 && Math.hypot(e.clientX - lp.x, e.clientY - lp.y) < 40 && now - (this.lastPlant || 0) > 1800) {
        this.lastPlant = now;
        this.lastTap = null;
        const g = {
          x: Math.round(e.clientX / this.W * 1000) / 1000,
          y: Math.round(e.clientY / this.H * 1000) / 1000,
          s: Math.floor(Math.random() * 1e6)
        };
        this.liveRose(g);
        this.liveSend('r', g);
      }
    };
    window.addEventListener('pointerdown', this.onPlant);

    this.onOut = e => {
      if (!e.relatedTarget) {
        this.mx = null;
        this.sentX = null;
        this.liveSend('p', { i: this.me.id, h: 1 });
      }
    };
    document.addEventListener('mouseout', this.onOut);

    this.onVis = () => {
      if (document.hidden) {
        this.liveSend('p', { i: this.me.id, h: 1 });
        this._idleT = setTimeout(() => this.liveClose(), 60000);
      } else {
        clearTimeout(this._idleT);
        if (!this.net) this.liveConnect();
      }
    };
    document.addEventListener('visibilitychange', this.onVis);
    setTimeout(() => this.liveConnect(), 1200);
  },

  liveConnect() {
    if (this.net || this._connecting) return;
    if (/[?&]tglocal/.test(location.search)) return this.liveLocal();
    if (!this.LIVE.url || !this.LIVE.key) return;
    const go = () => {
      this._connecting = false;
      if (!window.supabase || this.net) return;
      try {
        const sb = window.supabase.createClient(this.LIVE.url, this.LIVE.key, {
          auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
          realtime: { params: { eventsPerSecond: 20 } }
        });
        const ch = sb.channel('garden', {
          config: { broadcast: { self: false, ack: false }, presence: { key: this.me.id } }
        });
        const meta = () => {
          const st = ch.presenceState();
          const out = {};
          for (const k in st) {
            const v = st[k] && st[k][0];
            out[k] = { n: v && v.n, c: v && v.c };
          }
          return out;
        };
        ch.on('broadcast', { event: 'p' }, ({ payload }) => this.livePeer(payload))
          .on('broadcast', { event: 'r' }, ({ payload }) => this.liveRose(payload))
          .on('presence', { event: 'sync' }, () => this.livePresence(meta()))
          .subscribe(status => {
            if (status === 'SUBSCRIBED') ch.track({ n: this.me.n, c: this.me.c });
            else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') this.livePresence({});
          });
        this.net = {
          send: (ev, payload) => ch.send({ type: 'broadcast', event: ev, payload }),
          close: () => { try { sb.removeChannel(ch); } catch (e) {} }
        };
      } catch (e) {
        this.net = null;
      }
    };
    if (window.supabase) return go();
    this._connecting = true;
    const s = document.createElement('script');
    s.src = '/vendor-supabase.js';
    s.async = true;
    s.onload = go;
    s.onerror = () => { this._connecting = false; };
    document.head.appendChild(s);
  },

  // Tabs on one machine talk over a BroadcastChannel (tests, no Supabase project needed)
  liveLocal() {
    const bc = new BroadcastChannel('tg-live');
    const roster = new Map();
    const publish = () => {
      const now = Date.now();
      const out = {};
      for (const [k, v] of roster) {
        if (now - v.t > 3500) roster.delete(k);
        else out[k] = { n: v.n, c: v.c };
      }
      this.livePresence(out);
    };
    const beat = () => {
      roster.set(this.me.id, { n: this.me.n, c: this.me.c, t: Date.now() });
      bc.postMessage({ k: 'hello', id: this.me.id, n: this.me.n, c: this.me.c });
      publish();
    };
    bc.onmessage = ({ data: d }) => {
      if (d.k === 'hello') {
        const had = roster.has(d.id);
        roster.set(d.id, { n: d.n, c: d.c, t: Date.now() });
        if (!had) publish();
      } else if (d.k === 'bye') {
        roster.delete(d.id);
        publish();
      } else if (d.k === 'p') {
        this.livePeer(d.payload);
      } else if (d.k === 'r') {
        this.liveRose(d.payload);
      }
    };
    beat();
    this._beat = setInterval(beat, 1000);
    this.net = {
      send: (ev, payload) => bc.postMessage({ k: ev, payload }),
      close: () => {
        bc.postMessage({ k: 'bye', id: this.me.id });
        clearInterval(this._beat);
        bc.close();
      }
    };
  },

  liveClose() {
    if (this.net) {
      this.net.close();
      this.net = null;
    }
    for (const id of [...this.peers.keys()]) this.peerDrop(id);
    this.others = 0;
    this.liveCount(1);
  },

  liveSend(ev, payload) {
    if (this.net && this.others > 0) {
      try { this.net.send(ev, payload); } catch (e) {}
    }
  },

  livePresence(meta) {
    this.roster = meta || {};
    const n = new Set([...Object.keys(this.roster), this.me.id]).size;
    this.others = n - 1;
    for (const id of [...this.peers.keys()]) if (!this.roster[id]) this.peerDrop(id);
    for (const [id, p] of this.peers) {
      const r = this.roster[id];
      if (r && (r.n !== p.n || r.c !== p.c)) this.peerStyle(p, r);
    }
    this.liveCount(n);
  },

  liveCount(n) {
    const el = document.querySelector('[data-tg="count"]');
    if (el) el.textContent = n > 1 ? n + ' gardeners here' : '';
  },

  livePeer(d) {
    if (!d || typeof d.i !== 'string' || d.i === this.me.id) return;
    let p = this.peers.get(d.i);
    if (!p) {
      if (this.peers.size >= 40) return;
      p = this.peerMake(d.i);
    }
    p.t = performance.now();
    p.h = !!d.h;
    if (!d.h && typeof d.x === 'number' && typeof d.y === 'number') {
      p.tx = Math.min(1.02, Math.max(-0.02, d.x));
      p.ty = Math.min(1.02, Math.max(-0.02, d.y));
      if (p.x == null) {
        p.x = p.tx * this.W;
        p.y = p.ty * this.H;
      }
    }
  },

  peerMake(id) {
    const el = document.createElement('div');
    el.className = 'tg-peer';
    el.style.opacity = '0';
    el.innerHTML = '<svg width="18" height="20" viewBox="0 0 18 20"><path d="M1 1L1 16L5.5 12L8.5 19L11.5 17.6L8.6 11H15Z" stroke="#000" stroke-width="1.2" stroke-linejoin="round"/></svg><span></span>';
    const layer = document.querySelector('[data-tg="peers"]');
    if (layer) layer.appendChild(el);
    const p = { id, el, x: null, y: null, tx: 0, ty: 0, t: 0, h: true, op: 0 };
    this.peers.set(id, p);
    this.peerStyle(p, this.roster[id] || {});
    return p;
  },

  peerStyle(p, r) {
    p.n = r.n || 'visitor';
    p.c = /^#[0-9A-Fa-f]{6}$/.test(r.c || '') ? r.c : '#FFFFFF';
    p.el.querySelector('path').setAttribute('fill', p.c);
    const s = p.el.querySelector('span');
    s.textContent = p.n;
    s.style.background = p.c;
  },

  peerDrop(id) {
    const p = this.peers.get(id);
    if (p) {
      p.el.remove();
      this.peers.delete(id);
    }
  },

  // Send only when someone else is here and the pointer moved; interval grows with the room (~40 msgs/s room-wide)
  liveStep(now, dt) {
    const N = this.others + 1;
    const iv = Math.min(10000, Math.max(125, (1000 * N * N) / 40));
    if (this.net && this.others > 0 && this.mx != null && !document.hidden && now - this.lastSend >= iv) {
      const x = Math.round((this.mx / this.W) * 1000) / 1000;
      const y = Math.round((this.my / this.H) * 1000) / 1000;
      if (x !== this.sentX || y !== this.sentY) {
        this.lastSend = now;
        this.sentX = x;
        this.sentY = y;
        this.liveSend('p', { i: this.me.id, x, y });
      }
    }
    if (!this.peers.size) return;
    const tau = Math.min(900, Math.max(70, 0.55 * iv));
    const k = 1 - Math.exp(-dt / tau);
    let shown = 0;
    for (const p of [...this.peers.values()].sort((a, b) => b.t - a.t)) {
      const idle = now - p.t;
      const vis = !p.h && p.x != null && idle < 45000 && shown < 24;
      if (vis) {
        shown++;
        p.x += (p.tx * this.W - p.x) * k;
        p.y += (p.ty * this.H - p.y) * k;
        p.el.style.transform = `translate(${p.x.toFixed(1)}px,${p.y.toFixed(1)}px)`;
      }
      const op = !vis ? 0 : idle < 8000 ? 1 : 0.35;
      if (p.op !== op) {
        p.op = op;
        p.el.style.opacity = String(op);
      }
    }
  },

  // Nearest active pointer: yours, or any visitor's who moved recently (roses and letters lean to it)
  near(x, y) {
    let best = this.mx != null ? [this.mx, this.my] : null;
    let bd = best ? Math.hypot(best[0] - x, best[1] - y) : 1e9;
    if (this.peers && this.peers.size) {
      const now = performance.now();
      for (const p of this.peers.values()) {
        if (p.h || p.x == null || now - p.t > 8000) continue;
        const d = Math.hypot(p.x - x, p.y - y);
        if (d < bd) { bd = d; best = [p.x, p.y]; }
      }
    }
    return best;
  },

  liveRose(g) {
    if (!g || typeof g.x !== 'number' || typeof g.y !== 'number') return;
    const r = this.rng((g.s | 0) || 1);
    this.gifts.push({
      x: Math.min(1, Math.max(0, g.x)),
      y: Math.min(1, Math.max(0, g.y)),
      t0: performance.now(),
      rot: (r() - 0.5) * 0.8,
      e: { ph1: r() * 6.283, ph2: r() * 6.283, turns: 1.4 + r() * 0.5 }
    });
    if (this.gifts.length > 14) this.gifts.shift();
  }
};
