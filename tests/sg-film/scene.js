// Why Is Singapore Rich — scene: painted SE-Asia journal, 8 chapters, no subtitles.
// Everything built once in buildAll() under withSeed; render(t) is a pure function of t.

// ---------- timeline ----------
const VO = [ // id, start, dur (from voices/dur.json)
  ['v01', 3.00, 15.94], ['v02', 19.39, 18.85], ['v03', 38.69, 20.47],
  ['v04', 59.61, 15.24], ['v05', 75.30, 16.92], ['v06', 92.67, 21.74],
  ['v07', 114.86, 26.89], ['v08', 142.20, 15.31], ['v09', 157.96, 20.12],
  ['v10', 178.53, 23.82], ['v11', 202.80, 18.78], ['v12', 222.03, 19.33],
  ['v13', 241.81, 23.97], ['v14', 266.23, 18.94], ['v15', 285.62, 38.31],
  ['v16', 324.38, 33.06], ['v17', 357.89, 14.13], ['v18', 372.47, 34.51]];
window.VO = VO;

// ---------- palette: journal, warm paper, the sea is unpainted paper ----------
const SEA_C = '#e9dfc9';            // shallow water wash (slightly deeper than paper)
const LAND = { my: '#cfae72', id: '#c8b184', sg: '#cf4f2c', indochina: '#c2b088', other: '#d3c19a' };
const ACC = '#cf4f2c', ROUTE = '#c0392b', BLUE = '#3f7fa8', GREEN = '#6b8f5e';
const shipCols = ['#8a5a38', '#6e4a2e', '#a86a3e'];

// ---------- map machinery ----------
const MP = { k: 58, cx: 960, cy: 545, lon0: 107.2, lat0: -1.6 };
const mproj = (lon, lat) => [MP.cx + (lon - MP.lon0) * MP.k, MP.cy - (lat - MP.lat0) * MP.k];
const mmap = {};                     // coast strokes per country, land raster, singapore ring
const SG_LONLAT = [103.82, 1.35];

function buildMap() {
  const byC = {};
  for (const r of SEA) {
    const c = r.name, pts = r.pts.map(([lo, la]) => mproj(lo, la));
    (byC[c] = byC[c] || []).push(pts);
  }
  mmap.coast = [];                   // segmented ink strokes, per country in draw order
  const order = ['India', 'Thailand', 'Vietnam', 'Malaysia', 'Indonesia', 'Brunei', 'Philippines', 'Indian Ocean Ter.', 'Singapore'];
  for (const c of order) {
    if (!byC[c]) continue;
    for (const pts of byC[c]) {
      for (let i = 0; i < pts.length - 1; i += 22) {
        const seg_pts = pts.slice(i, Math.min(pts.length, i + 23));
        if (seg_pts.length > 1) mmap.coast.push({ c, s: mk(seg_pts, 3.2, INK, { prof: 'even', nb: 2, a: .8, rough: .35 }) });
      }
    }
  }
  mmap.nCoast = mmap.coast.length;
  // land raster: one offscreen canvas, each country washed separately
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const c = cv.getContext('2d');
  const pathOf = pts => { const p = new Path2D(); pts.forEach(([x, y], i) => i ? p.lineTo(x, y) : p.moveTo(x, y)); p.closePath(); return p; };
  const wash = (pts, col, a) => {
    for (let k = 0; k < 3; k++) { c.save(); c.globalAlpha = a / 3 * 1.6; c.fillStyle = col;
      c.translate(rnd(-2.5, 2.5), rnd(-2.5, 2.5)); c.fill(pathOf(pts)); c.restore(); }
  };
  for (const cName of order) {
    if (!byC[cName]) continue;
    const col = cName === 'Malaysia' || cName === 'Brunei' ? LAND.my : cName === 'Indonesia' ? LAND.id
      : cName === 'Singapore' ? LAND.sg : (cName === 'Thailand' || cName === 'Vietnam') ? LAND.indochina : LAND.other;
    for (const pts of byC[cName]) wash(pts, col, cName === 'Singapore' ? .95 : .5);
  }
  mmap.land = cv;
  // shallow-water halo: one slightly darker wash under all coasts
  const cv2 = document.createElement('canvas'); cv2.width = W; cv2.height = H;
  const c2 = cv2.getContext('2d');
  for (const cName in byC) for (const pts of byC[cName]) {
    c2.save(); c2.globalAlpha = .5; c2.fillStyle = SEA_C; c2.lineWidth = 14; c2.strokeStyle = SEA_C;
    c2.fill(pathOf(pts)); c2.stroke(pathOf(pts)); c2.restore();
  }
  mmap.shallow = cv2;
  // Singapore ring in lon/lat kept for stamps
  mmap.sgRing = (byC['Singapore'] || [])[0] || [mproj(...SG_LONLAT)];
  // soft blue-teal sea washes so the ocean is not bare paper
  const cv3 = document.createElement('canvas'); cv3.width = W; cv3.height = H;
  const c3 = cv3.getContext('2d');
  const seaBlobs = [[100.8, 2.2, 230, .17], [95.2, 1.2, 250, .14], [110.5, 4, 290, .16], [110, -4.8, 280, .14], [118.5, 6.8, 230, .1], [101.5, -6, 250, .13]];
  for (const [lo, la, r, a] of seaBlobs) {
    const [x, y] = mproj(lo, la);
    const g = c3.createRadialGradient(x, y, 8, x, y, r);
    g.addColorStop(0, `rgba(88,146,158,${a})`); g.addColorStop(1, 'rgba(88,146,158,0)');
    c3.fillStyle = g; c3.fillRect(x - r, y - r, r * 2, r * 2);
  }
  mmap.sea = cv3;
  // land life: jungle dabs, rivers, mountain ridges (baked into the land raster)
  withSeed(77, () => {
    const spots = [[101.5, 0], [102.4, 3.3], [100.2, 1.6], [114, .3], [112.2, 2], [116, -1], [103, -4.2], [106.5, -6.6], [109.6, -7.4], [121, -2.5], [98.4, 4.2], [101.8, -2.6], [104, 1.9]];
    for (const [lo, la] of spots) {
      const [x, y] = mproj(lo, la);
      for (let d = 0; d < 4; d++) {
        c.save(); c.globalAlpha = rnd(.13, .24); c.fillStyle = '#6f8a54';
        c.translate(x + rnd(-26, 26), y + rnd(-16, 16)); c.rotate(rnd(-.4, .4));
        c.beginPath(); c.ellipse(0, 0, rnd(15, 30), rnd(8, 13), 0, 0, 7); c.fill(); c.restore();
      }
    }
    const rivers = [[[101.2, -.5], [101.8, .2], [102.3, 1.1], [102.6, 2.1]], [[113.8, 1.8], [112.8, 1], [111.8, .2], [110.8, -.6]], [[100.6, 3.2], [101.4, 2.6], [102, 1.9]]];
    for (const rv of rivers) {
      const pts = rv.map(([lo, la]) => mproj(lo, la));
      c.save(); c.globalAlpha = .32; c.strokeStyle = '#5d8a96'; c.lineWidth = 3; c.lineCap = 'round';
      c.beginPath(); pts.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.stroke(); c.restore();
    }
    const mts = [[99.8, .2], [100.6, 1.2], [101.4, 2.2], [106.8, -7], [108.5, -7.4], [102.2, 4.4], [103, 4.9]];
    for (const [lo, la] of mts) {
      const [x, y] = mproj(lo, la);
      c.save(); c.globalAlpha = .42; c.strokeStyle = '#8a6a4a'; c.lineWidth = 2.5; c.lineCap = 'round';
      c.beginPath(); c.moveTo(x - 9, y + 4); c.lineTo(x, y - 6); c.lineTo(x + 9, y + 4); c.stroke(); c.restore();
    }
  });
}

// ---------- shared helpers ----------
const fade2 = (t, a, b, fi = .5, fo = .5) => ss(seg(t, a, a + fi)) * (1 - ss(seg(t, b - fo, b)));
function hand(txt, x, y, p, o = {}) {
  if (p <= 0) return;
  ctx.save(); ctx.font = `${o.w || 500} ${o.size || 30}px Caveat`; ctx.textAlign = o.align || 'left'; ctx.textBaseline = 'middle';
  const w = ctx.measureText(txt).width, x0 = o.align === 'right' ? x - w : o.align === 'center' ? x - w / 2 : x;
  ctx.beginPath(); ctx.rect(x0 - 6, y - 42, (w + 12) * eo(p), 84); ctx.clip();
  ctx.shadowColor = rgba(PAPER, .95); ctx.shadowBlur = 12;
  if (o.glow) { const gx = x0 + w / 2, gr = Math.max(w * .62, 70);
    const g = ctx.createRadialGradient(gx, y, 4, gx, y, gr);
    g.addColorStop(0, rgba(o.glow, .26 * (o.ga ?? 1) * Math.min(1, p * 1.5))); g.addColorStop(1, rgba(o.glow, 0));
    ctx.fillStyle = g; ctx.fillRect(x0 - w * .5, y - 60, w * 2, 120); }
  ctx.fillStyle = rgba(o.col || INK, (o.a ?? .9));
  ctx.fillText(txt, x, y); ctx.fillText(txt, x, y);
  ctx.restore();
}
function leader(x0, y0, x1, y1, p, bend = 20, a = .75) {
  if (p <= 0) return;
  const pts = qcurve(x0, y0, x1, y1, bend, 16), m = Math.max(1, Math.round(16 * clamp(p)));
  ctx.beginPath(); for (let i = 0; i <= m; i++) i ? ctx.lineTo(pts[i][0], pts[i][1]) : ctx.moveTo(pts[i][0], pts[i][1]);
  ctx.strokeStyle = rgba(INK, a); ctx.lineWidth = 1.6; ctx.lineCap = 'round'; ctx.stroke();
  if (p >= 1) { ctx.beginPath(); ctx.arc(x1, y1, 3, 0, 7); ctx.fillStyle = rgba(INK, a); ctx.fill(); }
}
function note(t, t0, t1, ax, ay, lx_, ly_, txt, o = {}) {
  const f = 1 - ss(seg(t, t1 - .5, t1)); if (t < t0 || f <= 0) return;
  ctx.globalAlpha = f;
  leader(lx_ + (o.lead ?? 0), ly_ + 18, ax, ay, seg(t, t0, t0 + .6), o.bend ?? 18);
  hand(txt, lx_, ly_, seg(t, t0 + .3, t0 + 1.3), o);
  ctx.globalAlpha = 1;
}
function washPoly(c, pts, fill, a, passes = 3, jit = 5) {
  for (let p = 0; p < passes; p++) {
    c.beginPath(); pts.forEach(([x, y], i) => { const yy = y + (i % 3 === 0 ? rnd(-jit, jit) : 0); i ? c.lineTo(x, yy) : c.moveTo(x, yy); });
    c.closePath(); c.globalAlpha = a / passes * 1.6; c.fillStyle = fill; c.fill();
  }
  c.globalAlpha = 1;
}
function glowName(x, y, r, col, a) {
  if (a <= 0) return;
  const g = ctx.createRadialGradient(x, y, 2, x, y, r);
  g.addColorStop(0, rgba(col, .3 * a)); g.addColorStop(.55, rgba(col, .12 * a)); g.addColorStop(1, rgba(col, 0));
  ctx.save(); ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2); ctx.restore();
}
function mono(txt, x, y, px, a = .8, align = 'left', col = INK, glow = null, ga = .5) {
  if (glow && a > 0) {
    const tw = txt.length * px * .62;
    const gx = align === 'center' ? x : align === 'right' ? x - tw / 2 : x + tw / 2;
    glowName(gx, y, Math.max(50, tw * .78), glow, ga * a);
  }
  ctx.save(); ctx.font = `400 ${px}px "IBM Plex Mono"`; ctx.letterSpacing = px > 18 ? '3px' : '2px';
  ctx.textAlign = align; ctx.textBaseline = 'middle'; ctx.fillStyle = rgba(col, Math.min(1, a + .08));
  ctx.shadowColor = rgba(PAPER, .9); ctx.shadowBlur = 8;
  ctx.fillText(txt, x, y); ctx.fillText(txt, x, y); ctx.restore();
}
function serif(txt, x, y, px, a = .9, align = 'center', ital = true, col = INK) {
  ctx.save(); ctx.font = `${ital ? 'italic ' : ''}500 ${px}px "Cormorant Garamond"`;
  ctx.textAlign = align; ctx.textBaseline = 'middle'; ctx.fillStyle = rgba(col, a);
  ctx.shadowColor = rgba(PAPER, .95); ctx.shadowBlur = 12;
  ctx.fillText(txt, x, y); ctx.fillText(txt, x, y); ctx.restore();
}
// year stamp: vermilion seal, like the demo sun
function stamp(t, t0, x, y, txt, px = 46) {
  const a = ss(seg(t, t0, t0 + .5)); if (a <= 0) return;
  const pop = 1 + .14 * (1 - eo(seg(t, t0, t0 + .55)));
  withSeed(hash(txt.length * 7 + x) * 1000 | 0, () => {
    ctx.save(); ctx.translate(x, y); ctx.scale(pop, pop); ctx.globalAlpha = a;
    const w = txt.length * px * .62 + px;
    ctx.fillStyle = rgba(ACC, .16); ctx.beginPath(); ctx.roundRect(-w / 2, -px * .78, w, px * 1.56, 8); ctx.fill();
    ctx.strokeStyle = rgba(ACC, .85); ctx.lineWidth = 3; ctx.stroke();
    ctx.font = `500 ${px}px "Cormorant Garamond"`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = rgba(ACC, .95); ctx.fillText(txt, 0, 2);
    ctx.restore();
  });
}

