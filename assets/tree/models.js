// The five broadleaved species. Each function returns the model that viewer.js displays.
import { broad } from './broad.js';

const sinw = (W, p = 1, q = 1) => t => W * Math.pow(Math.sin(Math.PI * Math.pow(Math.min(1, Math.max(0, t)), p)), q);
const MUD = { wet: true, top: ['#7d7362', '#6a6152', '#8e8472', '#5d5548', '#97907f', '#746b5a'], bands: [[0, .035, '#8a7558'], [.035, .16, '#5e564a'], [.16, .55, '#434743'], [.55, 1, '#363b3b']], stones: 60 };
const T = (vi, en) => ({ vi, en });

/* ───────────────── Rhizophora apiculata, Đước đôi ───────────────── */
export function duoc(ctx) {
  const K = broad(ctx), { v3, rr, rand, tube, curve, rod, ball, lathe, blade, put, frame, C, reg, proxy, mergeGeometries, THREE, lerp, clamp, UP, GA, rad, small } = K;
  const U = 1.55, H = 19;
  const barkT = K.bark({ base: '#8b867c', dark: '#4b463e', light: '#b9b5aa', cracks: 34, crackW: 1.7, rings: 40, lenticels: 160 });
  const at = y => v3(.18 * Math.sin(y * .24), y, .14 * Math.sin(y * .2 + 1)), rT = y => .27 * Math.pow(1 - clamp((y - 2) / (H + 1), 0, 1), .85) * (y < 3.4 ? lerp(.35, 1, clamp((y - 1.1) / 2.3, 0, 1)) : 1) + .02;
  const wood = c => new THREE.MeshStandardMaterial({ map: barkT, bumpMap: barkT, bumpScale: 1.2, color: c, roughness: .95 });
  // the stem is held clear of the mud and tapers to a point below its highest roots
  const tp = []; for (let i = 0; i <= 20; i++) tp.push(at(lerp(1.1, H, i / 20)));
  reg(new THREE.Mesh(tube(curve(tp), (t, P) => rT(P.y), 90, 20, { uRep: 2, vRep: .4, noise: (t, a, P) => .05 * Math.sin(a * 3 + P.y) }), wood('#ffffff')), 'trunk', { receive: true });

  // stilt roots: arches 1 to 3 m up the stem, forking before they land
  const R = K.rootSet(), above = [], land = [], arcs = [];
  const arch = (p0, a, reach, r) => {
    const d = v3(Math.cos(a), 0, Math.sin(a)), sd = v3(-d.z, 0, d.x), k = rr(-.35, .35), pts = [];
    for (let i = 0; i <= 8; i++) { const t = i / 8; pts.push(p0.clone().addScaledVector(d, reach * Math.pow(t, .82)).addScaledVector(sd, k * t * t).setY(p0.y * (1 - Math.pow(t, 2.1)) + .18 * p0.y * t * (1 - t) - .12 * t)); }
    const c = curve(pts); above.push(tube(c, t => r * lerp(1, .74, t) * (t > .93 ? 1.15 : 1), 26, 9, { vRep: .5, uRep: 1 })); land.push([c.getPointAt(1), c.getTangentAt(1), r]); arcs.push(c); return c;
  };
  for (let i = 0; i < 27; i++) {
    const h = lerp(1.5, 5.4, Math.pow(i / 26, .9)), a = i * GA + rr(-.2, .2), p = at(Math.max(h, 1.5)).addScaledVector(v3(Math.cos(a), 0, Math.sin(a)), rT(h) * .5); p.y = h;
    const c = arch(p, a, .5 + h * rr(.62, .86), rr(.085, .115));
    if (h > 2.1) for (let j = 0; j < (rand() < .5 ? 2 : 1); j++) { const q = c.getPointAt(rr(.35, .62)); arch(q, a + rr(-.9, .9), .35 + q.y * rr(.4, .7), rr(.055, .075)); }
  }
  // below the mud: no taproot, only branching anchor roots and a dense fibrous mat
  land.forEach(([p, d, r], i) => {
    p.y = -.02; const c = R.wander(p, d.clone().setY(-1.1), rr(1.1, 2.2), r * .72, { sink: -.12, floor: -3.4 });
    for (let k = 0; k < 4; k++) { const q = c.getPointAt(rr(.12, .95)), e = v3(rr(-1, 1), rr(-.7, .05), rr(-1, 1)), f = R.wander(q, e, rr(.7, 1.5), .028, { side: 4, seg: 8, wob: .35, floor: -3.8 }); R.tuft(f.getPointAt(1), e, 6, .5); R.tuft(f.getPointAt(.5), e, 4, .4); }
    R.tuft(c.getPointAt(1), v3(0, -1, 0), 7, .55);
  });

  // crown: narrow cone, branches strictly in opposite pairs, each pair at right angles to the last
  const G = K.grower([
    { L: 1, n: 3, from: .32, ang: 42, up: .05, wob: .07, opp: true, rr: .5, sh: .3 },
    { L: .42, n: 2, from: .4, ang: 40, up: .07, wob: .09, opp: true, rr: .6 },
    { L: .5, up: .10, wob: .08, tip: .7 }], (P, r, c) => c.set('#9a9186'));
  const limb0 = [];
  for (let i = 0, y = 7.4; y < H - .4; i++, y += rr(.78, 1.05)) { const t = (y - 7.4) / (H - 7.8), a = i * Math.PI / 2 + rr(-.18, .18); for (const h of [0, Math.PI]) { const d = v3(Math.cos(a + h), lerp(.42, 1.25, t), Math.sin(a + h)); limb0.push(G.grow(at(y), d, 4.5 * Math.pow(1 - t, .75) + 1.0, .035 + .085 * (1 - t), 0, a)); } }
  G.grow(at(H), UP, 1.4, .05, 1);
  reg(new THREE.Mesh(mergeGeometries(G.geos), new THREE.MeshStandardMaterial({ map: barkT, vertexColors: true, roughness: .95 })), 'branches', { receive: true });
  // aerial roots let down from the lowest branches
  const aer = []; limb0.slice(0, 7).forEach((c, i) => { const q = c.getPointAt(rr(.3, .7)), len = i % 3 === 1 ? q.y * rr(.35, .6) : q.y + .1, e = v3(q.x + rr(-.2, .2), q.y - len, q.z + rr(-.2, .2)); aer.push(q); above.push(tube(curve([q, q.clone().lerp(e, .5).add(v3(rr(-.12, .12), 0, rr(-.12, .12))), e]), t => .038 * lerp(1, .8, t), 16, 6)); if (len > q.y) { const w = R.wander(e.setY(-.02), v3(rr(-.4, .4), -1, rr(-.4, .4)), 1, .03); R.tuft(w.getPointAt(1), v3(0, -1, 0), 6, .4); } });
  reg(new THREE.Mesh(mergeGeometries(above), wood('#a89a86')), 'roots', { receive: true });
  reg(new THREE.Mesh(mergeGeometries(R.big), new THREE.MeshStandardMaterial({ map: barkT, color: '#c98a58', roughness: .95 })), 'roots');
  reg(new THREE.Mesh(mergeGeometries(R.fine), new THREE.MeshStandardMaterial({ color: '#d9a878', roughness: .95 })), 'roots');

  // leaves: elliptic, leathery, a stiff point at the tip; crowded at the shoot end round a red stipule sheath
  const w = t => .215 * Math.pow(Math.sin(Math.PI * Math.pow(t, .88)), .82) + (t > .97 ? .006 : 0);
  const leafHi = blade({ L: 1, w, m: 22, cols: 6, curl: .10, fold: .16, stalk: .02 });
  const lm = K.leafMat(K.leafTex({ hue: 104, sat: 38, lit: 30, pairs: 11, veinA: .22, mid: '#cfd993', midW: 8 }), '#7c9555', .36);
  const lv = K.leafOut(G.twigs, { mode: 'opp', n: 6, len: .60, from: .34, ang: 60, droop: .02, jit: .1, hue: .29, sat: .42, lit: .50, tipBunch: 1.5 });
  const leaves = K.inst(blade({ L: 1, w, m: 5, cols: 2, curl: .10, fold: .16, stalk: .02 }), lm, lv.ms, lv.cs); reg(leaves, 'needles', { pick: false });
  const tips = G.twigs.map(t => t.c.getPointAt(1)), stip = paintRed();
  function paintRed() { const g = lathe([[0, 0], [.035, .05], [.045, .3], [.03, .7], [0, 1]], '#c03a2c', 8); return g; }
  reg(K.inst(stip, K.organMat(), G.twigs.map(t => frame(t.c.getPointAt(1), t.c.getTangentAt(1), v3(1, 0, 0), .42))), 'needles', { pick: false });
  const lp = proxy(tips, .5, 'needles');

  // paired flowers and hanging propagules on the leafless wood below the leaves
  const calyx = (y, s, out, col) => [0, 1, 2, 3].map(i => put(blade({ L: .30 * s, w: t => .085 * s * (1 - t * .9) + .002, m: 4, cols: 2, curl: -.25, fold: .3, color: (t, u, c) => c.set(col) }), v3(0, y, 0), v3(Math.cos(i * Math.PI / 2) * out, 1, Math.sin(i * Math.PI / 2) * out), v3(-Math.cos(i * Math.PI / 2), .2, -Math.sin(i * Math.PI / 2))));
  function flowers() {
    const g = [rod([v3(0, -.75, 0), v3(.01, -.5, 0), v3(0, -.22, 0)], .055, .06, '#6e6455')];
    for (const s of [-1, 1]) {
      const p = [rod([v3(0, 0, 0), v3(0, .07, 0)], .05, .07, '#8a7a5c'), lathe([[0, .04], [.08, .06], [.115, .16], [.11, .24], [0, .25]], '#a8a34a', 14), ...calyx(.2, 1.1, .85, '#d3c35c')];
      for (let i = 0; i < 4; i++) { const a = (i + .5) * Math.PI / 2; p.push(put(blade({ L: .26, w: sinw(.028, .8), m: 4, color: (t, u, c) => c.set('#fbf6e2') }), v3(Math.cos(a) * .03, .22, Math.sin(a) * .03), v3(Math.cos(a) * .75, 1, Math.sin(a) * .75), UP)); }
      for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; p.push(rod([v3(Math.cos(a) * .035, .22, Math.sin(a) * .035), v3(Math.cos(a) * .06, .31, Math.sin(a) * .06), v3(Math.cos(a) * .06, .38, Math.sin(a) * .06)], .010, .013, '#b98d4e', 3, 4)); }
      p.push(rod([v3(0, .22, 0), v3(0, .32, 0), v3(0, .40, 0)], .02, .008, '#cbbd72', 3, 5));
      g.push(put(mergeGeometries(p), v3(s * .05, -.24, 0), v3(s * .8, 1, 0), v3(0, 0, 1)));
    }
    return mergeGeometries(g);
  }
  function propagule() {   // hangs along -Y from its stalk
    const L = 1.75, y0 = -.40; return mergeGeometries([rod([v3(0, .1, 0), v3(0, -.03, 0)], .035, .04, '#7a6c58'), ...calyx(-.06, .62, 1.6, '#8c8b45'),
      lathe([[0, -.42], [.062, -.40], [.075, -.34], [.115, -.2], [.10, -.1], [.045, -.04], [0, -.03]], '#8a5a34', 16),
      rod([v3(0, -.38, 0), v3(0, -.46, 0)], .040, .042, '#b8402e'),
      lathe([[0, y0 - L], [.012, y0 - L + .02], [.05, y0 - L + .16], [.066, y0 - L * .72], [.055, y0 - L * .35], [.040, y0 - .02], [0, y0]], '#5d7f38', 16),
      lathe([[0, y0 - L - .004], [.012, y0 - L + .018], [.032, y0 - L + .08], [.0335, y0 - L + .085]], '#7a5a3a', 12)]);
  }
  const fl = flowers(), pr = propagule(), sites = K.spread(G.twigs.filter(t => { const p = t.c.getPointAt(.2); return p.y > 7.5 && p.y < 15; }), 46, 1.0), fm = [], pm = [], fc = [], pc = [];
  sites.forEach((t, i) => { const p = t.c.getPointAt(.12); if (i % 3 === 0) { fm.push(frame(p.clone().add(v3(0, .18, 0)), v3(rr(-.4, .4), 1, rr(-.4, .4)), v3(1, 0, 0), .34)); fc.push(p); } else for (const s of [-1, 1]) { pm.push(frame(p.clone().add(v3(s * .05, -.02, 0)), v3(rr(-.08, .08), 1, rr(-.08, .08)), v3(1, 0, 0), rr(.62, .8))); pc.push(p.clone().setY(p.y - .7)); } });
  reg(K.inst(fl, K.organMat(), fm), 'cones', { pick: false }); reg(K.inst(pr, K.organMat(), pm), 'cones', { pick: false });
  const cp = proxy([...fc, ...pc], .45, 'cones');

  const { grassMat, soilMats } = K.ground(MUD);
  // naturally planted propagules and seedlings on the mud
  const sd = []; for (let i = 0; i < 16; i++) { const a = rr(1.7, 6.1), r = rr(5.5, 9.6); sd.push(frame(v3(Math.cos(a) * r, 1.25, Math.sin(a) * r), v3(rr(-.1, .1), 1, rr(-.1, .1)), v3(1, 0, 0), .72)); }
  const seedM = K.inst(pr, K.organMat(), sd); seedM.castShadow = true; ctx.scene.add(seedM);

  const INSETS = {
    disc: K.disc({ outer: '#6d665b', inner: '#a5432f', sap: '#e2b48a', heart: '#a8553a', hw: .72, barkW: .07, innerW: .05, pores: 900, barkMap: barkT }),
    leaf: K.leafPair(leafHi, lm, T('Mặt trên và mặt dưới lá', 'Upper and lower leaf face'), { blade: v3(-.34, .1, .1), mucro: v3(-.55, .84, .1), under: v3(.42, 0, .1) }),
    flower: K.organ(fl, T('Cụm hai hoa', 'Two-flowered cluster'), { lens: .95, scale: 1.35, y: .32, pts: { flower: v3(0, .3, .1) } }),
    prop: K.organ(pr, T('Quả và trụ mầm', 'Fruit and hypocotyl'), { lens: 1.25, scale: .98, y: 1.02, pts: { fruit: v3(0, .82, .1), hypo: v3(0, -.25, .08) } })
  };
  const sh = K.showy(tips, 9, 13), pf = K.showy(pc, 8, 12), arcBest = arcs.filter(c => K.inWedge(c.getPointAt(.8)) && c.getPointAt(0).y > 3)[0] || arcs[20];
  const ff = R.ends.filter(p => K.inWedge(p) && p.y < -.8)[4] || R.ends[0], ip = K.insetPoint, node = limb0[8];
  const SUB = {
    stilt: { get: () => arcBest.getPointAt(.45), dist: 9, elev: 6, az: 'wedge' }, aerial: { get: () => aer[1].clone().setY(aer[1].y - 1.4), dist: 8, elev: 3, az: 'out' }, mat: { get: () => ff, dist: 4.5, elev: 8, az: 'wedge' },
    bark: { get: ip('disc', 'bark'), dist: 5.4, az: 'cur' }, wood: { get: ip('disc', 'heart'), dist: 5.2, az: 'cur' },
    form: { get: () => at(13), dist: 25, elev: 5, az: 'cur' }, pairs: { get: () => node.getPointAt(.4), dist: 5, elev: 8, az: 'out' },
    blade: { get: ip('leaf', 'mucro'), dist: 4.2, az: 'cur' }, stipule: { get: () => sh.clone().add(v3(0, .2, 0)), dist: 2.6, elev: 14, az: 'out' },
    flower: { get: ip('flower', 'flower'), dist: 3.6, az: 'cur' }, fruit: { get: ip('prop', 'fruit'), dist: 4, az: 'cur' }, hypo: { get: ip('prop', 'hypo'), dist: 4.2, az: 'cur' }
  };
  const focus = K.focusBy({
    roots: { at: () => v3(.8, .4, .8), d: 18, e: 7, az: 'wedge' }, trunk: { at: () => at(6.4), d: 11, az: 'cur', shift: 1.3, ins: [['disc', 2.9, .2]] }, branches: { at: () => at(12.5), d: 25, e: 6, az: 'cur' },
    needles: { at: p => K.nearest(tips, p, sh), d: 7.4, e: 10, az: 'out', shift: 1.2, ins: [['leaf', 2.3, .1]] }, cones: { at: p => K.nearest(pc, p, pf), d: 7.6, e: 2, az: 'out', shift: 1.3, ins: [['prop', 1.7, -.9], ['flower', 2.5, 1.35]] }
  });
  return { SUB, INSETS, focus, grassMat, soilMats, home: { t: v3(0, 8.2, 0), d: 42, e: 8 }, near: [[lp, tips], [cp, [...fc, ...pc]]], ruler: K.staff(U, v3(7.2, 0, -3)) };
}

