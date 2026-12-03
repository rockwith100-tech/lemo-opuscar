// ---------- timeline ----------
const DUR = 10; window.DUR = DUR;
const VO = [ // id, start, duration, English (durations from voices/dur.json)
  ['v01', 0.9, 2.901, 'A common darter, minutes after its final molt.', ''],
  ['v02', 6.5, 3.4, 'Its wings dry and harden. Thirty beats every second.', ''],
];
window.VO = VO;

// ---------- palette: ochre body, olive reed, blue-grey pond, amber wings; ink for line/text ----------
const PCOL = {
  body: '#a8823c', body2: '#7c5a28', pale: '#c9b98a',
  wingWet: '#a9a396', wingDry: '#c9913f',
  reed: ['#7f9268', '#6f835c', '#94a37c'], reedStem: '#5c6e46',
  pond: '#a8b8bd', eye: '#3f7fa8',
};

// the locked sheet: hero placement
const DX = 1080, DY = 640, SC = 2.15;
const WIN = { abd: [1.0, 2.667], thx: [2.667, 3.5], head: [3.5, 4.167], wings: [5.0, 6.667], legs: [6.667, 7.5] };

// ---------- helpers (from the demo grammar) ----------
function washPoly(c, pts, fill, a, passes = 3, jit = 5) {
  for (let p = 0; p < passes; p++) {
    c.beginPath(); pts.forEach(([x, y], i) => { const yy = y + (i % 3 === 0 ? rnd(-jit, jit) : 0); i ? c.lineTo(x, yy) : c.moveTo(x, yy); });
    c.closePath(); c.globalAlpha = a / passes * 1.6; c.fillStyle = fill; c.fill();
  }
  c.globalAlpha = 1;
}
function hand(txt, x, y, p, o = {}) {
  if (p <= 0) return;
  ctx.save(); ctx.font = `${o.w || 500} ${o.size || 30}px Caveat`; ctx.textAlign = o.align || 'left'; ctx.textBaseline = 'middle';
  const w = ctx.measureText(txt).width, x0 = o.align === 'right' ? x - w : o.align === 'center' ? x - w / 2 : x;
  ctx.beginPath(); ctx.rect(x0 - 6, y - 40, (w + 12) * eo(p), 80); ctx.clip();
  ctx.shadowColor = rgba(PAPER, .95); ctx.shadowBlur = 12; ctx.fillStyle = rgba(o.col || INK, (o.a ?? .9)); ctx.fillText(txt, x, y); ctx.fillText(txt, x, y);
  ctx.restore();
}
function leader(x0, y0, x1, y1, p, bend = 20, a = .75) {
  if (p <= 0) return;
  const pts = qcurve(x0, y0, x1, y1, bend, 16), m = Math.max(1, Math.round(16 * clamp(p)));
  ctx.beginPath(); for (let i = 0; i <= m; i++) i ? ctx.lineTo(pts[i][0], pts[i][1]) : ctx.moveTo(pts[i][0], pts[i][1]);
  ctx.strokeStyle = rgba(INK, a); ctx.lineWidth = 1.6; ctx.lineCap = 'round'; ctx.stroke();
  if (p >= 1) { ctx.beginPath(); ctx.arc(x1, y1, 3, 0, 7); ctx.fillStyle = rgba(INK, a); ctx.fill(); }
}