// ---------- glyph stroke builders (all local coords, origin at anchor) ----------
function cargoShip(sc, col) {   // hull + bridge + containers; origin = waterline centre
  const S = [];
  S.push(mk(qcurve(-110 * sc, 0, 110 * sc, 0, -6 * sc, 12), 18 * sc, col, { prof: 'even', nb: 5, a: .9 }));           // hull
  S.push(mk(qcurve(-104 * sc, -14 * sc, 100 * sc, -14 * sc, 0, 10), 6 * sc, INK2, { prof: 'even', nb: 2, a: .7 }));   // deck line
  S.push(mk(qcurve(-98 * sc, -7 * sc, 96 * sc, -7 * sc, 0, 8), 3.2 * sc, '#d8c9a8', { prof: 'even', nb: 0, a: .55 })); // waterline stripe
  S.push(mk(qcurve(58 * sc, -16 * sc, 58 * sc, -52 * sc, 0, 6), 9 * sc, INK2, { prof: 'even', nb: 0, a: .8 }));       // bridge
  S.push(mk(qcurve(44 * sc, -52 * sc, 76 * sc, -52 * sc, 0, 5), 8 * sc, INK2, { prof: 'even', nb: 0, a: .7 }));
  S.push(mk(qcurve(52 * sc, -40 * sc, 66 * sc, -40 * sc, 0, 2), 4 * sc, INK2, { prof: 'even', nb: 0, a: .6 }));  // bridge windows
  S.push(mk(qcurve(30 * sc, -16 * sc, 33 * sc, -42 * sc, 0, 4), 10 * sc, ACC, { prof: 'even', nb: 2, a: .75 }));      // funnel
  S.push(mk(qcurve(58 * sc, -56 * sc, 76 * sc, -60 * sc, 5, 3), 4 * sc, ROUTE, { prof: 'leaf', nb: 0, a: .85 }));     // flag
  return S;
}
function containersOn(sc, n, cols) { // rows of container dabs on the hull
  const S = [];
  for (let i = 0; i < n; i++) {
    const x = -92 * sc + i * 24 * sc;
    S.push(mk(qcurve(x, -26 * sc, x + 17 * sc, -26 * sc, 0, 3), 15 * sc, cols[i % cols.length], { prof: 'leaf', nb: 0, a: .88 }));
    if (i % 2) S.push(mk(qcurve(x + 2 * sc, -40 * sc, x + 15 * sc, -40 * sc, 0, 3), 13 * sc, cols[(i + 2) % cols.length], { prof: 'leaf', nb: 0, a: .8 }));
  }
  return S;
}
function sailShip(sc) {          // 1819-era sailing ship
  const S = [];
  S.push(mk(qcurve(-46 * sc, 0, 46 * sc, 0, -8 * sc, 8), 12 * sc, '#5c452c', { prof: 'even', nb: 4, a: .9 }));
  S.push(mk(qcurve(-40 * sc, -7 * sc, 42 * sc, -7 * sc, 0, 6), 2.6 * sc, '#e8dfc8', { prof: 'even', nb: 0, a: .5 }));  // hull stripe
  S.push(mk(qcurve(0, -4 * sc, 0, -84 * sc, 0, 6), 5 * sc, INK2, { prof: 'even', nb: 0, a: .85 }));                   // mast
  S.push(mk(qcurve(0, -78 * sc, -40 * sc, -6 * sc, 0, 6), 2 * sc, INK2, { prof: 'even', nb: 0, a: .5 }));             // rigging
  S.push(mk(qcurve(0, -78 * sc, 42 * sc, -6 * sc, 0, 6), 2 * sc, INK2, { prof: 'even', nb: 0, a: .5 }));
  S.push(mk(qcurve(-34 * sc, -18 * sc, 34 * sc, -18 * sc, -16 * sc, 8), 7 * sc, '#e8dfc8', { prof: 'leaf', nb: 3, a: .95 })); // sail
  S.push(mk(qcurve(-24 * sc, -46 * sc, 24 * sc, -46 * sc, -12 * sc, 7), 6 * sc, '#e8dfc8', { prof: 'leaf', nb: 3, a: .9 }));
  S.push(mk(qcurve(0, -84 * sc, 12 * sc, -76 * sc, 2, 4), 3 * sc, ACC, { prof: 'tip', nb: 0, a: .9 }));               // pennant
  return S;
}
function smallShip(sc, col) {
  const S = [];
  S.push(mk(qcurve(-40 * sc, 0, 40 * sc, 0, -4 * sc, 8), 11 * sc, col, { prof: 'even', nb: 4, a: .88 }));
  S.push(mk(qcurve(-4 * sc, -9 * sc, 10 * sc, -9 * sc, 0, 3), 7 * sc, '#6a5a40', { prof: 'even', nb: 0, a: .75 }));    // cabin
  S.push(mk(qcurve(20 * sc, -8 * sc, 20 * sc, -26 * sc, 0, 4), 7 * sc, INK2, { prof: 'even', nb: 0, a: .8 }));        // mast
  S.push(mk(qcurve(20 * sc, -26 * sc, 32 * sc, -31 * sc, 4, 3), 3.5 * sc, ACC, { prof: 'leaf', nb: 0, a: .85 }));     // flag
  return S;
}
function craneGlyph(sc) {        // port crane: ink line construction + working cable
  const S = [];
  S.push(mk(qcurve(0, 0, 0, -120 * sc, 0, 6), 7 * sc, INK2, { prof: 'even', nb: 0, a: .85 }));
  S.push(mk(qcurve(-16 * sc, 0, 16 * sc, 0, 0, 4), 6 * sc, INK2, { prof: 'even', nb: 0, a: .8 }));
  S.push(mk(qcurve(-20 * sc, 0, 20 * sc, 0, 0, 3), 9 * sc, INK2, { prof: 'even', nb: 0, a: .55 }));                   // base
  S.push(mk(qcurve(0, -118 * sc, -70 * sc, -96 * sc, 4, 6), 5 * sc, INK2, { prof: 'even', nb: 0, a: .85 }));           // jib back
  S.push(mk(qcurve(0, -118 * sc, 88 * sc, -100 * sc, -4, 6), 5 * sc, INK2, { prof: 'even', nb: 0, a: .9 }));           // jib fwd
  S.push(mk(qcurve(60 * sc, -106 * sc, 60 * sc, -44 * sc, 0, 4), 2.4 * sc, INK2, { prof: 'even', nb: 0, a: .7 }));     // cable
  S.push(mk(qcurve(46 * sc, -44 * sc, 74 * sc, -44 * sc, 0, 2), 11 * sc, ACC, { prof: 'leaf', nb: 0, a: .85 }));       // hanging load
  return S;
}
function factoryGlyph(sc) {      // shed with sawtooth roof + chimney + details
  const S = [];
  S.push(mk(qcurve(-70 * sc, 0, -70 * sc, -46 * sc, 0, 5), 5 * sc, INK2, { prof: 'even', nb: 0, a: .8 }));
  S.push(mk(qcurve(70 * sc, 0, 70 * sc, -46 * sc, 0, 5), 5 * sc, INK2, { prof: 'even', nb: 0, a: .8 }));
  S.push(mk(qcurve(-70 * sc, 0, 70 * sc, 0, 0, 6), 5 * sc, INK2, { prof: 'even', nb: 0, a: .8 }));
  S.push(mk(qcurve(-70 * sc, -46 * sc, -35 * sc, -66 * sc, 0, 4), 5 * sc, INK2, { prof: 'even', nb: 0, a: .8 }));
  S.push(mk(qcurve(-35 * sc, -66 * sc, -35 * sc, -46 * sc, 0, 3), 5 * sc, INK2, { prof: 'even', nb: 0, a: .8 }));
  S.push(mk(qcurve(0, -46 * sc, 35 * sc, -66 * sc, 0, 4), 5 * sc, INK2, { prof: 'even', nb: 0, a: .8 }));
  S.push(mk(qcurve(35 * sc, -66 * sc, 35 * sc, -46 * sc, 0, 3), 5 * sc, INK2, { prof: 'even', nb: 0, a: .8 }));
  S.push(mk(qcurve(-35 * sc, -64 * sc, 0, -64 * sc, 0, 3), 3 * sc, ACC, { prof: 'even', nb: 0, a: .7 }));              // ridge accents
  S.push(mk(qcurve(35 * sc, -64 * sc, 66 * sc, -64 * sc, 0, 3), 3 * sc, ACC, { prof: 'even', nb: 0, a: .7 }));
  for (const wx of [-56, -34, -12, 10, 32])                                                                            // windows
    S.push(mk(qcurve(wx * sc, -30 * sc, (wx + 14) * sc, -30 * sc, 0, 2), 6.5 * sc, '#7a8a90', { prof: 'even', nb: 0, a: .75 }));
  S.push(mk(qcurve(-16 * sc, 0, -16 * sc, -20 * sc, 0, 3), 3.5 * sc, INK2, { prof: 'even', nb: 0, a: .75 }));          // door
  S.push(mk(qcurve(2 * sc, 0, 2 * sc, -20 * sc, 0, 3), 3.5 * sc, INK2, { prof: 'even', nb: 0, a: .75 }));
  S.push(mk(qcurve(-16 * sc, -20 * sc, 2 * sc, -20 * sc, 0, 2), 3.5 * sc, INK2, { prof: 'even', nb: 0, a: .75 }));
  S.push(mk(qcurve(48 * sc, 0, 50 * sc, -88 * sc, 2, 5), 9 * sc, '#7a6248', { prof: 'even', nb: 2, a: .85 }));         // chimney
  S.push(mk(qcurve(43 * sc, -56 * sc, 56 * sc, -58 * sc, 0, 2), 3 * sc, INK2, { prof: 'even', nb: 0, a: .5 }));   // bands
  S.push(mk(qcurve(43 * sc, -74 * sc, 57 * sc, -76 * sc, 0, 2), 3 * sc, INK2, { prof: 'even', nb: 0, a: .5 }));
  S.push(mk(qcurve(52 * sc, -96 * sc, 62 * sc, -116 * sc, 7, 4), 4 * sc, '#9a8f7a', { prof: 'even', nb: 0, a: .5 }));  // smoke
  S.push(mk(qcurve(58 * sc, -116 * sc, 50 * sc, -134 * sc, -6, 4), 3.5 * sc, '#9a8f7a', { prof: 'even', nb: 0, a: .38 }));
  return S;
}
function chipGlyph(sc) {         // microchip: square + pins + inner die
  const S = [];
  S.push(mk(qcurve(-14 * sc, -14 * sc, 14 * sc, -14 * sc, 0, 4), 5 * sc, INK2, { prof: 'even', nb: 0, a: .85 }));
  S.push(mk(qcurve(14 * sc, -14 * sc, 14 * sc, 14 * sc, 0, 4), 5 * sc, INK2, { prof: 'even', nb: 0, a: .85 }));
  S.push(mk(qcurve(14 * sc, 14 * sc, -14 * sc, 14 * sc, 0, 4), 5 * sc, INK2, { prof: 'even', nb: 0, a: .85 }));
  S.push(mk(qcurve(-14 * sc, 14 * sc, -14 * sc, -14 * sc, 0, 4), 5 * sc, INK2, { prof: 'even', nb: 0, a: .85 }));
  S.push(mk(qcurve(-6 * sc, -6 * sc, 6 * sc, -6 * sc, 0, 3), 2.6 * sc, ACC, { prof: 'even', nb: 0, a: .8 }));          // inner die
  S.push(mk(qcurve(6 * sc, -6 * sc, 6 * sc, 6 * sc, 0, 3), 2.6 * sc, ACC, { prof: 'even', nb: 0, a: .8 }));
  S.push(mk(qcurve(6 * sc, 6 * sc, -6 * sc, 6 * sc, 0, 3), 2.6 * sc, ACC, { prof: 'even', nb: 0, a: .8 }));
  S.push(mk(qcurve(-6 * sc, 6 * sc, -6 * sc, -6 * sc, 0, 3), 2.6 * sc, ACC, { prof: 'even', nb: 0, a: .8 }));
  for (const s of [-8, 0, 8]) {
    S.push(mk(qcurve(s * sc, -14 * sc, s * sc, -24 * sc, 0, 3), 2.6 * sc, INK2, { prof: 'even', nb: 0, a: .8 }));
    S.push(mk(qcurve(s * sc, 14 * sc, s * sc, 24 * sc, 0, 3), 2.6 * sc, INK2, { prof: 'even', nb: 0, a: .8 }));
  }
  return S;
}
function hdbBlock(sc, rows) {    // HDB slab: outline + roof lip + pillars
  const S = [];
  S.push(mk(qcurve(-90 * sc, 0, -90 * sc, -170 * sc, 0, 6), 5.5 * sc, INK2, { prof: 'even', nb: 0, a: .85 }));
  S.push(mk(qcurve(90 * sc, 0, 90 * sc, -170 * sc, 0, 6), 5.5 * sc, INK2, { prof: 'even', nb: 0, a: .85 }));
  S.push(mk(qcurve(-90 * sc, -170 * sc, 90 * sc, -170 * sc, 0, 6), 5.5 * sc, INK2, { prof: 'even', nb: 0, a: .85 }));
  S.push(mk(qcurve(-90 * sc, 0, 90 * sc, 0, 0, 6), 5.5 * sc, INK2, { prof: 'even', nb: 0, a: .85 }));
  S.push(mk(qcurve(-78 * sc, -170 * sc, -60 * sc, -184 * sc, 0, 3), 4.5 * sc, INK2, { prof: 'even', nb: 0, a: .8 }));
  S.push(mk(qcurve(78 * sc, -170 * sc, 60 * sc, -184 * sc, 0, 3), 4.5 * sc, INK2, { prof: 'even', nb: 0, a: .8 }));
  S.push(mk(qcurve(-60 * sc, -184 * sc, 60 * sc, -184 * sc, 0, 3), 5 * sc, ACC, { prof: 'even', nb: 0, a: .75 }));      // roof line
  S.push(mk(qcurve(-58 * sc, 0, -58 * sc, -22 * sc, 0, 3), 4 * sc, INK2, { prof: 'even', nb: 0, a: .6 }));
  S.push(mk(qcurve(0, 0, 0, -22 * sc, 0, 3), 4 * sc, INK2, { prof: 'even', nb: 0, a: .6 }));
  S.push(mk(qcurve(58 * sc, 0, 58 * sc, -22 * sc, 0, 3), 4 * sc, INK2, { prof: 'even', nb: 0, a: .6 }));
  return S;
}
function hdbWindows(sc, rows) {  // dots drawn as paint dabs (separate so they paint last)
  const S = [];
  for (let r = 0; r < rows; r++) for (let cc = 0; cc < 7; cc++) {
    const x = -70 * sc + cc * 23 * sc, y = -150 * sc + r * 26 * sc;
    S.push(mk(qcurve(x, y, x + 9 * sc, y, 0, 3), 7 * sc, '#c9a05a', { prof: 'even', nb: 0, a: .8 }));
  }
  return S;
}
function towerGlyph(sc, h) {     // city tower: body + spire + window bands
  const S = [];
  S.push(mk(qcurve(-22 * sc, 0, -20 * sc, -h * sc, 2, 6), 26 * sc, '#9aa4a8', { prof: 'even', nb: 3, a: .6 }));
  S.push(mk(qcurve(22 * sc, 0, 20 * sc, -h * sc * .82, -2, 6), 22 * sc, '#8a969c', { prof: 'even', nb: 3, a: .55 }));
  S.push(mk(qcurve(0, -h * sc, 0, -h * sc - 16 * sc, 0, 3), 3 * sc, INK2, { prof: 'even', nb: 0, a: .7 }));             // spire
  S.push(mk(qcurve(-13 * sc, -h * sc * .3, 13 * sc, -h * sc * .3, 0, 2), 2.6 * sc, '#5f6a70', { prof: 'even', nb: 0, a: .65 }));
  S.push(mk(qcurve(-14 * sc, -h * sc * .55, 14 * sc, -h * sc * .55, 0, 2), 2.6 * sc, '#5f6a70', { prof: 'even', nb: 0, a: .65 }));
  S.push(mk(qcurve(-11 * sc, -h * sc * .78, 11 * sc, -h * sc * .78, 0, 2), 2.6 * sc, '#5f6a70', { prof: 'even', nb: 0, a: .65 }));
  return S;
}
function waveGlyph(x, y, w_, col, a) {
  return mk(qcurve(x, y, x + w_, y, (hash(x * .01 + y) - .5) * w_ * .3, 8), 3.5, col, { prof: 'even', nb: 2, a });
}
function palmGlyph(sc) {
  const S = [];
  S.push(mk(qcurve(0, 0, 2 * sc, -46 * sc, 3 * sc, 6), 4 * sc, '#7a5a34', { prof: 'tip', nb: 0, a: .85 }));
  for (let i = 0; i < 6; i++) { const a = -Math.PI / 2 + (i / 5 - .5) * 2.4; S.push(mk(polar(2 * sc, -46 * sc, a, 26 * sc, 6 * sc, 5), 4 * sc, GREEN, { prof: 'leaf', nb: 0, a: .8 })); }
  return S;
}
function treeGlyph(sc, col) {
  const S = [];
  S.push(mk(qcurve(0, 0, rnd(-3, 3) * sc, -30 * sc, 2 * sc, 5), 4 * sc, '#6a4a2c', { prof: 'tip', nb: 0, a: .8 }));
  clump(S, 0, -44 * sc, 20 * sc, 9, [col], { l0: 10 * sc, l1: 18 * sc, w0: 5 * sc, w1: 9 * sc });
  return S;
}
function personGlyph(sc, col) {  // tiny standing figure (like demo's scale human)
  const S = [];
  S.push(mk(qcurve(0, 0, 0, -16 * sc, 0, 4), 5 * sc, col, { prof: 'even', nb: 0, a: .9 }));
  S.push(mk(qcurve(0, -16 * sc, 0, -26 * sc, 0, 3), 5 * sc, col, { prof: 'even', nb: 0, a: .9 }));
  S.push(mk(polar(0, -31 * sc, 0, 5 * sc, 0, 4), 7 * sc, col, { prof: 'leaf', nb: 0, a: .9 }));
  return S;
}

