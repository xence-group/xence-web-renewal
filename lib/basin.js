// XENCE Research No.02 — "basin" motion graphic (canvas, no dependencies).
// A valley appears as a field of squares (size = elevation). Rain gathers into the river,
// paddies and hamlets settle along the valley floor, then the measured boundary (the divide, W)
// and the lived boundary (L) are drawn and come to overlap: the fūdo-catchment.
// Usage: mountBasin(canvas, { lang: 'ja' | 'en', still: false, t: null })
//   still:true draws one frame (t seconds, default KEY_T) — used for cards, the PDF cover and OGP.

const W = 1600, H = 900, CELL = 20;
const DUR = 16;
export const KEY_T = 13.2;
const ORANGE = [255, 85, 40], WHITE = [255, 255, 255], KHAKI = [105, 102, 96], BLUE = '#6964FF';

const LABEL = {
  ja: { w: '分水界（測る境界 W）', l: '生活圏（生きる境界 L）', river: '川', life: '谷の集落・田・用水', rain: '雨が谷に集まる',
        overlap: '測る境界と生きる境界が重なる＝風土としての流域', legend: 'マスの大きさ＝標高', legend2: '橙＝暮らし' },
  en: { w: 'Divide (measured boundary, W)', l: 'Living area (lived boundary, L)', river: 'River', life: 'Hamlets, paddies, channels', rain: 'Rain gathers in the valley',
        overlap: 'Measured and lived boundaries overlap: the fūdo-catchment', legend: 'Square size = elevation', legend2: 'Orange = livelihood' },
};

const CX = 800, CY = 470, RX = 640, RY = 330;
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const ease = (v) => { v = clamp(v); return v * v * (3 - 2 * v); };
const hash = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
const riverY = (x) => 470 + 70 * Math.sin((x - 160) / 230) + 30 * Math.sin((x - 160) / 97);
const wob = (a, k) => 1 + 0.07 * Math.sin(a * 5 + k) + 0.04 * Math.sin(a * 9 + 2 * k);
const rho = (x, y) => { const a = Math.atan2((y - CY) / RY, (x - CX) / RX); return Math.hypot((x - CX) / RX, (y - CY) / RY) / wob(a, 0.6); };

function cell(x, y, t) {
  const r = rho(x, y), inside = r < 1, n = hash(x, y);
  const dr = Math.abs(y - riverY(x));
  let elev = inside ? clamp(0.04 + 0.96 * (0.35 * Math.pow(r, 3) + 0.65 * Math.pow(clamp(dr / 280), 1.5))) : clamp(0.35 + 0.2 * n + 0.15 * Math.sin(x / 140) * Math.cos(y / 120));
  const appear = ease((t - (inside ? 0.2 : 0.6) - n * 1.2) / 1.6);
  const fade = 1 - ease((t - 14.2) / 1.6);
  const out = { s: Math.max(1.4, (CELL - 3) * (0.12 + 0.88 * elev) * appear * Math.max(fade, 0.25)), col: null };
  out.col = `rgb(${KHAKI.map((v) => Math.round(v + (235 - v) * elev * 0.85)).join(',')})`;
  if (!inside) { out.col = `rgba(105,102,96,${0.35 + 0.2 * elev})`; out.s *= 0.7; return out; }
  // water: from upstream (left) to the outlet (right)
  const front = 160 + (t - 3.2) / 3.6 * 1300;
  if (dr < 26 && x < front) { const k = ease((front - x) / 160) * fade; out.col = `rgba(255,255,255,${0.35 + 0.65 * k})`; out.s = Math.max(out.s, (CELL - 6) * (0.5 + 0.5 * k)); }
  // livelihood on the valley floor
  const lt = 7 + (x - 160) / 1300 * 2.2 + n * 0.6;
  if (dr >= 26 && dr < 110 && r < 0.92 && n > 0.42) {
    const k = ease((t - lt) / 0.9) * fade;
    if (k > 0.02) { out.col = `rgba(${ORANGE.join(',')},${0.4 + 0.6 * k})`; out.s = Math.max(out.s * (1 - k), (CELL - 5) * (0.55 + 0.45 * n) * k); }
  }
  return out;
}

function outline(ctx, k, scale, color, dash, width, phase) {
  if (k <= 0) return;
  ctx.save(); ctx.strokeStyle = color; ctx.lineWidth = width; ctx.setLineDash(dash);
  ctx.beginPath();
  const N = 240, M = Math.max(2, Math.floor(N * k));
  for (let i = 0; i <= M; i++) {
    const a = -Math.PI / 2 + (i / N) * Math.PI * 2, w = wob(a, phase) * scale;
    const x = CX + RX * w * Math.cos(a), y = CY + RY * w * Math.sin(a);
    i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
  }
  ctx.stroke(); ctx.restore();
}

