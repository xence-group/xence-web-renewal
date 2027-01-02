// 立体の足し算・引き算（BSP方式）。単位はmm。立体は「凸多角形の面のリスト」で表す。
const EPS = 1e-4;
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const lerp = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

export function face(v) {
  // Newell法で法線を求める。面積がほとんどない面は捨てる
  let n = [0, 0, 0];
  for (let i = 0; i < v.length; i++) {
    const a = v[i], b = v[(i + 1) % v.length];
    n[0] += (a[1] - b[1]) * (a[2] + b[2]);
    n[1] += (a[2] - b[2]) * (a[0] + b[0]);
    n[2] += (a[0] - b[0]) * (a[1] + b[1]);
  }
  const l = Math.hypot(...n);
  if (l < 1e-6) return null;
  n = n.map(c => c / l);
  return { v, n, w: dot(n, v[0]) };
}
const flip = p => ({ v: p.v.slice().reverse(), n: p.n.map(c => -c), w: -p.w });

function split(pl, p, cf, cb, f, b) {
  let type = 0; const ts = [];
  for (const q of p.v) {
    const t = dot(pl.n, q) - pl.w, k = t < -EPS ? 2 : t > EPS ? 1 : 0;
    type |= k; ts.push(k);
  }
  if (type === 0) (dot(pl.n, p.n) > 0 ? cf : cb).push(p);
  else if (type === 1) f.push(p);
  else if (type === 2) b.push(p);
  else {
    const fv = [], bv = [];
    for (let i = 0; i < p.v.length; i++) {
      const j = (i + 1) % p.v.length, ti = ts[i], tj = ts[j], vi = p.v[i], vj = p.v[j];
      if (ti !== 2) fv.push(vi);
      if (ti !== 1) bv.push(vi);
      if ((ti | tj) === 3) {
        const m = lerp(vi, vj, (pl.w - dot(pl.n, vi)) / dot(pl.n, sub(vj, vi)));
        fv.push(m); bv.push(m);
      }
    }
    if (fv.length >= 3) f.push({ v: fv, n: p.n, w: p.w });
    if (bv.length >= 3) b.push({ v: bv, n: p.n, w: p.w });
  }
}
class Node {
  constructor(ps) { this.ps = []; if (ps && ps.length) this.build(ps); }
  build(ps) {
    let stack = [[this, ps]];
    while (stack.length) {
      const [nd, q] = stack.pop();
      if (!nd.pl) nd.pl = { n: q[0].n, w: q[0].w };
      const f = [], b = [];
      for (const p of q) split(nd.pl, p, nd.ps, nd.ps, f, b);
      if (f.length) { nd.f = nd.f || new Node(); stack.push([nd.f, f]); }
      if (b.length) { nd.b = nd.b || new Node(); stack.push([nd.b, b]); }
    }
  }
  invert() {
    this.ps = this.ps.map(flip);
    if (this.pl) this.pl = { n: this.pl.n.map(c => -c), w: -this.pl.w };
    if (this.f) this.f.invert();
    if (this.b) this.b.invert();
    const t = this.f; this.f = this.b; this.b = t;
  }
  clip(ps) {
    if (!this.pl) return ps.slice();
    let f = [], b = [];
    for (const p of ps) split(this.pl, p, f, b, f, b);
    if (this.f) f = this.f.clip(f);
    b = this.b ? this.b.clip(b) : [];
    return f.concat(b);
  }
  clipTo(o) { this.ps = o.clip(this.ps); if (this.f) this.f.clipTo(o); if (this.b) this.b.clipTo(o); }
  all() { let r = this.ps.slice(); if (this.f) r = r.concat(this.f.all()); if (this.b) r = r.concat(this.b.all()); return r; }
}
const bbox = s => {
  const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
  for (const p of s) for (const q of p.v) for (let i = 0; i < 3; i++) { lo[i] = Math.min(lo[i], q[i]); hi[i] = Math.max(hi[i], q[i]); }
  return [lo, hi];
};
export { bbox };
const apart = (a, b) => { const [l, h] = bbox(a), [m, k] = bbox(b); return [0, 1, 2].some(i => h[i] < m[i] - EPS || k[i] < l[i] - EPS); };