// ============================================================ camera helpers per chapter
function camPush(t, keys) { return { s: monotone(keys.s)(t), x: monotone(keys.x)(t), y: monotone(keys.y)(t) }; }
function applyCam(cam) { ctx.translate(960, 540); ctx.scale(cam.s, cam.s); ctx.translate(-cam.x, -cam.y); }

// draw the painted map into current transform; reveal = coast stroke progress, washA = land alpha
function drawMapLayer(t, coastP, washA, landAlpha = 1) {
  if (washA > 0) {
    ctx.save(); ctx.globalAlpha = washA * landAlpha;
    ctx.filter = 'blur(2.4px)'; ctx.drawImage(mmap.sea, 0, 0);
    ctx.drawImage(mmap.shallow, 0, 0); ctx.filter = 'none';
    ctx.globalAlpha = washA * landAlpha; ctx.drawImage(mmap.land, 0, 0);
    ctx.restore();
  }
  if (coastP > 0) {
    const N = mmap.nCoast, m = coastP * N * 1.12;
    for (let i = 0; i < N; i++) drawS(ctx, mmap.coast[i].s, clamp(m - i));
  }
}
// dashed route along lon/lat waypoints
function drawRoute(ptsLL, p, col, wd = 4, dash = [14, 10]) {
  if (p <= 0) return;
  const pts = ptsLL.map(([lo, la]) => mproj(lo, la));
  const total = pts.length - 1, m = total * p;
  const k = Math.floor(m), f = m - k;
  ctx.save(); ctx.setLineDash(dash); ctx.strokeStyle = rgba(col, .9); ctx.lineWidth = wd; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i <= k; i++) ctx.lineTo(pts[i][0], pts[i][1]);
  if (k < total) { const a = pts[k], b = pts[k + 1]; ctx.lineTo(lerp(a[0], b[0], f), lerp(a[1], b[1], f)); }
  ctx.stroke(); ctx.restore();
}
const MALACCA = [[96.0, 6.4], [97.5, 5.6], [99.5, 3.8], [101.3, 2.6], [102.6, 1.6], [103.7, 1.25], [104.6, 1.4], [106.0, 1.9], [108.5, 2.7], [111.5, 3.9], [115.0, 5.8]];

