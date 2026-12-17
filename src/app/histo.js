// Stained tissue slides (pink and purple, like H&E), drawn on a canvas.
let seed = 1; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const R = (a, b) => a + (b - a) * rnd();
const PINK = (l = 0) => `hsl(${335 + R(-6, 6)}, ${48 + R(-6, 6)}%, ${80 + l + R(-4, 4)}%)`;
const NUC = (a = 0.9) => `hsla(${255 + R(-10, 10)}, ${42 + R(-8, 8)}%, ${30 + R(-6, 8)}%, ${a})`;

function grain(x, w, h, n = 9000, a = 0.06) { for (let i = 0; i < n; i++) { x.fillStyle = `rgba(${rnd() < 0.5 ? '120,40,90' : '255,255,255'},${R(0, a)})`; x.fillRect(R(0, w), R(0, h), R(1, 3), R(1, 3)); } }
function nucleus(x, cx, cy, rx, ry, rot = 0, a = 0.9) { x.fillStyle = NUC(a); x.beginPath(); x.ellipse(cx, cy, rx, ry, rot, 0, 7); x.fill();
  x.fillStyle = 'rgba(40,10,60,0.35)'; for (let i = 0; i < 3; i++) { x.beginPath(); x.arc(cx + R(-rx, rx) * 0.5, cy + R(-ry, ry) * 0.5, Math.max(0.6, rx * 0.25), 0, 7); x.fill(); } }
function rbc(x, cx, cy, r = 4) { x.fillStyle = 'hsl(352,70%,55%)'; x.beginPath(); x.arc(cx, cy, r, 0, 7); x.fill(); x.fillStyle = 'hsla(352,70%,70%,0.8)'; x.beginPath(); x.arc(cx, cy, r * 0.45, 0, 7); x.fill(); }
function blobPath(x, cx, cy, r, k = 0.18, n = 18) { x.beginPath(); for (let i = 0; i <= n; i++) { const a = i / n * Math.PI * 2, rr = r * (1 + R(-k, k)); const px = cx + Math.cos(a) * rr, py = cy + Math.sin(a) * rr; i ? x.lineTo(px, py) : x.moveTo(px, py); } x.closePath(); }

