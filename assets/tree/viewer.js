// Shared 3D viewer: one stage, one camera, one species at a time.
import * as THREE from 'three';
import { OrbitControls } from '../vendor/OrbitControls.js';
import { mergeGeometries } from '../vendor/BufferGeometryUtils.js';

export function createViewer({ stage, canvas, overlayEl, tipEl, embed, tr, onPick, onRotate, onReady }) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const small = matchMedia('(max-width: 760px)').matches;
  const UP = new THREE.Vector3(0, 1, 0), XA = new THREE.Vector3(1, 0, 0);
  const v3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const { clamp, lerp, degToRad: rad } = THREE.MathUtils;
  const SRGB = THREE.SRGBColorSpace;
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), _d = new THREE.Vector3(), _v = new THREE.Vector3();

  // seeded, so each tree is identical on every visit
  let seed = 0;
  const rand = () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const rr = (a, b) => a + (b - a) * rand();

  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate = false;     // the tree is static: shadows are redrawn only when the state changes
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.autoClear = false;
  const camera = new THREE.PerspectiveCamera(38, 1, 0.05, 400);

  // ─── helpers handed to the species ────────────────────────────────────
  function cnv(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; }
  function tex(c, srgb = true) {
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    if (srgb) t.colorSpace = SRGB;
    t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    return t;
  }
  // tapered tube along a curve, with optional vertex colour and radial noise
  function tube(curve, rFn, seg, radSeg, opt = {}) {
    const frames = curve.computeFrenetFrames(seg, false), L = curve.getLength(), n = (seg + 1) * (radSeg + 1);
    const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), uv = new Float32Array(n * 2);
    const col = opt.colorFn ? new Float32Array(n * 3) : null;
    const uRep = opt.uRep || 1, vRep = opt.vRep || 0.5, P = new THREE.Vector3(), c = new THREE.Color();
    let k = 0;
    for (let i = 0; i <= seg; i++) {
      const t = i / seg; curve.getPointAt(t, P);
      const N = frames.normals[i], B = frames.binormals[i], r = rFn(t, P);
      if (col) opt.colorFn(t, P, c);
      for (let j = 0; j <= radSeg; j++) {
        const a = j / radSeg * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a);
        const nx = ca * N.x + sa * B.x, ny = ca * N.y + sa * B.y, nz = ca * N.z + sa * B.z;
        const q = opt.noise ? r * (1 + opt.noise(t, a, P)) : r;
        pos[k * 3] = P.x + q * nx; pos[k * 3 + 1] = P.y + q * ny; pos[k * 3 + 2] = P.z + q * nz;
        nor[k * 3] = nx; nor[k * 3 + 1] = ny; nor[k * 3 + 2] = nz;
        uv[k * 2] = j / radSeg * uRep; uv[k * 2 + 1] = t * L * vRep;
        if (col) { col[k * 3] = c.r; col[k * 3 + 1] = c.g; col[k * 3 + 2] = c.b; }
        k++;
      }
    }
    const idx = [];
    for (let i = 0; i < seg; i++) for (let j = 0; j < radSeg; j++) { const a = i * (radSeg + 1) + j, b = a + radSeg + 1; idx.push(a, a + 1, b, b, a + 1, b + 1); }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
    g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    if (col) g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    g.setIndex(idx);
    if (opt.noise) g.computeVertexNormals();
    return g;
  }
  const curve = pts => new THREE.CatmullRomCurve3(pts);

  // ─── textures shared by all species ───────────────────────────────────
  const lensTex = (() => {
    const [c, g] = cnv(256, 256), gr = g.createRadialGradient(128, 128, 20, 128, 128, 126);
    gr.addColorStop(0, 'rgba(255,255,252,0.97)'); gr.addColorStop(0.93, 'rgba(247,249,240,0.95)');
    gr.addColorStop(0.955, 'rgba(11,90,62,0.95)'); gr.addColorStop(1, 'rgba(11,90,62,0)');
    g.fillStyle = gr; g.beginPath(); g.arc(128, 128, 127, 0, Math.PI * 2); g.fill(); return tex(c);
  })();
  const lensMat = new THREE.SpriteMaterial({ map: lensTex, depthWrite: false, transparent: true, toneMapped: false });
  const leaderMat = new THREE.LineBasicMaterial({ color: 0x0b5a3e, transparent: true, opacity: 0.8 });
  const markTex = (() => {
    const [c, g] = cnv(128, 128);
    g.strokeStyle = '#d9480f'; g.lineWidth = 9; g.beginPath(); g.arc(64, 64, 50, 0, 7); g.stroke();
    g.fillStyle = '#d9480f'; g.beginPath(); g.arc(64, 64, 9, 0, 7); g.fill(); return tex(c);
  })();
  const marker = new THREE.Sprite(new THREE.SpriteMaterial({ map: markTex, depthTest: false, depthWrite: false, transparent: true, toneMapped: false }));
  marker.renderOrder = 999; marker.visible = false;

  function mkLabel(text, cls) { const el = document.createElement('div'); el.className = 'lbl ' + cls; el._t = text; el.textContent = tr(text); overlayEl.appendChild(el); return el; }
  const markerLbl = mkLabel('', 'lbl-marker'); markerLbl.style.display = 'none';
  function placeLabel(el, p, dy = 0, up = false) {
    _v.copy(p).project(camera);
    if (_v.z > 1 || _v.z < -1) { el.style.display = 'none'; return; }
    el.style.display = '';
    const w = stage.clientWidth, h = stage.clientHeight, half = el.offsetWidth / 2 + 6;
    const x = clamp((_v.x + 1) / 2 * w, half, Math.max(half, w - half));   // labels never leave the stage
    el.style.transform = `translate(${x.toFixed(1)}px,${((1 - _v.y) / 2 * h + dy).toFixed(1)}px) translate(-50%,${up ? '-100%' : '0'})`;
  }

  // ─── camera ───────────────────────────────────────────────────────────
  const controls = new OrbitControls(camera, canvas);
  controls.enableDamping = true; controls.dampingFactor = 0.08;
  controls.minDistance = 1.2; controls.maxDistance = 90; controls.maxPolarAngle = Math.PI * 0.6;
  controls.enableZoom = !embed;              // on the home page the wheel keeps scrolling the page
  controls.autoRotate = !reduced; controls.autoRotateSpeed = 0.55;
  const BAR = 62;                            // height kept free for the button row at the bottom
  // on narrow screens step back so the framing keeps its width
  const fit = () => Math.max(1, 0.98 / camera.aspect) * stage.clientHeight / Math.max(200, stage.clientHeight - BAR);
  function poseFrom(target, dist, elevDeg, azDir) {
    const e = rad(elevDeg), d = dist * fit();
    return target.clone().addScaledVector(azDir, Math.cos(e) * d).add(v3(0, Math.sin(e) * d, 0));
  }
  function currentAz() { const d = camera.position.clone().sub(controls.target); d.y = 0; if (d.lengthSq() < 1e-6) d.set(1, 0, 1); return d.normalize(); }
  function outwardAz(p, turn = 20) { const d = v3(p.x, 0, p.z); if (d.lengthSq() < 1e-4) return currentAz(); return d.normalize().applyAxisAngle(UP, rad(turn)); }
  const rightOf = (target, pos) => new THREE.Vector3().crossVectors(target.clone().sub(pos).normalize(), UP).normalize();
  const WEDGE = v3(1, 0, 1).normalize();
  const BACK = new THREE.Vector3(-.35, 0, 1).normalize();   // from the uncut side
  let tween = null;
  const ease = k => k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
  function flyTo(target, position, ms = 1100) {
    if (reduced) { controls.target.copy(target); camera.position.copy(position); controls.update(); tween = null; return; }
    tween = { t0: performance.now(), ms, fT: controls.target.clone(), tT: target.clone(), fP: camera.position.clone(), tP: position.clone() };
  }

  // ─── the current species ──────────────────────────────────────────────
  let W = null, active = null, hoverG = null, markerGet = null, names = {};
  const shown = [];
  function showInset(key, pos, source) {
    const obj = W.model ? W.model.INSETS[key] : null; if (!obj) return;
    obj.position.copy(pos); obj.userData.appear = reduced ? 1 : 0;
    const lens = new THREE.Sprite(lensMat); lens.renderOrder = -1;
    const dir = source.clone().sub(pos).normalize();
    const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints([source.clone(), pos.clone().addScaledVector(dir, obj.userData.lens * 0.98)]), leaderMat);
    W.over.add(line, lens, obj);
    shown.push({ key, obj, lens, line, k: obj.scale.x || 1, label: mkLabel(obj.userData.label, 'lbl-inset') });
  }
  function clearInsets() {
    shown.forEach(s => { W.over.remove(s.obj, s.lens, s.line); s.obj.scale.setScalar(s.k); s.line.geometry.dispose(); s.label.remove(); });
    shown.length = 0;
  }
  const insetPoint = (key, name) => () => { const o = W.model.INSETS[key]; o.updateMatrixWorld(true); return o.localToWorld(o.userData.pts[name].clone()); };
  function hideMarker() { markerGet = null; marker.visible = false; markerLbl.style.display = 'none'; }

  function dispose(w) {
    const seen = new Set();
    const kill = o => { if (o.geometry) o.geometry.dispose(); [].concat(o.material || []).forEach(m => { if (m === lensMat || m === leaderMat || m === marker.material || seen.has(m)) return; seen.add(m); for (const k of ['map', 'bumpMap']) if (m[k]) m[k].dispose(); m.dispose(); }); };
    w.over.remove(marker);
    w.scene.traverse(kill); w.over.traverse(kill); Object.values(w.model.INSETS).forEach(o => o.traverse(kill));
    w.sun.shadow.map && w.sun.shadow.map.dispose();
  }

  function load(def, groupNames) {
    if (W) { clearInsets(); hideMarker(); if (W.ruler) W.ruler.el.remove(); dispose(W); }
    const first = !W;
    active = null; hoverG = null; tween = null; names = groupNames; seed = def.seed || 20251130;
    const scene = new THREE.Scene(), over = new THREE.Scene(), groups = {}, pickables = [];
    Object.keys(groupNames).forEach(k => { groups[k] = { mats: new Set(), objects: [] }; });
    scene.add(new THREE.HemisphereLight(0xe4f1ff, 0x5b4a30, 1.15));
    const sun = new THREE.DirectionalLight(0xfff1dc, 2.4);
    sun.position.set(16, 34, 20); sun.target.position.set(0, 8, 0);
    sun.castShadow = true; sun.shadow.mapSize.set(small ? 1024 : 2048, small ? 1024 : 2048);
    Object.assign(sun.shadow.camera, { left: -17, right: 17, top: 20, bottom: -14, near: 2, far: 90 });
    sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.03;
    scene.add(sun, sun.target);
    over.add(new THREE.HemisphereLight(0xffffff, 0x66553a, 1.5));
    const headLight = new THREE.DirectionalLight(0xffffff, 1.7);
    over.add(headLight, headLight.target, marker);
    W = { scene, over, groups, pickables, sun, headLight, model: null };

    function reg(obj, g, { pick = true, cast = true, receive = false } = {}) {
      obj.userData.group = g; obj.userData.cast = cast; obj.castShadow = cast; obj.receiveShadow = receive;
      [].concat(obj.material).forEach(m => { if (m.userData.baseOpacity === undefined) m.userData.baseOpacity = m.opacity; groups[g].mats.add(m); });
      groups[g].objects.push(obj); if (pick) pickables.push(obj); scene.add(obj); return obj;
    }
    // invisible instanced spheres: generous hit targets for small parts
    function proxy(centers, radius, g) {
      const m = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(radius, 1), new THREE.MeshBasicMaterial(), centers.length);
      centers.forEach((c, i) => { M.makeTranslation(c.x, c.y, c.z); m.setMatrixAt(i, M); });
      m.visible = false; m.userData.group = g; m.computeBoundingSphere(); scene.add(m); pickables.push(m); return m;
    }
    W.model = def.build({ THREE, v3, rand, rr, cnv, tex, tube, curve, reg, proxy, clamp, lerp, rad, SRGB, UP, XA, M, Q, S, _d, mergeGeometries, scene, small,
      flyTo, poseFrom, currentAz, outwardAz, rightOf, WEDGE, showInset, insetPoint });
    Object.values(W.model.INSETS).forEach(o => o.traverse(n => { n.castShadow = false; }));
    if (W.model.ruler) W.ruler = { at: W.model.ruler.at, el: mkLabel(W.model.ruler.label, 'lbl-ruler') };
    const h = W.model.home;
    controls.target.copy(h.t); camera.position.copy(poseFrom(h.t, h.d, h.e, first ? v3(Math.cos(rad(40)), 0, Math.sin(rad(40))) : WEDGE)); controls.update();
    renderer.shadowMap.needsUpdate = true; ready = false;
  }

  // ─── state ────────────────────────────────────────────────────────────
  function applyDim(shadows) {
    for (const [name, grp] of Object.entries(W.groups)) {
      const dim = !!active && name !== active, f = dim ? (hoverG === name ? 0.4 : name === 'needles' ? 0.06 : 0.13) : 1;
      for (const m of grp.mats) {
        const op = m.userData.baseOpacity * f, t = op < 0.999 || !!m.userData.alwaysT;
        if (m.transparent !== t) { m.transparent = t; m.needsUpdate = true; }
        m.opacity = op; m.depthWrite = !dim && !m.userData.alwaysT;
      }
      if (shadows) grp.objects.forEach(o => { o.castShadow = !dim && o.userData.cast; });
    }
    const on = active === 'roots', { grassMat, soilMats } = W.model;
    grassMat.transparent = true; grassMat.opacity = on ? 0.22 : 1; grassMat.depthWrite = !on;
    soilMats.forEach(m => { m.opacity = m.userData.baseOpacity * (on ? 0.35 : 1); });
    if (shadows) renderer.shadowMap.needsUpdate = true;
  }
  function focusGroup(g, point) {
    clearInsets(); hideMarker();
    const h = W.model.home;
    if (!g) { flyTo(h.t, poseFrom(h.t, h.d, h.e, currentAz())); return; }
    setRotate(false); W.model.focus(g, point);
  }
  function setGroup(g, point) { active = g || null; applyDim(true); focusGroup(active, point); }
  function focusSubpart(id, label) {
    const a = W.model.SUB[id]; if (!a) return;
    const p = a.get(), az = a.az === 'wedge' ? WEDGE : a.az === 'back' ? BACK : a.az === 'out' ? outwardAz(p) : currentAz();
    flyTo(p, poseFrom(p, a.dist, a.elev ?? 6, az), 900);
    markerGet = a.get; marker.visible = true; markerLbl._t = label; markerLbl.textContent = tr(label); markerLbl.style.display = '';
  }
  function setRotate(on) { controls.autoRotate = on; onRotate(on); }

  // ─── pointer ──────────────────────────────────────────────────────────
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
  let pendingMove = null, downAt = null;
  function pick(x, y) {
    const r = canvas.getBoundingClientRect();
    ndc.set(((x - r.left) / r.width) * 2 - 1, -((y - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    for (const h of ray.intersectObjects(W.pickables, false)) if (h.object.userData.group) return { g: h.object.userData.group, h };
    return null;
  }
  function setHover(g, e) {
    if (g !== hoverG) { hoverG = g; if (active) applyDim(false); }
    canvas.style.cursor = g ? 'pointer' : '';
    if (g && e) {
      const r = stage.getBoundingClientRect(); tipEl.textContent = tr(names[g]);
      tipEl.style.transform = `translate(${e.clientX - r.left + 14}px,${e.clientY - r.top + 12}px)`; tipEl.style.opacity = '1';
    } else tipEl.style.opacity = '0';
  }
  canvas.addEventListener('pointermove', e => { if (e.pointerType === 'mouse') pendingMove = e; });
  canvas.addEventListener('pointerleave', () => { pendingMove = null; if (W) setHover(null); });
  canvas.addEventListener('pointerdown', e => { downAt = { x: e.clientX, y: e.clientY, t: performance.now() }; });
  canvas.addEventListener('pointerup', e => {
    if (!downAt || !W) return;
    const moved = Math.hypot(e.clientX - downAt.x, e.clientY - downAt.y), dt = performance.now() - downAt.t; downAt = null;
    if (moved > 6 || dt > 600) return;
    const hit = pick(e.clientX, e.clientY); if (!hit) return;
    const near = (W.model.near || []).find(n => n[0] === hit.h.object), point = near ? near[1][hit.h.instanceId] : null;
    if (active === hit.g) { if (point) focusGroup(hit.g, point); return; }
    onPick(hit.g, point);
  });
  controls.addEventListener('start', () => { tween = null; if (controls.autoRotate) setRotate(false); });

  // ─── loop ─────────────────────────────────────────────────────────────
  function resize() {
    const w = stage.clientWidth, h = stage.clientHeight; if (!w || !h) return;
    renderer.setSize(w, h, false); camera.aspect = w / h; camera.setViewOffset(w, h, 0, BAR / 2, w, h);
  }
  new ResizeObserver(resize).observe(stage); resize();
  let running = true, ready = false, last = performance.now();
  new IntersectionObserver(es => { running = es[es.length - 1].isIntersecting; }).observe(stage);
  const fwd = new THREE.Vector3();
  function frame(now) {
    requestAnimationFrame(frame);
    if (!running || document.hidden || !W || !W.model) { last = now; return; }
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    if (tween) {
      const k = Math.min(1, (now - tween.t0) / tween.ms), e = ease(Math.max(0, k));
      controls.target.lerpVectors(tween.fT, tween.tT, e); camera.position.lerpVectors(tween.fP, tween.tP, e);
      if (k === 1) tween = null;
    }
    controls.update();
    if (pendingMove) { const e = pendingMove; pendingMove = null; const hit = pick(e.clientX, e.clientY); setHover(hit ? hit.g : null, e); }
    for (const [name, grp] of Object.entries(W.groups)) {
      const I = hoverG === name && active !== name ? 0.12 : 0;
      for (const m of grp.mats) if (m.emissive) { m.emissive.setHex(0xffad55); m.emissiveIntensity = I; }
    }
    camera.getWorldDirection(fwd);
    W.headLight.position.copy(camera.position).add(v3(0, 4, 0)); W.headLight.target.position.copy(controls.target);
    for (const s of shown) {
      const u = s.obj.userData; u.appear = Math.min(1, u.appear + dt * 2.8);
      const a = 1 - Math.pow(1 - u.appear, 3);
      s.obj.scale.setScalar(a * s.k + 1e-4); s.obj.quaternion.copy(camera.quaternion); if (u.tilt) s.obj.quaternion.multiply(u.tilt);
      if (u.spin && !reduced) u.spin.rotation.y += dt * 0.5;
      s.lens.position.copy(s.obj.position).addScaledVector(fwd, u.lens * 0.3); s.lens.scale.setScalar(u.lens * 2 * a);
      s.obj.updateMatrixWorld(true); placeLabel(s.label, s.obj.localToWorld(u.labelAt.clone()), 0, u.labelUp);
    }
    if (markerGet) {
      const p = markerGet(); marker.position.copy(p);
      marker.scale.setScalar(camera.position.distanceTo(p) * 0.06 * (reduced ? 1 : 1 + 0.12 * Math.sin(now * 0.006)));
      placeLabel(markerLbl, p, 16);
    }
    if (W.ruler) { W.model.ruler.mesh.visible = !active; if (active) W.ruler.el.style.display = 'none'; else placeLabel(W.ruler.el, W.ruler.at, -4, true); }
    renderer.clear(); renderer.render(W.scene, camera); renderer.clearDepth(); renderer.render(W.over, camera);
    if (!ready) { ready = true; onReady(); }
  }
  requestAnimationFrame(frame);

  return {
    load, setGroup, focusSubpart, setRotate, reset: () => focusGroup(null), rotating: () => controls.autoRotate,
    relabel: () => overlayEl.querySelectorAll('.lbl').forEach(el => { el.textContent = tr(el._t); }),
    info: () => ({ calls: renderer.info.render.calls, tris: renderer.info.render.triangles })
  };
}
