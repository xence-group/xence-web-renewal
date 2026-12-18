// XENCE Research No.02 — "federated field" motion graphic (canvas, no dependencies).
// Four firms keep their own records (white squares). Square size = how much
// knowledge each firm can refer to (concept, not data).
// 0–2.6 s   each firm holds its own records; nothing crosses
// 2.6–5.6 s learning results set off but stop at the line where responsibility for
//           referenced information is undefined
// 5.6–6.6 s the line is defined by contract
// 6.6–12 s  only learning results (orange) travel up and back; the records never move,
//           and what each firm can refer to grows
// Usage: mountFedField(canvas, { lang: 'ja' | 'en', still: false, t: null })

const W = 1600, H = 900, CELL = 20;
const DUR = 14;
export const KEY_T = 10.6;
const OR = [255, 85, 40], WH = [255, 255, 255], GR = [105, 102, 96];

const LABEL = {
  ja: { band: '連合学習', bands: 'モデルの更新だけを集める', firms: [['設計事務所', '図面・仕様'], ['ゼネコン', '施工記録'], ['協力会社・メーカー', '納まり・製品'], ['発注者・運営者', '運営・FM']],
        open: '責任の切れ目を契約で定めた', shut: '参照した情報の責任の切れ目が未定義',
        c1: '記録は各社の中にある', c2: '学習結果も、ここで止まる', c3: '学習結果だけが行き来する', c4: '記録の少ない会社の学習結果も、他社にない知識を足す', amt: '各社の記録の量',
        legend: 'マスの大きさ＝その会社が参照できる知識（概念）', rec: '自社の記録（外に出ない）', got: '連合学習で参照できるようになった範囲' },
  en: { band: 'Federated learning', bands: 'Only model updates are pooled', firms: [['Architect', 'Drawings, specs'], ['Contractor', 'Site records'], ['Subcontractors & makers', 'Details, products'], ['Client & operator', 'Operation, FM']],
        open: 'Liability set by contract', shut: 'Liability for shared data undefined',
        c1: 'Records stay inside each firm', c2: 'Learning stops at the line', c3: 'Only learning travels', c4: 'A firm with few records still adds what others lack', amt: 'Records each firm holds',
        legend: 'Square size = knowledge a firm can draw on (concept)', rec: 'Own records (never leave the firm)', got: 'Knowledge now within reach' },
};

const BAND = { x: 100, y: 130, w: 1400, h: 100 };
const LINE_Y = 330;
const FIRMS = [0, 1, 2, 3].map((i) => ({ x: 100 + i * 360, y: 440, w: 320, h: 300 }));
// how many records each firm holds (share of cells) — firms differ in amount, not only in pattern
const DENS = [0.2, 0.5, 0.32, 0.09];
// which firm's learning fills each band cell, and when it arrives (the smallest firm arrives last so its part is seen)
const SHARE = [0.24, 0.34, 0.26, 0.16];
const ARR = [7.0, 7.6, 8.2, 9.2];
const owner = (x, y) => { const h = hash(x - 3.1, y + 9.7); let a = 0; for (let i = 0; i < 4; i++) { a += SHARE[i]; if (h < a) return i; } return 3; };

const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const ease = (v) => { v = clamp(v); return v * v * (3 - 2 * v); };
const inside = (b, x, y) => x >= b.x && x < b.x + b.w && y >= b.y && y < b.y + b.h;
const hash = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
const hash2 = (x, y) => hash(x + 17.3, y - 41.9);
function mix(a, b, k) { return `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * k)).join(',')})`; }

// phases
const opened = (t) => ease((t - 5.6) / 1.0) * (1 - ease((t - 12.4) / 1.4));
const filled = (t) => ease((t - 7.2) / 4.0) * (1 - ease((t - 12.4) / 1.4));

