/* Cảnh động và tương tác của trang. Cần js/tranh.js nạp trước. */
(function () {
  'use strict';
  const T = window.Tranh;
  const { TAU, INK } = T;
  const VW = 2400, VH = 1200;             // khung vẽ ảo
  const REDUCED = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const PAGE = [244, 242, 236];            // màu giấy của trang (--giay)

  function sprite(size, stops) { // đốm mờ tròn, vẽ một lần rồi dùng lại
    const cv = document.createElement('canvas'); cv.width = cv.height = size;
    const c = cv.getContext('2d'), g = c.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    stops.forEach(([o, col]) => g.addColorStop(o, col));
    c.fillStyle = g; c.fillRect(0, 0, size, size); return cv;
  }
  const MIST_DAY = sprite(256, [[0, 'rgba(246,245,240,0.85)'], [0.6, 'rgba(246,245,240,0.35)'], [1, 'rgba(246,245,240,0)']]);
  const MIST_NIGHT = sprite(256, [[0, 'rgba(60,74,88,0.55)'], [0.6, 'rgba(60,74,88,0.2)'], [1, 'rgba(60,74,88,0)']]);
  const MOTE = sprite(64, [[0, 'rgba(255,240,190,1)'], [0.25, 'rgba(240,200,110,0.75)'], [1, 'rgba(240,200,110,0)']]);

  // ===================== Cảnh thủy mặc =====================
  class Canh {
    constructor(cv, o) {
      this.cv = cv; this.c = cv.getContext('2d');
      this.o = Object.assign({ night: false, animals: true, focusY: 600, fadeBottom: true }, o);
      this.mouse = { x: 0, y: 0 }; this.par = { x: 0, y: 0 };
      this.petals = []; this.motes = []; this.birds = null; this.birdT = 4;
      this.running = false; this.visible = true; this.last = 0; this.t = Math.random() * 100;
      this.build();
      if (REDUCED) { this.frame(0); return; }
      const host = cv.parentElement;
      host.addEventListener('pointermove', e => {
        const r = cv.getBoundingClientRect();
        this.mouse.x = (e.clientX - r.left) / r.width - 0.5; this.mouse.y = (e.clientY - r.top) / r.height - 0.5;
      });
      host.addEventListener('pointerleave', () => { this.mouse.x = 0; this.mouse.y = 0; });
      host.addEventListener('click', e => { // chạm vào cảnh: linh khí tụ lại
        if (e.target.closest('a,button')) return;
        const r = cv.getBoundingClientRect(), p = this.toVirtual(e.clientX - r.left, e.clientY - r.top);
        for (let i = 0; i < 18; i++) this.motes.push(this.newMote(p[0], p[1], true));
      });
      new IntersectionObserver(es => { this.visible = es[0].isIntersecting; this.kick(); }).observe(cv);
      document.addEventListener('visibilitychange', () => this.kick());
      this.kick();
    }
    toVirtual(x, y) { return [(x - this.ox) / this.s, (y - this.oy) / this.s]; }

    // --- dựng các lớp tĩnh (gọi lại khi đổi cỡ) ---
    build() {
      const cw = this.cv.clientWidth, ch = this.cv.clientHeight;
      if (!cw || !ch) return;
      let dpr = Math.min(window.devicePixelRatio || 1, 2);
      if (cw * ch * dpr * dpr > 4.5e6) dpr = Math.sqrt(4.5e6 / (cw * ch));
      this.cw = cw; this.ch = ch; this.dpr = dpr;
      this.cv.width = Math.round(cw * dpr); this.cv.height = Math.round(ch * dpr);
      let s = Math.max(cw / VW, ch / VH), ox, oy;
      if (cw / s < 1300) { s = cw / 1300; oy = ch - VH * s; }   // màn hẹp: giữ chó mèo, dồn cảnh xuống đáy
      else oy = Math.min(0, Math.max(ch - VH * s, ch / 2 - this.o.focusY * s));
      ox = Math.min(0, cw - VW * s);
      Object.assign(this, { s, ox, oy });
      const P = this.P = 60;
      const mk = draw => {
        const l = document.createElement('canvas');
        l.width = Math.round((cw + 2 * P) * dpr); l.height = Math.round((ch + 2 * P) * dpr);
        const c = l.getContext('2d'); c.setTransform(dpr, 0, 0, dpr, P * dpr, P * dpr);
        c.translate(ox, oy); c.scale(s, s); draw(c); return l;
      };
      const N = this.o.night, seed = this.o.seed || 6;
      const top = -oy / s - P / s, left = -ox / s - P / s, right = (cw - ox) / s + P / s, bot = (ch - oy) / s + P / s;
      this.L = {};
      this.L.sky = mk(c => {
        if (N) {
          const g = c.createLinearGradient(0, 0, 0, VH); g.addColorStop(0, '#1b232c'); g.addColorStop(0.7, '#2b3743'); g.addColorStop(1, '#34424f');
          c.fillStyle = g; c.fillRect(left, top, right - left, bot - top);
        } else {
          const g = c.createLinearGradient(0, 0, 0, VH); g.addColorStop(0, '#e9eef0'); g.addColorStop(0.55, '#f3f2ec'); g.addColorStop(1, '#e6eaec');
          c.fillStyle = g; c.fillRect(left, top, right - left, bot - top);
        }
        c.save(); c.setTransform(dpr, 0, 0, dpr, 0, 0); T.grain(c, cw + 2 * P, ch + 2 * P, 1 / 90, 3); c.restore();
      });
      const M = this.o.moon || [1850, 300, 130];
      this.moon = M;
      const layers = N
        ? [{ base: 0.55, amp: 0.26, col: '150,170,188', a: 0.22, fade: 0.32, sd: 4 }, { base: 0.68, amp: 0.2, col: '120,140,158', a: 0.3, fade: 0.28, sd: 9 }, { base: 0.82, amp: 0.14, col: '15,20,26', a: 0.75, fade: 0.25, sd: 17 }]
        : [{ base: 0.50, amp: 0.30, col: '120,140,158', a: 0.30, fade: 0.30, sd: 4 }, { base: 0.62, amp: 0.24, col: '88,108,124', a: 0.45, fade: 0.26, sd: 9 }, { base: 0.74, amp: 0.18, col: '58,74,88', a: 0.62, fade: 0.24, sd: 17 }];
      this.L.m = layers.map((l, i) => mk(c => {
        const EX = 300, WW = VW + 2 * EX; // núi rộng hơn khung để lúc nghiêng không lộ mép
        c.translate(-EX, 0);
        const pts = T.ridge(WW, VH * l.base, VH * l.amp, l.sd + seed);
        T.mountain(c, WW, bot + 10, pts, l.col, l.a, VH * l.fade, N ? 0 : 0.55);
        if (i === 1) { const pv = this.o.pavilion || 0.66, p = pts[Math.round((pv * VW + EX) / WW * 128)]; this.pav = [p[0] - EX, p[1] + 6]; }
        if (i === 2) T.firs(c, pts, 3, VH * 0.06, N ? 'rgba(10,14,18,0.8)' : 'rgba(38,49,59,0.55)', 30 + seed);
        if (!N) T.mist(c, WW, VH * l.base + VH * l.amp * 0.35, VH * 0.08, 0.7);
      }));
      if (!N) {
        let fl = [];
        this.L.plum = mk(c => { fl = T.plumBranch(c, VW + 30, 40, Math.PI - 0.5, 620, 1.1, 12); });
        this.flowers = fl;
      } else this.flowers = [];
      if (N) { // sao
        const R = T.rng(77); this.stars = [];
        for (let i = 0; i < 140; i++) this.stars.push([left + R() * (right - left), R() * VH * 0.55, 0.6 + R() * 1.8, R() * TAU]);
      }
      this.mists = [];
      const R = T.rng(5);
      for (let i = 0; i < 7; i++) this.mists.push({ layer: i % 3, x: R() * VW, y: VH * (0.58 + (i % 3) * 0.1) + R() * 60, w: 700 + R() * 600, h: 110 + R() * 70, v: 6 + R() * 10 });
      if (!this.running) this.frame(0);
    }

    kick() {
      const want = !REDUCED && this.visible && !document.hidden;
      if (want && !this.running) { this.running = true; this.last = performance.now(); requestAnimationFrame(n => this.loop(n)); }
      if (!want) this.running = false;
    }
    loop(now) {
      if (!this.running) return;
      const dt = Math.min(0.05, (now - this.last) / 1000); this.last = now;
      this.frame(dt);
      requestAnimationFrame(n => this.loop(n));
    }

    newMote(x, y, burst) {
      const a = Math.random() * TAU, sp = burst ? 30 + Math.random() * 90 : 0;
      return {
        x: x !== undefined ? x : (-this.ox / this.s) + Math.random() * (this.cw / this.s), y: y !== undefined ? y : VH * (0.55 + Math.random() * 0.4),
        vx: Math.cos(a) * sp + (Math.random() - 0.5) * 10, vy: Math.sin(a) * sp - 12 - Math.random() * 18,
        life: 0, max: burst ? 2 + Math.random() * 1.5 : 6 + Math.random() * 6, r: (burst ? 10 : 8) + Math.random() * 14, ph: Math.random() * TAU,
      };
    }
    newPetal() {
      const f = this.flowers[Math.floor(Math.random() * this.flowers.length)] || [VW - 200, 300];
      return { x: f[0], y: f[1], vx: -40 - Math.random() * 60, vy: 25 + Math.random() * 35, r: 7 + Math.random() * 5, rot: Math.random() * TAU, vr: (Math.random() - 0.5) * 3, ph: Math.random() * TAU };
    }

    frame(dt) {
      const c = this.c, { dpr, P, s, ox, oy, cw, ch } = this; if (!cw) return;
      this.t += dt; const t = this.t, N = this.o.night;
      const sc = Math.min(1, window.scrollY / (ch || 1));
      this.par.x += (this.mouse.x - this.par.x) * Math.min(1, dt * 3);
      this.par.y += (this.mouse.y + sc * 0.6 - this.par.y) * Math.min(1, dt * 3);
      const off = d => [-this.par.x * d, -this.par.y * d * 0.6];
      const blit = (img, d) => { const [dx, dy] = off(d); c.drawImage(img, (-P + dx) * dpr, (-P + dy) * dpr); };
      const virt = d => { const [dx, dy] = off(d); c.setTransform(dpr * s, 0, 0, dpr * s, (ox + dx) * dpr, (oy + dy) * dpr); };
      c.setTransform(1, 0, 0, 1, 0, 0);
      blit(this.L.sky, 0);

      // trăng, sao
      virt(3);
      const [mx, my, mr] = this.moon;
      T.moonGlow(c, mx, my, mr, 0.85 + 0.15 * Math.sin(t * 0.8));
      T.moonDisc(c, mx, my, mr);
      if (N) for (const [sx, sy, sr, sp] of this.stars) {
        c.fillStyle = `rgba(255,248,225,${0.35 + 0.45 * (0.5 + 0.5 * Math.sin(t * 1.4 + sp))})`;
        c.beginPath(); c.arc(sx, sy, sr, 0, TAU); c.fill();
      }
      // chim
      if (!N && dt) {
        this.birdT -= dt;
        if (!this.birds && this.birdT <= 0) {
          const y0 = 180 + Math.random() * 260, x0 = -this.ox / s - 80;
          this.birds = [[0, 0], [-46, -22], [-52, 26]].map(([a, b]) => ({ x: x0 + a, y: y0 + b, ph: Math.random() * TAU }));
        }
        if (this.birds) {
          for (const b of this.birds) { b.x += 70 * dt; b.y += Math.sin(t * 0.7 + b.ph) * 4 * dt; }
          if (this.birds[2].x > VW + 80) { this.birds = null; this.birdT = 18 + Math.random() * 14; }
        }
      }
      if (this.birds) for (const b of this.birds) T.bird(c, b.x, b.y, 1.3, 0.3 + 0.7 * Math.abs(Math.sin(t * 5 + b.ph)));

      // núi + mây trôi giữa các lớp
      const mistImg = N ? MIST_NIGHT : MIST_DAY;
      const drawMists = layer => {
        for (const m of this.mists) if (m.layer === layer) {
          m.x += m.v * dt; if (m.x - m.w > VW) m.x = -m.w - (-ox / s);
          c.globalAlpha = 0.75; c.drawImage(mistImg, m.x - m.w / 2, m.y - m.h / 2, m.w, m.h); c.globalAlpha = 1;
        }
      };
      [5, 11, 18].forEach((d, i) => {
        c.setTransform(1, 0, 0, 1, 0, 0); blit(this.L.m[i], d);
        virt(d);
        if (i === 1) T.pavilion(c, this.pav[0], this.pav[1], N ? 1.0 : 1.1, 0.75 + 0.25 * Math.sin(t * 3.1) * Math.sin(t * 1.7));
        drawMists(i);
      });

      // vách đá, chó mèo
      if (this.o.animals) {
        virt(28);
        T.cliff(c, 1910, 1000, 780, 220);
        T.dogBack(c, 1810, 1006, 1.55, t); T.catBack(c, 2020, 1010, 1.45, t + 3);
      }

      // linh khí
      virt(22);
      if (dt && this.motes.length < (N ? 34 : 22) && Math.random() < dt * 4) this.motes.push(this.newMote());
      c.globalCompositeOperation = N ? 'lighter' : 'source-over';
      this.motes = this.motes.filter(m => {
        m.life += dt; m.x += (m.vx + Math.sin(t + m.ph) * 8) * dt; m.y += m.vy * dt; m.vx *= 1 - dt * 0.8;
        const k = m.life / m.max; if (k >= 1) return false;
        c.globalAlpha = Math.sin(k * Math.PI) * (N ? 0.9 : 0.75);
        c.drawImage(MOTE, m.x - m.r, m.y - m.r, m.r * 2, m.r * 2);
        return true;
      });
      c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';

      // cành mai đung đưa
      const sway = (img, d, ax, ay, amp, sp) => {
        const [dx, dy] = off(d), sx = ox + ax * s + dx, sy = oy + ay * s + dy;
        c.setTransform(dpr, 0, 0, dpr, 0, 0); c.translate(sx, sy); c.rotate(Math.sin(t * sp) * amp); c.translate(-sx, -sy);
        c.drawImage(img, -P + dx, -P + dy, cw + 2 * P, ch + 2 * P);
      };
      if (this.L.plum) sway(this.L.plum, 38, VW + 30, 40, 0.016, 0.75);

      // cánh mai rơi
      if (this.flowers.length) {
        virt(38);
        const left = (-ox - 80) / s;
        if (dt && this.petals.length < 26 && Math.random() < dt * 2.2) this.petals.push(this.newPetal());
        this.petals = this.petals.filter(p => {
          p.x += (p.vx + Math.sin(t * 1.3 + p.ph) * 30) * dt; p.y += p.vy * dt; p.rot += p.vr * dt;
          if (p.y > VH + 40 || p.x < left) return false;
          T.petal(c, p.x, p.y, p.r, p.rot, Math.cos(t * 2 + p.ph));
          return true;
        });
      }

      // hòa vào màu giấy phía dưới
      if (this.o.fadeBottom) {
        c.setTransform(dpr, 0, 0, dpr, 0, 0);
        const h = Math.min(160, ch * 0.18), g = c.createLinearGradient(0, ch - h, 0, ch);
        g.addColorStop(0, `rgba(${PAGE},0)`); g.addColorStop(1, `rgb(${PAGE})`);
        c.fillStyle = g; c.fillRect(0, ch - h, cw, h);
      }
    }
  }

  // ===================== Phần tĩnh =====================
  function drawEmblems() {
    document.querySelectorAll('canvas[data-emb]').forEach(cv => {
      const size = cv.clientWidth; if (!size) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      cv.width = cv.height = Math.round(size * dpr);
      const c = cv.getContext('2d'); c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, size, size);
      T.EMB[cv.dataset.emb](c, size / 2, size / 2 + size * 0.02, size / 240 * 1.15);
    });
  }
  function drawSeals() {
    document.querySelectorAll('canvas[data-seal]').forEach(cv => {
      const size = cv.clientWidth; if (!size) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      cv.width = cv.height = Math.round(size * dpr);
      const c = cv.getContext('2d'); c.setTransform(dpr, 0, 0, dpr, 0, 0);
      T.seal(c, size / 2, size / 2, size * 0.92, cv.dataset.seal);
    });
  }
  function drawRidges() { // dải núi mờ ngăn các phần
    document.querySelectorAll('canvas[data-nui]').forEach(cv => {
      const w = cv.clientWidth, h = cv.clientHeight; if (!w) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
      const c = cv.getContext('2d'); c.setTransform(dpr, 0, 0, dpr, 0, 0);
      const sd = +cv.dataset.nui || 1;
      T.mountain(c, w, h, T.ridge(w, h * 0.45, h * 0.5, sd), '120,140,158', 0.22, h * 0.6, 0);
      T.mountain(c, w, h, T.ridge(w, h * 0.7, h * 0.35, sd + 7), '88,108,124', 0.26, h * 0.4, 0);
    });
  }
  function paperTexture() {
    const cv = document.createElement('canvas'); cv.width = cv.height = 220;
    T.grain(cv.getContext('2d'), 220, 220, 1 / 30, 9);
    document.documentElement.style.setProperty('--van-giay', `url(${cv.toDataURL()})`);
  }

  // ===================== Khởi động =====================
  const scenes = [];
  function init() {
    paperTexture();
    document.querySelectorAll('canvas[data-canh]').forEach(cv => {
      const night = cv.dataset.canh === 'dem';
      scenes.push(new Canh(cv, night
        ? { night: true, animals: false, moon: [700, 330, 110], pavilion: 0.78, seed: 2, fadeBottom: false }
        : cv.dataset.canh === 'nho'
          ? { animals: false, focusY: 640, pavilion: 0.86 }
          : {}));
    });
    const statics = () => { drawEmblems(); drawSeals(); drawRidges(); };
    statics();
    let rt;
    window.addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => { scenes.forEach(s => s.build()); statics(); }, 150); });
    if (document.fonts) document.fonts.ready.then(() => { statics(); scenes.forEach(s => s.build()); });

    // hiện dần khi cuộn
    const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('hien'); io.unobserve(e.target); } }), { threshold: 0.12 });
    document.querySelectorAll('.lo').forEach(el => REDUCED ? el.classList.add('hien') : io.observe(el));

    // thanh điều hướng
    const nav = document.querySelector('.thanh');
    const onScroll = () => nav && nav.classList.toggle('dac', window.scrollY > 40);
    window.addEventListener('scroll', onScroll, { passive: true }); onScroll();
    const btn = document.querySelector('.thanh-mo'), menu = document.querySelector('.thanh-menu');
    if (btn && menu) {
      btn.addEventListener('click', () => { const open = menu.classList.toggle('mo'); btn.setAttribute('aria-expanded', open); });
      menu.querySelectorAll('a').forEach(a => a.addEventListener('click', () => { menu.classList.remove('mo'); btn.setAttribute('aria-expanded', 'false'); }));
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
