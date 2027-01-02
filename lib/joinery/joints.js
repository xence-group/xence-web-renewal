// 継手・仕口の形。寸法（mm）を受け取り、部材の立体と「外す順番」を返す。
// X=継手では材の長さ方向、Y=幅、Z=高さ。部材 part(名前, 立体, 外す動き[段ごとのベクトル], 種類)
import { U, D, I, B, PX, PY, PZ, CX, CY, CZ, sweep, under, map, move, rotZ, rotY, upX, face } from './csg.js';

export const DIM = { // 記号: [名前, 最小, 最大, 刻み]
  W: ['材の幅', 60, 240, 5], H: ['材のせい', 60, 360, 5], L: ['継手の長さ', 20, 700, 5], b: ['首の幅', 15, 120, 1], e: ['引っ掛かり', 3, 60, .5],
  s: ['腰掛けの長さ', 10, 120, 1], m: ['目違いの長さ', 5, 90, 1], t: ['目違いの厚さ', 6, 60, 1], g: ['栓の厚さ（材軸方向）', 9, 60, 1], q: ['栓の一辺・径', 9, 45, 1],
  P: ['柱の幅', 90, 300, 5], G: ['受ける材の幅', 90, 300, 5], GH: ['受ける材のせい', 90, 450, 5], ht: ['ほぞの厚さ', 12, 90, 1], hw: ['ほぞの幅・せい', 20, 300, 1],
  hl: ['ほぞの長さ', 15, 400, 1], d: ['大入れの深さ', 3, 60, 1], k: ['楔代', 6, 45, 1], a: ['角度（度）', 5, 60, 1], n: ['数', 2, 12, 1],
  sw: ['竿の幅', 15, 90, 1], sh: ['竿のせい', 30, 300, 1], sl: ['竿・雇い材が入る長さ', 60, 400, 5], ks: ['車知の厚さ', 6, 30, .5], dd: ['欠き・段の深さ', 3, 90, 1], r: ['ねじれの大きさ', 2, 40, 1], bt: ['板の厚さ', 12, 90, 1], bw: ['板の幅', 60, 300, 5],
};
let P0, FX;
const F = (k, lo, hi) => { const v = P0[k], n = Math.max(lo, Math.min(hi, v)); if (Math.abs(n - v) > 1e-6) { const r = Math.round(n * 10) / 10; P0[k] = r; FX.push([k, v, r]); } return P0[k]; };
const part = (n, s, o, k) => ({ n, s, o: o || [], k: k || 'wood' });
const pin = (n, s, o) => part(n, s, o, 'pin');

