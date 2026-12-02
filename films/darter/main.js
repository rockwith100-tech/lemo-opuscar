const cv = document.getElementById('c'), ctx = cv.getContext('2d');

// ---------- annotations ----------
function drawTitle(t) {
  hand('First Flight', 116, 148, seg(t, 0, 1.0), { size: 66, w: 600 });
  const f = seg(t, 0.8, 1.6); if (f <= 0) return;
  ctx.save(); ctx.globalAlpha = .65 * f; ctx.fillStyle = INK; ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
  ctx.font = '400 14px "IBM Plex Mono"'; ctx.letterSpacing = '3px';
  ctx.fillText('FIELD NOTE  ·  JULY, AT THE POND', 120, 200); ctx.letterSpacing = '0px';
  ctx.restore();
}
function drawNotes(t) {
  const p = seg(t, 7.5, 8.9); if (p <= 0) return;
  const f = 1 - ss(seg(t, 9.85, 10.0)); ctx.globalAlpha = f;
  leader(890, 322, 1420, 424, seg(t, 7.5, 8.1), 24);
  hand('common darter  ·  30 beats a second', 330, 318, seg(t, 8.0, 8.9), { size: 44, w: 600 });
  ctx.globalAlpha = 1;
}

// ---------- subtitles (English only, on the paper) ----------
function wrap(txt, maxW) {
  if (ctx.measureText(txt).width <= maxW) return [txt];
  const words = txt.split(' '); let best = null;
  for (let i = 1; i < words.length; i++) { const a = words.slice(0, i).join(' '), b = words.slice(i).join(' '), m = Math.max(ctx.measureText(a).width, ctx.measureText(b).width); if (!best || m < best[0]) best = [m, a, b]; }
  return [best[1], best[2]];
}
function drawSubs(t) {
  for (const [, s, d, en] of VO) {
    const f = fade2(t, s - .15, s + d + .45, .25, .35); if (f <= 0) continue;
    ctx.save(); ctx.globalAlpha = f; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
    ctx.shadowColor = rgba(PAPER, 1); ctx.shadowBlur = 18;
    ctx.font = 'italic 500 36px "Cormorant Garamond"'; const lines = wrap(en, 1400);
    const y0 = lines.length > 1 ? 962 : 1000;
    for (let k = 0; k < 2; k++) { ctx.fillStyle = rgba(INK, .78); lines.forEach((ln, i) => ctx.fillText(ln, 960, y0 + i * 38)); }
    ctx.restore();
  }
}

// ---------- main render ----------
let PAPER_IMG;
const fade2 = (t, a, b, fi = .5, fo = .5) => ss(seg(t, a, a + fi)) * (1 - ss(seg(t, b - fo, b)));
function render(t) {
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; ctx.shadowBlur = 0;
  ctx.drawImage(PAPER_IMG, 0, 0);
  drawPond(t);
  drawReeds(t);
  drawDarter(t);
  drawTitle(t);
  drawNotes(t);
  drawSubs(t);
}
window.render = render;

(async () => {
  PAPER_IMG = new Image(); PAPER_IMG.src = 'paper.jpg'; await PAPER_IMG.decode();
  await Promise.all(['600 66px Caveat', '600 44px Caveat', 'italic 500 36px "Cormorant Garamond"', '400 14px "IBM Plex Mono"'].map(f => document.fonts.load(f, 'Aa30')));
  window.READY = true;
})();