function union2(a, b) {
  if (!a.length) return b; if (!b.length) return a;
  if (apart(a, b)) return a.concat(b);
  const x = new Node(a), y = new Node(b);
  x.clipTo(y); y.clipTo(x); y.invert(); y.clipTo(x); y.invert(); x.build2(y.all());
  return x.all();
}
Node.prototype.build2 = function (ps) { if (ps.length) this.build(ps); };
function diff2(a, b) {
  if (!a.length || !b.length || apart(a, b)) return a;
  const x = new Node(a), y = new Node(b);
  x.invert(); x.clipTo(y); y.clipTo(x); y.invert(); y.clipTo(x); y.invert(); x.build2(y.all()); x.invert();
  return x.all();
}
function inter2(a, b) {
  if (!a.length || !b.length || apart(a, b)) return [];
  const x = new Node(a), y = new Node(b);
  x.invert(); y.clipTo(x); y.invert(); x.clipTo(y); y.clipTo(x); x.build2(y.all()); x.invert();
  return x.all();
}
export const U = (...s) => s.flat(0).reduce((a, b) => union2(a, b), []);   // 足す
export const D = (a, ...s) => s.reduce((x, y) => diff2(x, y), a);           // 引く
export const I = (a, ...s) => s.reduce((x, y) => inter2(x, y), a);          // 重なりだけ残す