// ---- 共通の部品 ----
const dov = (x, L, b, e) => { const d = Math.sign(L) * 4; return [[x - d, -b / 2], [x, -b / 2], [x + L, -b / 2 - e], [x + L, b / 2 + e], [x, b / 2], [x - d, b / 2]]; };
const kama = (x, L, b, e) => { const h = x + L / 2, d = Math.sign(L) * 4; return [[x - d, -b / 2], [h, -b / 2], [h, -b / 2 - e], [x + L, -b / 2 - e / 2], [x + L, b / 2 + e / 2], [h, b / 2 + e], [h, b / 2], [x - d, b / 2]]; };
// 直線継ぎ：左の材から feat が出て、右の材がそれを受ける
function splice(p, feat, o, names = ['男木', '女木']) {
  const { W, H } = p, K = Math.max(W, H) * 1.3;
  const R = B(0, K + (p._x || 0), -W / 2, W / 2, 0, H), f = I(feat, B(-9, K + (p._x || 0), -W / 2, W / 2, 0, H));
  return [part(names[0], U(B(-K, 0, -W / 2, W / 2, 0, H), f), o || [[-K, 0, 0]]), part(names[1], D(R, feat))];
}
// 腰掛け付き。上半分のfeatを下の材へ落とす
function seat(p, poly, mech) {
  const { W, H, s } = p, K = Math.max(W, H) * 1.3, h = H / 2, f = PZ(poly, h, H);
  let m = U(D(B(-K, 0, -W / 2, W / 2, 0, H), B(-s, 1, -W, W, -1, h)), f), w = D(U(B(0, K + p.L, -W / 2, W / 2, 0, H), B(-s, 1, -W / 2, W / 2, 0, h)), f);
  if (mech) { m = D(m, B(-s - p.m, -s + 1, -p.t / 2, p.t / 2, -1, h)); w = U(w, B(-s - p.m, -s + 1, -p.t / 2, p.t / 2, 0, h)); }
  return [part('男木（上木）', m, [[0, 0, H * 1.1]]), part('女木（下木）', w)];
}
// 追掛け・金輪の共通形。平面で2つに分け、180度回すと相手になる
function hook({ W, H, L, e, g = 0, m = 0, t = 0 }, z0 = 0, z1 = H) {
  const K = L / 2 + Math.max(W, H) * 1.1, a = L / 2, y = W / 4 - e / 4;
  const p = [[-K, -W / 2], [-a, -W / 2], [-a, e / 2], [g / 2, e / 2], [g / 2, -e / 2], [a, -e / 2], [a, W / 2], [-K, W / 2]];
  let s = PZ(p, 0, H);
  if (m) { s = D(s, B(-a - m, -a + 1, -y - t / 2, -y + t / 2, z0 - (z0 ? 0 : 1), z1 + (z1 < H ? 0 : 1))); s = U(s, B(a - 1, a + m, y - t / 2, y + t / 2, z0, z1)); }
  return s;
}
function okkake(p, pins) {
  F('e', 4, p.W * .4); F('t', 6, Math.min(p.W / 4, p.W / 2 - p.e / 2 - 10)); F('L', p.W, 700);
  let a = hook(p), b = rotZ(hook(p), 180), r = [];
  if (pins) { F('q', 9, Math.min(p.L / 8, p.H / 4)); [[-1, .62], [1, .38]].forEach(([i, z], j) => { const x = i * p.L / 4, c = B(x - p.q / 2, x + p.q / 2, -p.W / 2, p.W / 2, p.H * z - p.q / 2, p.H * z + p.q / 2); a = D(a, c); b = D(b, c); r.push(pin('大栓' + (j + 1), c, [[0, -p.W * 1.4, 0]])); }); }
  return [part('上木', a, r.length ? [0, [0, 0, p.H * 1.15]] : [[0, 0, p.H * 1.15]]), part('下木', b), ...r];
}
function kanawa(p, z0, z1, key = '栓', two) {
  F('e', 6, p.W * .4); F('t', 6, Math.min(p.W / 4, p.W / 2 - p.e / 2 - 10)); F('L', p.W, 700); F('m', 5, p.g); F('g', 9, p.L / 5);
  const { W, H, e, g } = p, a = hook(p, z0 * H, z1 * H), b = rotZ(a, 180), S = [0, 0, H * 1.15];
  const ks = two ? [pin(key + '1', B(-g / 2, g / 2, -e / 2, 0, 0, H), [S]), pin(key + '2', B(-g / 2, g / 2, 0, e / 2, 0, H), [S])] : [pin(key, B(-g / 2, g / 2, -e / 2, e / 2, 0, H), [S])];
  return [part('材A', a, [0, [-g, 0, 0], [0, W * 1.1, 0]]), part('材B', b), ...ks];
}
// 上下2枚1組の楔。x0〜x1の間、高さz0からkの隙間を埋める
function wedges(x0, x1, z0, k, y0, y1, st = 0) {
  const a = k * .3, o = 12, S = (x1 - x0) * 2.2 + 60, mv = v => { const r = Array(st).fill(0); r.push(v); return r; };
  return [pin('楔（左から）', PY([[x0 - o, z0], [x1, z0], [x1, z0 + a], [x0 - o, z0 + k - a]], y0, y1), mv([-S, 0, 0])),
  pin('楔（右から）', PY([[x0, z0 + k], [x0, z0 + k - a + (2 * a - k) * o / (x1 - x0 + o)], [x1, z0 + a], [x1 + o, z0 + a], [x1 + o, z0 + k]], y0, y1), mv([S, 0, 0]))];
}
const wedgeBox = (x0, x1, z0, k, y0, y1) => B(x0 - 1, x1 + 1, y0, y1, z0 - .5, z0 + k);
// 柱が横材の上に立つ形。ほぞは下向き
function onBeam(p, { deep, collar, pinAt, split, blind } = {}) {
  const { P, G, GH } = p; F('ht', 12, Math.min(P, G) - 20); F('hw', 20, P - 10); F('hl', split && !blind ? GH : 15, deep ? GH : GH - 15);
  const { ht, hw, hl } = p, X = Math.max(P * 1.9, 200), zz = GH - hl;
  let post = U(B(-P / 2, P / 2, -P / 2, P / 2, GH, GH + P * 2), B(-hw / 2, hw / 2, -ht / 2, ht / 2, zz, GH + 1)), hole = B(-hw / 2, hw / 2, -ht / 2, ht / 2, zz - (deep && hl >= GH ? 1 : 0), GH + 1), r = [];
  if (collar) { const c = B(-hw / 2, hw / 2, -P / 2 + 10, P / 2 - 10, GH - p.d, GH + 1); F('d', 3, hl / 2); post = U(post, c); hole = U(hole, c); }
  let beam = D(B(-X, X, -G / 2, G / 2, 0, GH), hole), st = 0; const S = hl + P * .5;
  if (pinAt) { F('q', 9, Math.min(hw / 2, hl / 3)); const z = GH - Math.min(hl * .45, GH * .5), c = (p._round ? CY(0, z, p.q / 2, -G / 2, G / 2) : B(-p.q / 2, p.q / 2, -G / 2, G / 2, z - p.q / 2, z + p.q / 2)); post = D(post, c); beam = D(beam, c); r.push(pin('込み栓', c, [[0, -G * 1.4, 0]])); st = 1; }
  if (split) {
    const w = Math.min(8, hw / 9), h = hl * .6;
    [-1, 1].forEach((i, j) => { const x = i * hw / 4, c = PY([[x - w / 2, zz], [x + w / 2, zz], [x + .6, zz + h], [x - .6, zz + h]], -ht / 2, ht / 2); post = D(post, c); r.push(pin('楔' + (j + 1), c, blind ? [[0, 0, S + h], [0, 0, -h * 1.4]] : [[0, 0, -h * 1.4 - 40]])); }); if (!blind) st = 1;
  }
  return [part('柱・束', post, st ? [0, [0, 0, S + (blind ? p.hl * .6 : 0)]] : [[0, 0, S + (blind ? p.hl * .6 : 0)]]), part('横材', beam), ...r];
}
// 柱に横材が差さる形。横材は+X側から。fは柱に入る立体（x<P/2）
function toPost(p, f, { pins = [], through, post, moves, H = p.H } = {}) {
  const { P, W } = p, X = Math.max(W, H) * 1.3, z0 = P * .9, Z = z0 * 2 + H;
  f = move(f, 0, 0, z0);
  let b = U(B(P / 2, P / 2 + X, -W / 2, W / 2, z0, z0 + H), f), c = D(post || B(-P / 2, P / 2, -P / 2, P / 2, 0, Z), f); const r = [];
  for (const [n, s, o] of pins) { const q = move(s, 0, 0, z0); b = D(b, q); c = D(c, q); r.push(pin(n, q, [o])); }
  return [part('横材', b, r.length ? [0, [P * 1.3 + (through || 0), 0, 0]] : [[P * 1.3 + (through || 0), 0, 0]]), part('柱', c), ...r];
}
// 桁（Y方向）に梁（+X側）が上から掛かる形
function toGirder(p, f, H, o) {
  const { G, GH, W } = p, X = G / 2 + Math.max(W, H) * 1.5, Y = Math.max(W, G) * 1.3;
  return [part('梁・掛かる材', U(B(G / 2, X, -W / 2, W / 2, GH - H, GH), f), o || [[0, 0, GH * 1.1]]), part('桁・受ける材', D(B(-G / 2, G / 2, -Y, Y, 0, GH), f))];
}
// 竿と車知
function sao(p, loose) {
  const { W, H } = p; F('sw', 15, W - 30); F('sh', 30, H - 20); F('e', 3, Math.min(p.sw / 3, (W - p.sw) / 2 - 5)); F('sl', p.ks * 6, 400); if (p.s) F('s', 10, 90);
  const { sw, sh, e, sl, ks } = p, K = sl + Math.max(W, H) * .7, z0 = H - sh, z1 = H, S = [0, 0, H * 1.15];
  const bar = B(loose ? -sl : 0, sl, -sw / 2, sw / 2, z0, z1), keys = [];
  const kx = [[sl * .45, 1], [sl * .7, -1]], all = loose ? kx.concat(kx.map(([x, i]) => [-x - ks, -i])) : kx;
  all.forEach(([x, i], j) => { const y = i * sw / 2; keys.push(pin('車知' + (j + 1), B(x, x + ks, y - e, y + e, z0, H), [S])); });
  const ks_ = keys.map(k => k.s);
  const R = D(B(0, K, -W / 2, W / 2, 0, H), bar, ...ks_), l = B(-K, 0, -W / 2, W / 2, 0, H), st = p.s ? [B(-p.s, 1, -W / 2, W / 2, 0, z0)] : [];
  if (!loose) return [part('男木（竿）', U(D(l, ...st.map(() => B(-p.s, 1, -W, W, -1, z0))), D(bar, ...ks_)), [0, [-sl - W, 0, 0]]), part('女木', U(R, ...st)), ...keys];
  return [part('材A', D(l, bar, ...ks_), [0, [-sl - W, 0, 0]]), part('雇い竿', D(bar, ...ks_), [0, 0, [0, 0, H]]), part('材B', R, [0, [sl + W, 0, 0]]), ...keys];
}
function nukiPost(p, cut) { const { P } = p, Z = P * 2 + p.H; return D(B(-P / 2, P / 2, -P / 2, P / 2, 0, Z), ...cut); }
const diag = (pr, W, H, off) => { const r = Math.SQRT1_2, far = W * 2; return sweep(pr.map(([x, q]) => { const k = q + off; return [x, k * r - far * r, H / 2 - k * r - far * r]; }), [0, far * 2 * r, far * 2 * r]); };
function yomo(p, prof) {
  p.H = p.W; F('b', 15, p.W * .3); F('e', 3, (p.W * .7 - p.b) / 2 - 4 > 3 ? Math.min(20, (p.W * .7 - p.b) / 2 - 4) : 3); p._x = p.L;
  const o = p.W / (2 * Math.SQRT2), f = [-o, o].map(k => diag(prof(0, p.L, p.b, p.e), p.W, p.W, k));
  const S = p.W * 1.15, r = splice(p, U(...f.map(x => I(x, B(-9, p.L + 1, -p.W / 2, p.W / 2, 0, p.W)))), [[0, S, S]], ['男木', '女木']);
  return r;
}
const boards = (p, fa, fb, extra = []) => { // 板矧ぎ。幅方向Yに継ぐ
  const { bw, bt } = p, X = 200, a = PX(fa, -X, X), b = PX(fb, -X, X);
  return [part('板A', a, extra.length ? [0, [0, -bw * .7, 0]] : [[0, -bw * .7, 0]]), part('板B', b, extra.length ? [0, [0, bw * .7, 0]] : []), ...extra];
};
const miter = W => [[0, 0], [W, W], [0, W]];
function corner(p, fa, o = [[-p.W * 1.3, 0, 0]]) { // A:-X側から、B:-Y側から。faはAが角の中で占める立体
  const { W, H } = p, K = W * 2.2, c = B(0, W, 0, W, 0, H);
  return [part('材A', U(B(-K, 0, 0, W, 0, H), fa), o), part('材B', D(U(B(0, W, -K, 0, 0, H), c), fa))];
}

