// XENCE Research No.05 — "work field" motion graphic (canvas, no dependencies).
// Two buildings drawn from the same hours of craft work. Each square is a share of
// those hours; it is laid once a humanoid meets every condition for the task.
// Left: stronger robots lift large parts. Right: today's typical robot lifts small parts.
// The filled area is the model's result, not an illustration:
//   site prepared 7.4% → weight solved 37.7% / 35.9% → judgement solved 52.3% / 55.0%
// Robot area is proportional to payload (30 kg and 15 kg).
// Usage: mountWorkField(canvas, { lang: 'ja' | 'en', still: false, t: null })

const W = 1600, H = 900, C = 20, N = 26, GY = 740;
const DUR = 18;
export const KEY_T = 13.6;
const OR = '#FF5528';
const LABEL = {
  ja: { a: '機体を強くする', b: '建物を変える', st: ['段取り', '重さ', '判断'], lg: '面の大きさ＝人型ロボットに任せられる、技能者の時間', rb: 'ロボットの面積＝持てる重さ（30kg・15kg）' },
  en: { a: 'Stronger robots', b: 'A different building', st: ['Site', 'Weight', 'Judgement'], lg: 'Filled area = share of craft hours a humanoid could take on', rb: 'Robot area = payload (30 kg, 15 kg)' },
};
const A = { x: 260, k: 2, v: [0.074, 0.377, 0.523], px: 13, rx: 66, dir: 1 };
const B = { x: 820, k: 1, v: [0.074, 0.359, 0.550], px: 9.2, rx: 1398, dir: -1 };
const SPAN = [[3.4, 4.8], [5.8, 8.6], [9.8, 12.2]];

// one generic figure, two walking poses (rows of cells)
const TOP = ['....###....', '....###....', '....###....', '.....#.....', '..#######..', '.#########.', '.##.###.##.', '.##.###.##.', '.##.###.###', '..#########', '....###.###', '....###....', '...#####...'];
const LEG = [['...##.##...', '...##.##...', '..##...##..', '..##...##..', '..##...##..', '.##.....##.', '.##.....##.', '.###....###'],
  ['...#####...', '...##.##...', '...##.##...', '...##.##...', '...##.##...', '...##.##...', '...##.##...', '...###.###.']];

const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const ease = (v) => { v = clamp(v); return v * v * (3 - 2 * v); };
const hash = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };

// order in which squares are laid: bottom up, a little uneven like real work
function plan(P) {
  const n = N / P.k, q = [];
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) q.push([r + hash(c + P.x, r) * (1.7 / P.k), c, r]);
  q.sort((a, b) => a[0] - b[0]);
  const T = q.length;
  return q.map(([, c, r], i) => {
    const f = (i + 0.5) / T; let t = 99, lo = 0;
    for (let s = 0; s < 3; s++) { if (f < P.v[s]) { t = SPAN[s][0] + (SPAN[s][1] - SPAN[s][0]) * ((f - lo) / (P.v[s] - lo)); break; } lo = P.v[s]; }
    return { c, r, t };
  });
}
A.q = plan(A); B.q = plan(B);
export const share = (P, t) => { let n = 0; for (const o of P.q) if (o.t < t) n++; return n / P.q.length; };
const at = (P, t) => { let v = 0, lo = 0; for (let s = 0; s < 3; s++) { v = lo + (P.v[s] - lo) * clamp((t - SPAN[s][0]) / (SPAN[s][1] - SPAN[s][0])); if (t < SPAN[s][1]) break; lo = P.v[s]; } return v; };

function robot(ctx, P, t, ink, busy) {
  const step = busy ? Math.floor(t * 3.2 + (P.k === 2 ? 0 : 0.5)) % 2 : 1, rows = TOP.concat(LEG[step]), s = P.px, w = 11 * s;
  const sway = busy ? Math.sin(t * 3.2 * Math.PI) * s * 0.35 : 0, x0 = P.rx + sway, y0 = GY - rows.length * s + (step ? 0 : s * 0.25);
  ctx.fillStyle = ink;
  rows.forEach((row, j) => { for (let i = 0; i < 11; i++) { const c = P.dir > 0 ? row[i] : row[10 - i]; if (c === '#') ctx.fillRect(x0 + i * s + 0.6, y0 + j * s + 0.6, s - 1.2, s - 1.2); } });
  return [P.dir > 0 ? x0 + w - s * 0.5 : x0 + s * 0.5, y0 + 8 * s];
}