function drawFrame(ctx, t, lang, paper = false) {
  const L = LABEL[lang] || LABEL.ja;
  // paper = white ground for the PDF cover; the web uses the black ground
  const P = paper ? { bg: '#fff', rec: [24, 24, 24], dim: 'rgb(214,212,207)', off: 'rgb(196,194,189)', ink: '#000', sub: '#5f5d58', line: (a) => `rgba(0,0,0,${a})` }
                  : { bg: '#000', rec: null, dim: 'rgb(58,56,52)', off: 'rgb(70,68,64)', ink: '#fff', sub: '#A9A69F', line: (a) => `rgba(255,255,255,${a})` };
  const op = opened(t), fl = filled(t);
  ctx.fillStyle = P.bg; ctx.fillRect(0, 0, W, H);

  for (let y = CELL / 2; y < H; y += CELL) {
    for (let x = CELL / 2; x < W; x += CELL) {
      let s = 1.6, col = P.dim;
      const f = FIRMS.findIndex((b) => inside(b, x, y));
      if (f >= 0) {
        const b = FIRMS[f];
        const rec = hash(x, y) < DENS[f];
        if (rec) { s = (CELL - 3) * (0.3 + 0.7 * hash2(x, y)); col = P.rec ? `rgb(${P.rec})` : mix(GR, WH, 0.92); }
        else {
          // reach grows from the top edge of the firm, where learning arrives
          const d = (y - b.y) / b.h;
          const k = clamp(fl * 1.35 - d * 0.55 - hash2(x, y) * 0.25);
          s = Math.max(1.6, (CELL - 3) * (0.25 + 0.6 * hash2(x, y)) * k);
          col = k > 0.02 ? mix(GR, OR, clamp(k * 1.4)) : P.off;
        }
      } else if (inside(BAND, x, y)) {
        const o = owner(x, y);
        const k = clamp(op * 0.25 + ease((t - ARR[o]) / 0.9) * (1 - ease((t - 12.4) / 1.4)));
        s = Math.max(1.6, (CELL - 3) * (0.25 + 0.75 * hash2(x, y)) * Math.max(0.25, k));
        col = k > 0.05 ? mix(GR, OR, clamp(k * 1.2)) : P.off;
      }
      ctx.fillStyle = col;
      ctx.fillRect(x - s / 2, y - s / 2, s, s);
    }
  }

  // connectors and pulses
  const go = ease((t - 2.6) / 0.6) * (1 - ease((t - 12.6) / 1.2));
  for (const b of FIRMS) {
    const cx = b.x + b.w / 2;
    ctx.lineWidth = 2;
    ctx.strokeStyle = `rgba(255,85,40,${0.15 + 0.6 * go})`;
    ctx.beginPath(); ctx.moveTo(cx - 12, b.y); ctx.lineTo(cx - 12, op > 0.5 ? BAND.y + BAND.h : LINE_Y); ctx.stroke();
    if (op > 0.5) { ctx.beginPath(); ctx.moveTo(cx + 12, BAND.y + BAND.h); ctx.lineTo(cx + 12, b.y); ctx.stroke(); }
    if (go > 0.05) {
      for (let i = 0; i < 3; i++) {
        const u = (t * 0.55 + i / 3 + b.x * 0.0007) % 1;
        if (op < 0.5) {
          // blocked: pulses rise and fade out at the line
          const y = b.y - (b.y - LINE_Y) * u;
          ctx.fillStyle = `rgba(255,85,40,${go * (1 - u * u)})`;
          ctx.fillRect(cx - 16, y - 4, 8, 8);
        } else {
          const yu = b.y - (b.y - BAND.y - BAND.h) * u;
          const yd = BAND.y + BAND.h + (b.y - BAND.y - BAND.h) * u;
          ctx.fillStyle = `rgba(255,85,40,${go})`;
          ctx.fillRect(cx - 16, yu - 4, 8, 8);
          if (t > 7.0) ctx.fillRect(cx + 8, yd - 4, 8, 8);
        }
      }
    }
  }

  // the line of responsibility
  ctx.lineWidth = 2;
  if (op < 0.5) { ctx.setLineDash([6, 8]); ctx.strokeStyle = P.sub; }
  else { ctx.setLineDash([]); ctx.strokeStyle = P.line(.9); }
  ctx.beginPath(); ctx.moveTo(BAND.x, LINE_Y); ctx.lineTo(BAND.x + BAND.w, LINE_Y); ctx.stroke(); ctx.setLineDash([]);

  // outlines
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = P.line(.55);
  for (const b of FIRMS) ctx.strokeRect(b.x, b.y, b.w, b.h);
  ctx.strokeStyle = `rgba(255,85,40,${0.35 + 0.65 * op})`; ctx.strokeRect(BAND.x, BAND.y, BAND.w, BAND.h);

  // labels
  const font = lang === 'en' ? "600 22px Montserrat, sans-serif" : "700 22px 'Zen Kaku Gothic New', sans-serif";
  const sub = lang === 'en' ? "500 17px Montserrat, sans-serif" : "500 17px 'Zen Kaku Gothic New', sans-serif";
  const lab = (x, y, a, b, c = P.ink) => { ctx.fillStyle = c; ctx.font = font; ctx.fillText(a, x, y); if (b) { ctx.fillStyle = P.sub; ctx.font = sub; ctx.fillText(b, x, y + 24); } };
  lab(BAND.x, BAND.y - 44, L.band, L.bands, '#FF5528');
  FIRMS.forEach((b, i) => {
    lab(b.x, b.y + b.h + 36, L.firms[i][0], L.firms[i][1]);
    ctx.fillStyle = P.ink; ctx.fillRect(b.x, b.y + b.h + 74, Math.round(b.w * DENS[i] / 0.5), 6);
  });
  ctx.font = sub;
  ctx.fillStyle = op < 0.5 ? P.sub : P.ink;
  const lt = op < 0.5 ? L.shut : L.open;
  ctx.fillText(lt, FIRMS[2].x + FIRMS[2].w / 2 + 34, LINE_Y - 12);

  // phase captions
  const CX = FIRMS[0].x + FIRMS[0].w / 2 + 34;
  const cA = 1 - ease((t - 2.4) / 0.6), cB = ease((t - 3.2) / 0.6) * (1 - ease((t - 5.6) / 0.5)), cC = ease((t - 7.0) / 0.8) * (1 - ease((t - 9.0) / 0.4)), cD = ease((t - 9.2) / 0.5) * (1 - ease((t - 12.4) / 1));
  ctx.font = font;
  if (cA > 0.01) { ctx.globalAlpha = cA; ctx.fillStyle = P.ink; ctx.fillText(L.c1, CX, LINE_Y + 56); ctx.globalAlpha = 1; }
  if (cB > 0.01) { ctx.globalAlpha = cB; ctx.fillStyle = P.sub; ctx.fillText(L.c2, CX, LINE_Y + 56); ctx.globalAlpha = 1; }
  if (cC > 0.01) { ctx.fillStyle = `rgba(255,85,40,${cC})`; ctx.fillText(L.c3, CX, LINE_Y + 56); }
  if (cD > 0.01) { ctx.fillStyle = `rgba(255,85,40,${cD})`; const w4 = ctx.measureText(L.c4).width; ctx.fillText(L.c4, BAND.x + BAND.w - w4, BAND.y - 44); }

  // legend
  ctx.font = sub; ctx.fillStyle = P.sub;
  ctx.fillText(L.legend, 100, 870);
  let lx = 100 + ctx.measureText(L.legend).width + 32;
  ctx.fillStyle = P.rec ? `rgb(${P.rec})` : mix(GR, WH, 0.92); ctx.fillRect(lx, 856, 14, 14); ctx.fillStyle = P.sub; ctx.fillText(L.rec, lx + 24, 870);
  lx += 24 + ctx.measureText(L.rec).width + 32;
  ctx.fillStyle = '#FF5528'; ctx.fillRect(lx, 856, 14, 14); ctx.fillStyle = P.sub; ctx.fillText(L.got, lx + 24, 870);
  lx += 24 + ctx.measureText(L.got).width + 32;
  ctx.fillStyle = P.ink; ctx.fillRect(lx, 860, 28, 6); ctx.fillStyle = P.sub; ctx.fillText(L.amt, lx + 38, 870);
}

export function mountFedField(canvas, opt = {}) {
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
export { drawFrame as drawFedFrame };