// ============================================================ C1 · the map (3 - 58.4)
function chMap(t) {
  const cam = camPush(t, {
    s: [[3, 1], [30, 1], [40, 1.08], [52, 1.08], [58.4, 1]],
    x: [[3, 960], [40, 930], [58.4, 960]],
    y: [[3, 540], [40, 560], [58.4, 540]] });
  ctx.save(); applyCam(cam);
  // brush-edge wipe reveal (opening move)
  const wv = seg(t, 2.6, 6.2);
  if (wv < 1) {
    const X = lerp(-300, 2250, eio(wv));
    ctx.beginPath(); ctx.moveTo(-400, -400);
    for (let y = -400; y <= 1500; y += 50) ctx.lineTo(X + (vnoise(y * .004) - .5) * 200, y);
    ctx.lineTo(-400, 1500); ctx.closePath(); ctx.clip();
  }
  const washA = ss(seg(t, 4.2, 8.5));
  drawMapLayer(t, seg(t, 3.0, 10.5), washA);
  // country labels
  if (t > 7) {
    const la = ss(seg(t, 7, 8.5));
    const [mx, my] = mproj(102.2, 4.2); mono('MALAYSIA', mx, my, 24, .85 * la, 'center', INK, '#d9a13c', .8);
    const [ix, iy] = mproj(101.5, -3.2); mono('INDONESIA', ix, iy, 24, .8 * la, 'center', INK, '#3f8f8a', .8);
    mono('THAILAND', mproj(101.2, 7.6)[0], mproj(101.2, 7.6)[1], 24, .7 * la, 'center', INK, '#c9a05a', .7);
  }
  // Singapore: vermilion stamp + halo
  const sa = ss(seg(t, 10.8, 11.8));
  if (sa > 0) {
    const [sx, sy] = mproj(...SG_LONLAT);
    const pulse = 1 + .05 * Math.sin(t * 1.4);
    const g = ctx.createRadialGradient(sx, sy, 2, sx, sy, 60 * pulse);
    g.addColorStop(0, rgba(ACC, .4 * sa)); g.addColorStop(1, rgba(ACC, 0));
    ctx.fillStyle = g; ctx.fillRect(sx - 70, sy - 70, 140, 140);
    ctx.save(); ctx.translate(sx, sy - 34); ctx.scale(pulse, pulse);
    ctx.fillStyle = rgba(ACC, .9 * sa); ctx.beginPath(); ctx.arc(0, 0, 7, 0, 7); ctx.fill(); ctx.restore();
    note(t, 11.6, 17.5, sx + 4, sy - 40, sx + 120, sy - 150, 'Singapore', { size: 36, col: ACC, glow: ACC, ga: 1.5 });
    leader(sx + 90, sy - 132, sx + 6, sy - 42, seg(t, 11.4, 11.9), 10, .8);
  }
  ctx.restore();
  // ---- GDP bars (v02) ----
  const bp = seg(t, 21.5, 26.5);
  if (bp > 0) {
    ctx.save(); ctx.globalAlpha = fade2(t, 21.5, 36.5, .8, .8);
    const x0 = 1180, y0 = 640, unit = 6.2;
    const rows = [['SINGAPORE', 99, ACC], ['MALAYSIA', 13, '#a8895a'], ['INDONESIA', 5, '#8f8564']];
    rows.forEach(([lab, v, col], i) => {
      const q = clamp(bp * 3 - i);
      const w = v * unit * eo(q);
      withSeed(500 + i, () => drawS(ctx, mk(qcurve(x0, y0 + i * 92, x0 + Math.max(4, w), y0 + i * 92, 0, 8), 34, col, { prof: 'even', nb: 4, a: .82 })));
      mono(lab, x0 - 14, y0 + i * 92, 17, .85 * q, 'right');
      if (q >= 1) mono('$' + (v === 99 ? '98,900' : v === 13 ? '13,000' : '5,300'), x0 + w + 16, y0 + i * 92, 19, .9, 'left', col === ACC ? ACC : INK);
    });
    mono('GDP PER CAPITA · 2025 · US$', x0, y0 - 74, 15, .6 * bp);
    ctx.restore();
  }
  // ---- the question (v03) ----
  const qp = seg(t, 44.5, 46.5);
  if (qp > 0) note(t, 44.5, 56.5, 620, 880, 300, 950, 'so how did it happen?', { size: 40, w: 600 });
  // comparison arrow for v02 tail handled by bars
  // ---- "smaller than major cities" inset (v03) ----
  const ip = seg(t, 40.5, 42.5);
  if (ip > 0) {
    const [sx, sy] = mproj(...SG_LONLAT);
    ctx.save(); ctx.globalAlpha = fade2(t, 40.5, 57, .8, .8);
    ctx.setLineDash([5, 5]); ctx.strokeStyle = rgba(INK, .55); ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.arc(sx, sy, 34 + 26 * eo(ip), 0, 7); ctx.stroke(); ctx.setLineDash([]);
    hand('smaller than many cities', sx - 260, sy + 96, seg(t, 41.5, 43), { size: 28 });
    ctx.restore();
  }
}

// ============================================================ C2 · the strait (58.4 - 113.6)
function chStrait(t) {
  const cam = camPush(t, {
    s: [[57.5, 2.5], [64, 2.9], [75, 2.9], [92, 2.4], [105, 2.4], [113.6, 2.9]],
    x: [[57.5, mproj(102.5, 0)[0]], [75, mproj(102.2, 0)[0]], [92, mproj(104, 1)[0]], [113.6, mproj(103.5, 1.3)[0]]],
    y: [[57.5, mproj(0, 1.5)[1]], [75, mproj(0, 1.8)[1]], [92, mproj(0, 1.2)[1]], [113.6, mproj(0, 1.3)[1]]] });
  ctx.save(); applyCam(cam);
  const rev = seg(t, 58.6, 62.5);
  drawMapLayer(t, .2 + .8 * rev, ss(seg(t, 58.6, 61)), .96);
  // the strait: label + emphasised shores
  const la = ss(seg(t, 62, 63.5));
  const [stx, sty] = mproj(100.6, 3.1);
  if (la > 0) { ctx.save(); ctx.translate(stx, sty); ctx.rotate(-.62);
    mono('STRAIT OF MALACCA', 0, 0, 24, .9 * la, 'center', '#7a2f1e', ROUTE, .7); ctx.restore(); }
  mono('INDIAN OCEAN', mproj(97.4, -2.3)[0], mproj(97.4, -2.3)[1], 19, .55 * la, 'center', INK, '#3f7fa8', .8);
  mono('SOUTH CHINA SEA', mproj(106.6, 2.7)[0], mproj(106.6, 2.7)[1], 19, .55 * la, 'center', INK, '#3f7fa8', .8);
  // Malacca route paints along
  drawRoute(MALACCA, seg(t, 63.5, 69), ROUTE, 5);
  // ships riding the route (pure fns of t)
  const ships = [[66.5, .18, 1.0], [68.5, .32, .8], [70.5, .5, 1.1], [73, .68, .9]];
  for (let i = 0; i < ships.length; i++) {
    const [t0, ph, sc] = ships[i];
    const a = ss(seg(t, t0, t0 + 1)); if (a <= 0) continue;
    const p = (ph + (t - t0) * .012) % 1;
    const pts = MALACCA.map(([lo, la2]) => mproj(lo, la2));
    const k = p * (pts.length - 1), k0 = Math.floor(k), f = k - k0;
    const X = lerp(pts[k0][0], pts[Math.min(k0 + 1, pts.length - 1)][0], f), Y = lerp(pts[k0][1], pts[Math.min(k0 + 1, pts.length - 1)][1], f);
    const pts2 = pts[Math.min(k0 + 1, pts.length - 1)], pts1 = pts[k0];
    const ang = Math.atan2(pts2[1] - pts1[1], pts2[0] - pts1[0]);
    withSeed(600 + i, () => {
      ctx.save(); ctx.translate(X, Y); ctx.rotate(ang); ctx.scale(sc, sc); ctx.globalAlpha = a;
      for (const s of sailShip(0.5)) drawS(ctx, s, 1);
      // wake
      drawS(ctx, mk(qcurve(-60, 2, -130, 6, -4, 6), 3, INK, { prof: 'even', nb: 0, a: .25 }), 1);
      ctx.restore();
    });
  }
  // 1819 stamp + Raffles note
  stamp(t, 82.5, mproj(103.9, 1.1)[0], mproj(103.9, 1.1)[1] + 46, '1819', 44);
  note(t, 84.5, 91.5, mproj(103.9, 1.1)[0] + 20, mproj(103.9, 1.1)[1] + 60, mproj(103.9, 1.1)[0] + 180, mproj(103.9, 1.1)[1] + 170, 'Raffles · a trading post', { size: 30 });
  // trade web (v06): lines out of Singapore to the map edges
  const wp = seg(t, 95.5, 101.5);
  if (wp > 0) {
    const [sx, sy] = mproj(...SG_LONLAT);
    const targets = [[92.5, 4.2, 'INDIA · EUROPE'], [97, -9.5, 'INDONESIA'], [112, 7.8, 'EAST ASIA'], [118, -3.5, 'PACIFIC']];
    targets.forEach(([lo, la2, lab], i) => {
      const q = clamp(wp * 4 - i); if (q <= 0) return;
      const [tx, ty] = mproj(lo, la2);
      withSeed(700 + i, () => drawS(ctx, mk(qcurve(sx, sy, tx, ty, (hash(i * 3.3) - .5) * 160, 14), 3, '#8a6a3a', { prof: 'even', nb: 2, a: .55 * q })));
      if (q > .8) mono(lab, tx, ty, 16, .7, 'center');
    });
  }
  // colony cloud (v06 tail)
  const cp = seg(t, 106, 108);
  if (cp > 0) note(t, 106, 113.4, mproj(104.5, 2.6)[0], mproj(104.5, 2.6)[1], mproj(104.5, 2.6)[0] - 40, mproj(104.5, 2.6)[1] + 160, 'a British colony — not its own master', { size: 30 });
  ctx.restore();
}