export function drawFrame(ctx, t, lang, paper = false) {
  const L = LABEL[lang] || LABEL.ja;
  const K = paper ? { bg: '#fff', ink: '#141413', sub: '#696660', dot: '#D9D6CF', gr: '#B9B5AC', a: '#141413' } : { bg: '#000', ink: '#fff', sub: '#A9A69F', dot: '#3a3834', gr: '#6b6860', a: '#F2F0EC' };
  ctx.fillStyle = K.bg; ctx.fillRect(0, 0, W, H);
  const fade = 1 - ease((t - 16.6) / 1.2), flat = ease((t - 1.9) / 1.3) * fade, wall = ease((t - 2.5) / 1.0) * fade;

  // ground: uneven at first, levelled by site preparation
  ctx.fillStyle = K.gr;
  for (let i = 0; i < W / C; i++) {
    const up = Math.round((hash(i >> 1, 4) * 4.2 + hash(i, 9) * 1.3) * 10) / 10 * (1 - flat);
    for (let j = 0; j < 2 + Math.ceil(up); j++) { const y = GY + C - j * C + (Math.ceil(up) - up) * (j === 1 + Math.ceil(up) ? C : 0); const s = 5 + hash(i, j) * 7; if (j < 2 || up > 0.2) ctx.fillRect(i * C + 10 - s / 2, y + 10 - s / 2, s, s); }
  }
  // dust and rain, shut out once the work is enclosed
  const air = 1 - wall;
  if (air > 0.02) {
    ctx.globalAlpha = air * 0.8; ctx.fillStyle = K.sub;
    for (let i = 0; i < 150; i++) { const sp = 90 + hash(i, 1) * 200, x = (hash(i, 2) * 1700 + t * sp * 0.35) % 1700 - 50, y = (hash(i, 3) * 760 + t * sp) % 760; if (y < GY - 20) ctx.fillRect(x, y, 2.5, 5 + hash(i, 5) * 9); }
    ctx.globalAlpha = 1;
  }
  for (const P of [A, B]) {
    const S = N * C, left = P === A, col = left ? K.a : OR;
    ctx.fillStyle = K.dot;
    for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) ctx.fillRect(P.x + c * C + 9, GY - (r + 1) * C + 9, 2, 2);
    const u = C * P.k;
    for (const o of P.q) {
      if (o.t > t) continue;
      const e = ease((t - o.t) / 0.42), s = (u - (left ? 4 : 3)) * (0.9 + 0.1 * hash(o.c, o.r));
      const x = P.x + o.c * u + u / 2, y = GY - o.r * u - u / 2, drop = (1 - e) * (1 - e) * 150;
      ctx.globalAlpha = Math.min(1, e * 1.6) * fade; ctx.fillStyle = col;
      ctx.fillRect(x - s / 2, y - s / 2 - drop, s, s);
    }
    ctx.globalAlpha = 1;
    // enclosure
    if (wall > 0.01) { ctx.strokeStyle = left ? K.ink : OR; ctx.lineWidth = 2; ctx.setLineDash([(S * 3 + 20) * wall, S * 4]); ctx.beginPath(); ctx.moveTo(P.x - 5, GY); ctx.lineTo(P.x - 5, GY - S - 5); ctx.lineTo(P.x + S + 5, GY - S - 5); ctx.lineTo(P.x + S + 5, GY); ctx.stroke(); ctx.setLineDash([]); }
    // robot and the part it lifts
    const busy = SPAN.some(([a, b]) => t > a - 0.5 && t < b);
    const ry = -(1 - flat) * C * 1.6; ctx.save(); ctx.translate(0, ry);
    const [hx, hy] = robot(ctx, P, t, col, busy || t < 1.9); ctx.restore();
    if (busy) {
      const per = left ? 1.1 : 0.62, f = (t / per) % 1, top = GY - at(P, t) * S - 30, tx = P.x + (0.25 + 0.5 * hash(Math.floor(t / per), P.x)) * S, s = u - 3;
      const x = hx + (tx - hx) * ease(f), y = hy + ry + (top - hy) * ease(f) - Math.sin(f * Math.PI) * 90;
      ctx.globalAlpha = f > 0.9 ? (1 - f) * 10 : 1; ctx.fillStyle = col; ctx.fillRect(x - s / 2, y - s / 2, s, s); ctx.globalAlpha = 1;
    }
    // result
    const num = Math.round(at(P, t) * 100 * (fade > 0.5 ? 1 : 0));
    ctx.fillStyle = left ? K.ink : OR; ctx.font = "800 84px Montserrat, sans-serif"; ctx.textAlign = 'left'; ctx.fillText(String(num), P.x - 8, 168);
    const nw = ctx.measureText(String(num)).width; ctx.font = "700 34px Montserrat, sans-serif"; ctx.fillText('%', P.x + nw, 168);
    ctx.font = lang === 'en' ? "700 26px Montserrat, sans-serif" : "700 27px 'Zen Kaku Gothic New','IPAPGothic',sans-serif"; ctx.textAlign = 'right'; ctx.fillText(left ? L.a : L.b, P.x + S, 168); ctx.textAlign = 'left';
  }
  // stage
  const sf = lang === 'en' ? "600 20px Montserrat, sans-serif" : "700 21px 'Zen Kaku Gothic New','IPAPGothic',sans-serif";
  ctx.font = sf; let x = 260;
  L.st.forEach((s, i) => { const on = clamp((t - SPAN[i][0] + 0.9) / 0.4) * fade, pr = clamp((t - SPAN[i][0]) / (SPAN[i][1] - SPAN[i][0])) * fade; ctx.fillStyle = on > 0.5 ? K.ink : K.sub; ctx.globalAlpha = 0.45 + 0.55 * on; ctx.fillText(s, x, 822); ctx.globalAlpha = 1; ctx.fillStyle = K.dot; ctx.fillRect(x, 834, 160, 3); ctx.fillStyle = OR; ctx.fillRect(x, 834, 160 * pr, 3); x += 180; });
  ctx.font = lang === 'en' ? "500 16px Montserrat, sans-serif" : "500 16px 'Zen Kaku Gothic New','IPAPGothic',sans-serif"; ctx.fillStyle = K.sub; ctx.fillText(L.lg, 820, 818); ctx.fillText(L.rb, 820, 842);
}

