/* Export tools: PNG snapshot, SVG vector paths, MP4/WebM loop, and PNG frames ZIP */
window.TG = window.TG || {};

window.TG.exportMethods = {
  dl(blob, name) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  },

  savePNG() {
    this.paint(performance.now(), false);
    this.cv.current.toBlob(b => b && this.dl(b, 'garden.png'));
  },

  // ---------- SVG: type as vector shapes ----------
  glyphs() {
    const url = window.TG && window.TG.CONFIG && window.TG.CONFIG.GLYPHS_URL;
    if (!url) {
      this._gl = null;
      return Promise.resolve(null);
    }
    if (!this._glp) {
      this._glp = fetch(url)
        .then(r => (r.ok ? r.json() : null))
        .catch(() => null)
        .then(j => (this._gl = j));
    }
    return this._glp;
  },

  // A letter as an outline, placed like canvas fillText with textAlign centre on the alphabetic baseline
  glyphPath(ch, x, y, S) {
    const F = (this._gl && this._gl.faces) || [];
    const f = F.find(o => o.g[ch]);
    const g = f && f.g[ch];
    if (!g) return null;
    const k = S / f.upm;
    const x0 = x - (g[0] * k) / 2;
    const n = v => Math.round(v * 100) / 100;
    let d = '';
    let px = null;
    let sep = '';
    for (const tok of g[1].match(/[MLCQZ]|-?[0-9.]+/g) || []) {
      if (tok >= 'A') {
        d += tok;
        sep = '';
        continue; // command letters sort after digits, '-' and '.'
      }
      const v = +tok;
      if (px === null) { px = v; continue; }
      d += sep + n(x0 + px * k) + ' ' + n(y - v * k);
      sep = ' ';
      px = null;
    }
    return d;
  },

  saveSVG() {
    if (this._gl === undefined) {
      this.glyphs().then(() => this.saveSVG());
      return;
    }
    const seen = {};
    const lid = ch => {
      const b = ch.toLowerCase() !== ch.toUpperCase() ? ch : /[0-9]/.test(ch) ? 'digit-' + ch : 'glyph';
      seen[b] = (seen[b] || 0) + 1;
      return seen[b] > 1 ? b + '-' + seen[b] : b;
    };
    const parts = [];
    const n = v => Math.round(v * 100) / 100;
    const pb = () => ({
      d: '',
      moveTo(x, y) { this.d += `M${n(x)} ${n(y)}`; },
      lineTo(x, y) { this.d += `L${n(x)} ${n(y)}`; },
      quadraticCurveTo(a, b, x, y) { this.d += `Q${n(a)} ${n(b)} ${n(x)} ${n(y)}`; },
      closePath() { this.d += 'Z'; }
    });
    const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
    const B = {
      fill: (p, col) => {
        const b = pb();
        this.path(b, p, true);
        parts.push(`<path d="${b.d}" fill="${col}"/>`);
      },
      stroke: (p, col, w) => {
        const b = pb();
        this.path(b, p, false);
        parts.push(`<path d="${b.d}" fill="none" stroke="${col}" stroke-width="${n(w)}" stroke-linecap="round" stroke-linejoin="round"/>`);
      },
      rect: () => {},
      text: (ch, x, y, S, col) => {
        const d = this.glyphPath(ch, x, y, S);
        if (d) parts.push(`<path id="${lid(ch)}" d="${d}" fill="${col}"/>`);
        else parts.push(`<text x="${n(x)}" y="${n(y)}" text-anchor="middle" font-family="GT Ultra, Playfair Display, serif" font-weight="700" font-size="${n(S)}" fill="${col}">${esc(ch)}</text>`);
      },
      dot: (x, y, r, col, alpha = 1) => {
        const a = alpha < 1 ? ` fill-opacity="${n(alpha)}"` : '';
        parts.push(`<circle cx="${n(x)}" cy="${n(y)}" r="${n(r)}" fill="${col}"${a}/>`);
      }
    };
    const now = performance.now();
    this.render(B, now, this.mainState());
    this.drawEffects(B, this.W, this.H, now, 6000, this.state.seed, this.pal().C, this.state.effects);
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${n(this.W)}" height="${n(this.H)}" viewBox="0 0 ${n(this.W)} ${n(this.H)}"><rect width="100%" height="100%" fill="${this.pal().bg}"/>${parts.join('')}</svg>`;
    this.dl(new Blob([svg], { type: 'image/svg+xml' }), 'garden.svg');
  },

  fname() {
    const sz = this.state.posterSize && this.state.posterSize !== '1:1' ? '-' + this.state.posterSize.replace(':', 'x') : '';
    return 'garden-' + (this.state.text || 'loop').trim().replace(/[^a-z0-9]+/gi, '-').toLowerCase().slice(0, 24) + '-' + this.state.preset + sz;
  },

  async exportVideo() {
    if (!this.vmime || this.state.busy) {
      this.setState({ status: 'Video export isn’t supported in this browser — use PNG frames.' });
      return;
    }
    const P = this.P;
    const c = document.createElement('canvas');
    c.width = P.W || 1080;
    c.height = P.H || 1080;
    const g = c.getContext('2d');
    const stream = c.captureStream(0);
    const track = stream.getVideoTracks()[0];
    const rec = new MediaRecorder(stream, { mimeType: this.vmime, videoBitsPerSecond: 14e6 });
    const chunks = [];
    rec.ondataavailable = e => e.data && e.data.size && chunks.push(e.data);
    const done = new Promise(r => { rec.onstop = r; });
    this.setState({ busy: true, status: 'Recording…' });
    this.posterDraw(g, 0);
    rec.start();
    const N = Math.round(P.T / 1000 * 30);
    const wait = ms => new Promise(r => setTimeout(r, ms));
    const t0 = performance.now();
    for (let i = 0; i < N; i++) {
      this.posterDraw(g, i * 1000 / 30);
      if (track.requestFrame) track.requestFrame();
      if (i % 15 === 0) this.setState({ status: `Recording ${Math.round(i / N * 100)}%` });
      const target = t0 + (i + 1) * 1000 / 30;
      await wait(Math.max(0, target - performance.now()));
    }
    rec.stop();
    await done;
    const ext = this.vmime.includes('mp4') ? 'mp4' : 'webm';
    this.dl(new Blob(chunks, { type: this.vmime.split(';')[0] }), `${this.fname()}.${ext}`);
    this.setState({ busy: false, status: `Saved ${ext.toUpperCase()} · ${N} frames` });
  },

  async exportFrames() {
    if (this.state.busy) return;
    const P = this.P;
    const c = document.createElement('canvas');
    c.width = P.W || 1080;
    c.height = P.H || 1080;
    const g = c.getContext('2d');
    const N = Math.round(P.T / 1000 * 30);
    const files = [];
    this.setState({ busy: true, status: 'Rendering frames…' });
    for (let i = 0; i < N; i++) {
      this.posterDraw(g, i * 1000 / 30);
      const b = await new Promise(r => c.toBlob(r, 'image/png'));
      files.push({
        name: `frame_${String(i + 1).padStart(4, '0')}.png`,
        data: new Uint8Array(await b.arrayBuffer())
      });
      if (i % 10 === 0) this.setState({ status: `Rendering ${Math.round(i / N * 100)}%` });
    }
    this.dl(this.zip(files), `${this.fname()}-frames.zip`);
    this.setState({ busy: false, status: `Saved ${N} PNG frames · 30 fps` });
  },

  zip(files) {
    const crcT = this._crcT || (this._crcT = (() => {
      const t = new Uint32Array(256);
      for (let n = 0; n < 256; n++) {
        let c = n;
        for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1;
        t[n] = c >>> 0;
      }
      return t;
    })());
    const crc = d => {
      let c = 0xFFFFFFFF;
      for (let i = 0; i < d.length; i++) c = crcT[(c ^ d[i]) & 255] ^ (c >>> 8);
      return (c ^ 0xFFFFFFFF) >>> 0;
    };
    const enc = new TextEncoder();
    const parts = [];
    const cen = [];
    let off = 0;
    for (const f of files) {
      const nm = enc.encode(f.name);
      const cr = crc(f.data);
      const sz = f.data.length;
      const h = new DataView(new ArrayBuffer(30));
      h.setUint32(0, 0x04034b50, true);
      h.setUint16(4, 20, true);
      h.setUint16(8, 0, true);
      h.setUint16(12, 33, true);
      h.setUint32(14, cr, true);
      h.setUint32(18, sz, true);
      h.setUint32(22, sz, true);
      h.setUint16(26, nm.length, true);
      parts.push(h.buffer, nm, f.data);
      const c = new DataView(new ArrayBuffer(46));
      c.setUint32(0, 0x02014b50, true);
      c.setUint16(4, 20, true);
      c.setUint16(6, 20, true);
      c.setUint16(14, 33, true);
      c.setUint32(16, cr, true);
      c.setUint32(20, sz, true);
      c.setUint32(24, sz, true);
      c.setUint16(28, nm.length, true);
      c.setUint32(42, off, true);
      cen.push(c.buffer, nm);
      off += 30 + nm.length + sz;
    }
    const cs = cen.reduce((s, b) => s + (b.byteLength || b.length), 0);
    const e = new DataView(new ArrayBuffer(22));
    e.setUint32(0, 0x06054b50, true);
    e.setUint16(8, files.length, true);
    e.setUint16(10, files.length, true);
    e.setUint32(12, cs, true);
    e.setUint32(16, off, true);
    return new Blob([...parts, ...cen, e.buffer], { type: 'application/zip' });
  }
};