// ---------- reeds: the pond margin the darter left ----------
function reed(sc, seed) {
  const S = [];
  withSeed(seed, () => {
    for (let i = 0; i < 3; i++) {
      const x0 = i * 30 * sc - 26, lean = rnd(-.1, .22), h = rnd(280, 420) * sc;
      const stem = mk(qcurve(x0, 0, x0 + lean * h, -h, lean * 46, 14), rnd(3.6, 5.4) * sc, i === 1 ? '#5c6e46' : '#6f835c', { prof: 'tip', nb: 3, a: .85 });
      S.push(stem);
      for (let k = 0; k < 4; k++) {
        const p = stem.pts[Math.floor((0.35 + rnd(0, .5)) * 13)];
        const side = rnd() < .5 ? -1 : 1;
        S.push(mk(polar(p[0], p[1], -Math.PI / 2 + side * rnd(.35, .8) + lean, rnd(50, 105) * sc, rnd(-14, 14), 7), rnd(4, 7) * sc, pick(PCOL.reed), { prof: 'leaf', nb: 0, a: .8 }));
      }
      const top = stem.pts[13];
      S.push(mk(qcurve(top[0], top[1], top[0] + rnd(-8, 12), top[1] - rnd(26, 44), rnd(-4, 4), 6), rnd(6, 9) * sc, '#8a6a3c', { prof: 'leaf', nb: 2, a: .85 }));
    }
  });
  return S;
}
const REEDS = [
  { x: 330, y: 1030, sc: .85, ph: 0.7, w0: .6, w1: 2.0, S: null },
  { x: 470, y: 1045, sc: .6, ph: 2.1, w0: 1.2, w1: 2.6, S: null },
];
REEDS.forEach((r, i) => r.S = reed(r.sc, 101 + i));

// ---------- the darter: every part a stroke list, painted in structure-first ----------
const PART = {};
withSeed(7, () => {
  // abdomen: ten segments along a drooping curve, joint at (-10,-4)
  const abd = [];
  const seg0 = [-10, -4], c0 = [-80, -8], end = [-158, 30];
  for (let i = 0; i < 10; i++) {
    const u = i / 9, v = (i + .55) / 9.55;
    const x = (1 - v) * (1 - v) * seg0[0] + 2 * (1 - v) * v * c0[0] + v * v * end[0];
    const y = (1 - v) * (1 - v) * seg0[1] + 2 * (1 - v) * v * c0[1] + v * v * end[1];
    const w = lerp(13, 6.5, u);
    abd.push(mk(qcurve(x, y, x - 15, y + lerp(.4, 2.2, u), rnd(-3, 3), 6), w, u > .8 ? '#b5954f' : PCOL.body, { prof: 'even', nb: w > 8 ? 3 : 2, a: .9 }));
    abd.push(mk(qcurve(x, y - w * .42, x - 15, y - w * .34, rnd(-2, 2), 4), 2, PCOL.body2, { prof: 'even', nb: 0, a: .6 }));
  }
  PART.abd = abd;
  // thorax
  PART.thx = [
    mk(qcurve(-16, -18, 14, -26, 8, 8), 24, PCOL.body, { prof: 'leaf', nb: 5, a: .92 }),
    mk(qcurve(-14, -4, 12, -10, 5, 6), 17, PCOL.body2, { prof: 'leaf', nb: 4, a: .5 }),
    mk(qcurve(-8, -20, 8, -22, -4, 5), 9, PCOL.pale, { prof: 'leaf', nb: 0, a: .55 }),
    mk(qcurve(-15, -25, 13, -30, 7, 6), 2, INK2, { prof: 'even', nb: 0, a: .55 }),
  ];
  // head + eyes
  PART.head = [
    mk(qcurve(16, -30, 34, -20, -6, 8), 17, PCOL.body, { prof: 'leaf', nb: 3, a: .92 }),
    mk(qcurve(20, -40, 27, -38, 3, 5), 7, PCOL.eye, { prof: 'even', nb: 0, a: .85 }),
    mk(qcurve(27, -37, 33, -34, 3, 5), 6, PCOL.eye, { prof: 'even', nb: 0, a: .85 }),
    mk(qcurve(34, -22, 40, -19, 2, 4), 2, INK, { prof: 'even', nb: 0, a: .7 }),
  ];
  // wings: far pair (behind), near pair; colour mixed wet→dry at draw time
  const wing = (x1, y1, bend, w, a) => mk(qcurve(6, -32, x1, y1, bend, 14), w, PCOL.wingWet, { prof: 'leaf', nb: 0, a });
  const wingVein = (x1, y1, bend, a) => mk(qcurve(8, -32, x1 * .92, y1 * .92 + 4, bend * .9, 10), 1.6, INK2, { prof: 'even', nb: 0, a });
  PART.wings = [
    wing(150, -74, -34, 13, .5), wing(138, -18, -26, 12, .5),
    wing(172, -94, -38, 15, .82), wing(154, -26, -30, 14, .82),
    wingVein(172, -94, -38, .4), wingVein(154, -26, -30, .4),
  ];
  // twig + legs: the perch
  PART.legs = [
    mk(qcurve(-120, 34, 170, 20, 12, 12), 7, '#6f5b3a', { prof: 'even', nb: 3, a: .9 }),
    mk(qcurve(-120, 32, 170, 18, 12, 12), 2, '#4f4028', { prof: 'even', nb: 0, a: .6 }),
  ];
  for (const [x0, x1, y1] of [[-6, -26, 26], [0, -8, 27], [6, 8, 26], [12, 24, 24], [16, 44, 22]]) {
    PART.legs.push(mk(qcurve(x0, -6, x1, y1, rnd(-4, 4), 5), 2.6, INK2, { prof: 'even', nb: 0, a: .8 }));
  }
});