export function mountWorkField(canvas, opt = {}) {
  const lang = opt.lang || 'ja', ctx = canvas.getContext('2d');
  const fit = () => { const r = canvas.getBoundingClientRect(), d = Math.min(window.devicePixelRatio || 1, 2); canvas.width = Math.round((r.width || W) * d); canvas.height = Math.round((r.width || W) * d * H / W); ctx.setTransform(canvas.width / W, 0, 0, canvas.height / H, 0, 0); };
  fit();
  const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (opt.still || reduce) { const draw = () => { fit(); drawFrame(ctx, opt.t == null ? KEY_T : opt.t, lang, opt.paper); }; (document.fonts ? document.fonts.ready : Promise.resolve()).then(draw); window.addEventListener('resize', draw); return { stop() {} }; }
  let raf = 0, visible = true; const t0 = performance.now();
  const loop = (now) => { if (visible) drawFrame(ctx, (Math.max(0, now - t0) / 1000) % DUR, lang); raf = requestAnimationFrame(loop); };
  raf = requestAnimationFrame(loop); window.addEventListener('resize', fit);
  if ('IntersectionObserver' in window) new IntersectionObserver((e) => { visible = e[0].isIntersecting; }).observe(canvas);
  return { stop() { cancelAnimationFrame(raf); } };
}