const DRAW = {
  heart(x, w, h) {
    x.fillStyle = 'hsl(340,30%,92%)'; x.fillRect(0, 0, w, h);
    for (let y = -20; y < h + 20; y += R(26, 34)) {
      const th = R(20, 26), wav = R(4, 9), ph = R(0, 6);
      x.fillStyle = `hsl(${342 + R(-5, 5)}, ${58 + R(-6, 6)}%, ${62 + R(-5, 5)}%)`;
      x.beginPath(); for (let px = -10; px <= w + 10; px += 10) x.lineTo(px, y + Math.sin(px / 90 + ph) * wav); for (let px = w + 10; px >= -10; px -= 10) x.lineTo(px, y + th + Math.sin(px / 90 + ph) * wav); x.fill();
      x.strokeStyle = 'rgba(150,40,80,0.14)'; x.lineWidth = 1; for (let px = 0; px < w; px += 3.2) { const yy = y + Math.sin(px / 90 + ph) * wav; x.beginPath(); x.moveTo(px, yy + 2); x.lineTo(px + 0.6, yy + th - 2); x.stroke(); }
      for (let px = R(0, 80); px < w; px += R(120, 200)) { x.strokeStyle = 'rgba(110,20,70,0.45)'; x.lineWidth = 2; const yy = y + Math.sin(px / 90 + ph) * wav; x.beginPath(); x.moveTo(px, yy + 1); x.lineTo(px + 3, yy + th - 1); x.stroke(); }
      for (let px = R(0, 60); px < w; px += R(70, 120)) { const yy = y + th / 2 + Math.sin(px / 90 + ph) * wav; nucleus(x, px, yy, R(9, 13), R(3, 4.2), Math.cos(px / 90 + ph) * wav / 90, 0.85); }
    }
    for (let i = 0; i < 6; i++) { const cx = R(0, w), cy = R(0, h); x.fillStyle = 'hsl(340,35%,93%)'; x.beginPath(); x.ellipse(cx, cy, 14, 9, 0, 0, 7); x.fill(); for (let k = 0; k < 4; k++) rbc(x, cx + R(-7, 7), cy + R(-4, 4), 3.4); }
    grain(x, w, h);
  },
  lung(x, w, h) {
    x.fillStyle = 'hsl(338,45%,70%)'; x.fillRect(0, 0, w, h);
    const sp = 74; for (let gy = -1; gy < h / sp + 1; gy++) for (let gx = -1; gx < w / sp + 1; gx++) {
      const cx = gx * sp + R(-14, 14) + (gy % 2) * sp / 2, cy = gy * sp * 0.9 + R(-14, 14), r = R(30, 40);
      blobPath(x, cx, cy, r, 0.12);
      const filled = rnd() < 0.72;
      x.fillStyle = filled ? `hsla(335, 45%, ${84 + R(-3, 3)}%, 1)` : '#fbf6f8'; x.fill();
      if (filled) { x.fillStyle = 'rgba(255,255,255,0.35)'; for (let k = 0; k < 14; k++) { x.beginPath(); x.arc(cx + R(-r, r) * 0.6, cy + R(-r, r) * 0.6, R(1, 2.5), 0, 7); x.fill(); } if (rnd() < 0.5) for (let k = 0; k < 5; k++) rbc(x, cx + R(-15, 15), cy + R(-15, 15), 3.4); }
    }
    for (let i = 0; i < 260; i++) { const cx = R(0, w), cy = R(0, h); nucleus(x, cx, cy, R(3, 5), R(2.2, 3.4), R(0, 3), 0.8); }
    for (let i = 0; i < 80; i++) rbc(x, R(0, w), R(0, h), 3.3);
    grain(x, w, h);
  },
  liver(x, w, h) {
    x.fillStyle = 'hsl(340,45%,74%)'; x.fillRect(0, 0, w, h);
    const s = 34; for (let gy = 0; gy < h / s + 1; gy++) for (let gx = 0; gx < w / s + 1; gx++) {
      const cx = gx * s + R(-5, 5) + (gy % 2) * s / 2, cy = gy * s + R(-5, 5);
      x.fillStyle = PINK(-8); blobPath(x, cx, cy, s * 0.52, 0.1, 8); x.fill(); x.strokeStyle = 'rgba(150,60,100,0.25)'; x.stroke();
      if (rnd() < 0.55) { const fr = R(10, 17); x.fillStyle = '#fdfafb'; x.beginPath(); x.arc(cx + R(-3, 3), cy + R(-3, 3), fr, 0, 7); x.fill(); x.strokeStyle = 'rgba(170,90,130,0.5)'; x.lineWidth = 1; x.stroke(); nucleus(x, cx + fr * 0.85, cy - 3, 4, 2.6, 1.2); }
      else nucleus(x, cx, cy, R(4.5, 6), R(4.5, 6));
    }
    x.fillStyle = '#fbf6f8'; x.beginPath(); x.arc(w * 0.5, h * 0.5, 34, 0, 7); x.fill(); for (let k = 0; k < 8; k++) rbc(x, w * 0.5 + R(-16, 16), h * 0.5 + R(-16, 16), 3.4);
    grain(x, w, h);
  },
  gut(x, w, h) {
    x.fillStyle = 'hsl(336,40%,86%)'; x.fillRect(0, 0, w, h);
    // healthy finger-shaped lining (villi) on both sides
    const villi = (x0, x1) => { for (let vx = x0; vx < x1; vx += R(42, 54)) { const vh = R(170, 240), vw = R(17, 22);
      x.fillStyle = `hsl(338, 48%, ${70 + R(-4, 4)}%)`; x.beginPath(); x.moveTo(vx - vw, h); x.lineTo(vx - vw, h - vh + vw); x.arc(vx, h - vh + vw, vw, Math.PI, 0); x.lineTo(vx + vw, h); x.fill();
      for (let yy = h - vh + 10; yy < h - 20; yy += 7.5) { nucleus(x, vx - vw + 4, yy, 3.6, 2.2, 1.57, 0.9); nucleus(x, vx + vw - 4, yy, 3.6, 2.2, 1.57, 0.9); }
      for (let k = 0; k < 10; k++) nucleus(x, vx + R(-vw * 0.5, vw * 0.5), h - R(20, vh - 20), 2.6, 2.6, 0, 0.6); } };
    villi(0, w * 0.27); villi(w * 0.73, w);
    // the middle: a pale zone of dead tissue ringed by a dense crowd of white blood cells
    const cx = w / 2, cy = h * 0.55;
    for (let i = 0; i < 2600; i++) { const a = R(0, 7), rr = 150 + Math.abs(R(-1, 1) * R(0, 1)) * 140 * (rnd() < 0.5 ? 1 : 0.6); const px = cx + Math.cos(a) * rr * 1.15, py = cy + Math.sin(a) * rr * 0.9; nucleus(x, px, py, R(2.2, 3.4), R(2.2, 3.2), 0, R(0.65, 0.95)); }
    x.fillStyle = 'hsla(330, 25%, 88%, 0.95)'; blobPath(x, cx, cy, 150, 0.12, 26); x.save(); x.scale(1, 1); x.fill(); x.restore();
    for (let i = 0; i < 160; i++) { x.fillStyle = `hsla(330, 20%, ${70 + R(0, 10)}%, 0.6)`; x.beginPath(); x.arc(cx + R(-130, 130), cy + R(-110, 110), R(2, 6), 0, 7); x.fill(); }
    for (let i = 0; i < 40; i++) rbc(x, cx + R(-120, 120), cy + R(-100, 100), 3.2);
    grain(x, w, h);
  },
  kidney(x, w, h) {
    x.fillStyle = 'hsl(338,48%,72%)'; x.fillRect(0, 0, w, h);
    for (let i = 0; i < 90; i++) { const cx = R(0, w), cy = R(0, h), r = R(22, 30);
      x.fillStyle = PINK(-10); x.beginPath(); x.arc(cx, cy, r, 0, 7); x.fill(); x.fillStyle = '#fbf3f6'; x.beginPath(); x.arc(cx, cy, r * 0.32, 0, 7); x.fill();
      for (let k = 0; k < 9; k++) { const a = k / 9 * 6.28; nucleus(x, cx + Math.cos(a) * r * 0.72, cy + Math.sin(a) * r * 0.72, 3.4, 3.0); } }
    for (const [gx, gy] of [[0.3, 0.35], [0.72, 0.62], [0.45, 0.8]]) { const cx = gx * w, cy = gy * h;
      x.fillStyle = '#fbf6f8'; x.beginPath(); x.arc(cx, cy, 58, 0, 7); x.fill(); x.strokeStyle = 'hsl(338,45%,62%)'; x.lineWidth = 3; x.stroke();
      x.fillStyle = 'hsl(335,45%,72%)'; blobPath(x, cx, cy, 44, 0.12, 16); x.fill();
      for (let k = 0; k < 70; k++) nucleus(x, cx + R(-36, 36), cy + R(-36, 36), 2.8, 2.6); for (let k = 0; k < 12; k++) rbc(x, cx + R(-30, 30), cy + R(-30, 30), 2.8); }
    grain(x, w, h);
  },
};
export function drawSlide(canvas, id) {
  seed = { heart: 11, lung: 23, liver: 37, gut: 41, kidney: 53 }[id] || 7;
  const x = canvas.getContext('2d'); x.save(); DRAW[id](x, canvas.width, canvas.height); x.restore();
}