// ============================================================ extra glyph builders
function circlePts(cx, cy, r, n) { const P = []; for (let i = 0; i <= n; i++) { const a = i / n * Math.PI * 2; P.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]); } return P; }
function gearGlyph(sc) {
  const S = [];
  S.push(mk(circlePts(0, 0, 18 * sc, 18), 4.5 * sc, INK2, { prof: 'even', nb: 0, a: .85 }));
  for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; S.push(mk(polar(Math.cos(a) * 18 * sc, Math.sin(a) * 18 * sc, a, 6 * sc, 0, 3), 4 * sc, INK2, { prof: 'even', nb: 0, a: .8 })); }
  S.push(mk(circlePts(0, 0, 5 * sc, 10), 3.5 * sc, INK2, { prof: 'even', nb: 0, a: .8 }));
  return S;
}
function flaskGlyph(sc) {   // petrochemical flask
  const S = [];
  S.push(mk([[-8 * sc, -34 * sc], [8 * sc, -34 * sc]], 3.5 * sc, INK2, { prof: 'even', nb: 0, a: .85 }));
  S.push(mk(qcurve(-8 * sc, -34 * sc, -8 * sc, -10 * sc, 0, 4), 3.5 * sc, INK2, { prof: 'even', nb: 0, a: .85 }));
  S.push(mk(qcurve(8 * sc, -34 * sc, 8 * sc, -10 * sc, 0, 4), 3.5 * sc, INK2, { prof: 'even', nb: 0, a: .85 }));
  S.push(mk(qcurve(-8 * sc, -10 * sc, -22 * sc, 22 * sc, 0, 5), 3.5 * sc, INK2, { prof: 'even', nb: 0, a: .85 }));
  S.push(mk(qcurve(8 * sc, -10 * sc, 22 * sc, 22 * sc, 0, 5), 3.5 * sc, INK2, { prof: 'even', nb: 0, a: .85 }));
  S.push(mk(qcurve(-22 * sc, 22 * sc, 22 * sc, 22 * sc, 0, 5), 3.5 * sc, INK2, { prof: 'even', nb: 0, a: .85 }));
  S.push(mk(qcurve(-16 * sc, 12 * sc, 16 * sc, 12 * sc, 0, 4), 10 * sc, '#4f7f9a', { prof: 'even', nb: 2, a: .6 }));
  return S;
}
function pillGlyph(sc) {    // pharma capsule
  const S = [];
  S.push(mk(qcurve(-24 * sc, 0, 24 * sc, 0, 0, 6), 16 * sc, '#b8563a', { prof: 'even', nb: 3, a: .7 }));
  S.push(mk(qcurve(-22 * sc, -6 * sc, 22 * sc, -6 * sc, 0, 6), 3 * sc, INK2, { prof: 'even', nb: 0, a: .8 }));
  S.push(mk(qcurve(-22 * sc, 6 * sc, 22 * sc, 6 * sc, 0, 6), 3 * sc, INK2, { prof: 'even', nb: 0, a: .8 }));
  S.push(mk(qcurve(0, -8 * sc, 0, 8 * sc, 0, 3), 2.6 * sc, INK2, { prof: 'even', nb: 0, a: .7 }));
  return S;
}
function gradGlyph(sc, col) {  // graduate: person + bold mortarboard
  const S = personGlyph(sc, col).slice();
  S.push(mk(qcurve(-17 * sc, -35 * sc, 17 * sc, -35 * sc, 0, 4), 8 * sc, INK2, { prof: 'even', nb: 0, a: .95 }));   // board
  S.push(mk(qcurve(-9 * sc, -24 * sc, -15 * sc, -33 * sc, 0, 3), 3.5 * sc, INK2, { prof: 'even', nb: 0, a: .85 })); // crown L
  S.push(mk(qcurve(9 * sc, -24 * sc, 15 * sc, -33 * sc, 0, 3), 3.5 * sc, INK2, { prof: 'even', nb: 0, a: .85 }));   // crown R
  S.push(mk(qcurve(17 * sc, -35 * sc, 23 * sc, -21 * sc, 2, 3), 2.2 * sc, ACC, { prof: 'even', nb: 0, a: .9 }));    // tassel
  return S;
}
// paper panel (field-sketch card) with hand-drawn double border
function panelCard(x, y, w, h, p, seed) {
  if (p <= 0) return;
  withSeed(seed, () => {
    ctx.save();
    ctx.shadowColor = rgba(INK, .16); ctx.shadowBlur = 26; ctx.shadowOffsetY = 8;
    ctx.globalAlpha = Math.min(1, p * 1.5) * .97;
    ctx.fillStyle = 'rgba(247,240,224,.97)';
    ctx.fillRect(x, y, w, h);
    ctx.restore();
    withSeed(seed + 1, () => {
      drawS(ctx, mk(qcurve(x + 8, y + 8, x + w - 8, y + 8, 2, 12), 3, INK, { prof: 'even', nb: 0, a: .5 }), clamp(p * 2));
      drawS(ctx, mk(qcurve(x + w - 8, y + 8, x + w - 8, y + h - 8, -2, 12), 3, INK, { prof: 'even', nb: 0, a: .5 }), clamp(p * 2 - .3));
      drawS(ctx, mk(qcurve(x + w - 8, y + h - 8, x + 8, y + h - 8, 2, 12), 3, INK, { prof: 'even', nb: 0, a: .5 }), clamp(p * 2 - .6));
      drawS(ctx, mk(qcurve(x + 8, y + h - 8, x + 8, y + 8, -2, 12), 3, INK, { prof: 'even', nb: 0, a: .5 }), clamp(p * 2 - .9));
    });
  });
}
// small framed chip-card with label (companies)
function chipCard(x, y, p, seed, lab, glow) {
  if (p <= 0) return;
  panelCard(x, y, 340, 132, p, seed);
  withSeed(seed + 2, () => { ctx.save(); ctx.translate(x + 74, y + 66); for (const s of chipGlyph(1.35)) drawS(ctx, s, clamp(p * 2 - .5)); ctx.restore(); });
  mono(lab, x + 152, y + 66, 17, .9 * clamp(p * 2 - .8), 'left', INK, glow, .8);
}

// ============================================================ C3 · 1965 (113.6 - 156.6)
function ch1965(t) {
  const cam = camPush(t, {
    s: [[112.6, 2.9], [122, 3.2], [136, 3.05], [156.6, 2.7]],
    x: [[112.6, mproj(103.5, 1.3)[0]], [122, mproj(102.9, 1.7)[0]], [156.6, mproj(103.4, 0.9)[0]]],
    y: [[112.6, mproj(0, 1.3)[1]], [122, mproj(0, 1.8)[1]], [156.6, mproj(0, 1.1)[1]]] });
  ctx.save(); applyCam(cam);
  const rev = seg(t, 113.8, 116.5);
  drawMapLayer(t, .2 + .8 * rev, ss(seg(t, 113.8, 115.8)), .96);
  // v07: the Federation band (1963) — warm wash bridging peninsula tip and Singapore
  const jp = seg(t, 117.5, 121.5);
  if (jp > 0) {
    const [ax, ay] = mproj(103.55, 1.75), [bx, by] = mproj(103.82, 1.35);
    withSeed(800, () => { ctx.save(); washPoly(ctx, [[ax - 30, ay - 6], [ax + 12, ay - 34], [bx + 34, by - 14], [bx + 44, by + 22], [bx + 2, by + 30], [ax - 34, ay + 18]], '#b08a4a', .34 * jp, 3, 4); ctx.restore(); });
    note(t, 119.5, 131, ax - 10, ay - 44, ax - 150, ay - 120, 'joined the Federation', { size: 27 });
  }
  // the split (Aug 9, 1965): dashed cut + Singapore drifts clear
  const sp = seg(t, 132.5, 136.5);
  if (sp > 0) {
    const [ax, ay] = mproj(103.55, 1.75), [bx, by] = mproj(103.82, 1.35);
    ctx.save(); ctx.globalAlpha = .95 * ss(seg(t, 132.5, 133.2)) * (1 - ss(seg(t, 152, 154)));
    ctx.setLineDash([9, 7]); ctx.strokeStyle = rgba(ROUTE, .9); ctx.lineWidth = 3.4;
    ctx.beginPath(); ctx.moveTo(ax - 44, ay + 4); ctx.lineTo(bx + 50, by - 8); ctx.stroke(); ctx.setLineDash([]); ctx.restore();
    const dx = 16 * eo(sp), dy = 6 * eo(sp);
    const [sx, sy] = mproj(...SG_LONLAT);
    ctx.save(); ctx.translate(dx, dy);
    const g = ctx.createRadialGradient(sx, sy, 2, sx, sy, 54);
    g.addColorStop(0, rgba(ACC, .38)); g.addColorStop(1, rgba(ACC, 0));
    ctx.fillStyle = g; ctx.fillRect(sx - 60, sy - 60, 120, 120);
    withSeed(801, () => drawS(ctx, mk(circlePts(sx, sy, 8, 10), 12, ACC, { prof: 'even', nb: 2, a: .92 }), 1));
    ctx.restore();
  }
  // v08: water pipe from Malaysia (vulnerability)
  const wp = seg(t, 150.5, 154.5);
  if (wp > 0) {
    const ptsLL = [[103.5, 2.9], [103.55, 2.3], [103.68, 1.8], [103.82, 1.35]];
    const pts = ptsLL.map(([lo, la]) => mproj(lo, la));
    const m = (pts.length - 1) * clamp(wp);
    const k = Math.floor(m), f = m - k;
    ctx.save(); ctx.setLineDash([7, 6]); ctx.strokeStyle = rgba(BLUE, .85); ctx.lineWidth = 3.4;
    ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i <= k; i++) ctx.lineTo(pts[i][0], pts[i][1]);
    if (k < pts.length - 1) ctx.lineTo(lerp(pts[k][0], pts[k + 1][0], f), lerp(pts[k][1], pts[k + 1][1], f));
    ctx.stroke(); ctx.setLineDash([]);
    for (let i = 0; i < 3; i++) {   // droplets travelling down the pipe
      const q = ((t * .22 + i * .33) % 1) * (pts.length - 1), k0 = Math.floor(q), ff = q - k0;
      const X = lerp(pts[Math.min(k0, pts.length - 1)][0], pts[Math.min(k0 + 1, pts.length - 1)][0], ff);
      const Y = lerp(pts[Math.min(k0, pts.length - 1)][1], pts[Math.min(k0 + 1, pts.length - 1)][1], ff);
      withSeed(830 + i, () => drawS(ctx, mk(qcurve(X - 3, Y - 5, X + 3, Y + 5, 0, 3), 7, BLUE, { prof: 'leaf', nb: 0, a: .75 }), 1));
    }
    ctx.restore();
    mono('WATER', mproj(103.5, 2.9)[0] - 10, mproj(103.5, 2.9)[1] - 22, 15, .75 * clamp(wp * 1.5), 'center', BLUE, BLUE, .9);
  }
  ctx.restore();
  // ---- screen space: timeline strip ----
  const tl = seg(t, 119, 122);
  if (tl > 0) {
    ctx.save(); ctx.globalAlpha = fade2(t, 119, 156.6, .6, .7);
    const x0 = 480, x1 = 1440, y0 = 988, x63 = 700, x65 = 1120;
    withSeed(820, () => drawS(ctx, mk(qcurve(x0, y0, x1, y0, 0, 12), 4, INK, { prof: 'even', nb: 2, a: .65 }), tl));
    if (tl >= 1) {
      withSeed(821, () => drawS(ctx, mk(qcurve(x63, y0 - 14, x63, y0 + 14, 0, 3), 3.4, INK, { prof: 'even', nb: 0, a: .7 }), ss(seg(t, 121.8, 122.6))));
      withSeed(822, () => drawS(ctx, mk(qcurve(x65, y0 - 16, x65, y0 + 16, 0, 3), 3.8, ACC, { prof: 'even', nb: 0, a: .85 }), ss(seg(t, 134.6, 135.4))));
      mono('1963', x63, y0 + 40, 21, .8 * ss(seg(t, 121.8, 122.6)), 'center');
      mono('INDEPENDENCE', x65, y0 + 44, 18, .85 * ss(seg(t, 135, 135.8)), 'center', ACC, ACC, .8);
    }
    ctx.restore();
  }
  stamp(t, 135.2, 1120, 905, '1965', 40);
  // ---- v08: the challenges (right column) ----
  const cp = seg(t, 142.8, 143.8);
  if (cp > 0) {
    panelCard(1370, 300, 430, 480, cp, 840);
    // row 1: no resources (dabs crossed out)
    const r1 = ss(seg(t, 143.6, 144.6));
    if (r1 > 0) { withSeed(841, () => { ctx.save(); ctx.translate(1445, 372);
      for (let i = 0; i < 3; i++) drawS(ctx, mk(qcurve(-20 + i * 22, 0, -6 + i * 22, -12, 0, 3), 12, '#8a7a58', { prof: 'leaf', nb: 0, a: .8 }), r1);
      ctx.restore(); });
      withSeed(842, () => { drawS(ctx, mk(qcurve(1425, 348, 1490, 386, 0, 4), 3.4, ROUTE, { prof: 'even', nb: 0, a: .85 }), clamp(r1 * 1.6 - .5));
        drawS(ctx, mk(qcurve(1490, 348, 1425, 386, 0, 4), 3.4, ROUTE, { prof: 'even', nb: 0, a: .85 }), clamp(r1 * 1.6 - .7)); });
      mono('NO OIL · NO MINERALS', 1520, 370, 15, .85 * clamp(r1 * 1.5 - .6), 'left', INK, '#c9a05a', .7); }
    // row 2: tiny market
    const r2 = ss(seg(t, 146.6, 147.6));
    if (r2 > 0) { withSeed(843, () => { ctx.save(); ctx.translate(1425, 478);
      drawS(ctx, mk(qcurve(-26, 18, -26, -18, 0, 4), 3, INK2, { prof: 'even', nb: 0, a: .8 }), r2);
      drawS(ctx, mk(qcurve(26, -18, 26, 18, 0, 4), 3, INK2, { prof: 'even', nb: 0, a: .8 }), r2);
      drawS(ctx, mk(qcurve(-26, -18, 26, -18, 0, 4), 3, INK2, { prof: 'even', nb: 0, a: .8 }), r2);
      drawS(ctx, mk(qcurve(26, 18, -26, 18, 0, 4), 3, INK2, { prof: 'even', nb: 0, a: .8 }), r2);
      for (let i = 0; i < 3; i++) drawS(ctx, mk(qcurve(-12 + i * 12, 2, -6 + i * 12, 2, 0, 2), 7, ACC, { prof: 'leaf', nb: 0, a: .85 }), clamp(r2 * 2 - i * .3));
      ctx.restore(); });
      mono('A TINY HOME MARKET', 1520, 478, 15, .85 * clamp(r2 * 1.5 - .6), 'left', INK, '#3f7fa8', .7); }
    // row 3: unemployment
    const r3 = ss(seg(t, 149.4, 150.4));
    if (r3 > 0) { for (let i = 0; i < 3; i++) { withSeed(844 + i, () => { ctx.save(); ctx.translate(1432 + i * 30, 586); for (const s of personGlyph(1.1, INK2)) drawS(ctx, s, clamp(r3 * 2 - i * .3)); ctx.restore(); }); }
      mono('HIGH UNEMPLOYMENT', 1520, 574, 15, .85 * clamp(r3 * 1.5 - .6), 'left', INK, ROUTE, .7); }
  }
  // strategy note (v08 tail)
  note(t, 153.5, 157, 380, 880, 220, 940, 'not self-sufficiency \u2014 a platform for the world', { size: 32, w: 600 });
}