function drawFrame(ctx, t, lang) {
  const L = LABEL[lang] || LABEL.ja;
  ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);
  for (let y = CELL / 2; y < H; y += CELL) for (let x = CELL / 2; x < W; x += CELL) {
    const c = cell(x, y, t); ctx.fillStyle = c.col; ctx.fillRect(x - c.s / 2, y - c.s / 2, c.s, c.s);
  }
  // rain
  const rain = ease((t - 2.6) / 0.6) * (1 - ease((t - 6.8) / 0.8));
  if (rain > 0.01) {
    ctx.fillStyle = `rgba(255,255,255,${0.55 * rain})`;
    for (let i = 0; i < 140; i++) { const hx = hash(i, 7) * W, sp = 260 + 200 * hash(i, 3); const yy = ((t * sp + hash(i, 11) * H) % H); ctx.fillRect(hx, yy, 2, 12); }
  }
  const fade = 1 - ease((t - 14.2) / 1.6);
  outline(ctx, ease((t - 9.4) / 1.8) * fade, 1.0, BLUE, [], 3, 0.6);
  outline(ctx, ease((t - 10.6) / 1.8) * fade, 0.95, '#FF5528', [10, 8], 3, 1.4);
  // labels
  const font = lang === 'en' ? "600 22px Montserrat, sans-serif" : "700 22px 'Zen Kaku Gothic New', sans-serif";
  const sub = lang === 'en' ? "500 17px Montserrat, sans-serif" : "500 17px 'Zen Kaku Gothic New', sans-serif";
  const lab = (x, y, s, c, a, f = font) => { if (a <= 0.01) return; ctx.globalAlpha = a; ctx.font = f; const w = ctx.measureText(s).width; ctx.fillStyle = 'rgba(0,0,0,.78)'; ctx.fillRect(x - 8, y - 26, w + 16, 36); ctx.fillStyle = c; ctx.fillText(s, x, y); ctx.globalAlpha = 1; };
  lab(140, 92, L.rain, '#fff', ease((t - 3) / 0.6) * (1 - ease((t - 7) / 0.6)));
  lab(1450, riverY(1440) - 24, L.river, '#fff', ease((t - 5.6) / 0.8) * fade);
  lab(560, 660, L.life, '#FF5528', ease((t - 8.4) / 0.8) * fade);
  lab(CX - 160, CY - RY - 22, L.w, BLUE, ease((t - 10.4) / 0.8) * fade);
  lab(1180, 828, L.l, '#FF5528', ease((t - 11.6) / 0.8) * fade);
  lab(100, 92, L.overlap, '#fff', ease((t - 12.0) / 0.6) * fade);
  // legend
  ctx.font = sub; ctx.fillStyle = '#A9A69F'; ctx.fillText(L.legend, 100, 862);
  let lx = 100 + ctx.measureText(L.legend).width + 20;
  for (const e of [0.2, 0.5, 0.8, 1]) { const s = (CELL - 3) * (0.12 + 0.88 * e); ctx.fillStyle = 'rgb(160,157,150)'; ctx.fillRect(lx, 856 - s / 2, s, s); lx += 30; }
  ctx.fillStyle = '#FF5528'; ctx.fillRect(lx + 20, 848, 14, 14); ctx.fillStyle = '#A9A69F'; ctx.fillText(L.legend2, lx + 44, 862);
}

export function mountBasin(canvas, opt = {}) {
  const lang = opt.lang || 'ja';
  const ctx = canvas.getContext('2d');
  const fit = () => {
    const r = canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round((r.width || W) * dpr); canvas.height = Math.round((r.width || W) * dpr * H / W);
    ctx.setTransform(canvas.width / W, 0, 0, canvas.height / H, 0, 0);
  };
  fit();
  const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (opt.still || reduce) {
    const draw = () => { fit(); drawFrame(ctx, opt.t == null ? KEY_T : opt.t, lang); };
    (document.fonts ? document.fonts.ready : Promise.resolve()).then(draw);
    window.addEventListener('resize', draw);
    return { stop() {} };
  }
  let raf = 0, t0 = performance.now(), visible = true;
  const loop = (now) => { if (visible) drawFrame(ctx, ((now - t0) / 1000) % DUR, lang); raf = requestAnimationFrame(loop); };
  raf = requestAnimationFrame(loop);
  window.addEventListener('resize', fit);
  if ('IntersectionObserver' in window) new IntersectionObserver((e) => { visible = e[0].isIntersecting; }).observe(canvas);
  return { stop() { cancelAnimationFrame(raf); } };
}
export { drawFrame as drawBasinFrame, W as BASIN_W, H as BASIN_H, DUR as BASIN_DUR };
