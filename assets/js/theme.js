// Deriva as cores que o cadastro não precisa informar e garante leitura (AA, 4,5:1).
const rgb = h => h.match(/\w\w/g).map(x => parseInt(x, 16));
const hex = c => '#' + c.map(v => Math.round(v).toString(16).padStart(2, '0')).join('');
const lum = h => { const [r, g, b] = rgb(h).map(v => v / 255).map(v => v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4); return .2126 * r + .7152 * g + .0722 * b; };
export const contrast = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m); return (x + .05) / (y + .05); };
export const mix = (a, b, t) => { const [x, y] = [rgb(a), rgb(b)]; return hex(x.map((v, i) => v + (y[i] - v) * t)); };
export const inkOn = bg => contrast('#ffffff', bg) >= contrast('#000000', bg) ? '#ffffff' : '#000000';

/** Aproxima a cor do preto ou do branco até ler bem sobre todos os fundos dados. */
export function readable(color, bgs, min = 4.5) {
  const ok = c => bgs.every(b => contrast(c, b) >= min);
  const end = inkOn(bgs[0]) === '#ffffff' ? '#ffffff' : '#000000';
  for (let t = 0; t <= 1; t += .04) { const c = mix(color, end, t); if (ok(c)) return c; }
  return end;
}

const RADIUS = { square: [0, 0, 0], soft: [10, 16, 999], round: [18, 28, 999] };
export function themeVars(t) {
  const [r1, r2, pill] = RADIUS[t.radius] ?? RADIUS.soft;
  const dark = lum(t.bg) < .2, sunk = mix(t.surface, t.text, .06);
  return {
    '--bg': t.bg, '--surface': t.surface, '--sunk': sunk, '--text': t.text,
    '--muted': readable(t.muted, [t.surface, t.bg, sunk]), '--line': t.line ?? mix(t.surface, t.text, .16),
    '--field': mix(t.surface, t.text, .5),
    '--accent': t.accent, '--on-accent': inkOn(t.accent), '--accent-text': readable(t.accent, [t.surface, sunk]),
    '--heading': readable(t.heading ?? t.text, [t.bg]),
    '--r1': r1 + 'px', '--r2': r2 + 'px', '--pill': pill + 'px',
    '--display': `"${t.fontDisplay}", Georgia, serif`, '--body': `"${t.fontBody}", system-ui, sans-serif`,
    '--lead': t.fontLead ? `"${t.fontLead}", cursive` : 'inherit', '--ds': t.displayScale ?? 1, '--dw': t.displayWeight ?? 700,
    'color-scheme': dark ? 'dark' : 'light',
  };
}
/** Enfeites opcionais da marca viram classes no <html>. */
export const ORNAMENTS = ['flourish'], PATTERNS = ['pizza'], SHAPES = ['round', 'wide', 'free', 'hero'];
export const brandClass = (t, r) => [SHAPES.indexOf(r.logoShape) > 0 && `logo-${r.logoShape}`, t.ornament && `orn-${t.ornament}`, t.bannerPattern && `pat-${t.bannerPattern}`,
  t.upperTitles && 'upper', t.fontLead && 'lead-font'].filter(Boolean).join(' ');
/** Botão do banner: usa a cor da marca quando ela se destaca do fundo. */
export const bannerButton = (bg, ink, accent) => contrast(accent, bg) >= 3 ? { bg: accent, fg: inkOn(accent) } : { bg: ink, fg: bg };
export const tagColors = tag => ({ bg: tag.bg, fg: contrast(tag.fg, tag.bg) >= 4.5 ? tag.fg : inkOn(tag.bg) });
export const cssOf = vars => Object.entries(vars).map(([k, v]) => `${k}:${v}`).join(';');
export const fontsUrl = t => 'https://fonts.googleapis.com/css2?' + [...new Set([t.fontDisplay, t.fontBody, t.fontLead].filter(Boolean))]
  .map(f => 'family=' + f.replace(/ /g, '+') + (f === t.fontBody ? ':wght@400;500;600;700' : f === t.fontDisplay && t.displayWeight ? `:wght@${t.displayWeight}` : '')).join('&') + '&display=swap';