// ============================================================ C4 · Jurong (156.6 - 218.9)
function chJurong(t) {
  const cam = camPush(t, {
    s: [[155.6, 2.6], [164, 2.4], [218.9, 2.4]],
    x: [[155.6, mproj(103.4, 1)[0]], [218.9, mproj(103.6, 1.2)[0]]],
    y: [[155.6, mproj(0, 1)[1]], [218.9, mproj(0, 1.2)[1]]] });
  ctx.save(); applyCam(cam);
  const rev = seg(t, 156.8, 159.5);
  drawMapLayer(t, .2 + .8 * rev, ss(seg(t, 156.8, 158.8)), .6);
  ctx.restore();
  // ---- the field-sketch panel: Jurong, swamp to factories ----
  const pp = seg(t, 157.8, 159);
  if (pp > 0) {
    panelCard(1030, 200, 770, 700, pp, 850);
    const PX = 1030, PY = 200, PW = 770, PH = 700;
    // ground line
    withSeed(851, () => drawS(ctx, mk(qcurve(PX + 60, PY + 600, PX + PW - 60, PY + 596, 6, 14), 3.6, INK, { prof: 'even', nb: 2, a: .6 }), seg(t, 158.4, 160)));
    // v09a: the swamp (reeds + water dabs)
    const sw = seg(t, 159.5, 163.5);
    if (sw > 0) {
      withSeed(852, () => {
        ctx.save(); ctx.globalAlpha = .8;
        for (let i = 0; i < 5; i++) drawS(ctx, waveGlyph(PX + 110 + i * 120, PY + 560 + (i % 2) * 12, 70, BLUE, .4), clamp(sw * 2 - i * .15));
        ctx.restore();
        ctx.save(); ctx.translate(0, 0);
        for (let i = 0; i < 7; i++) { ctx.save(); ctx.translate(PX + 120 + i * 88, PY + 585); for (const s of treeGlyph(.55, '#7d8a5a')) drawS(ctx, s, clamp(sw * 2.4 - i * .2)); ctx.restore(); }
        ctx.restore();
      });
      hand('Jurong \u00b7 before', PX + 60, PY + 120, seg(t, 160.5, 162), { size: 36, a: .85, glow: GREEN, ga: 1 });
    }
    // v09b: the factories paint over the swamp
    const fp = seg(t, 165.5, 172.5);
    if (fp > 0) {
      for (let i = 0; i < 3; i++) { const q = clamp(fp * 3 - i);
        if (q <= 0) continue;
        withSeed(855 + i, () => { ctx.save(); ctx.translate(PX + 190 + i * 210, PY + 596); ctx.scale(1 - .06 * (i % 2), 1 - .06 * (i % 2)); for (const s of factoryGlyph(.92)) drawS(ctx, s, q); ctx.restore(); });
      }
      // two cranes finish the estate
      withSeed(858, () => { ctx.save(); ctx.translate(PX + 120, PY + 596); for (const s of craneGlyph(.62)) drawS(ctx, s, clamp(fp * 3 - 2.4)); ctx.restore(); });
      hand('the Industrial Estate', PX + 60, PY + 250, seg(t, 168.5, 170), { size: 36, a: .88, glow: ACC, ga: 1 });
    }
    // v10: 1968 stamp on the panel
    stamp(t, 179, PX + PW - 120, PY + 90, '1968', 40);
    // v11: the four industries as badges
    const bds = [['PRECISION', gearGlyph], ['ELECTRONICS', chipGlyph], ['PETROCHEM', flaskGlyph], ['PHARMA', pillGlyph]];
    bds.forEach(([lab, fn], i) => {
      const q = ss(seg(t, 204 + i * 2, 205.4 + i * 2)); if (q <= 0) return;
      const bx = PX + 130 + i * 175, by = PY + 330;
      withSeed(860 + i, () => { ctx.save(); ctx.translate(bx, by); for (const s of fn(1.25)) drawS(ctx, s, q); ctx.restore(); });
      mono(lab, bx, by + 52, 14, .8 * q, 'center', INK, ['#c9a05a', '#3f7fa8', '#3f8f8a', ROUTE][i], .75);
    });
  }
  // ---- v10: the companies arrive (left column over the dimmed map) ----
  chipCard(120, 300, ss(seg(t, 180, 181)), 870, 'NATIONAL SEMI \u00b7 1968', '#3f7fa8');
  chipCard(120, 470, ss(seg(t, 182.6, 183.6)), 871, 'TEXAS INSTRUMENTS', '#3f7fa8');
  chipCard(120, 640, ss(seg(t, 185.2, 186.2)), 872, 'HEWLETT-PACKARD', '#3f7fa8');
  note(t, 187, 196, 470, 372, 500, 300, 'the first factories', { size: 30 });
  // container ship leaving Jurong (v10 tail)
  const sp2 = seg(t, 195, 199);
  if (sp2 > 0) {
    const X = lerp(-260, 760, eio(sp2)), Y = 880 + Math.sin(t * 1.6) * 4;
    ctx.save(); ctx.globalAlpha = fade2(t, 195, 218.9, .5, .5);
    ctx.translate(X, Y);
    withSeed(880, () => { for (const s of cargoShip(1.0, shipCols[0])) drawS(ctx, s, 1); for (const s of containersOn(1.0, 6, [ACC, BLUE, '#8a6a3a', GREEN])) drawS(ctx, s, 1); });
    ctx.restore();
  }
  // v11 tail: the ladder — cheap labour to technology (bottom-left, screen space)
  const ld = seg(t, 214, 218.9);
  if (ld > 0) {
    ctx.save(); ctx.globalAlpha = fade2(t, 214, 218.9, .4, .4);
    withSeed(881, () => drawS(ctx, mk(qcurve(200, 930, 820, 720, -30, 12), 4, ROUTE, { prof: 'even', nb: 2, a: .8 }), ld));
    if (ld > .85) { ctx.beginPath(); ctx.moveTo(820, 720); ctx.lineTo(798, 716); ctx.lineTo(806, 736); ctx.closePath();
      ctx.fillStyle = rgba(ROUTE, .85); ctx.fill(); }
    hand('cheap labour', 210, 960, seg(t, 214.6, 215.6), { size: 26 });
    hand('technology', 730, 690, seg(t, 216.4, 217.4), { size: 26 });
    ctx.restore();
  }
}