/* cable roots that run level under the mud and send breathing roots up through it */
function cables(K, R, { n, reach, depth, r, step, make }) {
  const { v3, rr, GA } = K, cs = [];
  for (let i = 0; i < n; i++) {
    const a = i / n * 6.283 + rr(-.1, .1), d = v3(Math.cos(a), -.14, Math.sin(a)), c = R.wander(v3(d.x * .15, -.15, d.z * .15), d, reach * rr(.85, 1.1), r, { sink: 0, wob: .10, floor: -depth, seg: 30, side: 8, end: .4 }); cs.push(c);
    const L = c.getLength(); for (let s = 1.0 / L; s < .98; s += step * rr(.7, 1.3) / L) { const p = c.getPointAt(s); if (Math.hypot(p.x, p.z) < 10) make(p, s, i); }
    for (let k = 0; k < 4; k++) { const p = c.getPointAt(.15 + k * .24), w = R.wander(p, v3(rr(-.3, .3), -1, rr(-.3, .3)), rr(1.4, 2.8), r * .42, { sink: -.05, floor: -5.4 }); R.tuft(w.getPointAt(1), v3(0, -1, 0), 6, .5); R.tuft(w.getPointAt(.6), v3(rr(-1, 1), -.4, rr(-1, 1)), 5, .4); }
  }
  return cs;
}

