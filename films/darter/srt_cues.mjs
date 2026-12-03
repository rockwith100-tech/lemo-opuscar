import fs from 'fs';
const s = fs.readFileSync('scene.js', 'utf8');
const rows = [...s.matchAll(/\['(v\d\d)', ([\d.]+), ([\d.]+), '([^']*)'(?:, '([^']*)')?\]/g)];
fs.writeFileSync('out/srt_cues.json', JSON.stringify(rows.map(m => ({
  t0: +(m[2] - .15).toFixed(2), t1: +(+m[2] + +m[3] + .45).toFixed(2),
  text: m[5] ? m[4] + '\n' + m[5] : m[4] }))));
console.log(rows.length, 'cues');
