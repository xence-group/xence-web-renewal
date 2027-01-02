// CAD export for the joint viewer. Turns the polygons of each part into clean solids (coplanar pieces merged,
// shared edges), then writes STEP (AP214, mm) or a Rhino .3dm file. Everything runs in the visitor's browser.
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], len = a => Math.hypot(...a), unit = a => { const l = len(a); return a.map(x => x / l); };
// polygons → [{ verts, faces: [{ n, loops: [[vertex index…]…] }] }], one entry per separate solid
export function solids(polys) {
  const V = [], grid = new Map(), C = .01, id = p => { const k = p.map(x => Math.round(x / C)); for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) for (let c = -1; c < 2; c++) { const q = grid.get([k[0] + a, k[1] + b, k[2] + c].join()); if (q !== undefined && len(sub(V[q], p)) < C) return q; } V.push(p.slice()); grid.set(k.join(), V.length - 1); return V.length - 1; };
  let P = polys.map(p => ({ n: unit(p.n), i: p.v.map(id).filter((x, j, a) => x !== a[(j + 1) % a.length]) })).filter(p => p.i.length > 2);
  // put every vertex that lies on an edge into that edge
  const fill = i => i.flatMap((a, j) => { const b = i[(j + 1) % i.length], A = V[a], d = sub(V[b], A), L = len(d), u = unit(d), on = []; for (let k = 0; k < V.length; k++) { if (k === a || k === b) continue; const e = sub(V[k], A), t = dot(e, u); if (t > C && t < L - C && len(sub(e, u.map(x => x * t))) < C) on.push([t, k]); } return [a, ...on.sort((x, y) => x[0] - y[0]).map(x => x[1])]; });
  P.forEach(p => p.i = fill(p.i));
  // merge coplanar polygons: inner edges cancel, the rest chain into loops
  const planes = []; for (const p of P) { const w = dot(p.n, V[p.i[0]]); let g = planes.find(q => dot(q.n, p.n) > 1 - 1e-6 && Math.abs(q.w - w) < .02); if (!g) planes.push(g = { n: p.n, w, p: [] }); g.p.push(p.i); }
  let F = []; for (const g of planes) {
    const E = new Map(); for (const i of g.p) i.forEach((a, j) => { const b = i[(j + 1) % i.length], r = b + ',' + a, k = a + ',' + b; if (E.get(r)) { E.set(r, E.get(r) - 1); if (!E.get(r)) E.delete(r); } else E.set(k, (E.get(k) || 0) + 1); });
    const next = new Map(); for (const [k, c] of E) { const [a, b] = k.split(',').map(Number); for (let m = 0; m < c; m++) (next.get(a) || next.set(a, []).get(a)).push(b); }
    const loops = []; while (next.size) { const s = next.keys().next().value; let a = s, prev = null; const lp = []; do { const o = next.get(a); let j = 0; if (o.length > 1 && prev !== null) { const d = unit(sub(V[a], V[prev])); let best = 9; o.forEach((b, q) => { const e = unit(sub(V[b], V[a])), t = Math.atan2(dot(cross(d, e), g.n), dot(d, e)); if (t < best) { best = t; j = q; } }); } const b = o.splice(j, 1)[0]; if (!o.length) next.delete(a); lp.push(a); prev = a; a = b; } while (a !== s && next.has(a)); if (lp.length > 2) loops.push(lp); }
    // a loop that touches itself at a vertex becomes two loops
    const simple = []; for (const l of loops) { const st = []; for (const v of l) { const j = st.indexOf(v); if (j >= 0) { const c = st.splice(j); if (c.length > 2) simple.push(c); } st.push(v); } if (st.length > 2) simple.push(st); }
    const ax = Math.abs(g.n[0]) < .9 ? [1, 0, 0] : [0, 1, 0], X = unit(cross(ax, g.n)), Y = cross(g.n, X), to = i => [dot(V[i], X), dot(V[i], Y)], area = l => l.reduce((s, a, j) => { const p = to(a), q = to(l[(j + 1) % l.length]); return s + p[0] * q[1] - q[0] * p[1]; }, 0) / 2, inside = (pt, l) => { let c = false; l.forEach((a, j) => { const p = to(a), q = to(l[(j + 1) % l.length]); if ((p[1] > pt[1]) !== (q[1] > pt[1]) && pt[0] < (q[0] - p[0]) * (pt[1] - p[1]) / (q[1] - p[1]) + p[0]) c = !c; }); return c; };
    const out = simple.filter(l => area(l) > 1e-3).map(l => ({ n: g.n, X, loops: [l], A: area(l) })); for (const h of simple.filter(l => area(l) < -1e-3)) { const m = h.reduce((s, a) => { const p = to(a); return [s[0] + p[0] / h.length, s[1] + p[1] / h.length]; }, [0, 0]), o = out.filter(f => inside(m, f.loops[0]) || h.some(a => !f.loops[0].includes(a) && inside(to(a), f.loops[0]))).sort((a, b) => a.A - b.A)[0]; if (o) o.loops.push(h); } F.push(...out);
  }
  // drop vertices that only sit on straight edges
  const keep = new Set(); for (const f of F) for (const l of f.loops) l.forEach((v, j) => { const a = unit(sub(V[v], V[l[(j + l.length - 1) % l.length]])), b = unit(sub(V[l[(j + 1) % l.length]], V[v])); if (len(cross(a, b)) > 1e-4) keep.add(v); }); for (const f of F) f.loops = f.loops.map(l => l.filter(v => keep.has(v)));
  // split into separate bodies
  const par = new Map(), root = a => { while (par.get(a) !== a) a = par.get(a); return a; }; F.forEach(f => f.loops.flat().forEach(v => par.has(v) || par.set(v, v))); F.forEach(f => { const a = root(f.loops[0][0]); f.loops.flat().forEach(v => par.set(root(v), a)); }); const B = new Map(); F.forEach(f => { const r = root(f.loops[0][0]); (B.get(r) || B.set(r, []).get(r)).push(f); });
  return [...B.values()].map(faces => ({ verts: V, faces }));
}
// true when every edge is used exactly once in each direction
export const closed = s => { const E = new Map(); s.faces.forEach(f => f.loops.forEach(l => l.forEach((a, j) => { const k = a + ',' + l[(j + 1) % l.length]; E.set(k, (E.get(k) || 0) + 1); }))); return [...E].every(([k, c]) => c === 1 && E.get(k.split(',').reverse().join()) === 1); };
const num = x => { const s = (Math.abs(x) < 1e-9 ? 0 : x).toFixed(6).replace(/0+$/, ''); return s; };
export function step(parts, title) { // parts: [{ name, polys }]
  const L = []; let n = 0; const e = s => (L.push(`#${++n}=${s};`), '#' + n), pt = p => e(`CARTESIAN_POINT('',(${p.map(num).join()}))`), dir = d => e(`DIRECTION('',(${d.map(num).join()}))`), ascii = s => s.normalize('NFD').replace(/[^\x20-\x7e]/g, '').replace(/'/g, "''"), T = ascii(title);
  const mm = e('(LENGTH_UNIT()NAMED_UNIT(*)SI_UNIT(.MILLI.,.METRE.))'), rad = e('(NAMED_UNIT(*)PLANE_ANGLE_UNIT()SI_UNIT($,.RADIAN.))'), sr = e('(NAMED_UNIT(*)SI_UNIT($,.STERADIAN.)SOLID_ANGLE_UNIT())'), un = e(`UNCERTAINTY_MEASURE_WITH_UNIT(LENGTH_MEASURE(1.E-02),${mm},'distance_accuracy_value','confusion accuracy')`), ctx = e(`(GEOMETRIC_REPRESENTATION_CONTEXT(3)GLOBAL_UNCERTAINTY_ASSIGNED_CONTEXT((${un}))GLOBAL_UNIT_ASSIGNED_CONTEXT((${mm},${rad},${sr}))REPRESENTATION_CONTEXT('',''))`);
  const body = []; for (const q of parts) for (const s of solids(q.polys)) {
    const vp = new Map(), ec = new Map(), vx = i => vp.get(i) || vp.set(i, e(`VERTEX_POINT('',${pt(s.verts[i])})`)).get(i), edge = (a, b) => { const r = ec.get(b + ',' + a); if (r) return e(`ORIENTED_EDGE('',*,*,${r},.F.)`); const A = s.verts[a], d = sub(s.verts[b], A), l = e(`LINE('',${pt(A)},${e(`VECTOR('',${dir(unit(d))},1.)`)})`), c = e(`EDGE_CURVE('',${vx(a)},${vx(b)},${l},.T.)`); ec.set(a + ',' + b, c); return e(`ORIENTED_EDGE('',*,*,${c},.T.)`); };
    const fs = s.faces.map(f => { const b = f.loops.map((l, j) => e(`${j ? 'FACE_BOUND' : 'FACE_OUTER_BOUND'}('',${e(`EDGE_LOOP('',(${l.map((a, k) => edge(a, l[(k + 1) % l.length])).join()}))`)},.T.)`)), pl = e(`PLANE('',${e(`AXIS2_PLACEMENT_3D('',${pt(s.verts[f.loops[0][0]])},${dir(f.n)},${dir(f.X)})`)})`); return e(`ADVANCED_FACE('',(${b.join()}),${pl},.T.)`); });
    body.push(e(`MANIFOLD_SOLID_BREP('${ascii(q.name)}',${e(`CLOSED_SHELL('',(${fs.join()}))`)})`)); }
  const o = e(`AXIS2_PLACEMENT_3D('',${pt([0, 0, 0])},${dir([0, 0, 1])},${dir([1, 0, 0])})`), rep = e(`ADVANCED_BREP_SHAPE_REPRESENTATION('${T}',(${[o, ...body].join()}),${ctx})`), ac = e("APPLICATION_CONTEXT('automotive design')"); e(`APPLICATION_PROTOCOL_DEFINITION('international standard','automotive_design',2000,${ac})`);
  const pr = e(`PRODUCT('${T}','${T}','',(${e(`PRODUCT_CONTEXT('',${ac},'mechanical')`)}))`); e(`PRODUCT_RELATED_PRODUCT_CATEGORY('part',$,(${pr}))`); const pd = e(`PRODUCT_DEFINITION('design','',${e(`PRODUCT_DEFINITION_FORMATION('','',${pr})`)},${e(`PRODUCT_DEFINITION_CONTEXT('part definition',${ac},'design')`)})`); e(`SHAPE_DEFINITION_REPRESENTATION(${e(`PRODUCT_DEFINITION_SHAPE('','',${pd})`)},${rep})`);
  return `ISO-10303-21;\nHEADER;\nFILE_DESCRIPTION(('${T}. XENCE Inc., xencegroup.com/en/joinery. For study. Check with a structural engineer before building.'),'2;1');\nFILE_NAME('${T}.step','${new Date().toISOString().slice(0, 19)}',('XENCE Inc.'),('XENCE Inc.'),'XENCE joinery','XENCE joinery','');\nFILE_SCHEMA(('AUTOMOTIVE_DESIGN { 1 0 10303 214 1 1 1 1 }'));\nENDSEC;\nDATA;\n${L.join('\n')}\nENDSEC;\nEND-ISO-10303-21;\n`;
}
// Rhino: one closed polysurface per part, each on its own layer. `r` is a loaded rhino3dm module.
export function rhino(r, parts, title, notes = {}) {
  const at_ = (o, k) => typeof o[k] === 'function' ? o[k]() : o[k]; // works with property and method style builds
  const doc = new r.File3dm(); at_(doc, 'settings').modelUnitSystem = r.UnitSystem.Millimeters; doc.applicationName = 'XENCE joinery'; const plan = [];
  const O = p => ({ X: p[0], Y: p[1], Z: p[2] ?? 0 }), cols = [[222, 190, 146], [205, 168, 120], [236, 210, 172]];
  parts.forEach((q, pi) => { const l = new r.Layer(); l.name = q.name + (parts.filter(x => x.name === q.name).length > 1 ? ' ' + (parts.slice(0, pi + 1).filter(x => x.name === q.name).length) : ''); const c = q.pin ? [150, 108, 66] : cols[pi % 3]; l.color = { r: c[0], g: c[1], b: c[2], a: 255 }; at_(doc, 'layers').add(l); const li = pi;
    for (const s of solids(q.polys)) {
      const b = new r.Brep(), vi = new Map(), ei = new Map(), vx = i => vi.get(i) ?? (at_(b, 'vertices').add(O(s.verts[i]), 0), vi.set(i, vi.size), vi.get(i));
      for (const f of s.faces) for (const l of f.loops) l.forEach((a, j) => { const z = l[(j + 1) % l.length]; if (ei.has(a + ',' + z) || ei.has(z + ',' + a)) return; const k = b.addEdgeCurve(new r.LineCurve(O(s.verts[a]), O(s.verts[z]))), A = vx(a), Z = vx(z); at_(b, 'edges').add(A, Z, k, 0); ei.set(a + ',' + z, ei.size); });
      for (const f of s.faces) {
        const X = f.X, Y = cross(f.n, X), o = s.verts[f.loops[0][0]], uv = i => { const d = sub(s.verts[i], o); return [dot(d, X), dot(d, Y)]; }, U = f.loops[0].map(uv), mn = k => Math.min(...U.map(p => p[k])), mx = k => Math.max(...U.map(p => p[k])), pl = { Origin: O(o), XAxis: O(X), YAxis: O(Y), ZAxis: O(f.n) };
        const ps = new r.PlaneSurface(pl, { T0: mn(0), T1: mx(0) }, { T0: mn(1), T1: mx(1) }), face = at_(b, 'faces').add(b.addSurface(ps));
        f.loops.forEach((l, li2) => { const lp = at_(b, 'loops').add(li2 ? r.BrepLoopType.Inner : r.BrepLoopType.Outer, face); l.forEach((a, j) => { const z = l[(j + 1) % l.length], p = uv(a), t = uv(z), c2 = new r.LineCurve(O(p), O(t)), ci = b.addTrimCurve(c2), fw = ei.has(a + ',' + z), tr = at_(b, 'trims').add(at_(b, 'edges').get(ei.get(fw ? a + ',' + z : z + ',' + a)), !fw, lp, ci); tr.setTolerances(0, 0); }); });
      }
      b.setTrimIsoFlags(); b.setTolerancesBoxesAndFlags(false, true, false, true, true, true, true, true); plan.push(b.isValid && b.isSolid);
      const at = new r.ObjectAttributes(); at.layerIndex = li; at.name = q.name; at.setUserString('Joint', title); for (const [k, v] of Object.entries(notes)) at.setUserString(k, String(v)); at_(doc, 'objects').add(b, at);
    } });
  const op = new r.File3dmWriteOptions(); op.version = 7; return { bytes: doc.toByteArray(op), ok: plan.every(Boolean), n: plan.length };
}