/* ───────────────── Sonneratia caseolaris, Bần chua ───────────────── */
export function ban(ctx) {
  const K = broad(ctx), { v3, rr, rand, tube, curve, rod, ball, lathe, blade, put, frame, C, reg, proxy, mergeGeometries, THREE, lerp, clamp, UP, GA, small } = K;
  const U = 1.55, barkT = K.bark({ base: '#a59684', dark: '#5c4f42', light: '#cdc1ae', plates: 70, cracks: 26, crackW: 2 });
  const at = y => v3(.35 * Math.sin(y * .28 + .4) - .14, y, .25 * Math.sin(y * .22)), rT = y => .16 + .30 * Math.pow(1 - clamp(y / 13, 0, 1), .8) + .22 * Math.pow(clamp(1 - y / 1.3, 0, 1), 2);
  const wood = c => new THREE.MeshStandardMaterial({ map: barkT, bumpMap: barkT, bumpScale: 1.6, color: c, roughness: .97 });
  const tp = []; for (let i = 0; i <= 16; i++) tp.push(at(lerp(-.3, 12.5, i / 16)));
  reg(new THREE.Mesh(tube(curve(tp), (t, P) => rT(P.y), 90, 22, { uRep: 2, vRep: .35, noise: (t, a, P) => .07 * Math.sin(a * 3 + P.y * .7) + .04 * Math.sin(a * 5 - P.y) }), wood('#ffffff')), 'trunk', { receive: true });

  const R = K.rootSet(), above = [], pneu = [], tall = [];
  const cone = (p, h, w) => { const l = v3(rr(-.16, .16), 0, rr(-.16, .16)) , b = p.clone(), m = v3(p.x + l.x * .5, h * .4, p.z + l.z * .5), e = v3(p.x + l.x, h, p.z + l.z); above.push(tube(curve([b, v3(p.x, .02, p.z), m, e]), t => w * (1 - Math.pow(t, 1.5) * .88), 12, 7, { vRep: .8 })); pneu.push(m); if (h > 1.15) tall.push(v3(m.x, h * .5, m.z)); return [m, e]; };
  const cs = cables(K, R, { n: 11, reach: 9.6, depth: .75, r: .17, step: .72, make: p => {
    const h = U * rr(.35, .95), [m, e] = cone(p, h, rr(.085, .125));
    if (rand() < .22) above.push(tube(curve([v3(m.x, h * .35, m.z), v3(m.x + .12, h * .5, m.z + .06), v3(m.x + .15, h * .78, m.z + .08)]), t => .06 * (1 - t * .85), 8, 6));   // older ones branch
    for (let k = 0; k < 2; k++) R.tuft(v3(p.x, -rr(.1, .4), p.z), v3(rr(-1, 1), .1, rr(-1, 1)), 4, .32);
  } });
  for (let i = 0; i < 6; i++) { const w = R.wander(v3(0, -.2, 0), v3(Math.cos(i * 1.05) * .5, -1, Math.sin(i * 1.05) * .5), rr(3, 4.6), .15, { floor: -5.6 }); R.tuft(w.getPointAt(1), v3(0, -1, 0), 8, .6); }
  reg(new THREE.Mesh(mergeGeometries(above), wood('#b7a48c')), 'roots', { receive: true });
  reg(new THREE.Mesh(mergeGeometries(R.big), new THREE.MeshStandardMaterial({ map: barkT, color: '#c79a72', roughness: .95 })), 'roots');
  reg(new THREE.Mesh(mergeGeometries(R.fine), new THREE.MeshStandardMaterial({ color: '#d8bd95', roughness: .95 })), 'roots');
  const rp = proxy(pneu, .3, 'roots');

  // crown: open and spreading, level limbs, outer twigs hanging like a willow
  const G = K.grower([
    { L: 1, n: 5, from: .22, ang: 50, up: .02, wob: .12, opp: true, rr: .5, sh: .25, flat: .3 },
    { L: .40, n: 3, from: .2, ang: 48, up: .03, wob: .14, opp: true, rr: .55, sh: .2 },
    { L: .86, pts: 6, up: .03, up2: -.78, wob: .07, tip: .5, sh: .1 }], (P, r, c) => c.set('#a89a86'));
  for (let i = 0; i < 15; i++) { const t = i / 14, y = lerp(4.8, 12.3, t), a = i * GA + .5; G.grow(at(y), v3(Math.cos(a), lerp(.34, 1.5, t), Math.sin(a)), lerp(6.6, 4.2, t) * rr(.94, 1.06), lerp(.20, .11, t), 0, a); }
  reg(new THREE.Mesh(mergeGeometries(G.geos), new THREE.MeshStandardMaterial({ map: barkT, vertexColors: true, roughness: .95 })), 'branches', { receive: true });

  const w = t => .27 * Math.pow(Math.sin(Math.PI * Math.pow(t, .95)), .62);
  const leafHi = blade({ L: 1, w, m: 20, cols: 6, curl: .06, fold: .06, stalk: .02 });
  const lm = K.leafMat(K.leafTex({ hue: 98, sat: 40, lit: 35, pairs: 9, veinA: .13, mid: '#dfe0a4', midW: 7 }), '#a0b56c', .5);
  const lv = K.leafOut(G.twigs, { mode: 'opp', n: 7, len: .42, from: .10, ang: 58, droop: .12, jit: .14, hue: .255, sat: .42, lit: .56 });
  reg(K.inst(blade({ L: 1, w, m: 5, cols: 2, curl: .06, fold: .06, stalk: .02 }), lm, lv.ms, lv.cs), 'needles', { pick: false });
  const mids = G.twigs.map(t => t.c.getPointAt(.65)), tips = G.twigs.map(t => t.c.getPointAt(1)), lp = proxy(mids, .5, 'needles');

  function star(r, col, y = 0, n = 6, lift = .12) { return Array.from({ length: n }, (_, i) => { const a = i / n * 6.283; return put(blade({ L: r, w: t => .30 * r * (1 - Math.pow(t, 1.4)) + .003, m: 5, cols: 2, color: (t, u, c) => c.set(col) }), v3(Math.cos(a) * r * .22, y, Math.sin(a) * r * .22), v3(Math.cos(a), lift, Math.sin(a)), UP); }); }
  function flower() {   // opens at night: a brush of red stamens over a leathery cup
    const g = [rod([v3(0, -.5, 0), v3(0, -.3, 0)], .035, .06, '#8a8a55'), lathe([[0, -.32], [.09, -.28], [.17, -.12], [.19, .04], [.17, .05], [0, -.02]], '#6f8a45', 18)];
    for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283; g.push(put(blade({ L: .34, w: t => .095 * (1 - Math.pow(t, 1.6)) + .002, m: 5, curl: -.2, color: (t, u, c) => c.set(t > .1 ? '#93a45a' : '#6f8a45') }), v3(Math.cos(a) * .16, .02, Math.sin(a) * .16), v3(Math.cos(a), .75, Math.sin(a)), v3(-Math.cos(a), 1, -Math.sin(a)))); g.push(put(blade({ L: .36, w: sinw(.018, .8), m: 4, color: (t, u, c) => c.set('#a3182c') }), v3(Math.cos(a + .5) * .14, .04, Math.sin(a + .5) * .14), v3(Math.cos(a + .5) * .8, 1, Math.sin(a + .5) * .8), UP)); }
    const N = small ? 70 : 120; for (let i = 0; i < N; i++) { const a = i * GA, q = Math.sqrt((i + .5) / N), e = v3(Math.cos(a) * q * .42, .42 + .12 * (1 - q * q), Math.sin(a) * q * .42), b = v3(Math.cos(a) * .10 * (.4 + q), .03, Math.sin(a) * .10 * (.4 + q)); g.push(rod([b, b.clone().lerp(e, .5).add(v3(0, .06, 0)), e], .006, .0045, '#c22742', 4, 3), ball(e, .014, '#f0dfae', 5, 4)); }
    g.push(rod([v3(0, 0, 0), v3(.02, .34, 0), v3(.05, .72, 0)], .014, .010, '#93a45a', 5, 5), ball(v3(.05, .73, 0), .022, '#7c8f45', 7, 6)); return mergeGeometries(g);
  }
  function fruit() {   // flattened berry sitting on the opened calyx, with the old style on top
    return mergeGeometries([rod([v3(0, -.46, 0), v3(0, -.18, 0)], .035, .06, '#8a8a55'), lathe([[0, -.2], [.14, -.17], [.22, -.10], [.2, -.08], [0, -.08]], '#7d9448', 20), ...star(.52, '#8ba24e', -.12, 7, .08),
      lathe([[0, -.13], [.20, -.11], [.35, 0], [.39, .10], [.36, .20], [.25, .28], [.08, .305], [0, .29]], '#7f9f4a', 28), rod([v3(0, .29, 0), v3(.01, .5, 0), v3(.03, .70, 0)], .018, .007, '#6b6a3c', 4, 5)]);
  }
  const fl = flower(), fr = fruit(), sites = K.spread(G.twigs.filter(t => t.c.getPointAt(1).y > 2.6), small ? 40 : 60, .95), fm = [], rm = [], fc = [], rc = [];
  sites.forEach((t, i) => { const p = t.c.getPointAt(1), d = t.c.getTangentAt(1); if (i % 3 === 0) { fm.push(frame(p.clone().addScaledVector(d, .2), d.clone().add(v3(0, .25, 0)), v3(1, 0, 0), .52)); fc.push(p); } else { rm.push(frame(p.clone().addScaledVector(d, .18), d, v3(1, 0, 0), rr(.42, .52))); rc.push(p); } });
  reg(K.inst(fl, K.organMat(), fm), 'cones', { pick: false }); reg(K.inst(fr, K.organMat(), rm), 'cones', { pick: false });
  const all = [...fc, ...rc], cp = proxy(all, .42, 'cones');
  const { grassMat, soilMats } = K.ground(MUD);

  const INSETS = {
    disc: K.disc({ outer: '#8d7f6c', inner: '#b98a62', sap: '#dcc4a0', heart: '#a07a58', hw: .5, barkW: .09, innerW: .05, pores: 800, barkMap: barkT }),
    leaf: K.leafPair(leafHi, lm, T('Mặt trên và mặt dưới lá', 'Upper and lower leaf face'), { blade: v3(-.34, .1, .1) }, 1.55),
    flower: K.organ(fl, T('Hoa nở về đêm', 'Flower, open at night'), { lens: 1, scale: 1.25, y: -.12, pts: { flower: v3(0, .3, .3) } }),
    fruit: K.organ(fr, T('Quả trên đài hình sao', 'Fruit on its star-shaped calyx'), { lens: 1, scale: 1.3, y: -.12, lean: .5, pts: { fruit: v3(0, 0, .5) } })
  };
  const ip = K.insetPoint, sh = K.showy(mids, 5, 9), rf = K.showy(rc, 4, 8), pn = tall.filter(p => K.inWedge(p) && Math.hypot(p.x, p.z) > 3 && Math.hypot(p.x, p.z) < 7)[0] || pneu[3], cab = cs.find(c => K.inWedge(c.getPointAt(.5))) || cs[1];
  const SUB = {
    cable: { get: () => cab.getPointAt(.45), dist: 7, elev: 8, az: 'wedge' }, pneu: { get: () => pn, dist: 5, elev: 8, az: 'wedge' }, anchor: { get: () => cab.getPointAt(.39).add(v3(0, -1.1, 0)), dist: 6.5, elev: 4, az: 'wedge' },
    bark: { get: ip('disc', 'bark'), dist: 5.4, az: 'cur' }, wood: { get: ip('disc', 'sap'), dist: 5.2, az: 'cur' }, form: { get: () => at(9), dist: 27, elev: 4, az: 'cur' }, twig: { get: () => sh, dist: 5.4, elev: 4, az: 'out' },
    blade: { get: ip('leaf', 'blade'), dist: 4, az: 'cur' }, flower: { get: ip('flower', 'flower'), dist: 3.8, az: 'cur' }, fruit: { get: ip('fruit', 'fruit'), dist: 3.8, az: 'cur' }
  };
  const focus = K.focusBy({
    roots: { at: () => v3(2, -.6, 2), d: 17, e: 9, az: 'wedge' }, trunk: { at: () => at(3), d: 11, az: 'cur', shift: 1.3, ins: [['disc', 3.0, .2]] }, branches: { at: () => at(8.5), d: 27, e: 5, az: 'cur' },
    needles: { at: p => K.nearest(mids, p, sh), d: 7.4, e: 6, az: 'out', shift: 1.2, ins: [['leaf', 2.3, .1]] }, cones: { at: p => K.nearest(all, p, rf), d: 7.2, e: 4, az: 'out', shift: 1.2, ins: [['fruit', 2.1, -.85], ['flower', 2.1, 1.25]] }
  });
  return { SUB, INSETS, focus, grassMat, soilMats, home: { t: v3(0, 6.6, 0), d: 42, e: 8 }, near: [[lp, mids], [cp, all]], ruler: K.staff(U, v3(8.2, 0, -3.2)) };
}

