// Rover's two working movements. Shared by the video (opening.html gets a copy) and the app (app.cjs).
// *_ART(parts) is the drawing; *_AT(u, ...) says where each moving part is at u seconds.
const RM = (() => {
  const K = '#0B0F0E', T = '#00FFCC', O = '#FF8A3D';
  const cl = v => Math.min(1, Math.max(0, v)), mix = (a, b, k) => a + (b - a) * k, lin = (t, a, b) => cl((t - a) / (b - a));
  const io = (t, a, b) => { const k = lin(t, a, b); return k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2; };
  const n = v => +v.toFixed(1), rad = Math.PI / 180;
  const limb = id => `<path data-m="${id}" fill="none" stroke="${K}" stroke-width="14" stroke-linecap="round"/>`;
  const hand = id => `<g data-m="${id}"><circle r="17" fill="${T}" stroke="${K}" stroke-width="7"/></g>`;
  const ball = (x, y, r) => `<ellipse cx="${x}" cy="${y}" rx="${n(r * .84)}" ry="${r}" fill="${K}"/><circle cx="${n(x + r * .28)}" cy="${n(y - r * .38)}" r="${n(r * .32)}" fill="#fff"/>`;
  const eyes = `<g data-m="eyes">${ball(162, 188, 19)}${ball(238, 188, 19)}</g>`;
  const needle = `<g transform="translate(200,208)"><g data-m="needle"><path d="M0,-27 L9.7,0 H-9.7Z" fill="${T}" stroke="${K}" stroke-width="4" stroke-linejoin="round"/><path d="M0,27 L9.7,0 H-9.7Z" fill="${K}" stroke="${K}" stroke-width="4" stroke-linejoin="round"/><circle r="4.6" fill="#fff"/></g></g>`;
  const restL = `<path d="M84,238 Q44,268 42,302" fill="none" stroke="${K}" stroke-width="14" stroke-linecap="round"/>`, dot = (x, y) => `<circle cx="${x}" cy="${y}" r="17" fill="${T}" stroke="${K}" stroke-width="7"/>`;

  // SEARCH: the glass comes up from the ground to one eye, then crosses to the other
  const SEARCH_ART = p => `${p.legs}<g data-m="lean">${restL}${p.body}${eyes}${needle}<ellipse cx="200" cy="250" rx="7" ry="8.5" fill="${K}"/>${p.hat}${dot(42, 302)}${limb('arm')}<path data-m="handle" fill="none" stroke="${K}" stroke-width="16" stroke-linecap="round"/><g data-m="lens"><circle data-m="glass" r="43" fill="#E9FFFA" stroke="${K}" stroke-width="10"/><g data-m="big"><circle r="38" fill="#E9FFFA"/><g data-m="look">${ball(0, 1, 28)}</g></g><path d="M-25,-14 Q-19,-27 -6,-30" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round"/></g>${hand('hand')}</g>`;
  // times: raise starts, raise ends, crossing starts, crossing ends, (optional) going back down starts, ends
  // tight: for the app's square pictures, the glass hangs closer and comes up in front of him, so it is never cut off
  const SEARCH_AT = (u, [a, b, c, d, e = 1e9, f = 1e9 + 1], tight) => {
    const down = io(u, e, f), k = io(u, a, b) * (1 - down), x = io(u, c, d) * (1 - down), scan = Math.sin(2 * Math.PI * 1.1 * u) * (1 - k);
    const th = (tight ? mix(86, 230, k) : mix(72, -130, k)) + 60 * x + (tight ? 6 : 9) * scan;
    const hx = mix(mix(tight ? 338 : 348, 318, k) + (tight ? 0 : 26) * Math.sin(Math.PI * k), 115, x) + (tight ? 5 : 9) * scan, hy = mix(mix(240, 268, k), 286, x) + 16 * Math.sin(Math.PI * x);
    const lx = hx + 102 * Math.cos(th * rad), ly = hy + 102 * Math.sin(th * rad), at = k > .5 ? Math.max(1 - 5 * x, 5 * x - 4, 0) * lin(k, .9, 1) : 0, look = 5 * Math.sin(2 * Math.PI * .9 * u);
    const cxA = mix(mix(384, 398, k), 300, x), cyA = mix(mix(214, 250, k), 372, x);
    return {
      lean: ['rotate', [n(mix(7, 0, k) + 1.5 * Math.sin(2 * Math.PI * .5 * u) * k), 200, 340]],
      eyes: ['translate', [n(mix(9, 4 - 9 * x, k)), n(mix(9, 0, k))]], needle: ['rotate', [n(300 * u)]],
      arm: { d: `M314,226 Q${n(cxA)},${n(cyA)} ${n(hx)},${n(hy)}` }, hand: ['translate', [n(hx), n(hy)]],
      lens: ['translate', [n(lx), n(ly)]], handle: { d: `M${n(mix(lx, hx, .47))},${n(mix(ly, hy, .47))} L${n(hx)},${n(hy)}` },
      glass: { 'fill-opacity': +mix(1, .55, k).toFixed(2) }, big: { opacity: +at.toFixed(2) }, look: ['translate', [n(look), 0]],
    };
  };

  // WRITE: the pencil goes along each line of the page and leaves the words behind
  const PX = 84, PY = 316, TILT = -6, ROWS = [[-46, 46, -14], [-46, 34, 9], [-46, 46, 32], [-46, 12, 55]];
  const pt = (x, y) => [PX + x * Math.cos(TILT * rad) - y * Math.sin(TILT * rad), PY + x * Math.sin(TILT * rad) + y * Math.cos(TILT * rad)];
  const HEADS = { cv: `<path d="M-27,-62 A11,11 0 1 0 -27,-48 M-15,-68 L-5,-43 L5,-68" fill="none" stroke="${K}" stroke-width="8"/>`, mail: `<rect x="-46" y="-70" width="44" height="30" rx="5" fill="${O}" stroke="${K}" stroke-width="5"/><path d="M-44,-66 L-24,-52 L-4,-66" fill="none" stroke="${K}" stroke-width="5"/>` };
  const WRITE_ART = (p, kind = 'cv') => `${p.legs}<path d="M84,238 Q14,260 14,330" fill="none" stroke="${K}" stroke-width="14" stroke-linecap="round"/>${p.body}${eyes}${needle}<path d="M184,243 Q202,262 220,243" fill="none" stroke="${K}" stroke-width="7" stroke-linecap="round"/>${p.hat}<g transform="translate(${PX},${PY}) rotate(${TILT})"><path d="M-64,-86 H40 L64,-62 V78 H-64Z" fill="#fff" stroke="${K}" stroke-width="8" stroke-linejoin="round"/><path d="M40,-86 V-62 H64" fill="none" stroke="${K}" stroke-width="6" stroke-linejoin="round"/>${HEADS[kind]}${ROWS.map(([a, b, y], i) => `<path d="M${a},${y} H${b}" stroke="#E1E8E6" stroke-width="9" stroke-linecap="round"/><path data-m="row${i}" d="M${a},${y} H${b}" stroke="${i === 1 ? T : K}" stroke-width="9" stroke-linecap="round" stroke-dasharray="${b - a} 200"/>`).join('')}</g>${dot(16, 338)}${limb('arm')}<g data-m="pen"><g transform="rotate(52) translate(0,-50)"><path d="M-10,-50 H10 V28 L0,50 L-10,28Z" fill="${O}" stroke="${K}" stroke-width="7" stroke-linejoin="round"/><path d="M-10,28 H10 M-10,-34 H10" stroke="${K}" stroke-width="5"/></g></g>${hand('hand')}`;
  const WRITE_AT = (u, t0, per) => {
    const s = {}, v = Math.max(0, (u - t0) / per), i = Math.min(3, Math.floor(v)), q = v >= 4 ? 1 : v - i, w = lin(q, 0, .8), next = i < 3 ? lin(q, .8, 1) : 0;
    ROWS.forEach(([a, b], j) => { const k = j < i ? 1 : j > i ? 0 : w; s['row' + j] = { 'stroke-dashoffset': n((b - a) * (1 - k)), opacity: k > 0 ? 1 : 0 }; });
    const [a, b, y] = ROWS[i], [a2, , y2] = ROWS[Math.min(3, i + 1)], busy = v > 0 && v < 4 && w < 1;
    let [x0, y0] = pt(mix(mix(a, b, w), a2, next), mix(y, y2, next) - 7 * Math.sin(Math.PI * next) + (busy ? 4.5 * Math.sin(2 * Math.PI * 8 * u) : 0));
    const hx = x0 + 45, hy = y0 - 35;
    s.pen = ['translate', [n(x0), n(y0)]]; s.hand = ['translate', [n(hx), n(hy)]];
    s.arm = { d: `M316,240 Q${n(mix(318, 330, w))},${n(hy + 74)} ${n(hx)},${n(hy)}` };
    s.eyes = ['translate', [n(-9 + 5 * w * (1 - next)), 9]]; s.needle = ['rotate', [n(-140 + 14 * w)]];
    return s;
  };
  const apply = (el, s) => { for (const id in s) { const e = el.querySelector(`[data-m="${id}"]`), v = s[id]; if (Array.isArray(v)) e.setAttribute('transform', `${v[0]}(${v[1].join(',')})`); else for (const a in v) e.setAttribute(a, v[a]); } };
  return { SEARCH_ART, SEARCH_AT, WRITE_ART, WRITE_AT, apply };
})();
if (typeof module !== 'undefined') module.exports = RM;