// ---- 一覧。[寸法の初期値, 作り方, 注記, 強調する部材] ----
export const J = {
  J012: [{ W: 120, H: 120, L: 30, b: 30, e: 7.5 }, p => { ali(p); return splice(p, PZ(dov(0, p.L, p.b, p.e), -1, p.H + 1), [[0, 0, p.H * 1.15]]); }, 'データシートのbを首の幅と読んだ。'],
  J014: [{ W: 120, H: 120, L: 150, b: 36, e: 10 }, p => { kam(p); return splice(p, PZ(kama(0, p.L, p.b, p.e), -1, p.H + 1), [[0, 0, p.H * 1.15]]); }, '鎌の頭の長さを全長の半分とした。古代・中世・近世の鎌の違いは表していない。'],
  J015: [{ W: 120, H: 120, L: 150, b: 36, e: 9, s: 30 }, p => { kam(p); return seat(p, kama(0, p.L, p.b, p.e)); }, '鎌の頭の長さを全長の半分、腰掛けの高さを材せいの半分とした。'],
  J021: [{ W: 120, H: 180, L: 360, e: 18, m: 15, t: 20, q: 15 }, p => okkake(p, 1), '滑り勾配（上から落とすと引き寄せる傾き）は省いた。'],
  J022: [{ W: 120, H: 180, L: 300, e: 30, m: 15, t: 20, g: 24 }, p => kanawa(p, 0, 1), '目違いは材せいを通した。T形の張り出しと栓の勾配は省いた。'],
  J032: [{ W: 120, H: 180, sl: 210, sw: 36, sh: 100, s: 30, ks: 12, e: 9 }, p => sao(p), '溝が上まで開き、下に腰掛けが付く形。丸清の車知継ぎの図を参考にした。車知の傾きは省いた。'],
  J060: [{ G: 120, GH: 240, W: 105, H: 180, L: 30, b: 40, e: 8, d: 12 }, p => girderAli(p, p.d)],
  J065: [{ G: 120, GH: 150, W: 120, H: 150, dd: 15, s: 24 }, p => { const { G, GH, W, H } = p; F('dd', 3, Math.min(GH, H) / 3); F('s', 10, G / 2 - 15); const { dd, s } = p, X = G / 2 + W * 1.3, Y = G / 2 + W * 1.2, g = G / 2, ed = U(B(-g, -g + s, -W / 2, W / 2, GH - dd, GH + 1), B(g - s, g, -W / 2, W / 2, GH - dd, GH + 1)), low = D(B(-g, g, -Y, Y, 0, GH), ed); return [part('上の材', D(B(-X, X, -W / 2, W / 2, GH - dd, GH - dd + H), B(-g + s, g - s, -W, W, 0, GH)), [[0, 0, H]]), part('下の材', low)]; }],
  J072: [{ P: 120, G: 120, GH: 150, ht: 30, hw: 90, hl: 150, q: 15 }, p => onBeam(p, { deep: 1, pinAt: 1 }), '込み栓は角で表した。公式試験には丸18mmの例もある。'],
  J073: [{ P: 150, W: 120, H: 240, ht: 30, hw: 150, hl: 210, q: 24 }, p => nose(p, .5)],
  J074: [{ P: 120, G: 120, GH: 150, ht: 30, hw: 90, hl: 150 }, p => onBeam(p, { deep: 1, split: 1 }), '楔でほぞ先が開いた分と、穴の広がりは表していない。'],
  J087: [{ P: 120, W: 30, H: 120, k: 15 }, p => { F('W', 15, p.P - 40); const { P, W, H, k } = p, z = P, X = P * 1.8; return [part('貫', B(-X, X, -W / 2, W / 2, z, z + H), [0, [X * 1.5, 0, 0]]), part('柱', nukiPost(p, [B(-P, P, -W / 2, W / 2, z, z + H + k)])), ...wedges(-P / 2, P / 2, z + H, k, -W / 2, W / 2)]; }, '楔は上側だけに入れた。'],
};
const ali = p => { F('b', 15, p.W - 40); F('e', 3, Math.min(p.L * .6, (p.W - p.b) / 2 - 8)); p._x = p.L; };
const kam = p => { F('L', 60, 400); F('b', 15, p.W - 50); F('e', 3, (p.W - p.b) / 2 - 8); p._x = p.L; };
const kone = (p, r = .55) => { F('ht', 12, p.W - 40); F('hw', 20, p.H * r); F('hl', 30, p.P); if (p.q) F('q', 9, Math.min(p.hw / 2, p.hl / 3)); };
function girderAli(p, d) { F('H', 60, p.GH); F('L', 20, p.G - d - 20); ali(p); const { G, GH, W, H, L, b, e } = p, x = G / 2 - d, hd = Math.min(H, H * .7); return toGirder(p, d ? U(B(x, G / 2 + 1, -W / 2, W / 2, GH - H, GH), PZ(dov(x, -L, b, e), GH - hd, GH)) : PZ(dov(x, -L, b, e), GH - hd, GH), H); }
function nose(p, mid) { F('ht', 12, p.W - 40); F('hw', 30, p.H * (mid ? .9 : .55)); F('q', 12, 40); F('hl', p.P + p.q + 24, 400); const { P, W, H, ht, hw, hl, q } = p, z = (H - hw) * mid, x = -P / 2, t = B(P / 2 - hl, P / 2 + 1, -ht / 2, ht / 2, z, z + hw), c = B(x - q, x, -P * .4, P * .4, z + hw / 2 - q / 2, z + hw / 2 + q / 2); return toPost(p, t, { pins: [['鼻栓', c, [0, -P * 1.3, 0]]], through: hl - P }); }
function yatoi(p) { const { P, W, H } = p; F('ht', 12, Math.min(P, W) - 40); F('hw', 30, H - 20); F('q', 9, Math.min(p.hw / 3, p.sl / 3)); const { ht, hw, sl, q } = p, h = P / 2, X = h + sl + H * .7, z = P * .9, z0 = z + (p._top ? H - hw : (H - hw) / 2), bar = B(-h - sl, h + sl, -ht / 2, ht / 2, z0, z0 + hw), k = [1, -1].map(i => CY(i * (h + sl / 2), z0 + hw / 2, q / 2, -W / 2, W / 2)), T = X; return [part('梁（右）', D(B(h, X, -W / 2, W / 2, z, z + H), bar, k[0]), [0, [T, 0, 0]]), part('梁（左）', D(B(-X, -h, -W / 2, W / 2, z, z + H), bar, k[1]), [0, [-T, 0, 0]]), part('雇いほぞ', D(bar, ...k)), part('柱', D(B(-h, h, -h, h, 0, z * 2 + H), bar)), ...k.map((s, i) => pin('込み栓' + (i + 1), s, [[0, -W * 1.5, 0]]))]; }
function frus(a, b, h, x, z) { const q = (w, zz) => [[x - w / 2, -w / 2, zz], [x + w / 2, -w / 2, zz], [x + w / 2, w / 2, zz], [x - w / 2, w / 2, zz]], l = q(a, z), u = q(b, z + h), f = [u, l.slice().reverse()]; for (let i = 0; i < 4; i++) f.push([l[i], l[(i + 1) % 4], u[(i + 1) % 4], u[i]]); return f.map(face); }

export function make(id, over) {
  const j = J[id]; P0 = { ...j[0], ...over }; FX = []; const p = P0, parts = j[1](p).filter(q => q.s.length);
  return { parts, p, fixed: FX, steps: Math.max(1, ...parts.map(q => q.o.length)) };
}