/* ───────────────── Avicennia alba, Mấm trắng ───────────────── */
export function mam(ctx) {
  const K = broad(ctx), { v3, rr, rand, tube, curve, rod, ball, lathe, blade, put, frame, C, reg, proxy, mergeGeometries, THREE, lerp, clamp, UP, GA, small } = K;
  const U = 1.7, barkT = K.bark({ base: '#5d574b', dark: '#2f2b24', light: '#8b8670', cracks: 60, crackW: .9, lenticels: 90 });
  const wood = c => new THREE.MeshStandardMaterial({ map: barkT, bumpMap: barkT, bumpScale: .7, color: c, roughness: .85 });
  // forks close to the ground into several leaning stems
  const at = y => v3(.1 * Math.sin(y), y, .08 * Math.sin(y * 1.2)), stemG = [];
  stemG.push(tube(curve([at(-.3), at(.4), at(1.1), at(1.9)]), (t, P) => (.40 + .20 * Math.pow(clamp(1 - P.y / .9, 0, 1), 2)) * (1 - .75 * Math.pow(clamp((P.y - 1) / .9, 0, 1), 1.6)), 30, 22, { uRep: 2, vRep: .4, noise: (t, a) => .08 * Math.sin(a * 4 + 1) }));
  const stems = []; for (let i = 0; i < 7; i++) { const a = i * 2.39996 + .35, k = [1, .86, .92, .74, .8, .7, .97][i], d = v3(Math.cos(a), 0, Math.sin(a)), p = [at(1.0 + i * .12).addScaledVector(d, .08)]; const lean = [.20, .34, .28, .50, .44, .56, .07][i]; for (let j = 1; j <= 5; j++) { const h = j / 5 * 11.4 * k; p.push(v3(d.x * (h * lean + .35 + .28 * Math.sin(j + i)), 1.2 + h, d.z * (h * lean + .35 + .28 * Math.cos(j * 1.3 + i)))); } const c = curve(p); stems.push(c); stemG.push(tube(c, t => lerp(.25, .035, Math.pow(t, .8)) * k, 60, 12, { vRep: .4 })); }
  reg(new THREE.Mesh(mergeGeometries(stemG), wood('#ffffff')), 'trunk', { receive: true });

  const R = K.rootSet(), pm0 = [], pp = [];
  const pencil = tube(curve([v3(0, -.3, 0), v3(0, 0, 0), v3(.02, .5, .01), v3(.03, 1, 0)]), t => .10 * (t > .9 ? 1 - (t - .9) * 7 : 1 - t * .25), 8, 5);
  const cs = cables(K, R, { n: 17, reach: 9.2, depth: .42, r: .10, step: .20, make: p => {
    for (let k = 0; k < (small ? 2 : 4); k++) { const j = .25 + Math.hypot(p.x, p.z) * .17, q = v3(p.x + (k ? rr(-j, j) : 0), -.02, p.z + (k ? rr(-j, j) : 0)); if (k && q.x > -.1 && q.z > -.1) q.set(p.x, -.02, p.z); if (Math.hypot(q.x, q.z) > 10.2) continue; const h = U * rr(.10, .2) * 1.25; pp.push(q.clone().setY(h * .5)); pm0.push(new THREE.Matrix4().compose(q, new THREE.Quaternion().setFromEuler(new THREE.Euler(rr(-.14, .14), rr(0, 6), rr(-.14, .14))), v3(.40, h, .40))); }
    if (K.inWedge(p) || rand() < .15) { R.big.push(tube(curve([p.clone(), v3(p.x, p.y * .5, p.z), v3(p.x, 0, p.z)]), () => .038, 3, 5)); R.tuft(v3(p.x, p.y * .5, p.z), v3(rr(-1, 1), .1, rr(-1, 1)), 4, .22, .009); }
  } });
  for (let i = 0; i < 5; i++) { const w = R.wander(v3(0, -.2, 0), v3(Math.cos(i * 1.26 + .4) * .6, -1, Math.sin(i * 1.26 + .4) * .6), rr(2, 3), .11); R.tuft(w.getPointAt(1), v3(0, -1, 0), 8, .5); }
  const pen = K.inst(pencil, wood('#a79c80'), pm0); reg(pen, 'roots', { pick: false });
  reg(new THREE.Mesh(mergeGeometries(R.big), new THREE.MeshStandardMaterial({ map: barkT, color: '#e0c49a', roughness: .95 })), 'roots');
  reg(new THREE.Mesh(mergeGeometries(R.fine), new THREE.MeshStandardMaterial({ color: '#dcc8a2', roughness: .95 })), 'roots');
  const rp = proxy(pp.filter((_, i) => i % 5 === 0), .4, 'roots');

  // crown: low, dense and bushy
  const G = K.grower([
    { L: 1, n: 5, from: .15, ang: 48, up: .05, wob: .13, opp: true, rr: .5, sh: .3 },
    { L: .55, up: .03, up2: -.12, wob: .12, tip: .5 }], (P, r, c) => c.set('#7f7a66'));
  stems.forEach((c, i) => { for (let k = 0; k < 13; k++) { const s = lerp(.16, .98, k / 12), p = c.getPointAt(s), a = k * GA + i, o = v3(p.x, 0, p.z).multiplyScalar(.16 * (1 - s)); G.grow(p, v3(Math.cos(a), lerp(.25, 1.2, s), Math.sin(a)).add(o), lerp(3.5, 1.7, s) * rr(.85, 1.15), lerp(.075, .03, s), 0, a); } });
  reg(new THREE.Mesh(mergeGeometries(G.geos), new THREE.MeshStandardMaterial({ map: barkT, vertexColors: true, roughness: .9 })), 'branches', { receive: true });

  const w = sinw(.165, .86, .95), leafHi = blade({ L: 1, w, m: 22, cols: 6, curl: .10, fold: .14, stalk: .02 });
  const lm = K.leafMat(K.leafTex({ hue: 100, sat: 32, lit: 34, pairs: 10, veinA: .2, mid: '#cdd6a0', midW: 6, dots: 260 }), '#a9b399', .48);
  const lv = K.leafOut(G.twigs, { mode: 'opp', n: 7, len: .46, from: .08, ang: 52, droop: .06, jit: .16, hue: .27, sat: .30, lit: .52 });
  reg(K.inst(blade({ L: 1, w, m: 5, cols: 2, curl: .10, fold: .14, stalk: .02 }), lm, lv.ms, lv.cs), 'needles', { pick: false });
  const tips = G.twigs.map(t => t.c.getPointAt(1)), lp = proxy(tips, .45, 'needles');

  function flowers() {   // small orange heads in a loose spike
    const g = [rod([v3(0, -.55, 0), v3(.01, 0, 0), v3(0, .5, 0)], .022, .012, '#8f9a78')];
    const one = (p, d) => { const q = [lathe([[0, -.05], [.04, -.03], [.045, .03], [0, .035]], '#9aa578', 8)]; for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2; q.push(put(blade({ L: .085, w: sinw(.032, .8, .7), m: 3, curl: .3, color: (t, u, c) => c.set(t < .3 ? '#c9780f' : '#f0a22a') }), v3(Math.cos(a) * .012, .035, Math.sin(a) * .012), v3(Math.cos(a), .45, Math.sin(a)), UP), ball(v3(Math.cos(a + .78) * .025, .07, Math.sin(a + .78) * .025), .010, '#5a3a18', 5, 4)); } return put(mergeGeometries(q), p, d, v3(1, 0, 0)); };
    for (let k = 0; k < 7; k++) { const y = -.32 + k * .135, a = k * Math.PI / 2; for (const h of k < 6 ? [0, Math.PI] : [0]) { const d = v3(Math.cos(a + h), k < 6 ? .5 : 6, Math.sin(a + h)).normalize(), p = v3(0, y, 0).addScaledVector(d, k < 6 ? .13 : .06); if (k < 6) g.push(rod([v3(0, y, 0), p], .010, .010, '#8f9a78', 2, 4)); g.push(one(p, d)); } }
    return mergeGeometries(g);
  }
  const chilli = () => { const g = lathe([[0, -1], [.012, -.97], [.03, -.8], [.055, -.62], [.12, -.44], [.175, -.27], [.18, -.14], [.12, -.03], [0, 0]], '#a9b48c', 18); g.scale(1, 1, .72); const p = g.attributes.position, c = g.attributes.color; for (let i = 0; i < p.count; i++) { const y = p.getY(i); p.setX(i, p.getX(i) + .10 * y * y); const k = clamp(-y, 0, 1); c.setXYZ(i, lerp(.42, .33, k), lerp(.50, .44, k), lerp(.28, .20, k)); } g.computeVertexNormals(); return g; };
  function fruits() { const g = [rod([v3(0, .5, 0), v3(0, .2, 0), v3(0, 0, 0)], .022, .02, '#8f9a78')]; [[0, .02, 0, 0], [1, .12, .9, .6], [-1, .1, .7, 2.5], [.2, .24, 1, 4.2]].forEach(([, y, o, a]) => { const f = [chilli()]; for (let i = 0; i < 5; i++) { const b = i * 1.257; f.push(put(blade({ L: .11, w: sinw(.05, .8), m: 3, color: (t, u, c) => c.set('#8d9a72') }), v3(Math.cos(b) * .03, .01, Math.sin(b) * .03), v3(Math.cos(b), -1.2, Math.sin(b)), v3(Math.cos(b), 0, Math.sin(b)))); } g.push(put(mergeGeometries(f), v3(Math.cos(a) * .1 * o, y, Math.sin(a) * .1 * o), v3(-Math.cos(a) * .45 * o, 1, -Math.sin(a) * .45 * o), v3(0, 0, 1))); }); return mergeGeometries(g); }
  const fl = flowers(), fr = fruits(), sites = K.spread(G.twigs, small ? 60 : 100, .8), fm = [], rm = [], fc = [], rc = [];
  sites.forEach((t, i) => { const p = t.c.getPointAt(1), d = t.c.getTangentAt(1); if (i % 5 < 2) { fm.push(frame(p.clone().addScaledVector(d, .14), d.clone().add(v3(0, .3, 0)), v3(1, 0, 0), .40)); fc.push(p); } else { rm.push(frame(p.clone().add(v3(d.x * .1, -.08, d.z * .1)), UP, v3(1, 0, 0), .36)); rc.push(p); } });
  reg(K.inst(fl, K.organMat(), fm), 'cones', { pick: false }); reg(K.inst(fr, K.organMat(), rm), 'cones', { pick: false });
  const all = [...fc, ...rc], cp = proxy(all, .38, 'cones');
  const { grassMat, soilMats } = K.ground(MUD);

  const INSETS = {
    disc: K.disc({ outer: '#3d382f', inner: '#8f7a55', sap: '#d8c6a0', heart: '#b59f78', hw: .4, barkW: .045, innerW: .045, bands: 8, pores: 700, barkMap: barkT }),
    leaf: K.leafPair(leafHi, lm, T('Mặt trên và mặt dưới lá', 'Upper and lower leaf face'), { blade: v3(.42, 0, .1), salt: v3(-.34, .15, .1) }),
    flower: K.organ(fl, T('Cụm hoa', 'Flower cluster'), { lens: .95, scale: 1.3, y: .02, pts: { flower: v3(0, .1, .2) } }),
    fruit: K.organ(fr, T('Quả có mỏ dài', 'Beaked fruit'), { lens: 1.05, scale: 1.05, y: .22, pts: { fruit: v3(0, -.05, .2) } })
  };
  const ip = K.insetPoint, sh = K.showy(tips, 5, 9), rf = K.showy(rc, 4.5, 9), pn = pp.filter(p => K.inWedge(p) && Math.hypot(p.x, p.z) > 3.2)[6] || pp[0], cab = cs.find(c => K.inWedge(c.getPointAt(.5)) && c.getPointAt(.5).x > 1) || cs[1];
  const SUB = {
    cable: { get: () => cab.getPointAt(.42), dist: 5.5, elev: 8, az: 'wedge' }, pneu: { get: () => pn, dist: 3.4, elev: 12, az: 'wedge' }, anchor: { get: () => cab.getPointAt(.39).add(v3(0, -.9, 0)), dist: 6, elev: 4, az: 'wedge' },
    bark: { get: ip('disc', 'bark'), dist: 5.4, az: 'cur' }, wood: { get: ip('disc', 'sap'), dist: 5.2, az: 'cur' }, form: { get: () => at(7), dist: 25, elev: 5, az: 'cur' }, fork: { get: () => at(1.7), dist: 8, elev: 6, az: 'cur' },
    blade: { get: ip('leaf', 'blade'), dist: 4, az: 'cur' }, salt: { get: ip('leaf', 'salt'), dist: 2.8, az: 'cur' }, flower: { get: ip('flower', 'flower'), dist: 3.4, az: 'cur' }, fruit: { get: ip('fruit', 'fruit'), dist: 3.6, az: 'cur' }
  };
  const focus = K.focusBy({
    roots: { at: () => v3(2, -.5, 2), d: 14.5, e: 11, az: 'wedge' }, trunk: { at: () => at(2.4), d: 11, az: 'cur', shift: 1.3, ins: [['disc', 3.0, .3]] }, branches: { at: () => at(7), d: 25, e: 5, az: 'cur' },
    needles: { at: p => K.nearest(tips, p, sh), d: 7.4, e: 8, az: 'out', shift: 1.2, ins: [['leaf', 2.3, .1]] }, cones: { at: p => K.nearest(all, p, rf), d: 7.2, e: 4, az: 'out', shift: 1.2, ins: [['fruit', 2.1, -.95], ['flower', 2.1, 1.2]] }
  });
  return { SUB, INSETS, focus, grassMat, soilMats, home: { t: v3(0, 5.6, 0), d: 38, e: 9 }, near: [[lp, tips], [cp, all]], ruler: K.staff(U, v3(7.8, 0, -3.2)) };
}