// ---- 基本の形 ----
const area2 = p => p.reduce((s, a, i) => { const b = p[(i + 1) % p.length]; return s + a[0] * b[1] - b[0] * a[1]; }, 0);
function ears(poly) {
  // 耳切り法。多角形を三角形に分ける
  const idx = poly.map((_, i) => i), out = []; let guard = 0;
  const cr = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
  while (idx.length > 3 && guard++ < 5000) {
    let ok = false;
    for (let i = 0; i < idx.length; i++) {
      const a = poly[idx[(i + idx.length - 1) % idx.length]], b = poly[idx[i]], c = poly[idx[(i + 1) % idx.length]];
      const k = cr(a, b, c);
      if (Math.abs(k) < 1e-9) { idx.splice(i, 1); ok = true; break; }
      if (k < 0) continue;
      if (idx.some(j => { const q = poly[j]; return q !== a && q !== b && q !== c && cr(a, b, q) > -1e-9 && cr(b, c, q) > -1e-9 && cr(c, a, q) > -1e-9; })) continue;
      out.push([a, b, c]); idx.splice(i, 1); ok = true; break;
    }
    if (!ok) break;
  }
  if (idx.length === 3) out.push(idx.map(i => poly[i]));
  return out;
}
function prism(poly, a, b, map) {
  if (area2(poly) < 0) poly = poly.slice().reverse();
  if (b < a) [a, b] = [b, a];
  const fs = [], conv = poly.every((p, i) => {
    const q = poly[(i + 1) % poly.length], r = poly[(i + 2) % poly.length];
    return (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]) > -1e-9;
  });
  for (const t of conv ? [poly] : ears(poly)) {
    fs.push(t.map(p => map(p[0], p[1], b)));
    fs.push(t.slice().reverse().map(p => map(p[0], p[1], a)));
  }
  poly.forEach((p, i) => { const q = poly[(i + 1) % poly.length]; fs.push([map(p[0], p[1], a), map(q[0], q[1], a), map(q[0], q[1], b), map(p[0], p[1], b)]); });
  return fs.map(face).filter(Boolean);
}
export const PZ = (xy, a, b) => prism(xy, a, b, (u, v, w) => [u, v, w]);       // 平面形を高さ方向に押し出す
export const PX = (yz, a, b) => prism(yz, a, b, (u, v, w) => [w, u, v]);       // YZ断面をX方向に
export const PY = (xz, a, b) => prism(xz, a, b, (u, v, w) => [u, w, v]).map(flip); // XZ立面をY方向に
export const B = (x0, x1, y0, y1, z0, z1) => PZ([[x0, y0], [x1, y0], [x1, y1], [x0, y1]], z0, z1);
const ring = (r, n) => Array.from({ length: n }, (_, i) => { const t = (i + .5) / n * 2 * Math.PI; return [r * Math.cos(t), r * Math.sin(t)]; });
export const CX = (y, z, r, a, b, n = 20) => PX(ring(r, n).map(p => [p[0] + y, p[1] + z]), a, b);
export const CY = (x, z, r, a, b, n = 20) => PY(ring(r, n).map(p => [p[0] + x, p[1] + z]), a, b);
export const CZ = (x, y, r, a, b, n = 20) => PZ(ring(r, n).map(p => [p[0] + x, p[1] + y]), a, b);
// 平面形を、傾いた方向dに押し出す（四方蟻などに使う）。pts:3次元の点の列
export function sweep(pts, d) {
  const q = pts.map(p => [p[0] + d[0], p[1] + d[1], p[2] + d[2]]);
  let n = face(pts).n; if (dot(n, d) < 0) { pts = pts.slice().reverse(); q.reverse(); }
  // ふたは三角形に分けて凸にする
  const nn = face(pts).n, ax = Math.abs(nn[2]) > .5 ? [0, 1] : Math.abs(nn[1]) > .5 ? [2, 0] : [1, 2];
  const pl = pts.map((p, i) => Object.assign([p[ax[0]], p[ax[1]]], { i })), sgn = area2(pl) > 0;
  const tr = ears(sgn ? pl : pl.slice().reverse()).map(t => (sgn ? t : t.slice().reverse()).map(a => a.i));
  const fs = [];
  for (const t of tr) { fs.push(t.map(i => q[i])); fs.push(t.slice().reverse().map(i => pts[i])); }
  pts.forEach((p, i) => { const j = (i + 1) % pts.length; fs.push([p, pts[j], q[j], q[i]]); });
  return fs.map(face).filter(Boolean);
}
// 格子の高さで決まる曲面の下側（捻子組などに使う）
export function under(xs, ys, f, z0) {
  const fs = [], nx = xs.length - 1, ny = ys.length - 1, P = (i, j) => [xs[i], ys[j], f(xs[i], ys[j])], Q = (i, j) => [xs[i], ys[j], z0];
  for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) {
    fs.push([P(i, j), P(i + 1, j), P(i + 1, j + 1)], [P(i, j), P(i + 1, j + 1), P(i, j + 1)]);
    fs.push([Q(i, j), Q(i, j + 1), Q(i + 1, j + 1), Q(i + 1, j)]);
  }
  for (let i = 0; i < nx; i++) { fs.push([Q(i, 0), Q(i + 1, 0), P(i + 1, 0), P(i, 0)]); fs.push([Q(i + 1, ny), Q(i, ny), P(i, ny), P(i + 1, ny)]); }
  for (let j = 0; j < ny; j++) { fs.push([Q(0, j + 1), Q(0, j), P(0, j), P(0, j + 1)]); fs.push([Q(nx, j), Q(nx, j + 1), P(nx, j + 1), P(nx, j)]); }
  return fs.map(face).filter(Boolean);
}
// 点ごとに動かす。mirror=trueのときは面の向きを戻す
export const map = (s, f, mirror) => s.map(p => face(mirror ? p.v.map(f).reverse() : p.v.map(f))).filter(Boolean);
export const move = (s, x, y, z) => map(s, p => [p[0] + x, p[1] + y, p[2] + z]);
export const rotZ = (s, k) => { const t = k * Math.PI / 180, c = Math.cos(t), n = Math.sin(t); return map(s, p => [p[0] * c - p[1] * n, p[0] * n + p[1] * c, p[2]]); };
export const rotY = (s, k, x = 0, z = 0) => { const t = k * Math.PI / 180, c = Math.cos(t), n = Math.sin(t); return map(s, p => [(p[0] - x) * c + (p[2] - z) * n + x, p[1], -(p[0] - x) * n + (p[2] - z) * c + z]); };
export const upX = s => map(s, p => [p[1], p[2], p[0]]);          // X軸の材を縦(Z)に立てる：x→z, y→x, z→y