// ============================================================ C5 · the port (218.9 - 284.2)
function chPort(t) {
  const cam = camPush(t, {
    s: [[217.9, 2.4], [224, 2.75], [248, 2.75], [284.2, 2.6]],
    x: [[217.9, mproj(103.6, 1.2)[0]], [224, mproj(103.82, 1.35)[0]], [284.2, mproj(103.7, 1.2)[0]]],
    y: [[217.9, mproj(0, 1.2)[1]], [224, mproj(0, 1.35)[1]], [284.2, mproj(0, 1.1)[1]]] });
  ctx.save(); applyCam(cam);
  const rev = seg(t, 219.1, 222);
  drawMapLayer(t, .2 + .8 * rev, ss(seg(t, 219.1, 221)), .82);
  // v12: routes pulse + port infrastructure grows at Singapore
  drawRoute(MALACCA, seg(t, 223.5, 229) * fade2(t, 223.5, 241, .5, .8), ROUTE, 4.5);
  drawRoute([[103.82, 1.35], [105.5, 2.2], [108, 3.2], [112, 4.6], [116, 6]], seg(t, 226, 231) * fade2(t, 226, 241, .5, .8), ROUTE, 4);
  const pr = seg(t, 228, 231.5);
  if (pr > 0) {
    const [sx, sy] = mproj(...SG_LONLAT);
    withSeed(890, () => { ctx.save(); ctx.translate(sx - 30, sy - 6); for (const s of craneGlyph(.8)) drawS(ctx, s, pr); ctx.restore(); });
    withSeed(891, () => { ctx.save(); ctx.translate(sx + 26, sy + 2); for (const s of craneGlyph(.65)) drawS(ctx, s, clamp(pr * 1.4 - .4)); ctx.restore(); });
    withSeed(892, () => drawS(ctx, mk(qcurve(sx - 70, sy + 8, sx + 90, sy + 10, 4, 8), 8, INK2, { prof: 'even', nb: 2, a: .7 }), pr));  // quay
  }
  mono('SOUTH CHINA SEA', mproj(112, 5.6)[0], mproj(112, 5.6)[1], 17, .55 * ss(seg(t, 224, 226)), 'center', INK, '#3f7fa8', .8);
  ctx.restore();
  // ---- v13: transshipment diagram (screen space, map dimmed by mist feel) ----
  const dp = seg(t, 241.9, 242.9);
  if (dp > 0) {
    ctx.save(); ctx.globalAlpha = fade2(t, 242, 266.5, .6, .7);
    // incoming giant ship
    const inX = lerp(-300, 560, eio(seg(t, 242.5, 246.5)));
    const outX = lerp(560, 1750, ss(seg(t, 258, 263)));
    const SX = t < 258 ? inX : outX;
    const SY = 430 + Math.sin(t * 1.8) * 4;
    withSeed(895, () => { ctx.save(); ctx.translate(SX, SY);
      for (const s of cargoShip(1.25, shipCols[0])) drawS(ctx, s, 1);
      for (const s of containersOn(1.25, 6, [ACC, BLUE, '#8a6a3a', GREEN])) drawS(ctx, s, 1); ctx.restore(); });
    // crane
    withSeed(896, () => { ctx.save(); ctx.translate(820, 545); for (const s of craneGlyph(1.35)) drawS(ctx, s, seg(t, 246, 247.5)); ctx.restore(); });
    // three feeder ships
    const feeds = [[1280, 350, 'INDONESIA'], [1450, 520, 'MALAYSIA'], [1330, 660, 'THAILAND']];
    feeds.forEach(([fx, fy, lab], i) => {
      const a = ss(seg(t, 247 + i * .5, 248 + i * .5)); if (a <= 0) return;
      const gone = ss(seg(t, 256.5 + i * .7, 258.5 + i * .7));  // departs after loading
      const X = fx + gone * 420 + Math.sin(t * 2 + i) * 3, Y = fy + Math.cos(t * 1.7 + i) * 3;
      withSeed(897 + i, () => { ctx.save(); ctx.translate(X, Y); ctx.globalAlpha = 1 - gone * .55;
        for (const s of smallShip(.95, shipCols[i % 3])) drawS(ctx, s, 1); ctx.restore(); });
      mono(lab, X, Y + 26, 16, .8 * a * (1 - gone), 'center', INK, '#c9a05a', .7);
    });
    // containers flying from ship to feeders
    for (let i = 0; i < 6; i++) {
      const fi = i % 3, t0 = 248.5 + i * 1.15, fl = seg(t, t0, t0 + 1.25);
      if (fl <= 0 || fl >= 1) continue;
      const [fx, fy] = feeds[fi];
      const ax = 560 + 40, ay = 396, bx = fx - 10, by = fy - 12;
      const u = fl, mx = lerp(ax, bx, u) + 40 * Math.sin(u * Math.PI), my = lerp(ay, by, u) - 150 * Math.sin(u * Math.PI);
      withSeed(900 + i, () => { ctx.save(); ctx.translate(mx, my); ctx.rotate(.2 * Math.sin(u * Math.PI * 2));
        drawS(ctx, mk(qcurve(-13, 0, 13, 0, 0, 3), 15, [ACC, BLUE, '#8a6a3a'][i % 3], { prof: 'leaf', nb: 0, a: .9 }), 1); ctx.restore(); });
    }
    ctx.restore();
    // TEU counter (record year)
    const cN = seg(t, 259.5, 265);
    if (cN > 0) {
      ctx.save(); ctx.globalAlpha = fade2(t, 259.5, 266.2, .6, .7);
      const v = Math.floor(44660000 * eio(cN));
      mono(v.toLocaleString('en-US') + ' TEU', 960, 905, 44, .92, 'center', ROUTE);
      mono('CONTAINERS HANDLED \u00b7 2025 \u00b7 A RECORD', 960, 952, 15, .6, 'center');
      ctx.restore();
    }
  }
  // ---- v14: the ecosystem ring ----
  const ep = seg(t, 267.2, 268.4);
  if (ep > 0) {
    ctx.save(); ctx.globalAlpha = fade2(t, 267, 284.2, .6, .7);
    const cx = 860, cy = 470;
    withSeed(905, () => drawS(ctx, mk(circlePts(cx, cy, 268, 40), 3.4, INK, { prof: 'even', nb: 0, a: .6 }), ep));
    const lab = [[-2.35, 'SHIPPING LINES'], [-1.15, 'BANKS'], [-.25, 'INSURANCE'], [.75, 'LOGISTICS'], [2.15, 'INTERNATIONAL TRADERS']];
    lab.forEach(([a, txt], i) => {
      const q = ss(seg(t, 268.4 + i * 1.15, 269.6 + i * 1.15)); if (q <= 0) return;
      const LX = cx + Math.cos(a) * 330, LY = cy + Math.sin(a) * 330;
      withSeed(910 + i, () => drawS(ctx, mk(qcurve(cx, cy, LX, LY, (i % 2 ? -1 : 1) * 40, 10), 3.4, '#8a6a3a', { prof: 'even', nb: 0, a: .75 * q }), 1));
      mono(txt, LX, LY, 18, .9 * q, 'center', INK, '#d9a13c', .7);
    });
    // the port at the centre of it all
    withSeed(920, () => { ctx.save(); ctx.translate(cx - 40, cy + 40); for (const s of craneGlyph(.9)) drawS(ctx, s, 1); ctx.restore(); });
    ctx.restore();
  }
}

// ============================================================ C6 · the neighbours (284.2 - 322.9)
function chCompare(t) {
  const cam = camPush(t, {
    s: [[283.2, 2.6], [292, 1.18], [322.9, 1.18]],
    x: [[283.2, mproj(103.7, 1.2)[0]], [292, 960], [322.9, 960]],
    y: [[283.2, mproj(0, 1.1)[1]], [292, 545], [322.9, 545]] });
  ctx.save(); applyCam(cam);
  const rev = seg(t, 284.4, 288);
  drawMapLayer(t, .2 + .8 * rev, ss(seg(t, 284.4, 287)), .96);
  // country names for orientation
  const la = ss(seg(t, 286.5, 288.5));
  mono('MALAYSIA', mproj(102.2, 4.6)[0], mproj(102.2, 4.6)[1], 22, .85 * la, 'center', INK, '#d9a13c', .8);
  mono('INDONESIA', mproj(101.5, -3.6)[0], mproj(101.5, -3.6)[1], 22, .8 * la, 'center', INK, '#3f8f8a', .8);
  const [sgx, sgy] = mproj(...SG_LONLAT);
  withSeed(930, () => drawS(ctx, mk(circlePts(sgx, sgy, 7, 10), 11, ACC, { prof: 'even', nb: 2, a: .92 }), ss(seg(t, 286.5, 287.3))));
  // Indonesia coast emphasis + resources
  const ip = seg(t, 289.5, 294);
  if (ip > 0) {
    ctx.save();
    for (const k of mmap.coast) if (k.c === 'Indonesia') drawS(ctx, k.s, ip, '#9a7a3a');
    ctx.restore();
  }
  const res = [[101.5, -1.2, 'COAL', '#4a4238'], [117, .6, 'NATURAL GAS', '#c07830'], [120.5, -3.8, 'NICKEL', '#7a7f6a'], [100.8, .8, 'PALM OIL', '#6b8f5e']];
  res.forEach(([lo, la2, txt, col], i) => {
    const q = ss(seg(t, 290.5 + i * 1.6, 291.7 + i * 1.6)); if (q <= 0) return;
    const [x, y] = mproj(lo, la2);
    withSeed(935 + i, () => { ctx.save(); ctx.translate(x, y);
      for (let d = 0; d < 3; d++) drawS(ctx, mk(qcurve(-16 + d * 14, 4, -6 + d * 14, -8, 0, 3), 10, col, { prof: 'leaf', nb: 0, a: .75 }), q);
      ctx.restore(); });
    mono(txt, x + 6, y + 30, 15, .85 * q, 'center', INK, col, .8);
  });
  // Malaysia emphasis + industries
  const mp2 = seg(t, 303.5, 307.5);
  if (mp2 > 0) {
    ctx.save();
    for (const k of mmap.coast) if (k.c === 'Malaysia' || k.c === 'Brunei') drawS(ctx, k.s, mp2, '#9a7a3a');
    ctx.restore();
    const [fx, fy] = mproj(102.6, 3.4);
    withSeed(940, () => { ctx.save(); ctx.translate(fx, fy); for (const s of factoryGlyph(.7)) drawS(ctx, s, ss(seg(t, 304.5, 306))); ctx.restore(); });
    mono('ELECTRONICS \u00b7 PETROLEUM \u00b7 PALM OIL', mproj(102.4, 5.6)[0], mproj(102.4, 5.6)[1], 16, .85 * ss(seg(t, 304.5, 306.5)), 'center', INK, '#d9a13c', .7);
  }
  ctx.restore();
  // ---- three-model note (screen space) ----
  note(t, 312, 322.4, 960, 890, 700, 975, 'three geographies \u2014 three different paths', { size: 36, w: 600 });
}