/* red-yellow alluvial and ferralitic soils of the lowland dipterocarp forest */
const FOREST = { top: ['#7f7a4a', '#6b6b3c', '#938a55', '#5d6236', '#7a6a42'], bands: [[0, .03, '#3b2a1c'], [.03, .2, '#6a4a30'], [.2, .66, '#a9683d'], [.66, 1, '#b98a58']], litter: ['#8a5a30', '#a8713d', '#6e4526', '#b98a4a', '#7c4a28'] };

/* shared underground for the two dipterocarps: spreading laterals, sinkers, ectomycorrhizal tips */
function forestRoots(K, R, { n, r, reach, y0 }) {
  const { v3, rr, rad } = K, lat = [], ends = [];
  for (let i = 0; i < n; i++) {
    const a = i / n * 6.283 + rr(-.16, .16), d = v3(Math.cos(a), -.10, Math.sin(a)), c = R.wander(v3(d.x * y0, -.12, d.z * y0), d, reach * rr(.75, 1.1), r * rr(.75, 1.1), { sink: -.035, wob: .16, floor: -2.6, seg: 34, side: 9, end: .08 }); lat.push(c);
    for (let k = 0; k < 5; k++) { const p = c.getPointAt(rr(.2, .92)), e = v3(rr(-1, 1), rr(-.9, .1), rr(-1, 1)), f = R.wander(p, e, rr(.9, 2), .05, { side: 5, seg: 10 }); R.tuft(f.getPointAt(1), e, 7, .5); R.tuft(f.getPointAt(.55), e, 4, .35); ends.push(f.getPointAt(1)); }
    if (i % 3 === 0) { const s = R.wander(c.getPointAt(.3), v3(rr(-.2, .2), -1, rr(-.2, .2)), rr(2, 3.2), r * .36, { floor: -5.8 }); R.tuft(s.getPointAt(1), v3(0, -1, 0), 7, .5); }
    R.tuft(c.getPointAt(1), c.getTangentAt(1), 8, .55);
  }
  const tap = R.wander(v3(0, -.1, 0), v3(.05, -1, .04), 5.4, r * 1.5, { sink: -.1, wob: .10, floor: -6 }); R.tuft(tap.getPointAt(1), v3(0, -1, 0), 9, .6);
  return { lat, tap, ends };
}

