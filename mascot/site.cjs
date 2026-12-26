// Rover as the logo of the website, the app and the emails: node mascot/site.cjs [out folder, default ../assets]
// Same file names as the old logo, so every page and every email that links to them changes by itself.
const fs = require('fs'), path = require('path');
const { HEAD, defs, K, T } = require('./rover.cjs');
const OUT = process.argv[2] || path.join(__dirname, '..', 'assets');
// Small sizes (menu, browser tab): no compass letters, thicker lines, bigger eyes, so he stays clear
const SMALL = HEAD.replace(/<path transform="translate\([\d.,]+\)" d="[^"]*" fill="none" stroke="#0B0F0E" stroke-width="4.1"\/>/g, '')
  .replace(/stroke-width="([\d.]+)"/g, (_, w) => `stroke-width="${+(w * 1.3).toFixed(1)}"`)
  .replace(/<ellipse cx="(162|238)" cy="188" rx="[\d.]+" ry="19"/g, (_, x) => `<ellipse cx="${x === '162' ? 160 : 240}" cy="188" rx="19" ry="23"`);
const LINE = 'M200,42 C150,34 122,60 124,104 Q92,100 72,120 Q74,138 92,140 A128,128 0 1 0 308,140 Q326,138 328,120 Q308,100 276,104 C278,60 250,34 200,42Z'; // the head's outer shape
const G = defs.replace(/<filter.*<\/filter>/, '');
const halo = w => `<path d="${LINE}" fill="#fff" stroke="#fff" stroke-width="${w}" stroke-linejoin="round"/>`;
const head = (dark, art = SMALL, box = '56 24 288 324') => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${box}">${G}${dark ? halo(22) : ''}${art}</svg>`;
const icon = (bg, s) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><rect width="512" height="512" fill="${bg}"/>${G}<g transform="translate(256,256) scale(${s}) translate(-200,-189)">${HEAD}</g></svg>`;
// Phone alerts: Android only uses the shape, in one colour, so this is Rover's outline with his face cut out
const BADGE = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="38 18 324 324"><mask id="m"><path d="${LINE}" fill="#fff"/><circle cx="200" cy="212" r="88" fill="#000"/><path d="M74,122 Q92,104 130,108 Q200,120 270,108 Q308,104 326,122 Q318,146 270,142 Q200,150 130,142 Q82,146 74,122Z" fill="#fff"/><ellipse cx="164" cy="198" rx="18" ry="24" fill="#fff"/><ellipse cx="236" cy="198" rx="18" ry="24" fill="#fff"/><path d="M168,246 Q200,280 232,246" fill="none" stroke="#fff" stroke-width="15" stroke-linecap="round"/></mask><rect x="38" y="18" width="324" height="324" fill="#fff" mask="url(#m)"/></svg>`;
const logo = (dark, h) => `<div style="display:inline-flex;align-items:center;gap:${h * .1}px;height:${h}px"><div style="height:${h}px;width:${h * 288 / 324}px">${head(dark)}</div><span style="font:900 ${h * .74}px/1 Inter;letter-spacing:-.05em;color:${dark ? '#fff' : K};white-space:nowrap;padding:${h * .1}px ${h * .05}px 0 0">Role Rover</span></div>`;
(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const root = require('child_process').execSync('npm root -g').toString().trim();
  const { chromium } = require(path.join(root, '@playwright/cli/node_modules/playwright-core'));
  const b = await chromium.launch({ channel: 'chrome' }), p = await b.newPage({ viewport: { width: 1400, height: 700 } });
  const show = h => p.setContent('<!doctype html><link href="https://fonts.googleapis.com/css2?family=Inter:wght@900&display=swap" rel="stylesheet"><style>*{margin:0}svg{display:block;width:100%;height:100%}</style>' + h, { waitUntil: 'networkidle' }).then(() => p.evaluate(async () => { await document.fonts.load('900 20px Inter'); await document.fonts.ready; if (!document.fonts.check('900 20px Inter')) throw new Error('Inter did not load'); }));
  const shot = async (file, h) => { await show(h); await p.locator('body > :last-child').screenshot({ path: path.join(OUT, file), omitBackground: true }); };
  const box = (w, h, inner) => `<div style="width:${w}px;height:${h}px">${inner}</div>`;
  await shot('role_rover_logo.png', logo(0, 200));
  await shot('rover_logo_email.png', `<div style="width:999px;height:296px;display:flex;align-items:center;justify-content:center">${logo(1, 215)}</div>`);
  const bg = process.env.ICON_BG || T;
  for (const [f, s] of [['pwa-icon-512.png', 512], ['pwa-icon-192.png', 192], ['apple-touch-icon.png', 180]]) await shot(f, box(s, s, icon(bg, 1.12)));
  await shot('rover-badge.png', box(96, 96, BADGE));
  fs.writeFileSync(path.join(OUT, 'favicon.svg'), head(1, SMALL, '38 24 324 324') + '\n');
  await b.close(); console.log('done');
})();
