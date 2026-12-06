// 10s single-paragraph film: 06_renaissance (1503 High Renaissance, Da Vinci style)
// Year counter + style label = repo's own on-screen text treatment for this scene.
const R = 1866;                                   // right-align baseline (same as eras.js)
window.COUNTER_IN_TRANSITION = 'layers';
window.ERAS = [
 { id: '06_renaissance', dur: 10,
   counter: { year: 1503, roll: 0.42, x: R, y: 142, size: 104, font: 'CormorantGaramond-500', color: '#ece0bf', spacing: 22,
     label: { text: 'HIGH RENAISSANCE', font: '30px "Cinzel-700"', color: '#e7d9b4', y: 184, spacing: 2 } } },
];