/* ───────────────── Dipterocarpus alatus, Dầu rái ───────────────── */
export function dau(ctx) {
  const K = broad(ctx), { v3, rr, rand, tube, curve, rod, ball, lathe, blade, put, frame, C, reg, proxy, mergeGeometries, THREE, lerp, clamp, UP, GA, small } = K;
  const U = .62, H = 21.4, barkT = K.bark({ base: '#a9a294', dark: '#6b6355', light: '#cfc9ba', cracks: 14, crackW: 1.3, plates: 26, lenticels: 260, rings: 26 });
  const at = y => v3(.10 * Math.sin(y * .16), y, .08 * Math.sin(y * .13 + 1)), rT = y => .43 * Math.pow(1 - clamp(y / 27, 0, 1), .62) * (y > 15 ? lerp(1, .32, clamp((y - 15) / 6.4, 0, 1)) : 1) + .16 * Math.pow(clamp(1 - y / 1.1, 0, 1), 2);
  const wood = c => new THREE.MeshStandardMaterial({ map: barkT, bumpMap: barkT, bumpScale: .9, color: c, roughness: .95 });
  const tp = []; for (let i = 0; i <= 24; i++) tp.push(at(lerp(-.3, H, i / 24)));
  reg(new THREE.Mesh(tube(curve(tp), (t, P) => rT(P.y), 120, 30, { uRep: 2, vRep: .26, noise: (t, a, P) => .012 * Math.sin(a * 6 + P.y) + .20 * Math.pow(clamp(1 - P.y / 1.1, 0, 1), 1.5) * Math.max(0, Math.cos(a * 5)) }), wood('#ffffff')), 'trunk', { receive: true });

  const R = K.rootSet(), { lat, ends } = forestRoots(K, R, { n: 10, r: .24, reach: 7.6, y0: .3 });
  reg(new THREE.Mesh(mergeGeometries(R.big), new THREE.MeshStandardMaterial({ map: barkT, color: '#a87850', roughness: .95 })), 'roots');
  reg(new THREE.Mesh(mergeGeometries(R.fine), new THREE.MeshStandardMaterial({ color: '#c79c70', roughness: .95 })), 'roots');
  myco(K, R);

  // crown: a few heavy limbs high above a clear bole, opening into an umbrella
  const G = K.grower([
    { L: 1, n: 6, from: .34, ang: 48, up: .02, wob: .13, rr: .5, sh: .3, nJit: .2 },
    { L: .46, n: 4, from: .3, ang: 46, up: .07, wob: .13, rr: .55, sh: .25 },
    { L: .48, up: .12, wob: .10, tip: .75 }], (P, r, c) => c.set('#a69c8a'));
  for (let i = 0; i < 17; i++) { const t = i / 16, y = lerp(13.8, H, t), a = i * GA + 1; G.grow(at(y), v3(Math.cos(a), lerp(.50, 1.7, t), Math.sin(a)), lerp(6.2, 3.3, t) * rr(.9, 1.1), lerp(.17, .09, t), 0, a); }
  reg(new THREE.Mesh(mergeGeometries(G.geos), new THREE.MeshStandardMaterial({ map: barkT, vertexColors: true, roughness: .95 })), 'branches', { receive: true });

  // big ovate leaves, corrugated along 11-18 pairs of straight veins, hairy and paler beneath
  const w = t => .27 * Math.pow(Math.sin(Math.PI * Math.pow(t, .74)), .85), leafHi = blade({ L: 1, w, m: 90, cols: 8, curl: .08, fold: .10, wave: .085, waves: 14, stalk: .14 });
  const lm = K.leafMat(K.leafTex({ hue: 98, sat: 38, lit: 34, pairs: 14, veinA: .6, mid: '#dbe0a0', plait: 1 }), '#9fb888', .58);
  const lv = K.leafOut(G.twigs, { mode: 'alt', n: 8, len: .62, from: .18, ang: 66, droop: .10, jit: .14, hue: .27, sat: .36, lit: .52, flush: .16, flushCol: '#b9b062' });
  reg(K.inst(blade({ L: 1, w, m: 6, cols: 2, curl: .12, fold: .12, stalk: .14 }), lm, lv.ms, lv.cs), 'needles', { pick: false });
  const tips = G.twigs.map(t => t.c.getPointAt(1)), lp = proxy(tips, .55, 'needles');
  const stp = lathe([[0, 0], [.055, .06], [.06, .3], [.035, .7], [0, 1]], '#c9bd8a', 8); reg(K.inst(stp, K.organMat(), G.twigs.map(t => frame(t.c.getPointAt(1), t.c.getTangentAt(1), v3(1, 0, 0), .34))), 'needles', { pick: false });

  // fruit: a round nut in a calyx tube with five upright ribs, two long three-veined wings and three stubs
  function fruit(young) {
    const g = [rod([v3(0, -.24, 0), v3(0, -.12, 0)], .03, .04, '#7a6446'), lathe([[0, -.13], [.09, -.12], [.155, -.02], [.155, .09], [.09, .17], [.05, .19], [0, .19]], young ? '#8a9a4a' : '#86592f', 22)];
    for (let i = 0; i < 5; i++) { const a = i * 1.2566; g.push(put(blade({ L: .34, w: sinw(.05, 1, .6), m: 6, cols: 1, color: (t, u, c) => c.set(young ? '#a8a84e' : '#9c6c3a') }), v3(Math.cos(a) * .172, -.14, Math.sin(a) * .172), UP, v3(-Math.sin(a), 0, Math.cos(a)))); }
    const wing = (a, L) => put(blade({ L, w: t => (.045 + .155 * Math.pow(Math.sin(Math.PI * Math.pow(t, .72) * .92 + .06), .9)) * (L > .5 ? 1 : .6), m: 26, cols: 12, curl: -.10, twist: .22, color: (t, u, c) => { const v = Math.min(Math.abs(u), Math.abs(Math.abs(u) - .5)) < .07 || Math.abs((t * 22 + Math.abs(u) * 3) % 1 - .5) < .06; c.set(young ? (v ? '#8e2f22' : '#c4553c') : (v ? '#7a4a24' : '#b98246')); } }), v3(Math.cos(a) * .06, .15, Math.sin(a) * .06), v3(Math.cos(a) * .22, 1, Math.sin(a) * .22), v3(-Math.cos(a), .1, -Math.sin(a)));
    g.push(wing(0, 1.45), wing(2.5, 1.40)); [1.25, 3.8, 5.0].forEach(a => g.push(wing(a, .15))); return mergeGeometries(g);
  }
  function flower() {   // five petals twisted like a pinwheel, cream with a pink stripe
    const g = [rod([v3(0, -.5, 0), v3(0, -.26, 0)], .03, .04, '#8f8a5c'), lathe([[0, -.28], [.09, -.25], [.13, -.1], [.12, .02], [0, .03]], '#9da36a', 16)];
    for (let i = 0; i < 5; i++) { const a = i * 1.2566; g.push(put(blade({ L: .62, w: t => .13 * Math.pow(Math.sin(Math.PI * Math.pow(t, .8) * .93 + .05), .7), m: 14, cols: 8, curl: .35, twist: .75, color: (t, u, c) => c.set('#fbf3df').lerp(C('#d2476f'), .85 * Math.exp(-Math.pow((u - .08) / .30, 2)) * (1 - t * .35)) }), v3(Math.cos(a) * .06, 0, Math.sin(a) * .06), v3(Math.cos(a), .85, Math.sin(a)), v3(-Math.cos(a) * .6, 1, -Math.sin(a) * .6))); if (i < 2) g.push(put(blade({ L: .24, w: sinw(.04, .8), m: 4, color: (t, u, c) => c.set('#a9ab70') }), v3(Math.cos(a + .6) * .1, 0, Math.sin(a + .6) * .1), v3(Math.cos(a + .6), 1.2, Math.sin(a + .6)), UP)); }
    for (let i = 0; i < 26; i++) { const a = i * GA, q = .02 + .05 * Math.sqrt(i / 26); g.push(rod([v3(Math.cos(a) * q, .02, Math.sin(a) * q), v3(Math.cos(a) * q * 1.3, .17, Math.sin(a) * q * 1.3), v3(Math.cos(a) * q * 1.3, .27, Math.sin(a) * q * 1.3)], .009, .004, '#e3bb4a', 3, 4)); } return mergeGeometries(g);
  }
  const fr = fruit(true), fr2 = fruit(false), fl = flower(), sites = K.spread(G.twigs.filter(t => t.c.getPointAt(1).y > 15), small ? 46 : 74, .8), a1 = [], a2 = [], a3 = [], fc = [], rc = [];
  // fruit hang from the twig, wings down; once shed the heavy nut leads and the wings trail upward
  sites.forEach((t, i) => { const p = t.c.getPointAt(.72).add(v3(0, -.10, 0)); if (i % 4 === 0) { a3.push(frame(t.c.getPointAt(1).add(v3(0, .16, 0)), v3(rr(-.5, .5), 1, rr(-.5, .5)), v3(1, 0, 0), .42)); fc.push(t.c.getPointAt(1)); } else for (let k = 0; k < 2; k++) { (rand() < .6 ? a1 : a2).push(frame(p.clone().add(v3(rr(-.12, .12), -rr(0, .12), rr(-.12, .12))), v3(rr(-.35, .35), -1, rr(-.35, .35)), v3(Math.cos(i + k), 0, Math.sin(i + k)), .44)); rc.push(p.clone().setY(p.y - .25)); } });
  const fall = []; for (let i = 0; i < 9; i++) { const a = rr(.2, 6), r = rr(5.4, 8.5); fall.push(frame(v3(Math.cos(a) * r, rr(2, 13), Math.sin(a) * r), v3(rr(-.25, .25), 1, rr(-.25, .25)), v3(Math.cos(i), 0, Math.sin(i)), .46)); }
  [[fr, a1], [fr2, a2.concat(fall)], [fl, a3]].forEach(([g, m]) => m.length && reg(K.inst(g, K.organMat(), m), 'cones', { pick: false }));
  const all = [...fc, ...rc], cp = proxy(all, .42, 'cones');
  const { grassMat, soilMats } = K.ground(FOREST);

  const INSETS = {
    disc: K.disc({ outer: '#a49a88', inner: '#b8895c', sap: '#d9bf98', heart: '#9c4f38', hw: .82, barkW: .05, innerW: .04, canals: 60, pores: 620, barkMap: barkT }),
    leaf: K.leafPair(leafHi, lm, T('Mặt trên và mặt dưới lá', 'Upper and lower leaf face'), { blade: v3(-.3, .15, .1), hair: v3(.42, .1, .1) }, 1.62),
    flower: K.organ(fl, T('Hoa xoắn chong chóng', 'Pinwheel flower'), { lens: .95, scale: 1.05, y: -.06, pts: { flower: v3(0, .2, .3) } }),
    fruit: K.organ(fr2, T('Quả hai cánh lớn', 'Two-winged fruit'), { lens: 1.2, scale: 1.14, y: -.74, turn: 1.15, pts: { nut: v3(0, -.75, .2), wing: v3(.2, .2, .1) } })
  };
  INSETS.flower.userData.tilt = new THREE.Quaternion().setFromEuler(new THREE.Euler(.75, 0, 0));
  const ip = K.insetPoint, sh = K.showy(tips, 16, 20), rf = K.showy(rc, 15.5, 20), lb = lat.find(c => K.inWedge(c.getPointAt(.4)) && c.getPointAt(.4).x > .8) || lat[1], fe = ends.filter(p => K.inWedge(p))[3] || ends[0];
  const SUB = {
    lateral: { get: () => lb.getPointAt(.42), dist: 7, elev: 8, az: 'wedge' }, myco: { get: () => fe, dist: 2.6, elev: 10, az: 'wedge' },
    bole: { get: () => at(8), dist: 26, elev: 2, az: 'cur' }, bark: { get: ip('disc', 'bark'), dist: 5.4, az: 'cur' }, resin: { get: ip('disc', 'special'), dist: 4.4, az: 'cur' },
    form: { get: () => at(18), dist: 24, elev: 6, az: 'cur' }, stipule: { get: () => sh.clone().add(v3(0, .16, 0)), dist: 2.8, elev: 14, az: 'out' },
    blade: { get: ip('leaf', 'blade'), dist: 4, az: 'cur' }, hair: { get: ip('leaf', 'hair'), dist: 3.4, az: 'cur' }, flower: { get: ip('flower', 'flower'), dist: 3.6, az: 'cur' }, fruit: { get: ip('fruit', 'nut'), dist: 4, az: 'cur' }, wing: { get: ip('fruit', 'wing'), dist: 4, az: 'cur' }
  };
  const focus = K.focusBy({
    roots: { at: () => v3(1.9, -1.7, 1.9), d: 17, e: 8, az: 'wedge' }, trunk: { at: () => at(3), d: 11, az: 'cur', shift: 1.3, ins: [['disc', 3.0, .3]] }, branches: { at: () => at(18), d: 25, e: 6, az: 'cur' },
    needles: { at: p => K.nearest(tips, p, sh), d: 7.4, e: 12, az: 'out', shift: 1.2, ins: [['leaf', 2.3, .1]] }, cones: { at: p => K.nearest(all, p, rf), d: 7.8, e: 4, az: 'out', shift: 1.3, ins: [['fruit', 2.2, -.85], ['flower', 2.4, 1.45]] }
  });
  return { SUB, INSETS, focus, grassMat, soilMats, home: { t: v3(0, 10.0, 0), d: 54, e: 8 }, near: [[lp, tips], [cp, all]], ruler: K.staff(U) };
}

