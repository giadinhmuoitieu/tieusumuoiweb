/* Bộ vẽ thủy mặc "Vùng Đất Thánh" cho trình duyệt — dùng chung cho trang chủ và các trang phụ.
   Mọi hình đều vẽ bằng canvas, không dùng ảnh hay emoji. */
(function () {
  'use strict';
  const TAU = Math.PI * 2;
  const INK = '#26313b', RED = '#b5323b', GOLD = '#c8a25a';
  const FONT = {
    script: "'Dancing Script', cursive",
    serif: "'Cormorant Garamond', serif",
    seal: "'LXGW WenKai TC', serif",
    body: "'Be Vietnam Pro', sans-serif",
  };
  const rng = seed => () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);

  if (!CanvasRenderingContext2D.prototype.roundRect) {
    CanvasRenderingContext2D.prototype.roundRect = function (x, y, w, h, r) {
      r = Math.min(typeof r === 'number' ? r : 0, w / 2, h / 2);
      this.moveTo(x + r, y); this.arcTo(x + w, y, x + w, y + h, r); this.arcTo(x + w, y + h, x, y + h, r);
      this.arcTo(x, y + h, x, y, r); this.arcTo(x, y, x + w, y, r); this.closePath();
    };
  }

  // ---------- nền ----------
  function sky(c, W, H) {
    const g = c.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#e9eef0'); g.addColorStop(0.55, '#f3f2ec'); g.addColorStop(1, '#e6eaec');
    c.fillStyle = g; c.fillRect(0, 0, W, H);
  }
  function grain(c, W, H, density, seed) {
    const R = rng(seed || 3);
    for (let i = 0; i < W * H * density; i++) { c.fillStyle = `rgba(80,90,100,${R() * 0.035})`; c.fillRect(R() * W, R() * H, 1.4, 1.4); }
  }
  function moonDisc(c, x, y, r) {
    const m = c.createRadialGradient(x - r * 0.3, y - r * 0.3, r * 0.1, x, y, r);
    m.addColorStop(0, '#fbf5e6'); m.addColorStop(1, '#efe0bd');
    c.beginPath(); c.arc(x, y, r, 0, TAU); c.fillStyle = m; c.fill();
  }
  function moonGlow(c, x, y, r, a) {
    const g = c.createRadialGradient(x, y, r * 0.6, x, y, r * 3);
    g.addColorStop(0, `rgba(240,222,180,${0.55 * a})`); g.addColorStop(1, 'rgba(240,222,180,0)');
    c.fillStyle = g; c.fillRect(x - r * 3, y - r * 3, r * 6, r * 6);
  }
  function ridge(W, base, amp, seed, rough = 0.55) {
    const R = rng(seed), n = 129, pts = new Array(n).fill(0);
    let step = n - 1, a = amp;
    pts[0] = (R() - 0.5) * amp; pts[n - 1] = (R() - 0.5) * amp;
    while (step > 1) {
      for (let i = step / 2; i < n; i += step) pts[i] = (pts[i - step / 2] + pts[i + step / 2]) / 2 + (R() - 0.5) * a;
      step /= 2; a *= rough;
    }
    return pts.map((v, i) => [i / (n - 1) * W, base + v]);
  }
  function mountain(c, W, H, pts, col, alpha, fade, snowLine = 0.55) {
    let top = Infinity; for (const p of pts) top = Math.min(top, p[1]);
    c.beginPath(); c.moveTo(0, H); pts.forEach(([x, y]) => c.lineTo(x, y)); c.lineTo(W, H); c.closePath();
    const g = c.createLinearGradient(0, top, 0, top + fade);
    g.addColorStop(0, `rgba(${col},${alpha})`); g.addColorStop(0.45, `rgba(${col},${alpha * 0.55})`); g.addColorStop(1, `rgba(${col},0)`);
    c.fillStyle = g; c.fill();
    if (snowLine) {
      c.beginPath(); pts.forEach(([x, y], i) => i ? c.lineTo(x, y + 2) : c.moveTo(x, y + 2));
      c.strokeStyle = `rgba(255,255,255,${snowLine})`; c.lineWidth = 2; c.stroke();
    }
  }
  function mist(c, W, y, h, a = 0.75) {
    const g = c.createLinearGradient(0, y - h, 0, y + h);
    g.addColorStop(0, 'rgba(243,242,236,0)'); g.addColorStop(0.5, `rgba(243,242,236,${a})`); g.addColorStop(1, 'rgba(243,242,236,0)');
    c.fillStyle = g; c.fillRect(0, y - h, W, h * 2);
  }
  function fir(c, x, y, h, col) {
    c.fillStyle = col;
    for (let i = 0; i < 4; i++) {
      const ty = y - h + i * h * 0.2, by = ty + h * 0.34, w = h * (0.1 + i * 0.07);
      c.beginPath(); c.moveTo(x, ty); c.quadraticCurveTo(x + w * 0.4, by - h * 0.12, x + w, by); c.quadraticCurveTo(x, by - h * 0.05, x - w, by); c.quadraticCurveTo(x - w * 0.4, by - h * 0.12, x, ty); c.fill();
    }
    c.fillRect(x - h * 0.02, y - h * 0.05, h * 0.04, h * 0.06);
  }
  function firs(c, pts, every, h, col, seed) {
    const R = rng(seed);
    for (let i = 2; i < pts.length - 2; i += every) {
      if (R() < 0.35) continue;
      const [x, y] = pts[i], hh = h * (0.6 + R() * 0.7);
      fir(c, x + (R() - 0.5) * 20, y + hh * 0.15, hh, col);
    }
  }
  function pavilion(c, x, y, s, lamp = 1) {
    c.save(); c.translate(x, y); c.scale(s, s); c.fillStyle = 'rgba(38,49,59,0.78)';
    const roof = (w, yy, h) => { c.beginPath(); c.moveTo(-w, yy); c.quadraticCurveTo(-w * 0.55, yy - h * 0.25, -w * 0.32, yy - h); c.lineTo(w * 0.32, yy - h); c.quadraticCurveTo(w * 0.55, yy - h * 0.25, w, yy); c.quadraticCurveTo(0, yy - h * 0.35, -w, yy); c.fill(); };
    c.fillRect(-34, -40, 68, 40); roof(70, -38, 26);
    c.fillRect(-24, -86, 48, 30); roof(54, -84, 22);
    c.fillRect(-2, -128, 4, 26);
    c.save(); c.shadowColor = '#f2c46a'; c.shadowBlur = 18 * lamp; c.fillStyle = `rgba(244,207,126,${0.7 + 0.3 * lamp})`;
    for (const wx of [-18, 6]) c.fillRect(wx, -30, 12, 16);
    c.fillRect(-6, -78, 12, 14); c.restore();
    c.restore();
  }

  // ---------- cành ----------
  function branchPath(x, y, ang, len, seg, bend, seed) {
    const R = rng(seed), pts = [[x, y]]; let a = ang;
    for (let i = 0; i < seg; i++) { a += (R() - 0.5) * bend; x += Math.cos(a) * len / seg; y += Math.sin(a) * len / seg; pts.push([x, y]); }
    return pts;
  }
  function taper(c, pts, w0, w1, col) {
    c.strokeStyle = col; c.lineCap = 'round'; c.lineJoin = 'round';
    for (let i = 0; i < pts.length - 1; i++) {
      c.lineWidth = w0 + (w1 - w0) * i / (pts.length - 1);
      c.beginPath(); c.moveTo(pts[i][0], pts[i][1]); c.lineTo(pts[i + 1][0], pts[i + 1][1]); c.stroke();
    }
  }
  function blossom(c, x, y, r, rot) {
    for (let k = 0; k < 5; k++) {
      const a = rot + k * TAU / 5;
      const g = c.createRadialGradient(x, y, r * 0.1, x + Math.cos(a) * r * 0.6, y + Math.sin(a) * r * 0.6, r * 0.7);
      g.addColorStop(0, '#8e1e28'); g.addColorStop(1, '#c9434a');
      c.beginPath(); c.arc(x + Math.cos(a) * r * 0.62, y + Math.sin(a) * r * 0.62, r * 0.52, 0, TAU); c.fillStyle = g; c.fill();
    }
    c.fillStyle = '#f2d58a';
    for (let k = 0; k < 7; k++) { const a = k * TAU / 7; c.beginPath(); c.arc(x + Math.cos(a) * r * 0.3, y + Math.sin(a) * r * 0.3, r * 0.08, 0, TAU); c.fill(); }
  }
  function plumBranch(c, x, y, ang, len, s, seed) {
    const R = rng(seed);
    const main = branchPath(x, y, ang, len * s, 9, 0.7, seed);
    taper(c, main, 22 * s, 4 * s, '#2e2622');
    const all = [main];
    for (let i = 2; i < main.length - 1; i += 2) {
      const tw = branchPath(main[i][0], main[i][1], ang + (R() < 0.5 ? -1 : 1) * (0.5 + R() * 0.6), len * s * (0.2 + R() * 0.15), 4, 0.8, seed + i * 5);
      taper(c, tw, 8 * s, 2.5 * s, '#2e2622'); all.push(tw);
    }
    c.strokeStyle = 'rgba(255,255,255,0.92)'; c.lineWidth = 5 * s; c.lineCap = 'round';
    c.beginPath(); main.slice(0, -2).forEach(([px, py], i) => i ? c.lineTo(px, py - 9 * s) : c.moveTo(px, py - 9 * s)); c.stroke();
    const flowers = [];
    for (const br of all) for (let j = 1; j < br.length; j++) {
      if (R() < 0.35) continue;
      const [px, py] = br[j], off = (R() - 0.5) * 18 * s;
      if (R() < 0.7) { blossom(c, px + off, py + off * 0.5, (10 + R() * 6) * s, R() * TAU); flowers.push([px + off, py + off * 0.5]); }
      else { c.fillStyle = RED; c.beginPath(); c.arc(px + off, py, 4.5 * s, 0, TAU); c.fill(); }
    }
    return flowers;
  }
  function petal(c, x, y, r, rot, flip) { // cánh mai rơi
    c.save(); c.translate(x, y); c.rotate(rot); c.scale(1, flip);
    const g = c.createLinearGradient(-r, 0, r, 0); g.addColorStop(0, '#8e1e28'); g.addColorStop(1, '#d1545b');
    c.fillStyle = g; c.beginPath(); c.ellipse(0, 0, r, r * 0.62, 0, 0, TAU); c.fill();
    c.restore();
  }

  // ---------- chó, mèo đại lão ----------
  function cliff(c, x, y, w, h) {
    c.beginPath(); c.moveTo(x - w * 0.6, y + h);
    c.lineTo(x - w * 0.5, y + h * 0.35); c.quadraticCurveTo(x - w * 0.42, y + 4, x - w * 0.2, y + 2);
    c.quadraticCurveTo(x + w * 0.1, y - 6, x + w * 0.35, y + 6); c.quadraticCurveTo(x + w * 0.5, y + h * 0.3, x + w * 0.62, y + h); c.closePath();
    const g = c.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, 'rgba(38,49,59,0.92)'); g.addColorStop(1, 'rgba(38,49,59,0.15)');
    c.fillStyle = g; c.fill();
    c.beginPath(); c.moveTo(x - w * 0.47, y + h * 0.12); c.quadraticCurveTo(x - w * 0.42, y - 2, x - w * 0.2, y - 4); c.quadraticCurveTo(x + w * 0.1, y - 12, x + w * 0.38, y + 6);
    c.quadraticCurveTo(x + w * 0.1, y + 8, x - w * 0.2, y + 10); c.quadraticCurveTo(x - w * 0.4, y + 12, x - w * 0.47, y + h * 0.12); c.fillStyle = 'rgba(255,255,255,0.95)'; c.fill();
  }
  function scarfBack(c, x, y, w, wave = 0) {
    c.fillStyle = RED;
    c.beginPath(); c.ellipse(x, y, w, w * 0.2, 0, 0, TAU); c.fill();
    const tx = x + w * 0.5 + wave * w * 0.45, ty = y + w * 1.2 - Math.abs(wave) * w * 0.2;
    c.beginPath(); c.moveTo(x + w * 0.3, y);
    c.quadraticCurveTo(x + w * 0.6 + wave * w * 0.2, y + w * 0.6, tx, ty); c.lineTo(tx - w * 0.3, ty - w * 0.05);
    c.quadraticCurveTo(x + w * 0.3 + wave * w * 0.15, y + w * 0.6, x + w * 0.05, y + w * 0.1); c.closePath(); c.fill();
  }
  function swordBack(c) {
    c.save(); c.translate(0, -60); c.rotate(0.62);
    const g = c.createLinearGradient(-6, 0, 6, 0); g.addColorStop(0, '#6b5240'); g.addColorStop(1, '#3e2f25');
    c.fillStyle = g; c.beginPath(); c.roundRect(-6, -40, 12, 130, 5); c.fill();
    c.fillStyle = GOLD; for (const yy of [-36, 30, 82]) c.fillRect(-7, yy, 14, 5);
    c.beginPath(); c.moveTo(-17, -46); c.quadraticCurveTo(0, -38, 17, -46); c.lineTo(14, -40); c.quadraticCurveTo(0, -34, -14, -40); c.closePath(); c.fill();
    c.fillStyle = '#2a2420'; c.fillRect(-4, -84, 8, 40);
    c.fillStyle = GOLD; c.beginPath(); c.arc(0, -88, 6, 0, TAU); c.fill();
    c.strokeStyle = RED; c.lineWidth = 2.5; c.lineCap = 'round';
    for (const d of [-4, 0, 4]) { c.beginPath(); c.moveTo(0, -92); c.quadraticCurveTo(-14 + d, -100, -22 + d, -88 + Math.abs(d)); c.stroke(); }
    c.restore();
  }
  function gourdBack(c, swing = 0) {
    c.save(); c.translate(26, -34); c.rotate(-0.25 + swing);
    c.strokeStyle = RED; c.lineWidth = 3; c.beginPath(); c.moveTo(0, -36); c.quadraticCurveTo(-26, -50, -30, -44); c.stroke();
    const g = c.createLinearGradient(-16, 0, 16, 0); g.addColorStop(0, '#e2b56a'); g.addColorStop(1, '#9a6a32');
    c.fillStyle = g;
    c.beginPath(); c.arc(0, 4, 17, 0, TAU); c.fill();
    c.beginPath(); c.arc(0, -22, 11, 0, TAU); c.fill();
    c.fillStyle = RED; c.fillRect(-7, -13, 14, 4);
    c.fillStyle = '#5a3a20'; c.fillRect(-3.5, -38, 7, 7);
    c.fillStyle = 'rgba(255,240,200,0.45)'; c.beginPath(); c.ellipse(-6, 0, 4, 8, 0.2, 0, TAU); c.fill();
    c.restore();
  }
  // t: thời gian (giây) để vẫy đuôi, khăn bay; 0 = đứng yên
  function catBack(c, x, y, s, t = 0) {
    c.save(); c.translate(x, y); c.scale(s, s); c.fillStyle = INK;
    c.beginPath(); c.moveTo(-34, 0); c.bezierCurveTo(-40, -40, -26, -78, 0, -80); c.bezierCurveTo(26, -78, 40, -40, 34, 0); c.closePath(); c.fill();
    const tilt = Math.sin(t * 0.7) * 0.05;
    c.save(); c.translate(0, -80); c.rotate(tilt); c.translate(0, 80);
    c.beginPath(); c.arc(0, -96, 24, 0, TAU); c.fill();
    const twitch = Math.max(0, Math.sin(t * 2.3) - 0.9) * 40; // tai giật nhẹ thỉnh thoảng
    for (const d of [-1, 1]) { c.beginPath(); c.moveTo(d * 8, -114); c.lineTo(d * 22 + (d > 0 ? twitch : 0), -132 + (d > 0 ? twitch * 0.4 : 0)); c.lineTo(d * 23, -104); c.closePath(); c.fill(); }
    c.restore();
    const sw = Math.sin(t * 1.6) * 10;
    c.beginPath(); c.moveTo(28, -4); c.bezierCurveTo(60, 0, 74 + sw * 0.4, -16, 64 + sw, -34 - Math.abs(sw) * 0.3);
    c.lineWidth = 9; c.strokeStyle = INK; c.lineCap = 'round'; c.stroke();
    scarfBack(c, 0, -76, 26, Math.sin(t * 1.9 + 1) * 0.6);
    gourdBack(c, Math.sin(t * 1.1) * 0.06);
    c.restore();
  }
  function dogBack(c, x, y, s, t = 0) {
    c.save(); c.translate(x, y); c.scale(s, s); c.fillStyle = INK;
    c.beginPath(); c.moveTo(-44, 0); c.bezierCurveTo(-50, -50, -34, -94, 0, -96); c.bezierCurveTo(34, -94, 50, -50, 44, 0); c.closePath(); c.fill();
    c.save(); c.translate(0, -96); c.rotate(Math.sin(t * 0.5 + 2) * 0.04); c.translate(0, 96);
    c.beginPath(); c.ellipse(0, -120, 34, 30, 0, 0, TAU); c.fill();
    for (const d of [-1, 1]) { c.beginPath(); c.ellipse(d * 34, -110, 13, 26, d * -0.35 + d * Math.sin(t * 1.3) * 0.05, 0, TAU); c.fill(); }
    c.restore();
    const wag = Math.sin(t * 5) * Math.max(0, Math.sin(t * 0.6)) * 0.35; // thỉnh thoảng vẫy đuôi
    c.save(); c.translate(-36, -30); c.rotate(-wag); c.translate(36, 30);
    c.beginPath(); c.moveTo(-36, -22); c.bezierCurveTo(-74, -22, -80, -62, -60, -76); c.bezierCurveTo(-48, -84, -36, -72, -46, -62); c.bezierCurveTo(-58, -52, -50, -38, -32, -40); c.closePath(); c.fill();
    c.restore();
    swordBack(c);
    scarfBack(c, 0, -94, 34, Math.sin(t * 1.7) * 0.6);
    c.restore();
  }
  function bird(c, x, y, s, flap) {
    c.save(); c.translate(x, y); c.scale(s, s);
    c.strokeStyle = 'rgba(38,49,59,0.7)'; c.lineWidth = 2.2; c.lineCap = 'round';
    const w = 10 * flap;
    c.beginPath(); c.moveTo(-14, -w); c.quadraticCurveTo(-6, -w * 0.2 - 2, 0, 0); c.quadraticCurveTo(6, -w * 0.2 - 2, 14, -w); c.stroke();
    c.restore();
  }

  // ---------- chữ, ấn ----------
  function seal(c, x, y, size, glyph = '仙') {
    c.save(); c.translate(x, y); c.rotate(-0.04);
    c.fillStyle = RED; c.beginPath(); c.roundRect(-size / 2, -size / 2, size, size, size * 0.1); c.fill();
    c.strokeStyle = '#f6efe2'; c.lineWidth = size * 0.04; c.beginPath(); c.roundRect(-size * 0.4, -size * 0.4, size * 0.8, size * 0.8, size * 0.05); c.stroke();
    c.fillStyle = '#f6efe2'; c.font = `${size * 0.64}px ${FONT.seal}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(glyph, 0, size * 0.04);
    c.restore();
  }

  // ---------- biểu tượng từng game ----------
  const EMB = {
    tutien(c, x, y, s) { // kiếm dựng + hồ lô
      c.save(); c.translate(x, y); c.scale(s, s);
      c.save(); c.rotate(-0.35);
      c.fillStyle = '#c9ced3'; c.beginPath(); c.moveTo(-7, -20); c.lineTo(7, -20); c.lineTo(5, 70); c.lineTo(0, 84); c.lineTo(-5, 70); c.closePath(); c.fill();
      c.strokeStyle = 'rgba(38,49,59,0.5)'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(0, -18); c.lineTo(0, 74); c.stroke();
      c.fillStyle = GOLD; c.beginPath(); c.moveTo(-22, -24); c.quadraticCurveTo(0, -16, 22, -24); c.lineTo(18, -16); c.quadraticCurveTo(0, -10, -18, -16); c.closePath(); c.fill();
      c.fillStyle = '#2a2420'; c.fillRect(-5, -66, 10, 44); c.fillStyle = GOLD; c.beginPath(); c.arc(0, -70, 7, 0, TAU); c.fill();
      c.strokeStyle = RED; c.lineWidth = 3; c.beginPath(); c.moveTo(0, -74); c.quadraticCurveTo(-18, -84, -26, -66); c.stroke();
      c.restore();
      c.save(); c.translate(40, 30); c.rotate(0.2);
      const g = c.createLinearGradient(-18, 0, 18, 0); g.addColorStop(0, '#e2b56a'); g.addColorStop(1, '#9a6a32'); c.fillStyle = g;
      c.beginPath(); c.arc(0, 8, 20, 0, TAU); c.fill(); c.beginPath(); c.arc(0, -22, 13, 0, TAU); c.fill();
      c.fillStyle = RED; c.fillRect(-8, -12, 16, 5); c.fillStyle = '#5a3a20'; c.fillRect(-4, -40, 8, 8);
      c.restore(); c.restore();
    },
    masoi(c, x, y, s) { // trăng tròn + sói tru
      c.save(); c.translate(x, y); c.scale(s, s);
      const g = c.createRadialGradient(-10, -10, 4, 0, 0, 62); g.addColorStop(0, '#fbf5e6'); g.addColorStop(1, '#e8d3a2');
      c.fillStyle = g; c.beginPath(); c.arc(0, -6, 60, 0, TAU); c.fill();
      c.fillStyle = INK; c.beginPath();
      c.moveTo(-34, 66); c.bezierCurveTo(-44, 30, -40, 0, -26, -22); c.bezierCurveTo(-20, -34, -18, -44, -16, -52);
      c.lineTo(-20, -74); c.lineTo(-6, -60); c.lineTo(4, -64); c.lineTo(30, -86); c.lineTo(34, -80); c.lineTo(18, -62); c.lineTo(26, -60); c.lineTo(12, -50);
      c.bezierCurveTo(8, -36, 14, -18, 20, 0); c.lineTo(22, 66); c.lineTo(10, 66); c.lineTo(8, 24); c.bezierCurveTo(0, 40, -6, 52, -4, 66); c.closePath(); c.fill();
      c.beginPath(); c.moveTo(-34, 60); c.bezierCurveTo(-56, 64, -70, 54, -72, 40); c.bezierCurveTo(-62, 50, -50, 52, -36, 48); c.closePath(); c.fill();
      c.fillRect(-80, 64, 150, 7);
      c.restore();
    },
    dovui(c, x, y, s) { // cuộn giấy + dấu hỏi
      c.save(); c.translate(x, y); c.scale(s, s);
      c.fillStyle = '#efe4c8'; c.fillRect(-46, -40, 92, 80);
      c.fillStyle = '#8a6a3a'; for (const yy of [-46, 40]) { c.beginPath(); c.roundRect(-54, yy - 4, 108, 14, 7); c.fill(); }
      c.fillStyle = RED; c.font = `700 64px ${FONT.serif}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('?', 0, 2); c.textBaseline = 'alphabetic';
      c.restore();
    },
    noihaylam(c, x, y, s) { // chai nằm + vòng quay
      c.save(); c.translate(x, y); c.scale(s, s);
      c.strokeStyle = 'rgba(181,50,59,0.6)'; c.lineWidth = 3; c.setLineDash([8, 8]); c.beginPath(); c.arc(0, 0, 56, 0, TAU); c.stroke(); c.setLineDash([]);
      c.rotate(-0.5); c.fillStyle = '#3f6f5a';
      c.beginPath(); c.roundRect(-34, -16, 50, 32, 12); c.fill(); c.beginPath(); c.moveTo(14, -9); c.lineTo(36, -6); c.lineTo(36, 6); c.lineTo(14, 9); c.fill();
      c.fillStyle = GOLD; c.fillRect(34, -7, 8, 14);
      c.fillStyle = 'rgba(255,255,255,0.35)'; c.fillRect(-28, -10, 34, 5);
      c.restore();
    },
    cotyphu(c, x, y, s) { // hai xúc xắc
      c.save(); c.translate(x, y); c.scale(s, s);
      const die = (dx, dy, rot, n) => {
        c.save(); c.translate(dx, dy); c.rotate(rot); c.fillStyle = '#fbf8f0'; c.strokeStyle = INK; c.lineWidth = 3;
        c.beginPath(); c.roundRect(-28, -28, 56, 56, 10); c.fill(); c.stroke(); c.fillStyle = n === 1 ? RED : INK;
        const P = { 1: [[0, 0]], 5: [[-14, -14], [14, -14], [0, 0], [-14, 14], [14, 14]] }[n];
        for (const [px, py] of P) { c.beginPath(); c.arc(px, py, n === 1 ? 9 : 5.5, 0, TAU); c.fill(); }
        c.restore();
      };
      die(-24, 6, -0.25, 5); die(30, -10, 0.2, 1);
      c.restore();
    },
    meochan(c, x, y, s) { // đầu mèo sau quạt bài
      c.save(); c.translate(x, y); c.scale(s, s);
      c.fillStyle = INK; c.beginPath(); c.ellipse(0, -46, 34, 28, 0, 0, TAU); c.fill();
      for (const d of [-1, 1]) { c.beginPath(); c.moveTo(d * 12, -68); c.lineTo(d * 30, -92); c.lineTo(d * 34, -54); c.closePath(); c.fill(); }
      c.fillStyle = '#f2d58a'; for (const d of [-1, 1]) { c.beginPath(); c.ellipse(d * 13, -50, 5, 7, 0, 0, TAU); c.fill(); }
      for (let i = -2; i <= 2; i++) {
        c.save(); c.translate(0, 56); c.rotate(i * 0.22); c.fillStyle = '#fbf8f0'; c.strokeStyle = INK; c.lineWidth = 2.5;
        c.beginPath(); c.roundRect(-20, -86, 40, 60, 6); c.fill(); c.stroke();
        c.fillStyle = i % 2 ? RED : INK; c.beginPath(); c.arc(0, -56, 6, 0, TAU); c.fill(); c.restore();
      }
      c.restore();
    },
    daomeo(c, x, y, s) { // đảo nhỏ, cây dừa, bè
      c.save(); c.translate(x, y); c.scale(s, s);
      c.strokeStyle = 'rgba(58,74,88,0.5)'; c.lineWidth = 2.5;
      for (const yy of [44, 56]) { c.beginPath(); for (let xx = -64; xx <= 64; xx += 16) c.quadraticCurveTo(xx + 4, yy - 5, xx + 8, yy); c.stroke(); }
      c.fillStyle = '#d9c39a'; c.beginPath(); c.ellipse(-8, 34, 50, 14, 0, Math.PI, TAU); c.fill();
      c.strokeStyle = '#5a3a20'; c.lineWidth = 6; c.beginPath(); c.moveTo(-12, 30); c.quadraticCurveTo(-18, -10, -4, -40); c.stroke();
      c.fillStyle = '#3f6f5a';
      for (const a of [-2.6, -2.0, -1.2, -0.5, 0.1]) { c.beginPath(); c.ellipse(-4 + Math.cos(a) * 22, -40 + Math.sin(a) * 10, 26, 7, a, 0, TAU); c.fill(); }
      c.fillStyle = '#8a6a3a'; for (let i = 0; i < 4; i++) c.fillRect(30 + i * 9, 30, 7, 20);
      c.restore();
    },
    bangmeo(c, x, y, s) { // đầu mèo đeo khăn đỏ, kính đen
      c.save(); c.translate(x, y); c.scale(s, s); c.fillStyle = INK;
      c.beginPath(); c.ellipse(0, 6, 46, 40, 0, 0, TAU); c.fill();
      for (const d of [-1, 1]) { c.beginPath(); c.moveTo(d * 16, -26); c.lineTo(d * 40, -58); c.lineTo(d * 44, -14); c.closePath(); c.fill(); }
      c.fillStyle = RED; c.beginPath(); c.moveTo(-44, -12); c.quadraticCurveTo(0, -34, 44, -12); c.lineTo(42, -2); c.quadraticCurveTo(0, -22, -42, -2); c.closePath(); c.fill();
      c.beginPath(); c.moveTo(38, -8); c.lineTo(62, -18); c.lineTo(56, 0); c.closePath(); c.fill();
      c.fillStyle = '#11161b'; c.strokeStyle = GOLD; c.lineWidth = 2;
      for (const d of [-1, 1]) { c.beginPath(); c.roundRect(d * 20 - 15, 0, 30, 18, 6); c.fill(); c.stroke(); }
      c.beginPath(); c.moveTo(-5, 6); c.lineTo(5, 6); c.stroke();
      c.restore();
    },
    chocameo(c, x, y, s) { // giỏ tre, hai con cá
      c.save(); c.translate(x, y); c.scale(s, s);
      const fish = (fx, fy, rot, col) => {
        c.save(); c.translate(fx, fy); c.rotate(rot); c.fillStyle = col;
        c.beginPath(); c.ellipse(0, 0, 30, 13, 0, 0, TAU); c.fill();
        c.beginPath(); c.moveTo(24, 0); c.lineTo(46, -14); c.lineTo(42, 0); c.lineTo(46, 14); c.closePath(); c.fill();
        c.fillStyle = '#fbf8f0'; c.beginPath(); c.arc(-18, -3, 3.5, 0, TAU); c.fill();
        c.restore();
      };
      fish(-14, -30, -0.55, INK); fish(16, -24, 0.45 + Math.PI, RED);
      c.fillStyle = '#b08a52'; c.beginPath(); c.moveTo(-56, -8); c.lineTo(56, -8); c.lineTo(44, 50); c.lineTo(-44, 50); c.closePath(); c.fill();
      c.strokeStyle = '#7a5a30'; c.lineWidth = 3;
      for (const yy of [6, 22, 38]) { c.beginPath(); c.moveTo(-52 + (yy + 8) * 0.2, yy); c.lineTo(52 - (yy + 8) * 0.2, yy); c.stroke(); }
      for (let xx = -36; xx <= 36; xx += 18) { c.beginPath(); c.moveTo(xx * 1.1, -8); c.lineTo(xx * 0.9, 50); c.stroke(); }
      c.fillStyle = '#8a6a3a'; c.beginPath(); c.roundRect(-60, -14, 120, 10, 5); c.fill();
      c.restore();
    },
    baigaugau(c, x, y, s) { // đầu chó tai cụp sau quạt bài có dấu chân
      c.save(); c.translate(x, y); c.scale(s, s);
      c.fillStyle = INK; c.beginPath(); c.ellipse(0, -46, 32, 28, 0, 0, TAU); c.fill();
      for (const d of [-1, 1]) { c.beginPath(); c.ellipse(d * 29, -34, 10, 26, d * 0.18, 0, TAU); c.fill(); }
      c.fillStyle = '#f2d58a'; for (const d of [-1, 1]) { c.beginPath(); c.arc(d * 12, -50, 5, 0, TAU); c.fill(); }
      c.fillStyle = '#11161b'; c.beginPath(); c.ellipse(0, -36, 8, 6, 0, 0, TAU); c.fill();
      for (let i = -2; i <= 2; i++) {
        c.save(); c.translate(0, 56); c.rotate(i * 0.22); c.fillStyle = '#fbf8f0'; c.strokeStyle = INK; c.lineWidth = 2.5;
        c.beginPath(); c.roundRect(-20, -86, 40, 60, 6); c.fill(); c.stroke();
        c.fillStyle = i % 2 ? RED : INK;
        c.beginPath(); c.ellipse(0, -52, 6, 5, 0, 0, TAU); c.fill();
        for (const [px, py] of [[-7, -62], [-2.5, -66], [2.5, -66], [7, -62]]) { c.beginPath(); c.arc(px, py, 2.4, 0, TAU); c.fill(); }
        c.restore();
      }
      c.restore();
    },
    dogker(c, x, y, s) { // hai lá bài (A bích, K) + chồng phỉnh
      c.save(); c.translate(x, y); c.scale(s, s);
      const cardAt = (dx, rot, label, col, spade) => {
        c.save(); c.translate(dx, -18); c.rotate(rot); c.fillStyle = '#fbf8f0'; c.strokeStyle = INK; c.lineWidth = 2.5;
        c.beginPath(); c.roundRect(-26, -40, 52, 76, 7); c.fill(); c.stroke();
        c.fillStyle = col; c.font = `700 20px ${typeof FONT !== 'undefined' ? FONT.serif : 'serif'}`; c.textAlign = 'left'; c.fillText(label, -20, -18);
        if (spade) { c.beginPath(); c.moveTo(0, -12); c.bezierCurveTo(16, 2, 16, 14, 4, 14); c.lineTo(8, 24); c.lineTo(-8, 24); c.lineTo(-4, 14); c.bezierCurveTo(-16, 14, -16, 2, 0, -12); c.fill(); }
        else { c.beginPath(); c.moveTo(0, 20); c.bezierCurveTo(-20, 6, -14, -12, 0, -4); c.bezierCurveTo(14, -12, 20, 6, 0, 20); c.fill(); }
        c.restore();
      };
      cardAt(-18, -0.25, 'A', INK, true); cardAt(18, 0.22, 'K', RED, false);
      for (let k = 0; k < 4; k++) {
        const cy = 50 - k * 8;
        c.fillStyle = k % 2 ? RED : INK; c.beginPath(); c.ellipse(-38, cy, 22, 8, 0, 0, TAU); c.fill();
        c.strokeStyle = GOLD; c.lineWidth = 2; c.setLineDash([5, 5]); c.beginPath(); c.ellipse(-38, cy, 16, 5, 0, 0, TAU); c.stroke(); c.setLineDash([]);
      }
      c.fillStyle = GOLD; c.beginPath(); c.ellipse(40, 50, 22, 8, 0, 0, TAU); c.fill();
      c.fillStyle = INK; c.beginPath(); c.ellipse(40, 50, 6, 3.5, 0, 0, TAU); c.fill();
      c.restore();
    },
  };

  window.Tranh = {
    TAU, INK, RED, GOLD, FONT, rng,
    sky, grain, moonDisc, moonGlow, ridge, mountain, mist, fir, firs, pavilion,
    plumBranch, blossom, petal, cliff, catBack, dogBack, bird, seal, EMB,
  };
})();
