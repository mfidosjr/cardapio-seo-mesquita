// Ilustração usada quando o prato ainda não tem foto (imageUrl vazio).
import { mix } from './theme.js';
const ok = c => /^#[0-9a-f]{6}$/i.test(c) ? c : '#888888';
function random(seed) { let h = 2166136261; for (const ch of seed) h = Math.imul(h ^ ch.charCodeAt(0), 16777619); return () => { h = Math.imul(h ^ (h >>> 15), 2246822507) + 0x9e3779b9 | 0; return ((h ^ (h >>> 13)) >>> 0) / 4294967296; }; }
const leaf = (x, y, r, c) => `<path transform="translate(${x} ${y}) rotate(${r})" d="M0 0C9-12 25-12 34 0 25 10 9 10 0 0Z" fill="${c}"/><path transform="translate(${x} ${y}) rotate(${r})" d="M2 0H30" stroke="${mix(c, '#ffffff', .4)}" stroke-width="1.5"/>`;

export function artSvg(art, seed, ground, tint = .3) {
  const [a, b, c, d] = (art?.colors ?? ['#cccccc', '#aaaaaa', '#888888', '#669966']).map(ok), R = random(seed);
  const at = (max, min = 0) => { const t = R() * 6.283, r = min + (max - min) * Math.sqrt(R()); return [200 + Math.cos(t) * r, 150 + Math.sin(t) * r].map(n => +n.toFixed(1)); };
  const bg = mix(ok(ground), a, tint), shade = mix(bg, '#000000', .16);
  const many = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join('');
  const type = art?.type;
  let s = '';
  if (type === 'glass' || type === 'bottle') {
    s += `<path d="M0 214H400V300H0Z" fill="${mix(bg, '#000000', .1)}"/>`;
    const glass = (x, y, w, h) => `<path d="M${x} ${y + h}L${x + w + 74} ${y + h - 12}V${y + h + 12}H${x + 6}Z" fill="${shade}"/><path d="M${x} ${y}H${x + w}L${x + w - 10} ${y + h}Q${x + w / 2} ${y + h + 10} ${x + 10} ${y + h}Z" fill="${mix(bg, '#ffffff', .55)}"/><path d="M${x + 5} ${y + 34}H${x + w - 5}L${x + w - 14} ${y + h - 6}Q${x + w / 2} ${y + h + 2} ${x + 14} ${y + h - 6}Z" fill="${a}"/><ellipse cx="${x + w / 2}" cy="${y + 34}" rx="${w / 2 - 5}" ry="7" fill="${b}"/>`;
    if (type === 'glass') s += glass(148, 62, 104, 178)
      + `<rect x="170" y="112" width="30" height="30" rx="5" transform="rotate(-14 185 127)" fill="${mix(b, '#ffffff', .5)}"/><rect x="203" y="142" width="30" height="30" rx="5" transform="rotate(18 218 157)" fill="${mix(b, '#ffffff', .4)}"/><circle cx="246" cy="66" r="29" fill="${c}"/><circle cx="246" cy="66" r="22" fill="${mix(c, '#ffffff', .55)}"/>${many(4, i => `<path d="M246 46V86" transform="rotate(${i * 45} 246 66)" stroke="${c}" stroke-width="3"/>`)}<path d="M160 104L166 210" stroke="#fff" stroke-opacity=".5" stroke-width="6" stroke-linecap="round"/>`;
    else s += `<path d="M112 254L236 236V262H118Z" fill="${shade}"/><path d="M140 18H166V84Q194 100 194 130V244Q194 254 184 254H122Q112 254 112 244V130Q112 100 140 84Z" fill="${a}"/><path d="M166 84Q194 100 194 130V244Q194 254 184 254H172V84Z" fill="${mix(a, '#000000', .25)}"/><rect x="138" y="14" width="30" height="34" rx="3" fill="${c}"/><rect x="112" y="150" width="82" height="66" fill="${b}"/><path d="M124 170H182M124 182H168" stroke="${a}" stroke-width="4"/><circle cx="153" cy="200" r="7" fill="${c}"/><path d="M124 112V142" stroke="#fff" stroke-opacity=".4" stroke-width="6" stroke-linecap="round"/><path d="M286 178V248M258 252H314" stroke="${mix(bg, '#ffffff', .7)}" stroke-width="6" stroke-linecap="round"/><path d="M248 92H324Q330 178 286 180 242 178 248 92Z" fill="${mix(bg, '#ffffff', .55)}"/><path d="M247 128H325Q322 172 286 173 250 172 247 128Z" fill="${type === 'bottle' ? c : a}"/><ellipse cx="286" cy="128" rx="39" ry="6" fill="${mix(c, '#ffffff', .3)}"/>`;
  } else {
    s += `<ellipse cx="216" cy="166" rx="136" ry="132" fill="${shade}"/>`;
    if (type === 'pizza') {
      s += `<circle cx="200" cy="150" r="134" fill="${a}"/>${many(12, () => { const [x, y] = at(131, 122); return `<circle cx="${x}" cy="${y}" r="${4 + R() * 6}" fill="${mix(a, '#4a2410', .55)}"/>`; })}<circle cx="200" cy="150" r="113" fill="${b}"/>${many(13, () => { const [x, y] = at(92); return `<ellipse cx="${x}" cy="${y}" rx="${15 + R() * 13}" ry="${13 + R() * 9}" fill="${c}"/>`; })}${many(7, () => { const [x, y] = at(84); return leaf(x, y, R() * 360, d); })}<path d="M200 12V288M62 150H338M103 53L297 247M297 53L103 247" stroke="${mix(a, '#4a2410', .4)}" stroke-width="2.5" stroke-opacity=".6"/>`;
    } else {
      const rim = type === 'bowl' ? mix(ok(ground), '#1b1b1b', .55) : '#ffffff', inner = type === 'bowl' ? mix(rim, '#000000', .25) : '#f1f1ee';
      s += `<circle cx="200" cy="150" r="134" fill="${rim}"/><circle cx="200" cy="150" r="${type === 'bowl' ? 118 : 100}" fill="${inner}"/>`;
      if (type === 'fish') s += `<path d="M84 158C120 100 226 92 276 142L322 108Q312 150 324 194L276 166C230 208 124 212 84 158Z" fill="${b}"/><path d="M84 158C124 212 230 208 276 166 220 178 140 178 84 158Z" fill="${mix(b, '#ffffff', .5)}"/><circle cx="114" cy="147" r="6" fill="#1c2a30"/>${many(4, i => `<path d="M${156 + i * 26} 124L${144 + i * 26} 172" stroke="${mix(b, '#1c2a30', .6)}" stroke-width="6" stroke-linecap="round"/>`)}<circle cx="142" cy="218" r="21" fill="${c}"/><circle cx="142" cy="218" r="15" fill="${mix(c, '#ffffff', .5)}"/>${leaf(204, 216, -12, d)}${leaf(226, 224, 14, d)}${leaf(180, 84, 160, d)}`;
      else {
        const m = type === 'bowl' ? 82 : 66;
        s += `<circle cx="200" cy="150" r="${type === 'bowl' ? 108 : 84}" fill="${a}"/>${many(7, i => { const t = i / 7 * 6.283 + R() * .5, x = 200 + Math.cos(t) * m * .66, y = 150 + Math.sin(t) * m * .66, w = 25 + R() * 9, r = R() * 180; return `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${r.toFixed()})"><ellipse cx="3" cy="5" rx="${w}" ry="${w * .68}" fill="${mix(b, '#000000', .3)}"/><ellipse rx="${w}" ry="${w * .68}" fill="${b}"/><ellipse cx="-5" cy="-5" rx="${w * .5}" ry="${w * .24}" fill="${mix(b, '#ffffff', .4)}"/></g>`; })}${many(9, () => { const [x, y] = at(m); return `<circle cx="${x}" cy="${y}" r="${6 + R() * 6}" fill="${c}"/>`; })}${many(5, () => { const [x, y] = at(m * .8); return leaf(x, y, R() * 360, d); })}`;
      }
    }
  }
  return `<svg class="art" viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><rect width="400" height="300" fill="${bg}"/>${s}</svg>`;
}