/* pale fungal mantle on the finest root tips */
function myco(K, R) {
  const { THREE, rr, v3 } = K, p = [], seg = []; R.ends.forEach(e => { for (let k = 0; k < 5; k++) p.push(e.clone().add(v3(rr(-.25, .25), rr(-.3, .05), rr(-.25, .25)))); });
  const m = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(.03, 0), new THREE.MeshStandardMaterial({ color: '#f2ead6', roughness: .7 }), p.length), M = new THREE.Matrix4(); p.forEach((q, i) => m.setMatrixAt(i, M.makeTranslation(q.x, Math.min(q.y, -.08), q.z))); m.frustumCulled = false; K.reg(m, 'roots', { pick: false, cast: false });
  // threads from the root tip out into the soil
  p.forEach((q, i) => { const e = R.ends[Math.floor(i / 5)], y = Math.min(q.y, -.08), o = v3(q.x + (q.x - e.x) * .9, Math.min(-.05, y + (y - e.y) * .9), q.z + (q.z - e.z) * .9); seg.push(e, v3(q.x, y, q.z), v3(q.x, y, q.z), o); });
  const h = new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(seg), new THREE.LineBasicMaterial({ color: '#f2ead6', transparent: true, opacity: .8 })); h.frustumCulled = false; K.reg(h, 'roots', { pick: false, cast: false });
}