// ============================================================ C7 · the people (322.9 - 356.4)
function chPeople(t) {
  const cam = camPush(t, {
    s: [[321.9, 1.18], [328, 1.3], [356.4, 1.22]],
    x: [[321.9, 960], [356.4, 940]], y: [[321.9, 545], [356.4, 555]] });
  ctx.save(); applyCam(cam);
  const rev = seg(t, 323.1, 326);
  drawMapLayer(t, .2 + .8 * rev, ss(seg(t, 323.1, 325)), .5);
  ctx.restore();
  // ---- v16a: the graduates (left, over dimmed map) ----
  for (let i = 0; i < 4; i++) {
    const q = ss(seg(t, 325 + i * .9, 326.2 + i * .9)); if (q <= 0) continue;
    withSeed(945 + i, () => { ctx.save(); ctx.translate(200 + i * 86, 330 + (i % 2) * 10); for (const s of gradGlyph(1.5, INK2)) drawS(ctx, s, q); ctx.restore(); });
  }
  note(t, 327.5, 336, 430, 300, 560, 210, 'skilled people, before towers', { size: 34, w: 600, glow: GREEN, ga: .9 });
  // ---- v16b: the HDB panel ----
  const hp = seg(t, 333, 334.2);
  if (hp > 0) {
    panelCard(170, 400, 620, 500, hp, 950);
    stamp(t, 334.6, 250, 470, '1960', 38);
    // three blocks paint in
    for (let i = 0; i < 3; i++) {
      const q = ss(seg(t, 335.5 + i * 1.3, 337 + i * 1.3)); if (q <= 0) continue;
      const bx = 300 + i * 180, by = 820;
      withSeed(955 + i, () => { ctx.save(); ctx.translate(bx, by);
        for (const s of hdbBlock(.72, 5)) drawS(ctx, s, q); ctx.restore(); });
      withSeed(958 + i, () => { ctx.save(); ctx.translate(bx, by);
        for (const s of hdbWindows(.72, 5)) drawS(ctx, s, clamp((q - .5) * 2.4)); ctx.restore(); });
    }
    // ground
    withSeed(960, () => drawS(ctx, mk(qcurve(200, 822, 760, 818, 4, 12), 3.2, INK, { prof: 'even', nb: 2, a: .55 }), seg(t, 335.2, 336.6)));
    // the 21,000 note
    note(t, 341.5, 353, 560, 620, 730, 560, '21,000 flats in three years', { size: 33, w: 600, glow: ACC, ga: 1 });
  }
  // ---- v16c: the skyline grows (right side) ----
  const sky = seg(t, 346, 347);
  if (sky > 0) {
    ctx.save(); ctx.globalAlpha = fade2(t, 346, 356.4, .6, .6);
    withSeed(965, () => drawS(ctx, mk(qcurve(1090, 880, 1830, 876, -8, 16), 3.4, INK, { prof: 'even', nb: 2, a: .55 }), sky));
    const tw = [[1160, 130], [1270, 190], [1390, 160], [1510, 230], [1640, 180], [1750, 260]];
    tw.forEach(([tx, h], i) => {
      const q = ss(seg(t, 346.5 + i * .9, 348 + i * .9)); if (q <= 0) return;
      withSeed(970 + i, () => { ctx.save(); ctx.translate(tx, 878); for (const s of towerGlyph(1, h)) drawS(ctx, s, q); ctx.restore(); });
    });
    // a crane still working on the last tower
    withSeed(980, () => { ctx.save(); ctx.translate(1750, 878 - 260); for (const s of craneGlyph(.5)) drawS(ctx, s, ss(seg(t, 352.5, 353.8))); ctx.restore(); });
    mono('BANKING \u00b7 FINANCE \u00b7 AVIATION', 1460, 935, 17, .8 * ss(seg(t, 350, 352)), 'center', INK, '#d9a13c', .7);
    ctx.restore();
  }
}

// ============================================================ C8 · limits & payoff (356.4 - 410.5)
function chLimits(t) {
  // v17: tight on Singapore — dependence and exposure
  const tight = camPush(t, {
    s: [[355.4, 2.6], [360, 2.85], [371.2, 2.85]],
    x: [[355.4, mproj(103.7, 1.2)[0]], [360, mproj(103.82, 1.35)[0]], [371.2, mproj(103.82, 1.35)[0]]],
    y: [[355.4, mproj(0, 1.1)[1]], [360, mproj(0, 1.35)[1]], [371.2, mproj(0, 1.35)[1]]] });
  if (t < 371.2) {
    ctx.save(); applyCam(tight);
    const rev = seg(t, 356.6, 359.5);
    drawMapLayer(t, .2 + .8 * rev, ss(seg(t, 356.6, 358.5)), .9);
    // imports: FOOD from the west, ENERGY from the north-east
    const f1 = seg(t, 359.5, 363.5);
    if (f1 > 0) {
      const pts = [mproj(97.5, .6), mproj(99.5, .9), mproj(101.5, 1.1), mproj(103.4, 1.28)];
      const m = (pts.length - 1) * clamp(f1), k = Math.floor(m), f = m - k;
      ctx.save(); ctx.setLineDash([10, 8]); ctx.strokeStyle = rgba(GREEN, .85); ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]);
      for (let i = 1; i <= k; i++) ctx.lineTo(pts[i][0], pts[i][1]);
      if (k < pts.length - 1) ctx.lineTo(lerp(pts[k][0], pts[k + 1][0], f), lerp(pts[k][1], pts[k + 1][1], f));
      ctx.stroke(); ctx.setLineDash([]);
      if (f1 >= 1) { ctx.beginPath(); ctx.moveTo(pts[3][0] - 16, pts[3][1] - 9); ctx.lineTo(pts[3][0] + 2, pts[3][1]); ctx.lineTo(pts[3][0] - 14, pts[3][1] + 12); ctx.closePath(); ctx.fillStyle = rgba(GREEN, .9); ctx.fill(); }
      mono('FOOD', pts[1][0] - 4, pts[1][1] - 30, 17, .85 * clamp(f1 * 2), 'center', '#4c6b40', GREEN, .9);
      ctx.restore();
    }
    const f2 = seg(t, 361.5, 365.5);
    if (f2 > 0) {
      const pts = [mproj(109.5, 5.5), mproj(107.5, 4), mproj(105.5, 2.6), mproj(104.2, 1.6)];
      const m = (pts.length - 1) * clamp(f2), k = Math.floor(m), f = m - k;
      ctx.save(); ctx.setLineDash([10, 8]); ctx.strokeStyle = rgba('#c07830', .85); ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]);
      for (let i = 1; i <= k; i++) ctx.lineTo(pts[i][0], pts[i][1]);
      if (k < pts.length - 1) ctx.lineTo(lerp(pts[k][0], pts[k + 1][0], f), lerp(pts[k][1], pts[k + 1][1], f));
      ctx.stroke(); ctx.setLineDash([]);
      if (f2 >= 1) { ctx.beginPath(); ctx.moveTo(pts[3][0] - 15, pts[3][1] - 11); ctx.lineTo(pts[3][0] + 2, pts[3][1] + 2); ctx.lineTo(pts[3][0] - 12, pts[3][1] + 13); ctx.closePath(); ctx.fillStyle = rgba('#c07830', .9); ctx.fill(); }
      mono('ENERGY', pts[2][0] + 20, pts[2][1] - 28, 17, .85 * clamp(f2 * 2), 'center', '#8a5a20', '#c07830', .9);
      ctx.restore();
    }
    // exposure: waves crossing the island
    const wv = seg(t, 366, 370);
    if (wv > 0) {
      withSeed(985, () => { ctx.save(); ctx.globalAlpha = .8;
        for (let i = 0; i < 4; i++) drawS(ctx, waveGlyph(mproj(101.5, .4 + i * .55)[0], mproj(101.5, .4 + i * .55)[1], 190, BLUE, .4), clamp(wv * 2 - i * .2));
        ctx.restore(); });
    }
    ctx.restore();
    note(t, 368, 376.5, 620, 900, 420, 960, 'exposed to every tide', { size: 34, w: 600 });
  }
  // v18: the payoff — pull back, everything converges on the tiny island
  if (t >= 371.2) {
    const cam = camPush(t, {
      s: [[371.2, 2.85], [380, 1.04], [410.5, 1.0]],
      x: [[371.2, mproj(103.82, 1.35)[0]], [380, 960], [410.5, 960]],
      y: [[371.2, mproj(0, 1.35)[1]], [380, 545], [410.5, 545]] });
    ctx.save(); applyCam(cam);
    drawMapLayer(t, 1, 1, ss(seg(t, 372, 378)));
    // refresh labels
    const la = ss(seg(t, 376, 378.5));
    mono('MALAYSIA', mproj(102.2, 4.6)[0], mproj(102.2, 4.6)[1], 23, .75 * la, 'center', INK, '#d9a13c', .8);
    mono('INDONESIA', mproj(101.5, -3.6)[0], mproj(101.5, -3.6)[1], 23, .7 * la, 'center', INK, '#3f8f8a', .8);
    mono('SINGAPORE', mproj(103.82, 1.35)[0] + 4, mproj(103.82, 1.35)[1] - 44, 18, .9 * la, 'center', ACC, ACC, 1);
    // the routes converge: Malacca from the west, the sea lane from the east, the web from everywhere
    drawRoute(MALACCA, seg(t, 374, 380.5), ROUTE, 5);
    drawRoute([[103.82, 1.35], [105.5, 2.2], [108, 3.2], [112, 4.6], [116, 6]], seg(t, 375.5, 381), ROUTE, 4.5);
    const [sx, sy] = mproj(...SG_LONLAT);
    const web = seg(t, 378, 384);
    if (web > 0) {
      const targets = [[93.5, 3.5], [98, -8], [111.5, 7.5], [117, -3]];
      targets.forEach(([lo, la2], i) => {
        const q = clamp(web * 3 - i); if (q <= 0) return;
        const [tx, ty] = mproj(lo, la2);
        withSeed(990 + i, () => drawS(ctx, mk(qcurve(sx, sy, tx, ty, (hash(i * 5.1) - .5) * 150, 12), 2.6, '#8a6a3a', { prof: 'even', nb: 2, a: .5 * q }), 1));
      });
    }
    // living trade: small ships still moving
    const EAST = [[103.82, 1.35], [105.5, 2.2], [108, 3.2], [112, 4.6], [116, 6]];
    for (let i = 0; i < 3; i++) {
      const route = i === 1 ? EAST : MALACCA;
      const ph = [0.35, 0.6, 0.15][i];
      const p = (ph + Math.max(0, t - 380) * .01) % 1;
      const pts = route.map(([lo, la2]) => mproj(lo, la2));
      const k = p * (pts.length - 1), k0 = Math.floor(k), f = k - k0;
      const X = lerp(pts[k0][0], pts[Math.min(k0 + 1, pts.length - 1)][0], f);
      const Y = lerp(pts[k0][1], pts[Math.min(k0 + 1, pts.length - 1)][1], f);
      const ang = Math.atan2(pts[Math.min(k0 + 1, pts.length - 1)][1] - pts[k0][1], pts[Math.min(k0 + 1, pts.length - 1)][0] - pts[k0][0]);
      const a = ss(seg(t, 380 + i, 381.5 + i));
      withSeed(995 + i, () => { ctx.save(); ctx.translate(X, Y); ctx.rotate(ang); ctx.scale(.85, .85); ctx.globalAlpha = a * .9;
        for (const s of cargoShip(.7, shipCols[i % 3])) drawS(ctx, s, 1); ctx.restore(); });
    }
    // the island glows — the point of the whole film
    const pulse = 1 + .06 * Math.sin(t * 1.2);
    const g = ctx.createRadialGradient(sx, sy, 2, sx, sy, 90 * pulse);
    g.addColorStop(0, rgba(ACC, .4)); g.addColorStop(1, rgba(ACC, 0));
    ctx.fillStyle = g; ctx.fillRect(sx - 110, sy - 110, 220, 220);
    withSeed(999, () => drawS(ctx, mk(circlePts(sx, sy, 8, 10), 13, ACC, { prof: 'even', nb: 2, a: .95 }), 1));
    ctx.restore();
    stamp(t, 384, 960, 130, 'SINGAPORE', 34);
  }
}

// ============================================================ dispatcher + build
function drawFilm(t) {
  if (t < 58.4) return chMap(t);
  if (t < 113.6) return chStrait(t);
  if (t < 156.6) return ch1965(t);
  if (t < 218.9) return chJurong(t);
  if (t < 284.2) return chPort(t);
  if (t < 322.9) return chCompare(t);
  if (t < 356.4) return chPeople(t);
  return chLimits(t);
}
function buildAll() { withSeed(42, () => buildMap()); }