// ---------- drawing ----------
function drawPond(t) {
  const p = seg(t, .8, 2.4); if (p <= 0) return;
  ctx.save(); ctx.beginPath(); ctx.rect(0, 940, (W + 40) * eo(p), H - 940); ctx.clip();
  washPoly(ctx, [[-20, 1010], [560, 986], [1180, 1008], [1940, 990], [1940, 1100], [-20, 1100]], PCOL.pond, .34, 3, 4);
  ctx.restore();
}
function drawReeds(t) {
  for (const r of REEDS) {
    const p = seg(t, r.w0, r.w1); if (p <= 0) continue;
    const sk = .012 * (Math.sin(t * 1.15 + r.ph) + .4 * Math.sin(t * 2.7 + r.ph * 2)) * ss(seg(t, r.w1, r.w1 + 1));
    ctx.save(); ctx.translate(r.x, r.y); ctx.transform(1, 0, sk, 1, 0, 0);
    drawList(ctx, r.S, p, null, .8);
    ctx.restore();
  }
}
function partP(name, t) { return seg(t, WIN[name][0], WIN[name][1]); }
function drawDarter(t) {
  // soft painted shadow, like a pinned specimen
  const shp = seg(t, 6.667, 7.5);
  if (shp > 0) {
    const g = ctx.createRadialGradient(DX - 30, DY + 92, 0, DX - 30, DY + 92, 300 * eo(shp));
    g.addColorStop(0, rgba('#8a8070', .2 * shp)); g.addColorStop(1, rgba('#8a8070', 0));
    ctx.fillStyle = g; ctx.fillRect(DX - 340, DY - 220, 660, 640);
  }
  ctx.save(); ctx.translate(DX, DY); ctx.scale(SC, SC);
  const dry = ss(seg(t, 5.2, 7.6)), wcol = mixc(PCOL.wingWet, PCOL.wingDry, dry);
  ctx.globalAlpha = .55;
  for (let i = 0; i < 2; i++) drawS(ctx, PART.wings[i], partP('wings', t), wcol);
  ctx.globalAlpha = 1;
  { // abdomen: a small breathing bob around its joint once painted
    const p = partP('abd', t);
    ctx.save(); ctx.translate(-10, -4); ctx.rotate(.02 * Math.sin(t * 1.7) * ss(seg(t, WIN.abd[1], WIN.abd[1] + .5))); ctx.translate(10, 4);
    drawList(ctx, PART.abd, p);
    ctx.restore();
  }
  drawList(ctx, PART.thx, partP('thx', t));
  drawList(ctx, PART.head, partP('head', t));
  ctx.globalAlpha = 1;
  for (let i = 2; i < PART.wings.length; i++) drawS(ctx, PART.wings[i], partP('wings', t), wcol);
  drawList(ctx, PART.legs, partP('legs', t));
  ctx.restore();
}
