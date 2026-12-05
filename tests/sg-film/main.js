// Why Is Singapore Rich — a painted field journal of Southeast Asia.
// One watercolour sheet; chapters flow via mist wipes; painting-in is the reveal.
const cv = document.getElementById('c'), ctx = cv.getContext('2d');
window.DUR = 410.5;

let PAPER_IMG;
function render(t) {
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; ctx.shadowBlur = 0;
  ctx.drawImage(PAPER_IMG, 0, 0, W, H);
  drawFilm(t);
  drawMistChapters(t);
  drawTitle(t);
  drawEnd(t);
}
window.render = render;

// ---------- title ----------
function drawTitle(t) {
  const a = ss(seg(t, 1.2, 2.6)) * (1 - ss(seg(t, 8.6, 9.8)));
  if (a <= 0) return;
  ctx.save(); ctx.globalAlpha = a; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.font = '500 104px "Cormorant Garamond"';
  ctx.shadowColor = rgba(PAPER, .95); ctx.shadowBlur = 18;
  const w = ctx.measureText('Why Is Singapore Rich?').width + 60;
  ctx.save(); ctx.beginPath(); ctx.rect(960 - w / 2, 400, w * eio(seg(t, 1.2, 2.8)), 200); ctx.clip();
  ctx.fillStyle = rgba(INK, .95); ctx.fillText('Why Is Singapore Rich?', 960, 468);
  ctx.restore();
  ctx.font = 'italic 500 40px "Cormorant Garamond"'; ctx.fillStyle = rgba(INK, .75 * ss(seg(t, 2.4, 3.4)));
  ctx.fillText('a tiny island, read like a field journal', 960, 548);
  ctx.restore();
}

// ---------- end card ----------
function drawEnd(t) {
  const a = ss(seg(t, 403.5, 405.5));
  if (a <= 0) return;
  ctx.save(); ctx.globalAlpha = a; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.font = 'italic 500 64px "Cormorant Garamond"'; ctx.fillStyle = rgba(INK, .92);
  ctx.shadowColor = rgba(PAPER, .95); ctx.shadowBlur = 16;
  ctx.fillText('the limit became the advantage', 960, 500);
  ctx.restore();
}

// ---------- chapter transitions: rising paper mist ----------
const CUTS = [58.4, 113.6, 156.6, 218.9, 284.2, 322.9, 356.4, 371.2]; // chapter boundaries
function drawMistChapters(t) {
  for (const c of CUTS) {
    const m = eio(seg(t, c - 1.1, c + .2)); if (m <= 0 || m >= 1) continue;
    for (const [lift, a] of [[110, .5], [0, 1]]) {
      const top = H + 40 - m * (H + 260) - lift;
      ctx.save(); ctx.beginPath(); ctx.moveTo(-10, H + 10);
      for (let x = -10; x <= W + 40; x += 40) ctx.lineTo(x, top + (vnoise(x * .005 + lift) - .5) * 150 + Math.sin(x * .01 + t) * 10);
      ctx.lineTo(W + 10, H + 10); ctx.closePath(); ctx.clip();
      ctx.globalAlpha = a; ctx.drawImage(PAPER_IMG, 0, 0, W, H); ctx.restore();
    }
  }
}

(async () => {
  PAPER_IMG = new Image(); PAPER_IMG.src = 'paper.jpg'; await PAPER_IMG.decode();
  await Promise.all(['500 52px "Cormorant Garamond"', 'italic 500 104px "Cormorant Garamond"', 'italic 500 40px "Cormorant Garamond"',
    '500 30px Caveat', '600 30px Caveat', '400 17px "IBM Plex Mono"', '400 26px "Cormorant Garamond"']
    .map(f => document.fonts.load(f, 'Aa1')));
  buildAll();
  window.READY = true;
})();
