// Pinus kesiya, built from its real morphology. Runs inside viewer.js.
export default function pine(ctx) {
  const { THREE, v3, rand, rr, cnv, tex, tube, curve, reg, proxy, clamp, lerp, rad, SRGB, UP, XA, M, Q, S, _d, mergeGeometries, scene,
    flyTo, poseFrom, currentAz, outwardAz, rightOf, WEDGE, showInset, insetPoint } = ctx;
  function barkCanvas() {
    const [c, g] = cnv(256, 512);
    g.fillStyle = '#c9bdb2'; g.fillRect(0, 0, 256, 512);
    for (let i = 0; i < 320; i++) {
      const x = rand() * 256, y = rand() * 512, w = rr(10, 36), h = rr(26, 80), l = rr(165, 232) | 0;
      g.fillStyle = `rgb(${l},${l - 10},${l - 18})`;
      g.fillRect(x, y, w, h); g.fillRect(x - 256, y, w, h); g.fillRect(x, y - 512, w, h);
    }
    g.strokeStyle = '#2a201b'; g.lineCap = 'round';
    for (let i = 0; i < 16; i++) {
      let x = rand() * 256; g.lineWidth = rr(2, 5); g.beginPath(); g.moveTo(x, -10);
      for (let y = 0; y <= 532; y += 14) { x += rr(-5, 5); g.lineTo(x, y); }
      g.stroke();
    }
    for (let i = 0; i < 70; i++) {
      const x = rand() * 256, y = rand() * 512; g.lineWidth = rr(1.2, 2.6);
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + rr(8, 26), y + rr(-3, 3)); g.stroke();
    }
    for (let i = 0; i < 4000; i++) { const l = rr(90, 250) | 0; g.fillStyle = `rgba(${l},${l},${l},0.25)`; g.fillRect(rand() * 256, rand() * 512, 1.5, 1.5); }
    return c;
  }
  // forest floor: grass at the edge, a carpet of fallen needles near the trunk
  function groundCanvas() {
    const S2 = 512, [c, g] = cnv(S2, S2), m = S2 / 2;
    g.fillStyle = '#87a45c'; g.fillRect(0, 0, S2, S2);
    for (let i = 0; i < 2600; i++) {
      g.fillStyle = `hsla(${rr(68, 100)},${rr(25, 45)}%,${rr(26, 46)}%,${rr(0.15, 0.4)})`;
      g.fillRect(rand() * S2, rand() * S2, rr(2, 7), rr(2, 7));
    }
    const gr = g.createRadialGradient(m, m, 0, m, m, S2 * 0.36);
    gr.addColorStop(0, 'rgba(112,78,44,0.85)'); gr.addColorStop(0.7, 'rgba(120,90,52,0.45)'); gr.addColorStop(1, 'rgba(120,90,52,0)');
    g.fillStyle = gr; g.fillRect(0, 0, S2, S2);
    g.lineCap = 'round';
    for (let i = 0; i < 2200; i++) {
      const r = Math.sqrt(rand()) * S2 * 0.36, a = rand() * Math.PI * 2, x = m + Math.cos(a) * r, y = m + Math.sin(a) * r, b = rand() * Math.PI, l = rr(5, 12);
      g.strokeStyle = `hsla(${rr(24, 40)},${rr(35, 55)}%,${rr(26, 44)}%,0.75)`; g.lineWidth = 1;
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(b) * l, y + Math.sin(b) * l); g.stroke();
    }
    return c;
  }
  // soil profile: litter, humus, red-yellow ferralitic B horizon, weathered C horizon
  function soilCanvas() {
    const [c, g] = cnv(256, 256);
    const bands = [[0, 0.05, '#3a2a1c'], [0.05, 0.24, '#5b3b25'], [0.24, 0.7, '#a2552f'], [0.7, 1, '#b98552']];
    bands.forEach(([a, b, col]) => { g.fillStyle = col; g.fillRect(0, a * 256, 256, (b - a) * 256 + 1); });
    for (let i = 0; i < 5000; i++) { g.fillStyle = `rgba(${rand() < 0.5 ? '255,235,210' : '30,18,10'},${rr(0.05, 0.18)})`; g.fillRect(rand() * 256, rand() * 256, 2, 2); }
    for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(150,140,125,${rr(0.5, 0.9)})`; g.beginPath(); g.ellipse(rand() * 256, rr(0.72, 0.98) * 256, rr(3, 9), rr(2, 6), rand(), 0, 7); g.fill(); }
    return c;
  }
  const barkTex = tex(barkCanvas());

  // ═════════════════════════════════════════════════════════════════════════
  //  TRUNK: straight monopodial bole, strong taper, buttress flare,
  //  dark fissured bark at the base turning orange-brown and flaky above.
  // ═════════════════════════════════════════════════════════════════════════
  const H = 24;
  const C_BASE = new THREE.Color('#5b3423'), C_MID = new THREE.Color('#7a4128'), C_UP = new THREE.Color('#c4733f');
  function barkCol(y, c) {
    if (y < 7) c.copy(C_BASE).lerp(C_MID, clamp(y / 7, 0, 1));
    else c.copy(C_MID).lerp(C_UP, clamp((y - 7) / 10, 0, 1));
    return c;
  }
  function trunkC(y) { return v3(0.16 * Math.sin(y * 0.19) + 0.04 * Math.sin(y * 0.83), y, 0.11 * Math.sin(y * 0.15 + 1.3)); }
  function trunkR(y) {
    const t = clamp(y / H, 0, 1);
    let r = 0.045 + 0.40 * Math.pow(1 - t, 1.2);
    if (y < 1.6) r += 0.30 * Math.pow(1 - Math.max(y, 0) / 1.6, 2.2);
    return r;
  }
  const tPts = [];
  for (let i = 0; i <= 24; i++) tPts.push(trunkC(-0.45 + (H + 0.45) * i / 24));
  const trunkGeo = tube(curve(tPts), (t, P) => trunkR(P.y), 140, 32, {
    uRep: 3, vRep: 0.42,
    colorFn: (t, P, c) => barkCol(P.y, c),
    noise: (t, a, P) => 0.04 * Math.sin(a * 11 + P.y * 0.8) + 0.025 * Math.sin(a * 23 - P.y * 1.6)
      + (P.y < 1.3 ? 0.22 * (1 - P.y / 1.3) * Math.max(0, Math.cos(a * 5 + 0.7)) : 0)
  });
  const trunkMat = new THREE.MeshStandardMaterial({ map: barkTex, bumpMap: barkTex, bumpScale: 1.5, vertexColors: true, roughness: 0.95 });
  reg(new THREE.Mesh(trunkGeo, trunkMat), 'trunk', { receive: true });

  // ═════════════════════════════════════════════════════════════════════════
  //  BRANCHES: pseudo-whorls of 3 to 5 in the upper half only (the lower
  //  bole self-prunes), near-horizontal below, increasingly upswept above,
  //  giving the broad, rounded, slightly flat-topped crown of a mature tree.
  // ═════════════════════════════════════════════════════════════════════════
  const branchGeos = [], stubGeos = [], buds = [], tufts = [], branchletSites = [], whorlYs = [];
  const Y0 = 10.6, Y1 = 23.4;
  let wi = 0;
  for (let y = Y0; y <= Y1; y += rr(0.95, 1.25), wi++) {
    whorlYs.push(y);
    const t = (y - Y0) / (Y1 - Y0);
    const n = 3 + Math.floor(rand() * 3);
    for (let i = 0; i < n; i++) {
      if (rand() < 0.12 && t < 0.85) continue;
      makeBranch(y, t, wi * 2.39996 + i * (Math.PI * 2 / n) + rr(-0.35, 0.35));
    }
  }
  function makeBranch(y, t, phi) {
    const h = v3(Math.cos(phi), 0, Math.sin(phi)), side = v3(-h.z, 0, h.x);
    const L = 6.2 * (0.5 + 0.5 * Math.pow(1 - t, 0.75)) * rr(0.85, 1.12);
    const tanE = Math.tan(rad(-12 + 52 * t + rr(-6, 6)));
    const p0 = trunkC(y).addScaledVector(h, trunkR(y) * 0.6);
    const sag = 0.10 * L * (1 - t), lat = rr(-0.25, 0.25) * L * 0.2;
    const P = (f, dy) => p0.clone().addScaledVector(h, L * f).addScaledVector(side, lat * f * f).add(v3(0, L * f * tanE + dy, 0));
    const pts = [p0.clone(), P(0.28, -sag * 0.4), P(0.58, -sag), P(0.84, -sag * 0.5 + 0.07 * L), P(1.0, 0.16 * L)];
    if (pts[4].y > H + 1.0) pts[4].y = H + 1.0;
    const c = curve(pts);
    const r0 = Math.min(trunkR(y) * 0.42, 0.05 + 0.03 * L);
    branchGeos.push(tube(c, tt => r0 * (1 - tt) + 0.012, 16, 7, { colorFn: (tt, Pp, cc) => barkCol(Pp.y - 4, cc) }));
    const tipD = c.getTangentAt(1);
    tufts.push({ p: c.getPointAt(1), d: tipD, size: 1.25, F: 24, t, kind: 'tip' });
    if (rand() < 0.6) buds.push({ p: c.getPointAt(1), d: tipD, len: 0.24, r: 0.024 });
    // secondary shoots, alternating left and right, each ending in a needle tuft
    const nb = Math.max(3, Math.round(L * (t < 0.15 ? 0.9 : 1.5)));
    for (let k = 0; k < nb; k++) {
      const s = 0.32 + 0.62 * (k + rr(0, 0.6)) / nb;
      if (s > 0.96) continue;
      const q = c.getPointAt(s), T = c.getTangentAt(s);
      const sd = new THREE.Vector3().crossVectors(T, UP).normalize().multiplyScalar(k % 2 ? 1 : -1);
      const dir = T.clone().multiplyScalar(0.55).add(sd.multiplyScalar(0.75)).add(v3(0, rr(0.25, 0.6), 0)).normalize();
      const l = rr(0.6, 1.7) * (1 - 0.3 * s) * (0.8 + 0.4 * (1 - t));
      const p2 = q.clone().addScaledVector(dir, l).add(v3(0, 0.2 * l, 0));
      const bc = curve([q.clone(), q.clone().addScaledVector(dir, l * 0.5).add(v3(0, 0.06, 0)), p2]);
      branchGeos.push(tube(bc, tt => 0.034 * (1 - tt) + 0.009, 6, 5, { colorFn: (tt, Pp, cc) => barkCol(Pp.y - 4, cc) }));
      tufts.push({ p: p2, d: bc.getTangentAt(1), size: rr(0.95, 1.15), F: 20, t, kind: 'shoot' });
      if (l > 1.05) tufts.push({ p: bc.getPointAt(0.55), d: bc.getTangentAt(0.55).add(v3(0, 0.2, 0)).normalize(), size: 0.85, F: 14, t, kind: 'old' });
      branchletSites.push({ c: bc, q, t, h });
    }
  }
  // leader: the apical shoot crowning the stem
  const topP = trunkC(H);
  tufts.push({ p: topP.clone(), d: UP.clone(), size: 1.3, F: 26, t: 1, kind: 'leader' });
  buds.push({ p: topP.clone(), d: UP.clone(), len: 0.5, r: 0.045, apical: true });
  // dead stubs on the clear bole: evidence of natural self-pruning
  for (let i = 0; i < 11; i++) {
    const y = rr(2.6, 10.6), phi = rand() * Math.PI * 2, h = v3(Math.cos(phi), 0, Math.sin(phi));
    const p0 = trunkC(y).addScaledVector(h, trunkR(y) * 0.7), len = rr(0.15, 0.45);
    const dir = h.clone().add(v3(0, -rr(0.05, 0.4), 0)).normalize();
    stubGeos.push(tube(curve([p0, p0.clone().addScaledVector(dir, len * 0.5), p0.clone().addScaledVector(dir, len)]), tt => 0.055 * (1 - tt) + 0.02, 4, 6));
  }
  const twigMat = new THREE.MeshStandardMaterial({ map: barkTex, bumpMap: barkTex, bumpScale: 0.8, vertexColors: true, roughness: 0.9 });
  reg(new THREE.Mesh(mergeGeometries(branchGeos), twigMat), 'branches', { receive: true });
  reg(new THREE.Mesh(mergeGeometries(stubGeos), new THREE.MeshStandardMaterial({ color: '#4a3a2e', map: barkTex, roughness: 1 })), 'branches');
  // buds ("candles") at shoot tips
  const budGeo = new THREE.CylinderGeometry(0.6, 1, 1, 7).translate(0, 0.5, 0);
  const budMesh = new THREE.InstancedMesh(budGeo, new THREE.MeshStandardMaterial({ color: '#d8c4a0', roughness: 0.8 }), buds.length);
  buds.forEach((b, i) => { Q.setFromUnitVectors(UP, b.d.clone().normalize()); M.compose(b.p, Q, S.set(b.r, b.len, b.r)); budMesh.setMatrixAt(i, M); });
  budMesh.frustumCulled = false;
  reg(budMesh, 'branches');

  // ═════════════════════════════════════════════════════════════════════════
  //  NEEDLES: fascicles of exactly three, 15-20 cm long, slender and drooping,
  //  clustered in brush-like tufts at shoot ends. Each needle is a triangular
  //  prism because three needles together make one cylinder.
  // ═════════════════════════════════════════════════════════════════════════
  const nMats = [], nCols = [];
  function addTuft(tf) {
    const { p, size, F } = tf; const d = tf.d.clone().normalize();
    const a = new THREE.Vector3().crossVectors(d, Math.abs(d.y) < 0.9 ? UP : XA).normalize();
    const b = new THREE.Vector3().crossVectors(d, a);
    for (let k = 0; k < F; k++) {
      const f = F > 1 ? k / (F - 1) : 1;
      const base = p.clone().addScaledVector(d, -0.7 * size * (1 - f));
      const th = k * 2.39996 + rr(-0.2, 0.2);
      const radv = a.clone().multiplyScalar(Math.cos(th)).addScaledVector(b, Math.sin(th));
      const al = rad(lerp(60, 24, f) + rr(-7, 7));
      const fd = d.clone().multiplyScalar(Math.cos(al)).addScaledVector(radv, Math.sin(al));
      fd.y -= 0.30; fd.normalize();
      const u = new THREE.Vector3().crossVectors(fd, Math.abs(fd.y) < 0.9 ? UP : XA).normalize();
      const w = new THREE.Vector3().crossVectors(fd, u);
      const len = 0.82 * size * rr(0.85, 1.15);
      for (let m = 0; m < 3; m++) {
        const be = th + m * 2.0944;
        _d.copy(fd).addScaledVector(u, Math.cos(be) * 0.075).addScaledVector(w, Math.sin(be) * 0.075).normalize();
        Q.setFromUnitVectors(UP, _d);
        nMats.push(new THREE.Matrix4().compose(base, Q, S.set(1, len, 1)));
        nCols.push(new THREE.Color().setHSL(0.255 + rr(-0.02, 0.02), 0.42 + rr(-0.08, 0.06), 0.27 + 0.08 * f + rr(-0.035, 0.035), SRGB));
      }
    }
  }
  tufts.forEach(addTuft);
  const needleGeo = new THREE.CylinderGeometry(0.0045, 0.014, 1, 3, 1).translate(0, 0.5, 0);
  const needleMat = new THREE.MeshStandardMaterial({ roughness: 0.62 });
  const needles = new THREE.InstancedMesh(needleGeo, needleMat, nMats.length);
  nMats.forEach((m, i) => { needles.setMatrixAt(i, m); needles.setColorAt(i, nCols[i]); });
  needles.frustumCulled = false;
  reg(needles, 'needles', { pick: false });
  const tuftCenters = tufts.map(tf => tf.p.clone().addScaledVector(tf.d.clone().normalize(), -0.25 * tf.size));
  const needleProxy = proxy(tuftCenters, 0.62, 'needles');

  // ═════════════════════════════════════════════════════════════════════════
  //  CONES: mature seed cones are ovoid, 5-9 cm, in clusters of 2-3,
  //  hanging and persisting on the branch. Scales follow golden-angle
  //  phyllotaxis. Male pollen cones cluster at the base of new shoots;
  //  first-year female conelets sit at the very tips of upper shoots.
  // ═════════════════════════════════════════════════════════════════════════
  const sMats = [], sCols = [], coreMats = [], coneCenters = [], clusters = [];
  function buildCone(base, axis, Lc) {
    axis = axis.clone().normalize();
    const e1 = new THREE.Vector3().crossVectors(axis, Math.abs(axis.y) < 0.95 ? UP : XA).normalize();
    const e2 = new THREE.Vector3().crossVectors(axis, e1);
    const Rf = s => 0.19 * Math.pow(Math.sin(Math.PI * (s * 0.9 + 0.06)), 0.7) * (1 - 0.42 * s);
    const N = 62;
    for (let k = 0; k < N; k++) {
      const s = (k + 0.5) / N, phi = k * 2.39996, R = Rf(s);
      const radial = e1.clone().multiplyScalar(Math.cos(phi)).addScaledVector(e2, Math.sin(phi));
      const pos = base.clone().addScaledVector(axis, s * Lc).addScaledVector(radial, R * 0.92);
      const yA = radial.clone().addScaledVector(axis, -0.5).normalize();
      const zA = axis.clone().addScaledVector(radial, 0.5).normalize();
      const xA = new THREE.Vector3().crossVectors(yA, zA).normalize();
      const sz = 0.45 + 0.75 * clamp(R / 0.19, 0, 1);
      M.makeBasis(xA, yA, zA).scale(S.set(0.085 * sz, 0.028, 0.072 * sz)).setPosition(pos);
      sMats.push(M.clone());
      sCols.push(new THREE.Color().setHSL(0.07 + rr(-0.012, 0.012), 0.38, 0.17 + 0.1 * rand(), SRGB));
    }
    Q.setFromUnitVectors(UP, axis);
    coreMats.push(new THREE.Matrix4().compose(base.clone().addScaledVector(axis, Lc * 0.47), Q, S.set(0.135, Lc * 0.48, 0.135)));
    const center = base.clone().addScaledVector(axis, Lc * 0.5);
    coneCenters.push(center);
    return center;
  }
  // pick well-spread sites in the middle crown
  const candidates = branchletSites.filter(s => s.t > 0.12 && s.t < 0.8).sort(() => rand() - 0.5);
  const sites = [];
  for (const s of candidates) {
    const p = s.c.getPointAt(0.25);
    if (sites.every(o => o.p.distanceTo(p) > 1.6)) sites.push({ p, h: s.h });
    if (sites.length >= 13) break;
  }
  sites.forEach(site => {
    const n = rand() < 0.5 ? 2 : 3, members = [];
    for (let i = 0; i < n; i++) {
      const axis = site.h.clone().multiplyScalar(0.55).add(v3(0, -0.85, 0)).add(v3(rr(-0.25, 0.25), rr(-0.1, 0.1), rr(-0.25, 0.25)));
      const base = site.p.clone().add(v3(rr(-0.12, 0.12), rr(-0.05, 0.05), rr(-0.12, 0.12)));
      members.push(buildCone(base, axis, rr(0.6, 0.75)));
    }
    const center = members.reduce((a, b) => a.add(b), new THREE.Vector3()).multiplyScalar(1 / n);
    clusters.push({ center, members });
  });
  const coneScaleMat = new THREE.MeshStandardMaterial({ roughness: 0.85 });
  const coneScales = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 7, 5), coneScaleMat, sMats.length);
  sMats.forEach((m, i) => { coneScales.setMatrixAt(i, m); coneScales.setColorAt(i, sCols[i]); });
  coneScales.frustumCulled = false;
  reg(coneScales, 'cones', { pick: false });
  const coneCores = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 14, 10), new THREE.MeshStandardMaterial({ color: '#3b2416', roughness: 0.9 }), coreMats.length);
  coreMats.forEach((m, i) => coneCores.setMatrixAt(i, m));
  coneCores.frustumCulled = false;
  reg(coneCores, 'cones', { pick: false });

  // male pollen cones
  const maleMats = [], maleCenters = [];
  tufts.filter(tf => tf.kind !== 'leader' && tf.kind !== 'old' && tf.t < 0.45).sort(() => rand() - 0.5).slice(0, 9).forEach(tf => {
    const d = tf.d.clone().normalize();
    const a = new THREE.Vector3().crossVectors(d, Math.abs(d.y) < 0.9 ? UP : XA).normalize(), b = new THREE.Vector3().crossVectors(d, a);
    const base = tf.p.clone().addScaledVector(d, -0.62 * tf.size);
    for (let k = 0; k < 14; k++) {
      const th = k * 2.39996, radv = a.clone().multiplyScalar(Math.cos(th)).addScaledVector(b, Math.sin(th));
      const dir = d.clone().multiplyScalar(0.45).addScaledVector(radv, 0.85).add(v3(0, -0.1, 0)).normalize();
      const pos = base.clone().addScaledVector(d, -0.12 * k / 14).addScaledVector(radv, 0.03).addScaledVector(dir, 0.06);
      Q.setFromUnitVectors(UP, dir);
      maleMats.push(new THREE.Matrix4().compose(pos, Q, S.set(1, 1, 1)));
    }
    maleCenters.push(base);
  });
  const maleMesh = new THREE.InstancedMesh(new THREE.CapsuleGeometry(0.028, 0.09, 2, 6), new THREE.MeshStandardMaterial({ color: '#d9ad36', roughness: 0.7 }), maleMats.length);
  maleMats.forEach((m, i) => maleMesh.setMatrixAt(i, m));
  maleMesh.frustumCulled = false;
  reg(maleMesh, 'cones', { pick: false });

  // first-year female conelets, reddish, upright at upper shoot tips
  const femCenters = [];
  const femMesh = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 12, 9), new THREE.MeshStandardMaterial({ color: '#8a3b55', roughness: 0.6 }), 6);
  tufts.filter(tf => tf.kind === 'tip' || tf.kind === 'shoot').sort((a, b) => b.p.y - a.p.y).slice(0, 6).forEach((tf, i) => {
    const d = tf.d.clone().normalize(), pos = tf.p.clone().addScaledVector(d, 0.1);
    Q.setFromUnitVectors(UP, d); femMesh.setMatrixAt(i, M.compose(pos, Q, S.set(0.07, 0.13, 0.07)));
    femCenters.push(pos);
  });
  femMesh.frustumCulled = false;
  reg(femMesh, 'cones', { pick: false });
  const coneProxyCenters = [...coneCenters, ...maleCenters, ...femCenters];
  const coneProxy = proxy(coneProxyCenters, 0.34, 'cones');

  // ═════════════════════════════════════════════════════════════════════════
  //  ROOTS: a taproot driving down, a shallow ring of long laterals,
  //  oblique sinkers, fine absorbing roots and a mycorrhizal mantle.
  // ═════════════════════════════════════════════════════════════════════════
  const rootGeos = [], fineGeos = [], fineClusters = [], mycoPts = [], hyphae = [];
  function fineCluster(c, dir, n) {
    dir = dir.clone().normalize(); fineClusters.push({ c: c.clone(), dir });
    for (let k = 0; k < n; k++) {
      const d = dir.clone().add(v3(rr(-1, 1), rr(-1, 0.6), rr(-1, 1)).multiplyScalar(0.9)).normalize();
      const len = rr(0.25, 0.6), end = c.clone().addScaledVector(d, len);
      const mid = c.clone().addScaledVector(d, len * 0.5).add(v3(rr(-0.06, 0.06), rr(-0.06, 0.06), rr(-0.06, 0.06)));
      fineGeos.push(tube(curve([c.clone(), mid, end]), t => 0.016 * (1 - t) + 0.004, 5, 3));
      for (let j = 0; j < 3; j++) mycoPts.push(end.clone().add(v3(rr(-0.07, 0.07), rr(-0.07, 0.07), rr(-0.07, 0.07))));
      for (let j = 0; j < 3; j++) { const a = end.clone().add(v3(rr(-0.04, 0.04), rr(-0.04, 0.04), rr(-0.04, 0.04))); hyphae.push(a, a.clone().add(v3(rr(-0.22, 0.22), rr(-0.22, 0.22), rr(-0.22, 0.22)))); }
    }
    return fineClusters.length - 1;
  }
  const tapCurve = curve([v3(0, -0.25, 0), v3(0.08, -1.6, 0.05), v3(0.22, -3.3, -0.08), v3(0.12, -5.0, 0.15), v3(0.28, -6.5, 0.1)]);
  rootGeos.push(tube(tapCurve, t => 0.40 * Math.pow(1 - t, 1.25) + 0.02, 44, 10, { uRep: 2, vRep: 0.6 }));
  fineCluster(tapCurve.getPointAt(1), v3(0, -1, 0), 9);
  const laterals = [];
  for (let i = 0; i < 9; i++) {
    const psi = rad(i * 40 + rr(-12, 12)), h = v3(Math.cos(psi), 0, Math.sin(psi)), sd = v3(-h.z, 0, h.x);
    const L = rr(5.5, 8.8), drop = rr(0.6, 1.6), pts = [];
    for (let s = 0; s <= 1.0001; s += 0.2) pts.push(h.clone().multiplyScalar(0.3 + L * s).addScaledVector(sd, Math.sin(s * 4 + i) * 0.55 * s).add(v3(0, -0.32 - s * drop - 0.28 * Math.sin(s * 6 + i) * s, 0)));
    const c = curve(pts);
    rootGeos.push(tube(c, t => 0.30 * Math.pow(1 - t, 1.4) + 0.018, 40, 8, { vRep: 0.6 }));
    const endIdx = fineCluster(c.getPointAt(1), c.getTangentAt(1), 10);
    laterals.push({ c, psi, endIdx });
    for (let m = 0; m < 4; m++) {
      const s0 = rr(0.25, 0.85), q = c.getPointAt(s0), T = c.getTangentAt(s0);
      const side = new THREE.Vector3().crossVectors(T, UP).normalize().multiplyScalar(m % 2 ? 1 : -1);
      const dir = T.clone().multiplyScalar(0.5).add(side).add(v3(0, -rr(0.2, 0.8), 0)).normalize(), len = rr(1.2, 2.6);
      const c2 = curve([q.clone(), q.clone().addScaledVector(dir, len * 0.5).add(v3(rr(-0.15, 0.15), rr(-0.2, 0.05), rr(-0.15, 0.15))), q.clone().addScaledVector(dir, len).add(v3(0, -0.25, 0))]);
      rootGeos.push(tube(c2, t => 0.075 * (1 - t) + 0.01, 12, 5, { vRep: 0.6 }));
      fineCluster(c2.getPointAt(1), c2.getTangentAt(1), 7);
    }
    if (i % 3 === 0) {
      const q = c.getPointAt(0.35);
      const c3 = curve([q.clone(), q.clone().add(v3(rr(-0.3, 0.3), -1.3, rr(-0.3, 0.3))), q.clone().add(v3(rr(-0.4, 0.4), -2.8, rr(-0.4, 0.4)))]);
      rootGeos.push(tube(c3, t => 0.09 * (1 - t) + 0.012, 14, 6));
      fineCluster(c3.getPointAt(1), v3(0, -1, 0), 7);
    }
  }
  reg(new THREE.Mesh(mergeGeometries(rootGeos), new THREE.MeshStandardMaterial({ color: '#8a5d3c', map: barkTex, roughness: 0.92 })), 'roots');
  reg(new THREE.Mesh(mergeGeometries(fineGeos), new THREE.MeshStandardMaterial({ color: '#c09a72', roughness: 0.9 })), 'roots');
  const myco = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.028, 0), new THREE.MeshStandardMaterial({ color: '#f2ead6', roughness: 0.7 }), mycoPts.length);
  mycoPts.forEach((p, i) => { M.makeTranslation(p.x, p.y, p.z); myco.setMatrixAt(i, M); });
  myco.frustumCulled = false;
  reg(myco, 'roots', { pick: false, cast: false });
  const hyphaMat = new THREE.LineBasicMaterial({ color: '#f7f1e3', transparent: true, opacity: 0.65 });
  hyphaMat.userData.alwaysT = true;
  reg(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(hyphae), hyphaMat), 'roots', { pick: false, cast: false });

  // ═════════════════════════════════════════════════════════════════════════
  //  GROUND: a soil block with one quadrant cut away, so roots can be seen
  //  in place. The cut faces show a ferralitic soil profile.
  // ═════════════════════════════════════════════════════════════════════════
  const GR = 14, GD = 7.2;
  const grassMat = new THREE.MeshStandardMaterial({ map: tex(groundCanvas()), roughness: 1, transparent: true, opacity: 1 });
  const grass = new THREE.Mesh(new THREE.CircleGeometry(GR, 96, 0, Math.PI * 1.5).rotateX(-Math.PI / 2), grassMat);
  grass.receiveShadow = true; scene.add(grass);
  const soilTex = tex(soilCanvas());
  const soilWallTex = soilTex.clone(); soilWallTex.repeat.set(6, 1); soilWallTex.needsUpdate = true;
  const soilFaceMat = new THREE.MeshStandardMaterial({ map: soilTex, roughness: 1, transparent: true, opacity: 0.55, depthWrite: false, side: THREE.DoubleSide });
  const soilWallMat = new THREE.MeshStandardMaterial({ map: soilWallTex, roughness: 1, transparent: true, opacity: 0.4, depthWrite: false, side: THREE.DoubleSide });
  const soilMats = [soilFaceMat, soilWallMat];
  soilMats.forEach(m => { m.userData.baseOpacity = m.opacity; });
  scene.add(new THREE.Mesh(new THREE.CylinderGeometry(GR, GR, GD, 96, 1, true, Math.PI / 2, Math.PI * 1.5).translate(0, -GD / 2, 0), soilWallMat));
  scene.add(new THREE.Mesh(new THREE.PlaneGeometry(GR, GD).translate(GR / 2, -GD / 2, 0), soilFaceMat));
  scene.add(new THREE.Mesh(new THREE.PlaneGeometry(GR, GD).rotateY(-Math.PI / 2).translate(0, -GD / 2, GR / 2), soilFaceMat));
  scene.add(new THREE.Mesh(new THREE.CircleGeometry(GR, 96, 0, Math.PI * 1.5).rotateX(-Math.PI / 2).translate(0, -GD, 0), soilWallMat));

  // ═════════════════════════════════════════════════════════════════════════
  //  MAGNIFIED INSETS (shown beside the focus, always on top)
  // ═════════════════════════════════════════════════════════════════════════
  // Trunk cross-section: outer bark, inner bark, cambium, sapwood, heartwood, pith, resin ducts.
  const DISC_R = 1.2, DISC_H = 0.28, RT = 512;
  const discPolar = {};     // canvas polar positions reused as 3D anchors
  function ringCanvas() {
    const [c, g] = cnv(RT, RT), m = RT / 2, R = RT / 2 - 2;
    const ring = (r, fill) => { g.fillStyle = fill; g.beginPath(); g.arc(m, m, r, 0, Math.PI * 2); g.fill(); };
    ring(R, '#3d2418');
    g.strokeStyle = '#1e120b'; g.lineWidth = 2;
    for (let i = 0; i < 70; i++) { const a = rand() * Math.PI * 2, r0 = R * rr(0.89, 0.93); g.beginPath(); g.moveTo(m + Math.cos(a) * r0, m + Math.sin(a) * r0); g.lineTo(m + Math.cos(a + rr(-0.03, 0.03)) * R, m + Math.sin(a + rr(-0.03, 0.03)) * R); g.stroke(); }
    ring(R * 0.88, '#8a4f2d');
    ring(R * 0.845, '#bfcf6c');
    ring(R * 0.835, '#ecd49f');
    const HW = 0.55, rings = 24;
    for (let k = rings; k >= 1; k--) {
      const r = R * 0.835 * Math.pow(k / rings, 0.85);
      g.strokeStyle = r > R * HW ? 'rgba(190,150,90,0.85)' : 'rgba(120,64,34,0.9)'; g.lineWidth = r > R * HW ? 2 : 2.4;
      if (Math.abs(r - R * HW) < R * 0.04) { g.fillStyle = '#b9784a'; g.beginPath(); g.arc(m, m, R * HW, 0, Math.PI * 2); g.fill(); }
      g.beginPath();
      for (let a = 0; a <= Math.PI * 2 + 0.01; a += 0.05) { const rw = r * (1 + 0.012 * Math.sin(a * 3 + k)); a === 0 ? g.moveTo(m + Math.cos(a) * rw, m + Math.sin(a) * rw) : g.lineTo(m + Math.cos(a) * rw, m + Math.sin(a) * rw); }
      g.closePath(); g.stroke();
    }
    ring(R * 0.02, '#4a2d18');
    g.fillStyle = '#5a2e12';
    for (let i = 0; i < 46; i++) { const r = R * rr(0.08, 0.8), a = rand() * Math.PI * 2; g.beginPath(); g.arc(m + Math.cos(a) * r, m + Math.sin(a) * r, 2.2, 0, 7); g.fill(); }
    const P = (rf, deg) => ({ x: m + Math.cos(rad(deg)) * R * rf, y: m + Math.sin(rad(deg)) * R * rf });
    discPolar.bark = P(0.94, 320); discPolar.cambium = P(0.84, 30); discPolar.sapwood = P(0.7, 130);
    discPolar.heartwood = P(0.28, 200); discPolar.resinduct = P(0.45, 250);
    const rd = discPolar.resinduct; g.fillStyle = '#4a2208'; g.beginPath(); g.arc(rd.x, rd.y, 4.5, 0, 7); g.fill();
    g.strokeStyle = '#f3d68a'; g.lineWidth = 1.5; g.stroke();
    return c;
  }
  // CylinderGeometry cap UVs, after rotateX(+90deg): local x = (v-0.5)*2r, local y = -(u-0.5)*2r
  const discLocal = ({ x, y }) => { const u = x / RT, v = 1 - y / RT; return v3((v - 0.5) * 2 * DISC_R, -(u - 0.5) * 2 * DISC_R, DISC_H / 2 + 0.01); };
  function makeDisc() {
    const g = new THREE.Group();
    const ringTex = tex(ringCanvas()); ringTex.wrapS = ringTex.wrapT = THREE.ClampToEdgeWrapping;
    const geo = new THREE.CylinderGeometry(DISC_R, DISC_R, DISC_H, 72, 1).rotateX(Math.PI / 2);
    const side = new THREE.MeshStandardMaterial({ map: barkTex, color: '#7a4a30', roughness: 0.95 });
    const face = new THREE.MeshStandardMaterial({ map: ringTex, roughness: 0.8 });
    g.add(new THREE.Mesh(geo, [side, face, face]));
    const pts = {}; Object.keys(discPolar).forEach(k => { pts[k] = discLocal(discPolar[k]); });
    g.userData = { lens: 1.55, tilt: new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.3, 0.38, 0)), label: { vi: 'Lát cắt ngang thân', en: 'Trunk cross-section' }, labelAt: v3(0, -1.45, 0), pts };
    return g;
  }
  // One fascicle of three needles, magnified: dwarf shoot, papery sheath, three triangular needles.
  function makeFascicle() {
    const g = new THREE.Group(), spin = new THREE.Group(); g.add(spin);
    const nm = new THREE.MeshStandardMaterial({ color: '#5f8f3c', roughness: 0.55, flatShading: true });
    spin.add(new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.036, 0.14, 10).translate(0, -0.86, 0), new THREE.MeshStandardMaterial({ color: '#6b4a30', roughness: 1 })));
    spin.add(new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.052, 0.3, 14).translate(0, -0.66, 0), new THREE.MeshStandardMaterial({ color: '#9a7a52', roughness: 1 })));
    for (let m = 0; m < 3; m++) {
      const a = m * 2.0944 + 0.3, o = v3(Math.cos(a), 0, Math.sin(a));
      const pts = [v3(0, -0.62, 0).addScaledVector(o, 0.016), v3(0, -0.1, 0).addScaledVector(o, 0.05), v3(0, 0.45, 0).addScaledVector(o, 0.13), v3(0, 0.9, 0).addScaledVector(o, 0.27).add(v3(0, -0.06, 0))];
      spin.add(new THREE.Mesh(tube(curve(pts), t => 0.026 * (1 - t * 0.82), 40, 3), nm));
    }
    g.userData = { lens: 1.2, spin, label: { vi: 'Bó 3 lá kim, phóng to', en: 'Bundle of 3 needles, enlarged' }, labelAt: v3(0, 1.22, 0), labelUp: true, pts: { fascicle: v3(0, -0.3, 0.05), sheath: v3(0.055, -0.66, 0.05) } };
    return g;
  }
  // Needle cross-section: a 120-degree sector, because three needles fit together as a cylinder.
  const SEC_R = 0.42;
  function sectionCanvas() {
    const S2 = 512, [c, g] = cnv(S2, S2), R = SEC_R;
    g.setTransform(S2 / (2 * R), 0, 0, -S2 / (2 * R), S2 / 2, S2 / 2);   // draw in shape coordinates
    const sector = (k) => { g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, R * k, rad(30), rad(150)); g.closePath(); };
    g.fillStyle = '#5c9a3c'; g.fillRect(-R, -R, 2 * R, 2 * R);
    sector(1); g.fillStyle = '#2d5a22'; g.fill();
    g.save(); g.translate(0, R * 0.05); sector(0.9); g.fillStyle = '#6aa842'; g.fill(); g.restore();
    g.fillStyle = 'rgba(200,235,150,0.55)';
    for (let i = 0; i < 260; i++) { const a = rad(rr(36, 144)), r = R * rr(0.12, 0.84); g.beginPath(); g.arc(Math.cos(a) * r, Math.sin(a) * r, R * 0.018, 0, 7); g.fill(); }
    g.beginPath(); g.ellipse(0, R * 0.47, R * 0.17, R * 0.15, 0, 0, 7); g.fillStyle = '#dfe9ad'; g.fill(); g.lineWidth = R * 0.012; g.strokeStyle = '#a89a3e'; g.stroke();
    g.fillStyle = '#7a6a2a'; [-1, 1].forEach(s => { g.beginPath(); g.ellipse(s * R * 0.055, R * 0.47, R * 0.045, R * 0.06, 0, 0, 7); g.fill(); });
    [[0.68, 50], [0.68, 130], [0.82, 90]].forEach(([rf, d]) => {
      g.beginPath(); g.arc(Math.cos(rad(d)) * R * rf, Math.sin(rad(d)) * R * rf, R * 0.05, 0, 7);
      g.fillStyle = '#f5e7a6'; g.fill(); g.lineWidth = R * 0.014; g.strokeStyle = '#6b4b1a'; g.stroke();
    });
    g.fillStyle = '#16290f';
    for (let a = 34; a <= 146; a += 6) { g.beginPath(); g.arc(Math.cos(rad(a)) * R * 0.955, Math.sin(rad(a)) * R * 0.955, R * 0.016, 0, 7); g.fill(); }
    [30, 150].forEach(d => { for (let f = 0.16; f < 0.95; f += 0.09) { const x = Math.cos(rad(d)) * R * f, y = Math.sin(rad(d)) * R * f, nx = Math.cos(rad(d + (d === 30 ? 90 : -90))) * R * 0.035; g.beginPath(); g.arc(x + nx, y + Math.sin(rad(d + (d === 30 ? 90 : -90))) * R * 0.035, R * 0.016, 0, 7); g.fill(); } });
    return c;
  }
  function makeSection() {
    const R = SEC_R, sh = new THREE.Shape();
    sh.moveTo(0, 0); sh.absarc(0, 0, R, rad(30), rad(150), false); sh.lineTo(0, 0);
    const geo = new THREE.ExtrudeGeometry(sh, { depth: 0.07, bevelEnabled: false, curveSegments: 32 });
    geo.translate(0, -R * 0.5, -0.035);
    const t = tex(sectionCanvas()); t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
    t.repeat.set(1 / (2 * R), 1 / (2 * R)); t.offset.set(0.5, 0.5);
    const g = new THREE.Group();
    g.add(new THREE.Mesh(geo, [new THREE.MeshStandardMaterial({ map: t, roughness: 0.7 }), new THREE.MeshStandardMaterial({ color: '#2d5a22', roughness: 0.7 })]));
    const at = (rf, d) => v3(Math.cos(rad(d)) * R * rf, Math.sin(rad(d)) * R * rf - R * 0.5, 0.045);
    g.userData = { lens: 0.62, tilt: new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.25, 0.3, 0)), label: { vi: 'Tiết diện lá kim', en: 'Needle cross-section' }, labelAt: v3(0, -0.6, 0),
      pts: { crosssection: at(0.47, 90), stomata: at(0.955, 70), resincanal: at(0.68, 50) } };
    return g;
  }
  // Winged seeds released from the mature cone.
  function makeSeeds() {
    const g = new THREE.Group(), spin = new THREE.Group(); g.add(spin);
    const sh = new THREE.Shape();
    sh.moveTo(0, -0.035); sh.bezierCurveTo(0.12, -0.06, 0.3, -0.02, 0.34, 0.03); sh.bezierCurveTo(0.26, 0.07, 0.1, 0.06, 0, 0.035); sh.lineTo(0, -0.035);
    const wingGeo = new THREE.ShapeGeometry(sh, 12);
    const wm = new THREE.MeshStandardMaterial({ color: '#d1ab6c', roughness: 0.8, side: THREE.DoubleSide, transparent: true, opacity: 0.92 });
    const bm = new THREE.MeshStandardMaterial({ color: '#3f2a1c', roughness: 0.7 });
    [[-0.2, 0.12, 0.3], [0.05, -0.12, -0.5], [-0.05, 0.3, 1.9]].forEach(([x, y, r]) => {
      const s = new THREE.Group();
      const body = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 8), bm); body.scale.set(0.055, 0.035, 0.025); s.add(body);
      const w = new THREE.Mesh(wingGeo, wm); w.position.x = 0.02; s.add(w);
      s.position.set(x, y, 0); s.rotation.set(0.3, 0.2, r); spin.add(s);
    });
    g.scale.setScalar(1.2);
    g.userData = { lens: 0.62, spin, label: { vi: 'Hạt có cánh', en: 'Winged seeds' }, labelAt: v3(0, -0.55, 0), pts: { seeds: v3(-0.05, 0.05, 0) } };
    return g;
  }
  const INSETS = { disc: makeDisc(), fascicle: makeFascicle(), section: makeSection(), seeds: makeSeeds() };
  // default focus points
  const horiz = p => Math.hypot(p.x, p.z);
  const defTuftIdx = (() => {
    let best = -1, bd = -1;
    tufts.forEach((tf, i) => { if (tf.kind === 'tip' && tf.t > 0.25 && tf.t < 0.6 && horiz(tf.p) > bd) { bd = horiz(tf.p); best = i; } });
    return best < 0 ? 0 : best;
  })();
  const defCluster = clusters.filter(c => c.center.y > 12.5 && c.center.y < 19.5).sort((a, b) => horiz(b.center) - horiz(a.center))[0] || clusters[0];
  const latBest = laterals.slice().sort((a, b) => Math.abs(Math.atan2(Math.sin(a.psi - Math.PI / 4), Math.cos(a.psi - Math.PI / 4))) - Math.abs(Math.atan2(Math.sin(b.psi - Math.PI / 4), Math.cos(b.psi - Math.PI / 4))))[0];
  const midSite = branchletSites.filter(s => s.t > 0.3 && s.t < 0.6).sort((a, b) => horiz(b.q) - horiz(a.q))[0] || branchletSites[0];
  const tipBud = buds.filter(b => !b.apical && b.p.y > 14 && b.p.y < 20).sort((a, b) => horiz(b.p) - horiz(a.p))[0] || buds[0];

  // anchor = where the marker points, dist = camera distance, az = which side to view from
  const SUB = {
    taproot:      { get: () => tapCurve.getPointAt(0.5), dist: 8, elev: 4, az: 'wedge' },
    lateral:      { get: () => latBest.c.getPointAt(0.45), dist: 6.5, elev: 8, az: 'wedge' },
    fineroots:    { get: () => fineClusters[latBest.endIdx].c, dist: 2.6, elev: 10, az: 'wedge' },
    mycorrhiza:   { get: () => fineClusters[latBest.endIdx].c.clone().add(v3(0, 0.08, 0)), dist: 1.6, elev: 10, az: 'wedge' },
    bark:         { get: insetPoint('disc', 'bark'), dist: 5.2, az: 'cur', inset: true },
    cambium:      { get: insetPoint('disc', 'cambium'), dist: 4.8, az: 'cur', inset: true },
    sapwood:      { get: insetPoint('disc', 'sapwood'), dist: 5.0, az: 'cur', inset: true },
    heartwood:    { get: insetPoint('disc', 'heartwood'), dist: 5.0, az: 'cur', inset: true },
    resinduct:    { get: insetPoint('disc', 'resinduct'), dist: 4.4, az: 'cur', inset: true },
    whorl:        { get: () => trunkC(whorlYs[Math.floor(whorlYs.length * 0.35)]), dist: 9, elev: 4, az: 'cur' },
    branchlet:    { get: () => midSite.c.getPointAt(0.5), dist: 3.4, elev: 8, az: 'out' },
    apicalbud:    { get: () => topP.clone().add(v3(0, 0.35, 0)), dist: 3.2, elev: 16, az: 'cur' },
    budscales:    { get: () => tipBud.p.clone().addScaledVector(tipBud.d.clone().normalize(), tipBud.len * 0.6), dist: 2.2, elev: 10, az: 'out' },
    fascicle:     { get: insetPoint('fascicle', 'fascicle'), dist: 4.2, az: 'cur', inset: true },
    sheath:       { get: insetPoint('fascicle', 'sheath'), dist: 3.0, az: 'cur', inset: true },
    crosssection: { get: insetPoint('section', 'crosssection'), dist: 2.4, az: 'cur', inset: true },
    stomata:      { get: insetPoint('section', 'stomata'), dist: 2.1, az: 'cur', inset: true },
    resincanal:   { get: insetPoint('section', 'resincanal'), dist: 2.1, az: 'cur', inset: true },
    malecone:     { get: () => maleCenters[0], dist: 2.1, elev: 6, az: 'out' },
    femalecone:   { get: () => femCenters[0], dist: 2.2, elev: 12, az: 'out' },
    maturecone:   { get: () => defCluster.members[0], dist: 2.4, elev: 4, az: 'out' },
    seeds:        { get: insetPoint('seeds', 'seeds'), dist: 2.6, az: 'cur', inset: true }
  };

  function focus(g, point) {
    if (g === 'roots') {
      const T = v3(1.8, -2.4, 1.8); flyTo(T, poseFrom(T, 18, 8, WEDGE));
    } else if (g === 'trunk') {
      const T = trunkC(3.2), az = currentAz(), right = rightOf(T, poseFrom(T, 11, 6, az));
      const tgt = T.clone().addScaledVector(right, 1.3);
      flyTo(tgt, poseFrom(tgt, 11, 6, az));
      showInset('disc', T.clone().addScaledVector(right, 2.9).add(v3(0, 0.3, 0)), T.clone().addScaledVector(right, trunkR(3.2)));
    } else if (g === 'branches') {
      const T = v3(0, 16.5, 0); flyTo(T, poseFrom(T, 26, 14, currentAz()));
    } else if (g === 'needles') {
      let idx = defTuftIdx;
      if (point) { let bd = Infinity; tuftCenters.forEach((c, i) => { const d = c.distanceToSquared(point); if (d < bd) { bd = d; idx = i; } }); }
      const T = tuftCenters[idx], az = outwardAz(T), right = rightOf(T, poseFrom(T, 7.2, 8, az));
      const tgt = T.clone().addScaledVector(right, 1.1).add(v3(0, -0.2, 0));
      flyTo(tgt, poseFrom(tgt, 7.2, 8, az));
      showInset('fascicle', T.clone().addScaledVector(right, 2.0).add(v3(0, 0.75, 0)), T);
      showInset('section', T.clone().addScaledVector(right, 2.0).add(v3(0, -1.55, 0)), T);
    } else if (g === 'cones') {
      let cl = defCluster;
      if (point) cl = clusters.slice().sort((a, b) => a.center.distanceToSquared(point) - b.center.distanceToSquared(point))[0];
      const T = (point && cl.center.distanceTo(point) > 1.2) ? point.clone() : cl.center;
      const az = outwardAz(T), right = rightOf(T, poseFrom(T, 4.4, 4, az));
      const tgt = T.clone().addScaledVector(right, 0.6);
      flyTo(tgt, poseFrom(tgt, 4.6, 4, az));
      showInset('seeds', T.clone().addScaledVector(right, 1.4).add(v3(0, 0.2, 0)), T);
    }
  }
  return { SUB, INSETS, focus, grassMat, soilMats, home: { t: v3(0, 10.2, 0), d: 54, e: 10 },
    near: [[needleProxy, tuftCenters], [coneProxy, coneProxyCenters]] };
}