// ---- 表示・計算用 ----
export function tris(s) { const o = []; for (const p of s) for (let i = 2; i < p.v.length; i++) o.push([p.v[0], p.v[i - 1], p.v[i], p.n]); return o; }
export function volume(s) { let v = 0; for (const [a, b, c] of tris(s)) v += dot(a, cross(b, c)) / 6; return v; }
// 軸axの位置cで切った断面積
export function section(s, ax, c) {
  const u = (ax + 1) % 3, w = (ax + 2) % 3; let A = 0;
  for (const [a, b, d, n] of tris(s)) {
    const q = [a, b, d], pts = [];
    for (let i = 0; i < 3; i++) { const p = q[i], r = q[(i + 1) % 3], x = p[ax] - c, y = r[ax] - c; if ((x < 0) !== (y < 0)) pts.push(lerp(p, r, x / (x - y))); }
    if (pts.length === 2) { let [p, r] = pts; const e = [r[u] - p[u], r[w] - p[w]]; if (e[1] * n[u] - e[0] * n[w] < 0) [p, r] = [r, p]; A += (p[u] * r[w] - r[u] * p[w]) / 2; }
  }
  return A;
}
// 稜線。同じ平面にある面どうしの境目は消し、形の角だけを残す
export function edges(s) {
  const K = (x, k = 1e3) => Math.round(x * k), planes = new Map();
  for (const p of s) { const k = [...p.n.map(c => K(c)), K(p.w, 50)].join(); (planes.get(k) || planes.set(k, []).get(k)).push(p); }
  const out = [];
  for (const ps of planes.values()) {
    const lines = new Map();
    for (const p of ps) for (let i = 0; i < p.v.length; i++) {
      let a = p.v[i], b = p.v[(i + 1) % p.v.length], d = sub(b, a), l = Math.hypot(...d); if (l < 1e-3) continue;
      d = d.map(c => c / l); let sg = 1; const m = d.find(c => Math.abs(c) > 1e-4); if (m < 0) { d = d.map(c => -c); sg = -1; }
      const t = dot(a, d), o = sub(a, d.map(c => c * t)), k = [...d.map(c => K(c, 500)), ...o.map(c => K(c, 20))].join();
      const g = lines.get(k) || lines.set(k, { d, o, ev: [] }).get(k), ta = dot(a, g.d), tb = dot(b, g.d);
      g.ev.push([Math.min(ta, tb), sg], [Math.max(ta, tb), -sg]);
    }
    for (const { d, o, ev } of lines.values()) {
      ev.sort((a, b) => a[0] - b[0]); let c = 0, st = null;
      for (let i = 0; i < ev.length; i++) {
        const was = c; c += ev[i][1];
        if (was === 0 && c !== 0) st = ev[i][0];
        else if (was !== 0 && c === 0 && ev[i][0] - st > .05) out.push([d.map((e, j) => o[j] + e * st), d.map((e, j) => o[j] + e * ev[i][0]), ps[0].n]);
      }
    }
  }
  // 2つの面で共有する稜線は1本にする。面の向きの差が19度未満（丸材・ねじれ面の分割線）なら描かない
  const seg = new Map();
  for (const [a, b, n] of out) { const k = [a, b].map(p => p.map(c => K(c, 20)).join()).sort().join('|'); (seg.get(k) || seg.set(k, []).get(k)).push([a, b, n]); }
  return [...seg.values()].filter(g => !(g.length === 2 && dot(g[0][2], g[1][2]) > .945)).map(g => [g[0][0], g[0][1]]);
}
// すき間のない三角形メッシュにする（書き出しと検算に使う）。面の途中に来る頂点を相手の辺にも入れる
export function weld(s) {
  const vs = [], grid = new Map(), id = p => {
    const k = p.map(c => Math.round(c / .02)); let best = -1;
    for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) for (let c = -1; c < 2; c++) for (const i of grid.get((k[0] + a) + ',' + (k[1] + b) + ',' + (k[2] + c)) || []) { const q = vs[i]; if (Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]) < .02) best = i; }
    if (best < 0) { best = vs.length; vs.push(p); const g = k.join(); (grid.get(g) || grid.set(g, []).get(g)).push(best); }
    return best;
  };
  const F = s.map(p => p.v.map(id).filter((a, i, r) => a !== r[(i + 1) % r.length])).filter(f => f.length > 2), n = vs.length, T = [];
  for (const f of F) {
    const o = [];
    f.forEach((a, i) => {
      const b = f[(i + 1) % f.length], A = vs[a], d = sub(vs[b], A), l = Math.hypot(...d), on = []; o.push(a);
      for (let k = 0; k < n; k++) if (k !== a && k !== b) { const q = sub(vs[k], A), t = dot(q, d) / l; if (t > .01 && t < l - .01 && Math.hypot(q[0] - d[0] * t / l, q[1] - d[1] * t / l, q[2] - d[2] * t / l) < .02) on.push([t, k]); }
      on.sort((x, y) => x[0] - y[0]).forEach(x => o.push(x[1]));
    });
    if (o.length === 3) { T.push(o); continue; }
    const c = vs.length; vs.push([0, 1, 2].map(j => o.reduce((t, i) => t + vs[i][j], 0) / o.length)); o.forEach((a, i) => T.push([a, o[(i + 1) % o.length], c]));
  }
  return { v: vs, t: T };
}
