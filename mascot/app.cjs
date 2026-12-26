// The moving Rovers for the app: node mascot/app.cjs -> assets/rover/*.svg
const fs = require('fs'), path = require('path');
const { POSES, parts, defs } = require('./rover.cjs');
const RM = require('./moves.js');
const OUT = path.join(__dirname, '..', 'assets', 'rover');
const MOVE = {
  'filling-form': '.typeL,.typeR{animation:type .36s ease-in-out infinite alternate}.typeR{animation-delay:-.36s}@keyframes type{from{transform:translateY(-5px)}to{transform:translateY(3px)}}',
  sent: '.plane{animation:fly 1.6s ease-in-out infinite alternate}@keyframes fly{from{transform:translate(-5px,6px)}to{transform:translate(5px,-5px)}}',
  'great-job': '.thumb{animation:up .7s ease-in-out infinite alternate}@keyframes up{from{transform:rotate(-7deg)}to{transform:rotate(7deg)}}',
  sorry: '',
};
const S = { sent: [-34, -34, 484] }, D = [-24, -4, 432]; // x, y, size of the crop
fs.mkdirSync(OUT, { recursive: true });
for (const [n, css] of Object.entries(MOVE)) {
  const [x, y, z] = S[n] || D, bob = n === 'sorry' ? '' : '.bob{animation:bob 1.3s ease-in-out infinite alternate}@keyframes bob{to{transform:translateY(-6px)}}';
  const style = bob + css ? `<style>${bob}${css}@media (prefers-reduced-motion:reduce){*{animation:none!important}}</style>` : '';
  fs.writeFileSync(path.join(OUT, n + '.svg'), `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${z} ${z}" width="${z}" height="${z}">${defs.replace(/<filter.*<\/filter>/, '')}${style}<g transform="translate(${-x},${-y})"><g class="bob">${POSES.find(p => p[0] === n)[2]}</g></g></svg>\n`);
  console.log(n, (fs.statSync(path.join(OUT, n + '.svg')).size / 1024).toFixed(1) + ' KB');
}

// Searching and writing are the video's movements, saved as loops: sampled 16 times a second, and
// the last third of a second eases back to the first picture so the loop has no jump.
// People who asked their phone for less motion get one still picture instead.
const loop = (name, art, at, dur, still) => {
  const N = Math.round(dur * 16), S = Array.from({ length: N + 1 }, (_, i) => at(i * dur / N)), ease = Math.round(16 * .35);
  const flat = Object.keys(S[0]).flatMap(id => Array.isArray(S[0][id]) ? [[id, 'transform', S[0][id][0], S.map(q => q[id][1].join(' '))]] : Object.keys(S[0][id]).map(a => [id, a, null, S.map(q => String(q[id][a]))]));
  const nums = /-?\d+(\.\d+)?/g;
  let moving = art;
  for (const [id, attr, type, vals] of flat) {
    if (id !== 'needle' || name !== 'searching') for (let i = N - ease; i <= N; i++) {
      const k = (i - (N - ease)) / ease, first = vals[0].match(nums).map(Number); let j = 0;
      vals[i] = vals[i].replace(nums, v => +(+v + (first[j++] - v) * k).toFixed(2));
    }
    if (new Set(vals).size === 1) { continue; }
    const tag = type ? `<animateTransform attributeName="transform" type="${type}" values="${vals.join(';')}" dur="${dur}s" repeatCount="indefinite"/>` : `<animate attributeName="${attr}" values="${vals.join(';')}" dur="${dur}s" repeatCount="indefinite"/>`;
    moving = moving.replace(new RegExp(`<(\\w+) data-m="${id}"([^>]*?)(/?)>`), (m, t, rest, self) => self ? `<${t} data-m="${id}"${rest}>${tag}</${t}>` : m + tag);
  }
  const fixed = Object.entries(at(still)).reduce((h, [id, v]) => h.replace(`data-m="${id}"`, 'data-m="" ' + (Array.isArray(v) ? `transform="${v[0]}(${v[1].join(' ')})"` : Object.entries(v).map(([a, x]) => `${a}="${x}"`).join(' '))), art);
  const [x0, y, z] = D, x = x0 + (name === 'searching' ? 16 : 0);
  fs.writeFileSync(path.join(OUT, name + '.svg'), (`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${z} ${z}" width="${z}" height="${z}">${defs.replace(/<filter.*<\/filter>/, '')}<style>.still{display:none}@media (prefers-reduced-motion:reduce){.still{display:inline}.move{display:none}}</style><g transform="translate(${-x},${-y})"><g class="move">${moving}</g><g class="still">${fixed}</g></g></svg>\n`).replace(/ ?data-m="[^"]*"/g, ''));
  console.log(name, (fs.statSync(path.join(OUT, name + '.svg')).size / 1024).toFixed(1) + ' KB');
};
const search = u => ({ ...RM.SEARCH_AT(u, [.6, 1.15, 1.9, 2.4, 3.3, 3.95], true), needle: ['rotate', [+(1080 * u / 4.4).toFixed(1)]] });
loop('searching', RM.SEARCH_ART(parts), search, 4.4, 1.5);
loop('writing-cv', RM.WRITE_ART(parts, 'cv'), u => RM.WRITE_AT(u, .25, .55), 3.2, 2);
loop('writing-email', RM.WRITE_ART(parts, 'mail'), u => RM.WRITE_AT(u, .25, .55), 3.2, 2);
