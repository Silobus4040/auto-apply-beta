// Rover, the RoleRover mascot (the Traveller). Redraw everything: node mascot/rover.cjs
// Writes, per pose: <pose>.svg / .png (light backgrounds) and <pose>-dark.svg / .png (white outline, for dark backgrounds).
const fs = require('fs'), path = require('path');
const K = '#0B0F0E', T = '#00FFCC', L = '#D4FF33', O = '#FF8A3D', G = 'url(#g)';
const line = (d, w = 7, c = K, f = 'none') => `<path d="${d}" fill="${f}" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const at = (x, y, a, s, inner) => `<g transform="translate(${x},${y}) rotate(${a}) scale(${s})">${inner}</g>`;

// --- parts
const limb = (x, y, cx, cy, hx, hy) => line(`M${x},${y} Q${cx},${cy} ${hx},${hy}`, 14);
const hand = (x, y, f = []) => f.map(([a, l]) => at(x, y, a, 1, line(`M0,0 V${-l}`, 21) + line(`M0,0 V${-l}`, 8, T))).join('') + `<circle cx="${x}" cy="${y}" r="17" fill="${T}" stroke="${K}" stroke-width="7"/>` + f.map(([a, l]) => at(x, y, a, 1, line(`M0,0 V${-l}`, 8, T))).join('');
const foot = (x, y, a = 0) => at(x, y, a, 1, `<path d="M-25,12 v-8 q0,-16 18,-16 h14 q18,0 18,16 v8z" fill="${K}" stroke="${K}" stroke-width="7" stroke-linejoin="round"/>`);
const legs = line('M168,318 L162,384', 15) + line('M232,318 L238,384', 15) + foot(151, 390) + foot(249, 390);
const jump = line('M160,316 Q140,340 112,346', 15) + line('M240,316 Q262,338 262,368', 15) + foot(102, 344, 28) + foot(268, 378, -8);
const HAT = `<path d="M126,112 C126,54 158,42 180,50 Q200,58 220,50 C242,42 274,54 274,112Z" fill="#fff" stroke="${K}" stroke-width="9" stroke-linejoin="round"/><path d="M127,92 Q200,108 273,92 V114 H127Z" fill="${O}" stroke="${K}" stroke-width="7" stroke-linejoin="round"/><path d="M74,122 Q92,104 130,108 Q200,120 270,108 Q308,104 326,122 Q318,138 270,134 Q200,142 130,134 Q82,138 74,122Z" fill="#fff" stroke="${K}" stroke-width="9" stroke-linejoin="round"/>`;
const hat = (dx = 0, dy = 0, a = 0) => `<g transform="translate(${dx},${dy}) rotate(${a} 200 115)">${HAT}</g>`;
const GLYPH = { N: 'M-5,7.2 V-7.2 M5,7.2 V-7.2 M-5,-6 L5,6', E: 'M5.2,-5.2 H-3 V5.2 H5.2 M-3,0 H4.2', S: 'M4.7,-3.2 C3.8,-6.4 -4.7,-6.6 -4.7,-3 C-4.7,1 5,-.9 5,3.1 C5,6.8 -4.2,6.5 -5,2.8', W: 'M-8.2,-7.2 L-4.4,5.6 L0,-6 L4.4,5.6 L8.2,-7.2' };
const letter = (t, x, y) => `<path transform="translate(${x},${y})" d="${GLYPH[t]}" fill="none" stroke="${K}" stroke-width="4.1"/>`;
const body = `<circle cx="200" cy="205" r="126" fill="${G}" stroke="${K}" stroke-width="9"/><circle cx="200" cy="205" r="92" fill="#fff" stroke="${K}" stroke-width="7"/>${letter('N', 200, 96.5)}${letter('E', 308.5, 205)}${letter('S', 200, 313.5)}${letter('W', 91.5, 205)}<ellipse cx="146" cy="224" rx="12" ry="8" fill="${T}" opacity=".6"/><ellipse cx="254" cy="224" rx="12" ry="8" fill="${T}" opacity=".6"/>`;
const needle = a => at(200, 208, 0, 1, `<g class="needle">` + at(0, 0, a, 1, `<path d="M0,-27 L9.7,0 H-9.7Z" fill="${T}" stroke="${K}" stroke-width="4" stroke-linejoin="round"/><path d="M0,27 L9.7,0 H-9.7Z" fill="${K}" stroke="${K}" stroke-width="4" stroke-linejoin="round"/><circle r="4.6" fill="#fff"/>`) + `</g>`);
const ball = (x, y, dx = 0, dy = 0, r = 19) => `<ellipse cx="${x + dx}" cy="${y + dy}" rx="${r * .84}" ry="${r}" fill="${K}"/><circle cx="${x + dx + r * .28 + dx * .3}" cy="${y + dy - r * .38 + dy * .3}" r="${r * .32}" fill="#fff"/>`;
const eyes = (dx = 0, dy = 0, r = 19) => ball(162, 188, dx, dy, r) + ball(238, 188, dx, dy, r);
const joy = x => line(`M${x - 19},196 Q${x},164 ${x + 19},196`, 10);
const smile = line('M177,241 Q200,270 223,241'), open = (h = 27) => `<path d="M176,239 H224 Q224,${239 + h} 200,${239 + h} Q176,${239 + h} 176,239Z" fill="${K}" stroke="${K}" stroke-width="5" stroke-linejoin="round"/>`;

// --- things Rover holds
const page = `<path d="M-30,-40 H16 L30,-26 V40 H-30Z" fill="#fff" stroke="${K}" stroke-width="7" stroke-linejoin="round"/><path d="M-4,-18.4 A7.4,7.4 0 1 0 -4,-9.6 M1.5,-22.5 L8,-7.5 L14.5,-22.5" fill="none" stroke="${K}" stroke-width="5.4"/><g class="ink">${line('M-17,10 H17', 6, '#9AA5A2')}${line('M-17,23 H8', 6, '#9AA5A2')}</g>`;
const card = c => `<rect x="-42" y="-30" width="84" height="60" rx="11" fill="${c}" stroke="${K}" stroke-width="7"/>`;
const jobs = at(0, 0, -22, 1, `<g transform="translate(0,-54)">${card(L)}</g>`) + at(0, 0, 0, 1, `<g transform="translate(0,-58)">${card(T)}</g>`) + at(0, 0, 22, 1, `<g transform="translate(0,-54)">${card('#fff')}<circle cx="-18" r="14" fill="${T}" stroke="${K}" stroke-width="4"/>${line('M-24,0 l5,5 l8,-10', 4.5)}${line('M7,-9 H28 M7,8 H22', 6)}</g>`);
const mail = `<rect x="-48" y="-32" width="96" height="64" rx="10" fill="${O}" stroke="${K}" stroke-width="7"/>${line('M-44,-26 L0,8 L44,-26')}`;
const pencil = `<path d="M-9,-46 H9 V28 L0,48 L-9,28Z" fill="${O}" stroke="${K}" stroke-width="7" stroke-linejoin="round"/>${line('M-9,28 H9 M-9,-30 H9', 5)}`;
const plane = `<path d="M-52,-6 L52,-38 L18,40 L-4,12Z" fill="#fff" stroke="${K}" stroke-width="7" stroke-linejoin="round"/><path d="M52,-38 L-4,12 L-8,42 L8,24" fill="${T}" stroke="${K}" stroke-width="7" stroke-linejoin="round"/>`;
const laptop = `<rect x="112" y="284" width="176" height="98" rx="13" fill="#26302E" stroke="${K}" stroke-width="8"/><circle cx="200" cy="332" r="17" fill="none" stroke="${T}" stroke-width="7"/><path d="M200,322 l5,10 l-5,10 l-5,-10z" fill="${T}"/><rect x="92" y="378" width="216" height="17" rx="8" fill="#DCE5E2" stroke="${K}" stroke-width="7"/>`;
const bits = line('M20,40 l-13,-15', 9, O) + line('M384,28 l12,-16', 9, O) + line('M-8,88 l-19,-5', 9, T) + line('M74,-8 l-6,-19', 9, T) + line('M320,-14 l7,-18', 9, L) + line('M412,196 l19,4', 9, T);

const thumb = `<path d="M-12,-10 L-6,-42 Q-3,-54 8,-50 Q15,-47 13,-36 L9,-14 H18 Q27,-14 27,-4 V10 Q27,20 17,20 H-10 Q-20,20 -20,10 V0 Q-20,-8 -12,-10Z" fill="${T}" stroke="${K}" stroke-width="7" stroke-linejoin="round"/>${line('M10,-2 H26 M12,9 H26', 5)}`;

// --- poses: [file, label, drawing]
const relaxL = limb(84, 238, 44, 268, 42, 302), relaxR = limb(316, 238, 356, 268, 358, 302);
const face = (e, n, m) => body + e + needle(n) + m;
const POSES = [
  ['hello', 'Hello', relaxR + limb(84, 232, 0, 170, 62, 74) + legs + face(eyes(), 0, smile) + hat(-4, -26, 14) + hand(62, 74) + hand(358, 302)],
  ['searching', 'Searching', relaxL + limb(318, 200, 408, 244, 318, 268) + legs + face(ball(162, 188, 6, -2), 62, `<ellipse cx="200" cy="249" rx="7" ry="8.5" fill="${K}"/>`) + hat() + hand(42, 302) + line('M280,222 L316,264', 16) + `<circle cx="252" cy="190" r="42" fill="#E9FFFA" stroke="${K}" stroke-width="10"/>` + ball(252, 191, 4, 0, 27) + hand(318, 268)],
  ['found-jobs', 'Found jobs', relaxL + limb(316, 236, 366, 236, 366, 178) + legs + face(eyes(2, -2, 22), 0, open()) + hat() + hand(42, 302) + at(366, 178, 4, 1, jobs) + hand(366, 178)],
  ['writing-cv', 'Writing your CV', limb(84, 238, 34, 250, 40, 290) + limb(316, 238, 378, 268, 374, 214) + legs + face(eyes(-6, 6), -40, smile) + hat() + at(28, 252, -8, 1.35, page) + hand(52, 296) + at(374, 214, 0, 1, `<g class="pencil">${at(4, -28, 200, 1.15, pencil)}</g>`) + hand(374, 214)],
  ['filling-form', 'Filling the form', limb(84, 238, 30, 290, 84, 344) + limb(316, 238, 370, 290, 316, 344) + legs + face(eyes(0, 7), 180, line('M182,243 Q200,262 218,243')) + hat() + at(0, -18, 0, 1, laptop) + `<g class="typeL">${hand(92, 348)}</g><g class="typeR">${hand(308, 348)}</g>`],
  ['sent', 'Sent', relaxL + limb(316, 232, 366, 206, 352, 142) + legs + face(eyes(6, -5), 40, open(24)) + hat() + hand(42, 302) + line('M362,112 Q372,92 366,74', 6, '#9AA5A2').replace('/>', ' stroke-dasharray="2 13"/>') + `<g class="plane">${at(382, 24, -14, 1, plane)}</g>` + hand(352, 142, [[20, 25]])],
  ['interview', 'Got the interview', bits + limb(84, 228, 14, 200, 34, 112) + limb(316, 228, 386, 200, 366, 124) + jump + face(joy(162) + joy(238), 0, open(34)) + hat(-6, -74, -12) + hand(34, 112) + at(372, 88, 8, 1, mail) + hand(366, 124)],
  ['pointing', 'Look at this', limb(84, 238, 14, 262, 78, 300) + limb(316, 232, 350, 238, 384, 206) + legs + face(eyes(7, 0), 62, smile) + hat() + hand(82, 298) + hand(384, 206, [[82, 36]])],
  ['great-job', 'Great job', limb(84, 238, 14, 262, 78, 300) + limb(316, 236, 372, 262, 372, 206) + legs + face(ball(162, 188) + joy(238), 0, open(24)) + hat() + hand(82, 298) + at(374, 204, 0, 1, `<g class="thumb">${thumb}</g>`)],
  ['sorry', 'Something went wrong', relaxL + limb(316, 236, 392, 200, 322, 146) + legs + face(line('M144,164 L172,155', 7) + line('M256,164 L228,155', 7) + eyes(-3, 6, 17), 145, line('M180,257 Q200,240 220,257')) + hat(-4, 4, -8) + hand(42, 302) + hand(322, 146) + `<path d="M352,62 q15,21 0,27 q-15,-6 0,-27z" fill="${T}" stroke="${K}" stroke-width="6" stroke-linejoin="round"/>`],
];
const HEAD = face(eyes(), 0, smile) + hat();

const defs = `<defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${L}"/><stop offset="1" stop-color="${T}"/></linearGradient><filter id="o" x="-10%" y="-10%" width="120%" height="120%"><feMorphology in="SourceAlpha" operator="dilate" radius="6" result="d"/><feFlood flood-color="#fff"/><feComposite in2="d" operator="in"/><feMerge><feMergeNode/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs>`;
const file = (inner, box, dark) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${box}">${defs}${dark ? `<g filter="url(#o)">${inner}</g>` : inner}</svg>`;
const BOX = '-60 -82 520 520', HB = '38 26 324 324';

module.exports = { parts: { body, hat: HAT, legs }, POSES, HEAD, defs, file, BOX, HB, K, T, L, O };
if (require.main !== module) return;

const all = [...POSES.map(p => [p[0], p[2], BOX]), ['icon', HEAD, HB]];
const FONT = '<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;700;900&display=swap" rel="stylesheet">';
const LOGO = dark => `<div style="display:inline-flex;align-items:center;gap:26px;padding:24px 34px 24px 20px"><div style="width:230px;height:230px">${file(HEAD, HB, dark)}</div><span style="font:900 170px/1 Inter;letter-spacing:-.05em;color:${dark ? '#fff' : K};white-space:nowrap">Role Rover</span></div>`;
const cell = (d, label, dark, b = BOX, c = '') => `<div class="c ${dark ? 'dk' : ''} ${c}">${file(d, b, dark)}<b>${label}</b></div>`;
const SHEET = `<style>*{box-sizing:border-box;margin:0}body{width:2000px;height:1290px;background:#EEF3F1;padding:30px;font-family:Inter,Arial;display:grid;grid-template-columns:repeat(5,1fr);grid-template-rows:460px 460px 1fr;gap:20px}
.c{background:#fff;border-radius:26px;display:flex;flex-direction:column;align-items:center;justify-content:space-between;padding:14px 10px 20px;min-width:0;min-height:0}.c svg{flex:1;min-height:0;width:100%}.c b{font-size:25px;font-weight:900;letter-spacing:-.02em;margin-top:8px}.dk{background:#0E1513;color:#fff}.k svg{padding:14px}</style>
${POSES.map(p => cell(p[2], p[1], 0)).join('')}${cell(HEAD, 'Icon', 0, HB, 'k')}${cell(HEAD, 'Icon on black', 1, HB, 'k')}${['hello', 'interview', 'pointing'].map(n => cell(POSES.find(p => p[0] === n)[2], 'On black', 1)).join('')}`;
(async () => {
  const root = require('child_process').execSync('npm root -g').toString().trim();
  const { chromium } = require(path.join(root, '@playwright/cli/node_modules/playwright-core'));
  const browser = await chromium.launch({ channel: 'chrome' }), out = n => path.join(__dirname, n);
  const poses = await browser.newPage({ viewport: { width: 600, height: 600 }, deviceScaleFactor: 2 });
  for (const [n, d, b] of all) for (const dark of [0, 1]) {
    const f = n + (dark ? '-dark' : ''), svg = file(d, b, dark);
    fs.writeFileSync(out(f + '.svg'), svg);
    await poses.setContent('<style>*{margin:0}svg{display:block;width:600px;height:600px}</style>' + svg);
    await poses.screenshot({ path: out(f + '.png'), omitBackground: true });
  }
  const big = await browser.newPage({ viewport: { width: 2000, height: 1290 }, deviceScaleFactor: 1.4 });
  const show = async h => { await big.setContent('<!doctype html><meta charset="utf-8">' + FONT + h, { waitUntil: 'networkidle' }); await big.evaluate(() => document.fonts.load('900 20px Inter').then(() => document.fonts.ready)); };
  await show(SHEET); await big.screenshot({ path: out('rover-all-poses.png') });
  for (const dark of [0, 1]) { await show('<style>*{margin:0}</style>' + LOGO(dark)); await big.locator('div').first().screenshot({ path: out(dark ? 'logo-dark.png' : 'logo.png'), omitBackground: true }); }
  await browser.close(); console.log('done');
})();