/* ───────────────── Hopea odorata, Sao đen ───────────────── */
export function sao(ctx) {
  const K = broad(ctx), { v3, rr, rand, tube, curve, rod, ball, lathe, blade, put, frame, C, reg, proxy, mergeGeometries, THREE, lerp, clamp, UP, GA, small } = K;
  const U = .70, H = 22, barkT = K.bark({ base: '#5a4636', dark: '#1f1711', light: '#846a52', cracks: 70, crackW: 4, plates: 40 });
  const at = y => v3(.09 * Math.sin(y * .18 + 1), y, .08 * Math.sin(y * .15)), rT = y => .46 * Math.pow(1 - clamp(y / (H + 1.5), 0, 1), .85) + .02;
  const wood = c => new THREE.MeshStandardMaterial({ map: barkT, bumpMap: barkT, bumpScale: 2.2, color: c, roughness: 1 });
  const tp = []; for (let i = 0; i <= 24; i++) tp.push(at(lerp(-.3, H, i / 24)));
  // plate buttresses: five thin ridges running about 2 m up the stem
  const butt = (a, y) => Math.pow(Math.abs(Math.cos(a * 2.5 + .4 * Math.sin(a))), 12) * Math.pow(clamp(1 - y / 1.9, 0, 1), 1.7) * 2.5;
  reg(new THREE.Mesh(tube(curve(tp), (t, P) => rT(P.y), 150, 60, { uRep: 3, vRep: .32, noise: (t, a, P) => .035 * Math.sin(a * 13 + P.y * .6) + .02 * Math.sin(a * 21 - P.y) + butt(a, Math.max(0, P.y)) }), wood('#ffffff')), 'trunk', { receive: true });

  const R = K.rootSet(), { lat, ends } = forestRoots(K, R, { n: 10, r: .20, reach: 7, y0: .5 });
  reg(new THREE.Mesh(mergeGeometries(R.big), new THREE.MeshStandardMaterial({ map: barkT, color: '#c98d62', roughness: .95 })), 'roots');
  reg(new THREE.Mesh(mergeGeometries(R.fine), new THREE.MeshStandardMaterial({ color: '#c39a70', roughness: .95 })), 'roots');
  myco(K, R);

  // crown: tall and conical, fine twigs arching over at the ends
  const G = K.grower([
    { L: 1, n: 7, from: .22, ang: 52, up: .02, wob: .09, rr: .45, sh: .4, flat: .35 },
    { L: .40, n: 3, from: .3, ang: 44, up: -.02, wob: .10, rr: .6, sh: .2, flat: .4 },
    { L: .62, up: -.04, up2: -.34, wob: .06, tip: .5 }], (P, r, c) => c.set('#6a5442'));
  for (let i = 0, y = 9.6; y < H - .3; i++, y += rr(.42, .56)) { const t = (y - 9.6) / (H - 9.9), a = i * GA; G.grow(at(y), v3(Math.cos(a), lerp(.32, 1.4, t), Math.sin(a)), (5.9 * Math.pow(1 - t, .74) + 1.1) * lerp(.72, 1, clamp(t * 5, 0, 1)), lerp(.12, .04, t), 0, a); }
  G.grow(at(H), UP, 1.4, .05, 1);
  reg(new THREE.Mesh(mergeGeometries(G.geos), new THREE.MeshStandardMaterial({ map: barkT, vertexColors: true, roughness: .95 })), 'branches', { receive: true });

  // ovate-lanceolate leaves, slightly sickle-shaped, base unequal, in two ranks
  const w = t => .225 * Math.pow(Math.sin(Math.PI * Math.pow(t, .68)), 1.0) + .002, mk = (m, cols) => { const g = blade({ L: 1, w, m, cols, curl: .08, fold: .12, stalk: .10 }), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i); p.setX(i, p.getX(i) + .09 * y * y); } g.computeVertexNormals(); return g; };
  const leafHi = mk(24, 6), lm = K.leafMat(domatia(K.leafTex({ hue: 106, sat: 36, lit: 30, pairs: 10, veinA: .5, mid: '#ccd69a' })), '#86a05c', .42);
  function domatia(t) { return t; }
  const lv = K.leafOut(G.twigs, { mode: 'two', n: 11, len: .52, from: .06, ang: 58, droop: .14, jit: .10, hue: .29, sat: .38, lit: .50, flush: .14, flushCol: '#a9bf6a' });
  reg(K.inst(mk(5, 2), lm, lv.ms, lv.cs), 'needles', { pick: false });
  const mids = G.twigs.map(t => t.c.getPointAt(.7)), lp = proxy(mids, .48, 'needles');

  function fruit() {   // a nut of 6-8 mm between two wings of 3-6 cm
    const g = [rod([v3(0, -.17, 0), v3(0, -.09, 0)], .014, .02, '#7a6446'), lathe([[0, -.10], [.07, -.08], [.095, 0], [.07, .09], [.012, .15], [0, .17]], '#6f7f3c', 16)];
    const wing = (a, L, W) => put(blade({ L, w: t => .035 + W * Math.pow(Math.sin(Math.PI * Math.pow(t, 1.25) * .90 + .04), .8), m: 18, cols: 14, curl: -.10, twist: .15, color: (t, u, c) => c.set(Math.abs(Math.abs(u * 3.5) % 1 - .5) < .10 ? '#9b7a3e' : '#c9a965').lerp(C('#a3b060'), .5 * (1 - t)) }), v3(Math.cos(a) * .05, -.05, Math.sin(a) * .05), v3(Math.cos(a) * .28, 1, Math.sin(a) * .28), v3(-Math.cos(a), .1, -Math.sin(a)));
    g.push(wing(.2, 1.0, .13), wing(3.1, .96, .13)); [1.6, 4.4, 5.3].forEach(a => g.push(wing(a, .13, .02))); return mergeGeometries(g);
  }
  function panicle() {   // one-sided sprays of small, sweet-scented flowers
    const g = [rod([v3(0, .75, 0), v3(.05, .3, 0), v3(.12, -.25, 0), v3(.22, -.72, 0)], .020, .008, '#7f7c50', 10, 5)], main = curve([v3(0, .75, 0), v3(.05, .3, 0), v3(.12, -.25, 0), v3(.22, -.72, 0)]);
    const one = (p, d) => { const q = [lathe([[0, -.03], [.03, -.02], [.032, .02], [0, .03]], '#9aa06a', 7)]; for (let i = 0; i < 5; i++) { const a = i * 1.257; q.push(put(blade({ L: .17, w: sinw(.042, .8, .8), m: 5, curl: .25, twist: .5, color: (t, u, c) => c.set(t < .25 ? '#e8c9a4' : '#fff6d6') }), v3(Math.cos(a) * .012, .02, Math.sin(a) * .012), v3(Math.cos(a), .7, Math.sin(a)), UP)); } return put(mergeGeometries(q), p, d, v3(1, 0, 0)); };
    for (let k = 0; k < 7; k++) { const s = .16 + k * .125, p = main.getPointAt(s), sd = k % 2 ? 1 : -1, L = .52 * (1 - s * .55), e = p.clone().add(v3(sd * L, -.12 * L, .25 * L * sd)), c = curve([p, p.clone().lerp(e, .5).add(v3(0, .06, 0)), e]); g.push(rod([p, c.getPointAt(.5), e], .010, .005, '#8a875a', 6, 4)); for (let j = 0; j < 5; j++) { const q = c.getPointAt(.25 + j * .18), d = v3(sd * .35, .3, 1); g.push(one(q.clone().addScaledVector(d.normalize(), .045), d)); } }
    return mergeGeometries(g);
  }
  const fr = fruit(), fl = panicle(), sites = K.spread(G.twigs.filter(t => t.c.getPointAt(1).y > 9.5), small ? 70 : 120, .75), fm = [], rm = [], fc = [], rc = [];
  sites.forEach((t, i) => { const p = t.c.getPointAt(.85); if (i % 3 === 0) { fm.push(frame(p.clone().add(v3(0, -.22, 0)), UP, v3(Math.cos(i), 0, Math.sin(i)), .46)); fc.push(p); } else { for (let k = 0; k < 5; k++) rm.push(frame(t.c.getPointAt(.45 + k * .12).add(v3(rr(-.1, .1), -rr(.08, .24), rr(-.1, .1))), v3(rr(-.5, .5), -1, rr(-.5, .5)), v3(Math.cos(k), 0, Math.sin(k)), .30)); rc.push(p.clone().setY(p.y - .15)); } });
  for (let i = 0; i < 12; i++) { const a = rr(.2, 6), r = rr(5, 8.4); rm.push(frame(v3(Math.cos(a) * r, rr(1.5, 11), Math.sin(a) * r), v3(rr(-.3, .3), 1, rr(-.3, .3)), v3(Math.cos(i), 0, Math.sin(i)), .32)); }
  reg(K.inst(fl, K.organMat(), fm), 'cones', { pick: false }); reg(K.inst(fr, K.organMat(), rm), 'cones', { pick: false });
  const all = [...fc, ...rc], cp = proxy(all, .4, 'cones');
  const { grassMat, soilMats } = K.ground(FOREST);

  // underside with the pits (domatia) where side veins meet the midrib
  const pits = new THREE.Group(); for (let k = 0; k < 10; k++) for (const s of [-1, 1]) { const y = .10 + (12 + (k + .6) / 11 * 480) / 512 * .97, m = new THREE.Mesh(new THREE.SphereGeometry(.008, 8, 6), new THREE.MeshStandardMaterial({ color: '#4c4a22', roughness: .9 })); m.position.set(s * .024 + .09 * y * y, y, -.012 - .08 * y * y); pits.add(m); }
  const leaf = K.leafPair(leafHi, lm, T('Mặt trên và mặt dưới lá', 'Upper and lower leaf face'), { blade: v3(-.3, .1, .1), pit: v3(.42, .05, .08) }); leaf.children[1].add(pits);
  const INSETS = {
    disc: K.disc({ outer: '#3f2f24', inner: '#b87a44', sap: '#e0c890', heart: '#a4683c', hw: .74, barkW: .12, innerW: .05, canals: 26, pores: 700, barkMap: barkT }),
    leaf,
    flower: K.organ(fl, T('Chùm hoa', 'Flower spray'), { lens: 1, scale: 1.05, y: 0, pts: { flower: v3(0, .1, .2) } }),
    fruit: K.organ(fr, T('Quả hai cánh', 'Two-winged fruit'), { lens: .95, scale: 1.3, y: -.55, turn: 1.2, pts: { nut: v3(0, -.55, .13), wing: v3(.25, .2, .1) } })
  };
  const ip = K.insetPoint, sh = K.showy(mids, 12, 17), rf = K.showy(rc, 11, 17), lb = lat.find(c => K.inWedge(c.getPointAt(.4)) && c.getPointAt(.4).x > .8) || lat[1], fe = ends.filter(p => K.inWedge(p))[3] || ends[0];
  const SUB = {
    buttress: { get: () => at(.9), dist: 9, elev: 9, az: 'back' }, lateral: { get: () => lb.getPointAt(.42), dist: 7, elev: 8, az: 'wedge' }, myco: { get: () => fe, dist: 2.6, elev: 10, az: 'wedge' },
    bark: { get: ip('disc', 'bark'), dist: 5, az: 'cur' }, wood: { get: ip('disc', 'heart'), dist: 5, az: 'cur' }, resin: { get: ip('disc', 'special'), dist: 4.4, az: 'cur' },
    form: { get: () => at(15.5), dist: 27, elev: 5, az: 'cur' }, twig: { get: () => sh, dist: 4.6, elev: 6, az: 'out' },
    blade: { get: ip('leaf', 'blade'), dist: 4, az: 'cur' }, pit: { get: ip('leaf', 'pit'), dist: 2.6, az: 'cur' }, flower: { get: ip('flower', 'flower'), dist: 3.6, az: 'cur' }, fruit: { get: ip('fruit', 'nut'), dist: 3.6, az: 'cur' }, wing: { get: ip('fruit', 'wing'), dist: 3.6, az: 'cur' }
  };
  const focus = K.focusBy({
    roots: { at: () => v3(1.8, -1.2, 1.8), d: 17, e: 9, az: 'wedge' }, trunk: { at: () => at(3), d: 11, az: 'cur', shift: 1.3, ins: [['disc', 3.0, .3]] }, branches: { at: () => at(15.5), d: 28, e: 5, az: 'cur' },
    needles: { at: p => K.nearest(mids, p, sh), d: 7.4, e: 8, az: 'out', shift: 1.2, ins: [['leaf', 2.3, .1]] }, cones: { at: p => K.nearest(all, p, rf), d: 7.4, e: 4, az: 'out', shift: 1.2, ins: [['fruit', 2.1, -.9], ['flower', 2.1, 1.25]] }
  });
  return { SUB, INSETS, focus, grassMat, soilMats, home: { t: v3(0, 10.0, 0), d: 54, e: 8 }, near: [[lp, mids], [cp, all]], ruler: K.staff(U) };
}
