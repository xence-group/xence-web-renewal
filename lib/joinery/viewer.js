// Interactive joint viewer. Geometry comes from joints.js, in millimetres.
import * as THREE from '/vendor/three.module.min.js';
import { make, DIM } from './joints.js';
import { tris, edges, bbox } from './csg.js';
import { woodMat, studio } from './wood.js';
const still = matchMedia('(prefers-reduced-motion:reduce)').matches;
export function mount(box, { id, dims, view = .62, hero, cad, txt = ['Take apart', 'Put together'] }) {
  const cv = box.querySelector('canvas'), ex = box.querySelector('[data-open]'), sl = box.querySelector('[data-dims]'), btn = box.querySelector('[data-play]');
  const rd = new THREE.WebGLRenderer({ canvas: cv, antialias: true, preserveDrawingBuffer: true }); rd.setPixelRatio(Math.min(2, devicePixelRatio)); rd.setClearColor('#000');
  const sc = new THREE.Scene(), cam = new THREE.PerspectiveCamera(26, 1, 10, 20000), g = new THREE.Group(); sc.add(g);
  rd.toneMapping = THREE.ACESFilmicToneMapping; sc.environment = studio(THREE, rd); const sun = new THREE.DirectionalLight('#fff1de', 2.3); rd.shadowMap.enabled = true; rd.shadowMap.type = THREE.PCFSoftShadowMap; sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.radius = 5; sun.shadow.bias = -.0006; sc.add(sun.target); sun.position.set(-.55, 1.3, .7); sc.add(sun);
  let over = {}, M, yaw = view, pit = .5, t = 0, C = [0, 0, 0], R = 300, raf = 0;
  const pos = (q, t) => { const r = [0, 0, 0]; q.o.forEach((o, i) => { if (!o) return; const k = Math.max(0, Math.min(1, t * M.steps - i)); o.forEach((v, j) => r[j] += v * k); }); return r; };
  function build(fit) {
    M = make(id, over); g.children.forEach(m => { m.geometry.dispose(); m.children.forEach(c => c.geometry.dispose()); }); g.clear();
    const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; let w = 0;
    for (const q of M.parts) {
      const a = [], n = []; for (const [x, y, z, m] of tris(q.s)) { a.push(...x, ...y, ...z); n.push(...m, ...m, ...m); }
      for (const tt of [0, 1]) { const o = pos(q, tt); for (let i = 0; i < a.length; i++) { const v = a[i] + o[i % 3] * (tt ? .8 : 1); lo[i % 3] = Math.min(lo[i % 3], v); hi[i % 3] = Math.max(hi[i % 3], v); } }
      const ge = new THREE.BufferGeometry(); ge.setAttribute('position', new THREE.Float32BufferAttribute(a, 3)); ge.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3));
      const me = new THREE.Mesh(ge, woodMat(THREE, { box: bbox(q.s), kind: q.k === 'pin' ? 'oak' : 'sugi', seed: w++ * 7 + +id.slice(1), polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 }));
      const l = new THREE.BufferGeometry(); l.setAttribute('position', new THREE.Float32BufferAttribute(edges(q.s).flat(2), 3)); me.add(new THREE.LineSegments(l, new THREE.LineBasicMaterial({ color: '#2a1a0e', transparent: true, opacity: .4 }))); me.userData.q = q; me.castShadow = me.receiveShadow = true; g.add(me);
    }
    if (fit) { C = lo.map((v, i) => (v + hi[i]) / 2); R = Math.hypot(...hi.map((v, i) => v - lo[i])) / 2; const c = [C[0], C[2], -C[1]]; sun.target.position.set(...c); sun.position.set(c[0] - R * 1.1, c[1] + R * 2.2, c[2] + R * 1.3); Object.assign(sun.shadow.camera, { left: -R, right: R, top: R, bottom: -R, near: 1, far: R * 6 }); sun.shadow.camera.updateProjectionMatrix(); } draw();
  }
  function draw() { cancelAnimationFrame(raf); raf = requestAnimationFrame(render); }
  function render() {
    const w = cv.clientWidth, h = cv.clientHeight; if (!w) return; rd.setSize(w, h, false); cam.aspect = w / h;
    g.rotation.x = -Math.PI / 2; for (const m of g.children) m.position.set(...pos(m.userData.q, t));
    const c = new THREE.Vector3(C[0], C[2], -C[1]), f = 13 * Math.PI / 180, d = R * (hero ? 1.02 : .86) / Math.sin(Math.min(f, Math.atan(Math.tan(f) * cam.aspect)));
    cam.position.set(c.x + d * Math.cos(pit) * Math.sin(-yaw), c.y + d * Math.sin(pit), c.z + d * Math.cos(pit) * Math.cos(yaw)); cam.lookAt(c); if (hero) { const wd = w > 900; cam.setViewOffset(w, h, wd ? -w * .15 : w * .04, wd ? -h * .09 : -h * .1, w, h); } cam.updateProjectionMatrix(); rd.render(sc, cam); }
  const label = () => { btn.textContent = t > .5 ? txt[1] : txt[0]; };
  ex.oninput = () => { t = +ex.value; label(); draw(); };
  btn.onclick = () => { const a = t, z = t > .5 ? 0 : 1, s = performance.now(), D = still ? 1 : 900 * M.steps; const run = n => { const k = Math.min(1, (n - s) / D); t = a + (z - a) * (k * k * (3 - 2 * k)); ex.value = t; draw(); if (k < 1) setTimeout(() => requestAnimationFrame(run)); else label(); }; requestAnimationFrame(run); };
  let p; cv.onpointerdown = e => { p = [e.clientX, e.clientY]; cv.setPointerCapture(e.pointerId); }; cv.onpointerup = cv.onpointercancel = () => p = 0;
  cv.onpointermove = e => { if (!p) return; yaw -= (e.clientX - p[0]) * .008; if (e.pointerType === 'mouse') pit = Math.max(-1.4, Math.min(1.45, pit + (e.clientY - p[1]) * .008)); p = [e.clientX, e.clientY]; draw(); };
  cv.onkeydown = e => { const k = { ArrowLeft: [-.12, 0], ArrowRight: [.12, 0], ArrowUp: [0, .1], ArrowDown: [0, -.1] }[e.key]; if (!k) return; e.preventDefault(); yaw += k[0]; pit = Math.max(-1.4, Math.min(1.45, pit + k[1])); draw(); };
  build(1);
  if (sl) { const d0 = { ...M.p }; sl.innerHTML = dims.map(([k, n]) => { const [, a, b, s] = DIM[k]; return `<label>${n}<output id="${id}-${k}o"></output><input type="range" id="${id}-${k}" data-d="${k}" min="${a}" max="${b}" step="${s}" value="${d0[k]}"></label>`; }).join('');
    const show = () => sl.querySelectorAll('input').forEach(i => { const v = M.p[i.dataset.d]; i.previousElementSibling.textContent = `${+v.toFixed(1)} mm  ${(v / 25.4).toFixed(2)} in`; }); show();
    sl.oninput = e => { over[e.target.dataset.d] = +e.target.value; build(1); show(); };
    box.querySelector('[data-reset]').onclick = () => { over = {}; build(1); sl.querySelectorAll('input').forEach(i => i.value = M.p[i.dataset.d]); show(); }; }
  if (cad) { // downloads at the current dimensions, and a contact link that carries them
    const say = box.querySelector('[data-msg]'), ask = box.querySelector('[data-ask]'), size = () => dims.map(([k, n]) => `${n} ${+M.p[k].toFixed(1)}`).join(', ') + ' (mm)';
    ask.onclick = () => { ask.href = `/en/contact/?type=build&joint=${encodeURIComponent(cad.name)}&dims=${encodeURIComponent(size())}`; };
    box.querySelectorAll('[data-cad]').forEach(b => b.onclick = async () => { const f = b.dataset.cad; b.disabled = true; say.textContent = f === '3dm' ? 'Preparing the Rhino file. The first time takes a few seconds.' : 'Preparing the STEP file.';
      try { const { step, rhino } = await import('./cad.js'), ps = M.parts.map(q => ({ name: cad.parts[q.n] || 'Part', polys: q.s, pin: q.k === 'pin' })); let data;
        if (f === 'step') data = step(ps, cad.name); else { const r = await (await import('/vendor/rhino3dm/rhino3dm.module.min.js')).default(), o = rhino(r, ps, cad.name, { 'Dimensions': size(), 'Source': 'xencegroup.com/en/joinery/' + cad.slug }); if (!o.ok) throw Error('solid check'); data = o.bytes; }
        const u = URL.createObjectURL(new Blob([data], { type: f === 'step' ? 'model/step' : 'model/vnd.3dm' })), l = document.createElement('a'); l.href = u; l.download = `XENCE_${cad.slug}.${f}`; document.body.append(l); l.click(); l.remove(); setTimeout(() => URL.revokeObjectURL(u), 9000);
        say.textContent = `Downloaded XENCE_${cad.slug}.${f} at the dimensions set above.`; window.gtag?.('event', 'joint_download', { joint: cad.slug, format: f });
      } catch (e) { say.textContent = f === '3dm' ? 'The Rhino file could not be made. Try the STEP file, which Rhino also opens.' : 'The STEP file could not be made. Reset the dimensions and try again.'; } b.disabled = false; }); }
  if (hero) { let on = true; new IntersectionObserver(x => on = x[0].isIntersecting).observe(cv); if (still) { t = .55; draw(); } else (function f(n) { requestAnimationFrame(f); if (!on) return; const k = (n % 14000) / 14000, e = k < .12 ? 0 : k < .5 ? (k - .12) / .38 : k < .62 ? 1 : 1 - (k - .62) / .38; t = e * e * (3 - 2 * e); if (!p) yaw = view + Math.sin(n / 9000) * .3; render(); })(0); }
  new ResizeObserver(draw).observe(cv);
  return { show(i) { id = i; over = {}; t = 0; ex.value = 0; label(); build(1); }, set(v) { t = v; ex.value = v; label(); draw(); }, draw };
}
