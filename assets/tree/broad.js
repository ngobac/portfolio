// Five broadleaved forest trees built from published measurements. Runs inside viewer.js.
// Heights, stilt roots, breathing roots and boles are to scale (see each `U`, units per metre);
// leaves, flowers and fruit are enlarged so they can be read at tree distance.
export function broad(ctx) {
  const { THREE, v3, rand, rr, cnv, tex, tube, curve, reg, proxy, clamp, lerp, rad, SRGB, UP, XA, M, Q, S, mergeGeometries, scene, small,
    flyTo, poseFrom, currentAz, outwardAz, rightOf, WEDGE, showInset, insetPoint } = ctx;
  const TAU = Math.PI * 2, GA = 2.39996;
  const hsl = (h, s, l) => new THREE.Color().setHSL(h, s, l, SRGB), C = s => new THREE.Color(s);
  const inWedge = p => p.x > 0 && p.z > 0;

  // ─── geometry helpers ─────────────────────────────────────────────────
  function paint(g, c) { const n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; } g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; }
  const ball = (p, s, c, w = 12, h = 9) => paint(new THREE.SphereGeometry(1, w, h).scale(s.x ?? s, s.y ?? s, s.z ?? s).translate(p.x, p.y, p.z), C(c));
  const rod = (pts, r0, r1, c, seg = 6, side = 6) => { const k = C(c); return tube(curve(pts), t => lerp(r0, r1, t), seg, side, { colorFn: (t, P, o) => o.copy(k) }); };
  const lathe = (prof, c, seg = 20) => paint(new THREE.LatheGeometry(prof.map(([x, y]) => new THREE.Vector2(x, y)), seg), C(c));
  // a flat blade along +Y facing +Z: leaves, petals, fruit wings
  function blade({ L = 1, w, m = 6, cols = 2, curl = 0, fold = 0, wave = 0, waves = 0, color, stalk = 0, twist = 0 }) {
    const pos = [], uv = [], col = [], idx = [], c = new THREE.Color();
    for (let i = 0; i <= m; i++) {
      const t = i / m, hw = w(t), bend = curl * t * t;
      for (let j = 0; j <= cols; j++) {
        const s = j / cols * 2 - 1, tw = twist * t, x = s * hw, z = Math.abs(s) * fold * hw + wave * Math.sin(t * waves * TAU) * Math.abs(s) * hw - bend * L;
        pos.push(x * Math.cos(tw) - z * Math.sin(tw) * .2, stalk + t * L * (1 - Math.abs(curl) * .3 * t), z + x * Math.sin(tw));
        uv.push((s + 1) / 2, t); if (color) { color(t, s, c); col.push(c.r, c.g, c.b); }
      }
    }
    for (let i = 0; i < m; i++) for (let j = 0; j < cols; j++) { const a = i * (cols + 1) + j, b = a + cols + 1; idx.push(a, a + 1, b, b, a + 1, b + 1); }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    if (color) g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    g.setIndex(idx); g.computeVertexNormals(); return g;
  }
  const basis = new THREE.Matrix4(), bx = new THREE.Vector3(), by = new THREE.Vector3(), bz = new THREE.Vector3();
  // frame with Y along `d` and Z as close to `n` as possible
  function frame(p, d, n, s = 1) {
    by.copy(d).normalize(); bx.crossVectors(by, n); if (bx.lengthSq() < 1e-6) bx.crossVectors(by, XA); bx.normalize(); bz.crossVectors(bx, by);
    return basis.makeBasis(bx, by, bz).scale(S.set(s, s, s)).setPosition(p).clone();
  }
  const put = (g, p, d, n = UP, s = 1) => g.applyMatrix4(frame(p, d, n, s));
  const organMat = () => {   // small ambient lift, so pale petals stay pale in the shade
    const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .62, side: THREE.DoubleSide });
    m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', 'outgoingLight+=diffuseColor.rgb*.24;\n#include <opaque_fragment>'); };
    m.customProgramCacheKey = () => 'organ'; return m;
  };
  const inst = (geo, mat, ms, cols) => { const m = new THREE.InstancedMesh(geo, mat, ms.length); ms.forEach((x, i) => { m.setMatrixAt(i, x); if (cols) m.setColorAt(i, cols[i]); }); m.frustumCulled = false; return m; };

  // ─── bark ─────────────────────────────────────────────────────────────
  function bark({ base, dark, light, cracks = 0, crackW = 2, plates = 0, lenticels = 0, rings = 0, grain = 3000 }) {
    const [c, g] = cnv(256, 512), wrap = f => { for (const dx of [0, -256]) for (const dy of [0, -512]) { g.save(); g.translate(dx, dy); f(); g.restore(); } };
    g.fillStyle = base; g.fillRect(0, 0, 256, 512);
    for (let i = 0; i < 90; i++) { const x = rand() * 256, y = rand() * 512, r = rr(14, 60); g.globalAlpha = .10; g.fillStyle = rand() < .5 ? dark : light; wrap(() => { g.beginPath(); g.ellipse(x, y, r * .6, r, 0, 0, 7); g.fill(); }); }
    g.globalAlpha = 1; g.lineCap = 'round';
    for (let i = 0; i < plates; i++) { const x = rand() * 256, y = rand() * 512, w = rr(12, 34), h = rr(24, 70); g.globalAlpha = .5; g.fillStyle = light; wrap(() => g.fillRect(x, y, w, h)); g.globalAlpha = .75; g.strokeStyle = dark; g.lineWidth = 1.6; wrap(() => { g.beginPath(); g.moveTo(x + w, y); g.lineTo(x + w + rr(-2, 2), y + h); g.lineTo(x, y + h + rr(-3, 3)); g.stroke(); }); }
    g.globalAlpha = 1; g.strokeStyle = dark;
    for (let i = 0; i < cracks; i++) { let x = rand() * 256, y = rand() * 512; const pts = [[x, y]], n = rr(7, 20) | 0; for (let k = 0; k < n; k++) { x += rr(-4.5, 4.5); y += rr(9, 16); pts.push([x, y]); } g.lineWidth = crackW * rr(.5, 1.4); wrap(() => { g.beginPath(); pts.forEach((p, k) => k ? g.lineTo(...p) : g.moveTo(...p)); g.stroke(); }); }
    for (let i = 0; i < rings; i++) { const y = rand() * 512, x = rand() * 256, l = rr(20, 90); g.globalAlpha = .35; g.lineWidth = 1.3; wrap(() => { g.beginPath(); g.moveTo(x, y); g.lineTo(x + l, y + rr(-3, 3)); g.stroke(); }); }
    g.globalAlpha = .9; g.fillStyle = light;
    for (let i = 0; i < lenticels; i++) { const x = rand() * 256, y = rand() * 512, r = rr(1.2, 2.8); wrap(() => { g.beginPath(); g.ellipse(x, y, r, r * 1.3, 0, 0, 7); g.fill(); }); }
    for (let i = 0; i < grain; i++) { const l = rr(60, 250) | 0; g.globalAlpha = .14; g.fillStyle = `rgb(${l},${l},${l})`; g.fillRect(rand() * 256, rand() * 512, 1.5, 1.5); }
    return tex(c);
  }

  // ─── leaves: upper face from a drawn vein pattern, paler lower face ────
  function leafTex({ hue, sat, lit, pairs, veinA = .55, mid = '#d9e4a8', plait = 0, midW = 7, dots = 0 }) {
    const [c, g] = cnv(256, 512);
    g.fillStyle = `hsl(${hue},${sat}%,${lit}%)`; g.fillRect(0, 0, 256, 512);
    const vy = k => 500 - (k + .6) / (pairs + 1) * 480;
    if (plait) for (let k = 0; k < pairs; k++) for (const s of [-1, 1]) { const y = vy(k), gr = g.createLinearGradient(0, y - 24, 0, y + 10); gr.addColorStop(0, 'rgba(255,255,220,0)'); gr.addColorStop(.6, `rgba(255,255,210,${.26 * plait})`); gr.addColorStop(.8, `rgba(10,30,10,${.38 * plait})`); gr.addColorStop(1, 'rgba(10,30,10,0)'); g.save(); g.transform(1, -.42 * s, 0, 1, s < 0 ? 0 : 0, s < 0 ? -.42 * 128 : .42 * 128); g.fillStyle = gr; g.fillRect(s < 0 ? 0 : 128, y - 24, 128, 34); g.restore(); }
    for (let i = 0; i < 1600; i++) { g.fillStyle = `hsla(${hue + rr(-8, 8)},${sat}%,${lit + rr(-7, 7)}%,.35)`; g.fillRect(rand() * 256, rand() * 512, rr(2, 7), rr(2, 7)); }
    g.strokeStyle = mid; g.globalAlpha = veinA; g.lineWidth = 2.6;
    for (let k = 0; k < pairs; k++) for (const s of [-1, 1]) { const y = vy(k); g.beginPath(); g.moveTo(128, y); g.quadraticCurveTo(128 + s * 70, y - 34, 128 + s * 126, y - 66); g.stroke(); }
    g.globalAlpha = 1; g.lineWidth = midW; g.beginPath(); g.moveTo(128, 512); g.lineTo(128, 0); g.stroke();
    g.fillStyle = 'rgba(255,255,255,.75)'; for (let i = 0; i < dots; i++) g.fillRect(rand() * 256, rand() * 512, 2.4, 2.4);
    const t = tex(c); t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; return t;
  }
  function leafMat(map, under, rough = .5) {
    const m = new THREE.MeshStandardMaterial({ map, roughness: rough, side: THREE.DoubleSide });
    m.onBeforeCompile = s => { s.uniforms.uUnder = { value: C(under) }; s.fragmentShader = 'uniform vec3 uUnder;\n' + s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n if(!gl_FrontFacing){float g=dot(diffuseColor.rgb,vec3(.33,.5,.17));diffuseColor.rgb=uUnder*(.72+g*1.5);}').replace('#include <opaque_fragment>','outgoingLight+=diffuseColor.rgb*vec3(.42,.46,.35);\n#include <opaque_fragment>'); };
    m.customProgramCacheKey = () => 'leaf'; return m;
  }

  // ─── woody growth ─────────────────────────────────────────────────────
  // lv = one entry per order: L length factor, n children, ang angle from the parent, up tendency, wob wobble, opp opposite pairs, flat 0..1 flattening
  function grower(lv, barkCol) {
    const geos = [], twigs = [], mids = [];
    const N = lv.length;
    function grow(p, d, L, r, k, phase = 0) {
      const o = lv[k], n = o.pts || 5, pts = [p.clone()]; let q = p.clone(); d = d.clone().normalize();
      for (let i = 0; i < n; i++) { d.add(v3(rr(-1, 1), rr(-1, 1), rr(-1, 1)).multiplyScalar(o.wob ?? .12)); d.y += (o.up ?? 0) + (o.up2 ?? 0) * i / n; d.normalize(); q = q.clone().addScaledVector(d, L / n); pts.push(q); }
      const c = curve(pts), r1 = r * (o.tip ?? .35);
      geos.push(tube(c, t => lerp(r, r1, Math.pow(t, .85)), k < 2 ? 12 : small ? 4 : 6, k < 1 ? 9 : k < 2 ? 6 : 4, { colorFn: (t, P, cc) => barkCol(P, r, cc), vRep: .7 }));
      if (k === N - 1) { twigs.push({ c, L, d, r, p: c.getPointAt(1) }); return c; }
      mids.push({ c, L, k, r });
      const cn = Math.max(1, Math.round(o.n * (o.nJit ? rr(1 - o.nJit, 1 + o.nJit) : 1)));
      for (let i = 0; i < cn; i++) {
        const s = clamp(lerp(o.from ?? .3, 1, (i + rr(.25, .75)) / cn), 0, 1), P = c.getPointAt(s), T = c.getTangentAt(s);
        const e1 = new THREE.Vector3().crossVectors(T, Math.abs(T.y) < .95 ? UP : XA).normalize(), e2 = new THREE.Vector3().crossVectors(e1, T).normalize();
        const az0 = phase + (o.opp ? (i % 2) * Math.PI / 2 : i * GA) + rr(-.25, .25);
        for (const h of o.opp ? [0, Math.PI] : [0]) {
          const a = az0 + h, sd = e1.clone().multiplyScalar(Math.cos(a)).addScaledVector(e2, Math.sin(a) * (1 - (o.flat ?? 0))).normalize(), an = rad((o.ang ?? 50) + rr(-9, 9));
          grow(P, T.clone().multiplyScalar(Math.cos(an)).addScaledVector(sd, Math.sin(an)), L * lv[k + 1].L * (1 - (o.sh ?? .35) * s) * rr(.8, 1.2), Math.max(.012, lerp(r, r1, s) * (o.rr ?? .5)), k + 1, a);
        }
      }
      grow(c.getPointAt(1), c.getTangentAt(1), L * lv[k + 1].L * (o.lead ?? .8), Math.max(.012, r1 * .9), k + 1, phase);   // the leader carries on
      return c;
    }
    return { geos, twigs, mids, grow };
  }
  // leaves on every twig. mode: 'opp' decussate pairs, 'alt' spiral, 'two' two-ranked
  function leafOut(twigs, { mode, n, len, from = .2, ang = 55, droop = .15, jit = .16, hue, sat, lit, dl = .05, tipBunch = 1, flush = 0, flushCol }) {
    const ms = [], cs = [], k = small ? .62 : 1, up = small ? 1.24 : 1;
    twigs.forEach(tw => {
      const cnt = Math.max(2, Math.round(n * k * (tw.k ?? 1))), ph = rand() * TAU, young = rand() < flush;
      for (let i = 0; i < cnt; i++) {
        const f = cnt > 1 ? i / (cnt - 1) : 1, s = lerp(from, 1, Math.pow(f, 1 / tipBunch)), P = tw.c.getPointAt(Math.min(1, s)), T = tw.c.getTangentAt(Math.min(1, s));
        const e1 = new THREE.Vector3().crossVectors(T, Math.abs(T.y) < .95 ? UP : XA).normalize(), e2 = new THREE.Vector3().crossVectors(e1, T).normalize();
        const A = mode === 'opp' ? ph + (i % 2) * Math.PI / 2 : mode === 'two' ? (i % 2) * Math.PI : ph + i * GA;
        for (const h of mode === 'opp' ? [0, Math.PI] : [0]) {
          const a = A + h + rr(-.2, .2), sd = e1.clone().multiplyScalar(Math.cos(a)).addScaledVector(e2, Math.sin(a)), an = rad(ang * (1 - .35 * f) + rr(-10, 10));
          const d = T.clone().multiplyScalar(Math.cos(an)).addScaledVector(sd, Math.sin(an)); d.y -= droop; d.add(v3(rr(-jit, jit), rr(-jit, jit), rr(-jit, jit))).normalize();
          const nn = UP.clone().addScaledVector(T, .35).add(v3(rr(-.35, .35), 0, rr(-.35, .35)));
          ms.push(frame(P, d, nn, len * up * rr(.78, 1.15) * (young && f > .7 ? .7 : 1)));
          cs.push(young && f > .7 ? C(flushCol) : hsl(hue + rr(-.018, .018), sat, Math.min(.95, lit + .24 + rr(-dl, dl) + .08 * f)));
        }
      }
    });
    return { ms, cs };
  }

  // ─── ground: a block with the quadrant x>0, z>0 cut away ──────────────
  function ground({ top, bands, wet = false, GD = 6.4, GR = 10.5, litter, stones = 40 }) {
    const [tc, g] = cnv(1024, 1024);
    g.fillStyle = top[0]; g.fillRect(0, 0, 1024, 1024);
    for (let i = 0; i < 5200; i++) { g.globalAlpha = rr(.12, .4); g.fillStyle = top[1 + (rand() * (top.length - 1) | 0)]; g.beginPath(); g.ellipse(rand() * 1024, rand() * 1024, rr(2, wet ? 26 : 9), rr(2, wet ? 9 : 6), rand() * 3, 0, 7); g.fill(); }
    if (wet) { for (let i = 0; i < 34; i++) { const x = rand() * 1024, y = rand() * 1024, w = rr(26, 90); const gr = g.createRadialGradient(x, y, 2, x, y, w); gr.addColorStop(0, 'rgba(150,158,150,.42)'); gr.addColorStop(.8, 'rgba(138,146,136,.30)'); gr.addColorStop(1, 'rgba(130,136,124,0)'); g.globalAlpha = 1; g.fillStyle = gr; g.save(); g.translate(x, y); g.scale(1, .45); g.translate(-x, -y); g.fillRect(x - w, y - w, 2 * w, 2 * w); g.restore(); }
      g.globalAlpha = .6; g.fillStyle = '#2b2620'; for (let i = 0; i < 260; i++) { g.beginPath(); g.arc(rand() * 1024, rand() * 1024, rr(1.5, 3.4), 0, 7); g.fill(); } }   // crab burrows
    if (litter) for (let i = 0; i < 2600; i++) { const r = Math.pow(rand(), .7) * 480, a = rand() * TAU, x = 512 + Math.cos(a) * r, y = 512 + Math.sin(a) * r; g.globalAlpha = .8; g.fillStyle = litter[rand() * litter.length | 0]; g.save(); g.translate(x, y); g.rotate(rand() * 6); g.beginPath(); g.ellipse(0, 0, rr(6, 13), rr(3, 6), 0, 0, 7); g.fill(); g.restore(); }
    g.globalAlpha = 1;
    const topT = tex(tc); topT.wrapS = topT.wrapT = THREE.ClampToEdgeWrapping;
    const [sc, s] = cnv(512, 512);
    bands.forEach(([a, b, col]) => { s.fillStyle = col; s.fillRect(0, a * 512, 512, (b - a) * 512 + 1); });
    for (let i = 0; i < 1500; i++) { const y = rand() * 512, bd = bands.find(b => y / 512 <= b[1]) || bands[0]; s.globalAlpha = .35; s.fillStyle = bd[2]; s.beginPath(); s.ellipse(rand() * 512, y + rr(-10, 10), rr(6, 40), rr(2, 8), 0, 0, 7); s.fill(); }
    for (let i = 0; i < 9000; i++) { s.globalAlpha = rr(.05, .16); s.fillStyle = rand() < .5 ? '#fff0dc' : '#140c08'; s.fillRect(rand() * 512, rand() * 512, 2, 2); }
    for (let i = 0; i < stones; i++) { s.globalAlpha = rr(.4, .8); s.fillStyle = wet ? '#c9c4b4' : '#978d7d'; s.beginPath(); s.ellipse(rand() * 512, rr(wet ? .2 : .7, .98) * 512, rr(2, wet ? 6 : 14), rr(1.5, wet ? 3 : 9), rand(), 0, 7); s.fill(); }
    const soilT = tex(sc); const wallT = tex(sc); wallT.repeat.set(6, 1);
    const grassMat = new THREE.MeshStandardMaterial({ map: topT, roughness: wet ? .42 : 1, transparent: true });
    const face = new THREE.MeshStandardMaterial({ map: soilT, roughness: wet ? .7 : 1, transparent: true, opacity: 1, side: THREE.DoubleSide }), wall = new THREE.MeshStandardMaterial({ map: wallT, roughness: 1, transparent: true, side: THREE.DoubleSide });
    const soilMats = [face, wall]; soilMats.forEach(m => { m.userData.baseOpacity = 1; });
    const disc = new THREE.Mesh(new THREE.CircleGeometry(GR, 96, 0, Math.PI * 1.5).rotateX(-Math.PI / 2), grassMat); disc.receiveShadow = true; scene.add(disc);
    scene.add(new THREE.Mesh(new THREE.CylinderGeometry(GR, GR, GD, 96, 1, true, Math.PI / 2, Math.PI * 1.5).translate(0, -GD / 2, 0), wall));
    const f1 = new THREE.Mesh(new THREE.PlaneGeometry(GR, GD).translate(GR / 2, -GD / 2, 0), face), f2 = new THREE.Mesh(new THREE.PlaneGeometry(GR, GD).rotateY(-Math.PI / 2).translate(0, -GD / 2, GR / 2), face);
    f1.receiveShadow = f2.receiveShadow = true; scene.add(f1, f2);
    scene.add(new THREE.Mesh(new THREE.CircleGeometry(GR, 96, 0, Math.PI * 1.5).rotateX(-Math.PI / 2).translate(0, -GD, 0), wall));
    return { grassMat, soilMats, GR, GD };
  }
  // 5 m survey staff, red and white every half metre
  function staff(U, at = v3(6.4, 0, -2.6)) {
    const gs = []; for (let i = 0; i < 10; i++) gs.push(paint(new THREE.CylinderGeometry(.07, .07, .5 * U, 8).translate(at.x, (.25 + i * .5) * U, at.z), C(i % 2 ? '#f6f3e8' : '#c8321c')));
    const m = new THREE.Mesh(mergeGeometries(gs), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .6 })); m.castShadow = true; scene.add(m);
    return { mesh: m, at: v3(at.x, 5 * U, at.z), label: { vi: 'Thước 5 m', en: '5 m staff' } };
  }

  // ─── below ground ─────────────────────────────────────────────────────
  // a root that wanders from p along d; k children of finer roots; fine tufts at the end
  function rootSet() {
    const big = [], fine = [], ends = [];
    const wander = (p, d, L, r, { sink = -.05, wob = .2, floor = -6, seg = 16, side = 7, end = .12 } = {}) => {
      const pts = [p.clone()]; let q = p.clone(); d = d.clone().normalize(); const n = 7;
      for (let i = 0; i < n; i++) { d.add(v3(rr(-wob, wob), rr(-wob, wob) * .5 + sink, rr(-wob, wob))).normalize(); q = q.clone().addScaledVector(d, L / n); q.y = Math.max(floor, Math.min(q.y, p.y > 0 ? 9 : -.05)); pts.push(q); }
      const c = curve(pts); big.push(tube(c, t => lerp(r, r * end, Math.pow(t, .8)), seg, side, { vRep: .6 })); return c;
    };
    const tuft = (p, d, n, len, r = .013) => { ends.push(p.clone()); for (let k = 0; k < (small ? n * .6 : n); k++) { const e = d.clone().normalize().add(v3(rr(-1, 1), rr(-1, .5), rr(-1, 1)).multiplyScalar(.95)).normalize(), l = len * rr(.5, 1.1), b = p.clone().addScaledVector(e, l); b.y = Math.min(b.y, -.05); fine.push(tube(curve([p.clone(), p.clone().addScaledVector(e, l * .5).add(v3(rr(-.07, .07), rr(-.07, .07), rr(-.07, .07))), b]), t => lerp(r, .003, t), 4, 3)); } };
    return { big, fine, ends, wander, tuft };
  }

  // ─── magnified discs, leaves and organs ───────────────────────────────
  const tilt = (x = -.3, y = .38) => new THREE.Quaternion().setFromEuler(new THREE.Euler(x, y, 0));
  // cross-section of the stem. cfg gives colours, relative radii and special tissue
  function disc({ outer, inner, sap, heart, hw = .5, barkW = .1, innerW = .05, canals = 0, bands = 0, pores = 500, label, barkMap, tint }) {
    const R0 = 1.2, H0 = .28, N = 768, [c, g] = cnv(N, N), m = N / 2, R = N / 2 - 3;
    const ring = (f, col) => { g.fillStyle = col; g.beginPath(); for (let a = 0; a <= TAU + .01; a += .04) { const q = R * f * (1 + .010 * Math.sin(a * 3 + 1) + .006 * Math.sin(a * 7)); g.lineTo(m + Math.cos(a) * q, m + Math.sin(a) * q); } g.fill(); };
    const k = 1 - barkW, w = k - innerW; g.fillStyle = outer; g.beginPath(); g.arc(m, m, R, 0, 7); g.fill();
    g.strokeStyle = 'rgba(15,8,4,.55)'; g.lineWidth = 2.4; for (let i = 0; i < 90; i++) { const a = rand() * TAU; g.beginPath(); g.moveTo(m + Math.cos(a) * R * (k + barkW * rr(.1, .6)), m + Math.sin(a) * R * (k + barkW * rr(.1, .6))); g.lineTo(m + Math.cos(a) * R, m + Math.sin(a) * R); g.stroke(); }
    ring(k, inner); ring(w + .012, '#a9bd5c'); ring(w, sap); ring(w * hw + .02, heart);
    const gr = g.createRadialGradient(m, m, R * w * hw * .8, m, m, R * w * (hw + .12)); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(.6, 'rgba(90,40,20,.16)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.beginPath(); g.arc(m, m, R * w, 0, 7); g.fill();
    g.strokeStyle = 'rgba(255,240,215,.13)'; g.lineWidth = 1; for (let i = 0; i < 220; i++) { const a = i / 220 * TAU; g.beginPath(); g.moveTo(m + Math.cos(a) * R * .06, m + Math.sin(a) * R * .06); g.lineTo(m + Math.cos(a) * R * w, m + Math.sin(a) * R * w); g.stroke(); }   // rays
    for (let i = 0; i < pores; i++) { const a = rand() * TAU, q = Math.sqrt(rand()) * R * w * .98; g.fillStyle = 'rgba(60,28,12,.55)'; g.beginPath(); g.arc(m + Math.cos(a) * q, m + Math.sin(a) * q, rr(1, 2.1), 0, 7); g.fill(); }
    for (let i = 1; i <= bands; i++) { const q = R * w * i / (bands + .4); g.strokeStyle = 'rgba(245,226,176,.9)'; g.lineWidth = 5; g.beginPath(); g.arc(m, m, q, 0, 7); g.stroke(); g.strokeStyle = 'rgba(110,70,40,.75)'; g.lineWidth = 1.6; g.beginPath(); g.arc(m, m, q + 4, 0, 7); g.stroke(); }
    const P = (f, deg) => [m + Math.cos(rad(deg)) * R * f, m + Math.sin(rad(deg)) * R * f];
    for (let i = 0; i < canals; i++) { const [x, y] = P(Math.sqrt(rr(.02, .8)) * w, rand() * 360); g.fillStyle = '#fbf6e4'; g.beginPath(); g.arc(x, y, 3.2, 0, 7); g.fill(); g.strokeStyle = 'rgba(90,50,20,.6)'; g.lineWidth = 1; g.stroke(); }
    const at = { bark: P(1 - barkW / 2, 320), sap: P(w * (hw + 1) / 2, 130), heart: P(w * hw * .55, 200), special: P(w * .62, 250) };
    if (canals) { const [x, y] = at.special; g.fillStyle = '#fffbe9'; g.beginPath(); g.arc(x, y, 7, 0, 7); g.fill(); g.strokeStyle = '#6b3b17'; g.lineWidth = 2; g.stroke(); }
    const t = tex(c); t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
    const o = new THREE.Group(), fm = new THREE.MeshStandardMaterial({ map: t, roughness: .8 });
    o.add(new THREE.Mesh(new THREE.CylinderGeometry(R0, R0, H0, 72, 1).rotateX(Math.PI / 2), [new THREE.MeshStandardMaterial({ map: barkMap.clone(), color: tint || '#ffffff', roughness: .95 }), fm, fm]));
    const loc = ([x, y]) => v3((.5 - y / N) * 2 * R0, -(x / N - .5) * 2 * R0, H0 / 2 + .01), pts = {}; for (const q in at) pts[q] = loc(at[q]);
    o.userData = { lens: 1.55, tilt: tilt(), label: label || { vi: 'Lát cắt ngang thân', en: 'Trunk cross-section' }, labelAt: v3(0, -1.45, 0), pts }; return o;
  }
  // one leaf shown twice, upper and lower face
  function leafPair(geo, mat, label, pts, scale = 1.7) {
    const o = new THREE.Group(), a = new THREE.Mesh(geo, mat), b = new THREE.Mesh(geo, mat);
    a.scale.setScalar(scale); b.scale.setScalar(scale); a.position.set(-.36, -scale / 2, 0); b.position.set(.42, -scale / 2, 0); a.rotation.z = .12; b.rotation.set(0, Math.PI, .12); o.add(a, b);
    o.userData = { lens: 1.25, tilt: tilt(-.12, .16), label, labelAt: v3(0, -1.16, 0), pts }; return o;
  }
  function organ(geo, label, { lens = 1, scale = 1, y = 0, spin = true, pts = {}, up = false, turn = 0, lean = -.05 }) {
    const o = new THREE.Group(), s = new THREE.Group(), m = new THREE.Mesh(geo, organMat()); m.scale.setScalar(scale); m.position.y = y; s.add(m); s.rotation.y = turn; o.add(s);
    o.userData = { lens, spin: spin ? s : null, tilt: tilt(lean, 0), label, labelAt: v3(0, up ? lens * .94 : -lens * .94, 0), labelUp: up, pts }; return o;
  }
  // camera framing for each group of parts, with its magnified insets to the right
  function focusBy(F) {
    return (g, point) => {
      const f = F[g], T = f.at(point), az = f.az === 'wedge' ? WEDGE : f.az === 'out' ? outwardAz(T) : currentAz(), right = rightOf(T, poseFrom(T, f.d, f.e ?? 6, az));
      const tgt = T.clone().addScaledVector(right, f.shift || 0).add(v3(0, f.lift || 0, 0)); flyTo(tgt, poseFrom(tgt, f.d, f.e ?? 6, az));
      (f.ins || []).forEach(([k, x, y]) => showInset(k, T.clone().addScaledVector(right, x).add(v3(0, y, 0)), T));
    };
  }
  const nearest = (list, p, def) => p ? list.reduce((a, b) => b.distanceToSquared(p) < a.distanceToSquared(p) ? b : a) : def;
  const horiz = p => Math.hypot(p.x, p.z);
  // a well-lit twig on the outside of the crown between two heights
  const showy = (list, y0, y1) => list.filter(p => p.y > y0 && p.y < y1).sort((a, b) => horiz(b) - horiz(a))[2] || list[0];
  const spread = (list, n, gap) => { const out = []; for (const p of list.slice().sort(() => rand() - .5)) { if (out.every(q => (q.p || q).distanceTo(p.p || p) > gap)) out.push(p); if (out.length >= n) break; } return out; };

  return { ...ctx, TAU, GA, hsl, C, inWedge, paint, ball, rod, lathe, blade, frame, put, organMat, inst, bark, leafTex, leafMat, grower, leafOut, ground, staff, rootSet, disc, leafPair, organ, focusBy, nearest, horiz, showy, spread };
}
