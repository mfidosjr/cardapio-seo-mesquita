// Regras do cardápio sem DOM: texto, busca, filtros, horários e validação.
import { ORNAMENTS, PATTERNS, SHAPES } from './theme.js';
export const LANGS = ['pt', 'en', 'es', 'de'];
export const DAYS = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];
export const DIETARY = ['vegan', 'vegetarian', 'glutenFree', 'containsGluten', 'lactoseFree', 'containsLactose',
  'containsNuts', 'spicy', 'alcoholFree', 'containsAlcohol', 'sugarFree', 'lowCarb', 'organic', 'halal', 'kosher'];
const CONFLICTS = [['glutenFree', 'containsGluten'], ['lactoseFree', 'containsLactose'],
  ['alcoholFree', 'containsAlcohol'], ['vegan', 'containsLactose']];

export const text = (value, lang, fallback = 'pt') =>
  value == null ? '' : typeof value === 'string' ? value : value[lang] ?? value[fallback] ?? '';

export const fold = s => s.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase().trim();
export const allDishes = menu => menu.categories.flatMap(c => c.dishes);

const minutes = hhmm => { const [h, m] = hhmm.split(':').map(Number); return h * 60 + m; };

export function clockIn(timezone, date = new Date()) {
  const parts = Object.fromEntries(new Intl.DateTimeFormat('en-US',
    { timeZone: timezone, weekday: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })
    .formatToParts(date).map(p => [p.type, p.value]));
  return { day: parts.weekday.toLowerCase(), min: +parts.hour * 60 + +parts.minute };
}

/** Aceita janelas que atravessam a meia-noite (18:00 a 01:00). */
export function inWindows(windows, { day, min }) {
  const yesterday = DAYS[(DAYS.indexOf(day) + 6) % 7];
  return windows.some(w => {
    const from = minutes(w.from), to = minutes(w.to);
    if (to > from) return w.days.includes(day) && min >= from && min < to;
    return (w.days.includes(day) && min >= from) || (w.days.includes(yesterday) && min < to);
  });
}

export const isAvailable = (dish, clock) =>
  !dish.availability?.windows?.length || inWindows(dish.availability.windows, clock);

const haystack = (dish, lang, fb) => fold([dish.name, dish.description, dish.attributes?.grape,
  ...(dish.variants ?? []).map(v => v.name), ...(dish.addOns ?? []).map(a => a.name)]
  .map(v => text(v, lang, fb)).join(' '));

export const emptyFilters = () => ({ dietary: [], wineType: [], country: [] });
export const countFilters = f => f.dietary.length + f.wineType.length + f.country.length;

/** Característica não informada nunca conta como "livre de": o prato fica fora. */
export function matches(dish, { query = '', filters = emptyFilters(), lang = 'pt', fallback = 'pt' }) {
  const words = fold(query).split(/\s+/).filter(Boolean);
  if (words.length) { const h = haystack(dish, lang, fallback); if (!words.every(w => h.includes(w))) return false; }
  if (!filters.dietary.every(k => dish.dietary?.includes(k))) return false;
  if (filters.wineType.length && !filters.wineType.includes(dish.attributes?.wineType)) return false;
  if (filters.country.length && !filters.country.includes(dish.attributes?.country)) return false;
  return true;
}

export function visibleSections(menu, opts, clock) {
  return menu.categories.map(c => ({ ...c, dishes: c.dishes.filter(d =>
    (isAvailable(d, clock) || d.availability.outside === 'show') && matches(d, opts)) }))
    .filter(c => c.dishes.length);
}

export function filterOptions(menu) {
  const dishes = allDishes(menu), wines = dishes.filter(d => d.attributes?.type === 'wine');
  return {
    dietary: DIETARY.filter(k => dishes.some(d => d.dietary?.includes(k))),
    wineType: [...new Set(wines.map(d => d.attributes.wineType))],
    country: [...new Set(wines.map(d => d.attributes.country))],
  };
}

/** Marca do modelo: vale para todo restaurante que não informar a própria. */
export const withBrand = (menu, { theme, ...brand }) => ({ ...menu, theme: { ...theme, ...menu.theme }, restaurant: { ...brand,
  ...Object.fromEntries(Object.entries(menu.restaurant).filter(([, v]) => v != null)) } });

export const asset = u => u?.startsWith('img/') ? '../../assets/' + u : u;

/** Texto que vai ao garçom. Leva as quantidades pedidas, sem a divisão entre pessoas. */
export function waiterMessage({ table, reason, items, brand }) {
  return [`${brand} · ${table}`, reason, ...items.map(i => `${i.qty}x ${i.name}${i.extras.length ? ` (${i.extras.join(', ')})` : ''}`)].join('\n');
}

export function deliveryMessage({ brand, title, items, total, name, phone, address }) {
  return [`${brand} · ${title}`, ...items.map(i => `${i.qty}x ${i.name}${i.extras.length ? ` (${i.extras.join(', ')})` : ''}`), total, name, phone, address].join('\n');
}

export function validate(menu) {
  const errors = [], warnings = [];
  const langs = menu.restaurant?.locale?.published ?? [], def = menu.restaurant?.locale?.default;
  const need = (ok, msg) => { if (!ok) errors.push(msg); };
  const price = (v, where) => need(Number.isInteger(v) && v >= 0, `${where}: preço deve ser inteiro em centavos`);
  const label = (v, where) => {
    if (v == null) return;
    if (typeof v === 'string') return;
    need(v[def], `${where}: falta o texto em "${def}"`);
    for (const l of langs) if (!v[l]) warnings.push(`${where}: sem tradução em "${l}"`);
  };
  need(/^[a-z0-9-]+$/.test(menu.restaurant?.slug ?? ''), 'restaurant.slug: use só letras minúsculas, números e hífen');
  need(menu.restaurant?.name, 'restaurant.name: obrigatório');
  need(langs.includes(def), 'locale.default precisa estar em locale.published');
  for (const l of langs) need(LANGS.includes(l), `idioma sem suporte na interface: ${l}`);
  for (const k of ['accent', 'bg', 'surface', 'text', 'muted'])
    need(/^#[0-9a-f]{6}$/i.test(menu.theme?.[k] ?? ''), `theme.${k}: cor deve ser #RRGGBB`);
  for (const k of ['logoBg', 'splashColor']) if (menu.restaurant?.[k])
    need(/^#[0-9a-f]{6}$/i.test(menu.restaurant[k]), `restaurant.${k}: cor deve ser #RRGGBB`);
  if (menu.theme?.line) need(/^#[0-9a-f]{6}$/i.test(menu.theme.line), 'theme.line: cor deve ser #RRGGBB');
  for (const [v, list, where] of [[menu.theme?.ornament, ORNAMENTS, 'theme.ornament'], [menu.theme?.bannerPattern, PATTERNS, 'theme.bannerPattern'], [menu.restaurant?.logoShape, SHAPES, 'restaurant.logoShape']])
    if (v != null) need(list.includes(v), `${where}: use ${list.map(x => `"${x}"`).join(' ou ')}`);
  if (menu.restaurant?.logoShape === 'hero') need(menu.restaurant.logoUrl && menu.restaurant.splashLogoUrl, 'restaurant.logoShape "hero": informe logoUrl (pequena) e splashLogoUrl (inteira)');
  if (menu.theme?.displayScale != null) need(menu.theme.displayScale >= .5 && menu.theme.displayScale <= 1.5, 'theme.displayScale: número entre 0.5 e 1.5');
  label(menu.restaurant?.notice, 'restaurant.notice');
  if (menu.waiter) {
    need(['demo', 'screen', 'whatsapp', 'webhook'].includes(menu.waiter.channel), 'waiter.channel: use "demo", "screen", "whatsapp" ou "webhook"');
    if (menu.waiter.cooldownSec != null) need(Number.isInteger(menu.waiter.cooldownSec) && menu.waiter.cooldownSec >= 0, 'waiter.cooldownSec: segundos inteiros');
    if (menu.waiter.channel === 'webhook') need(/^(https:\/\/|http:\/\/localhost[:/])/.test(menu.waiter.url ?? ''), 'waiter.url: endereço https do sistema do restaurante');
    if (menu.waiter.channel === 'whatsapp') need(/^\d{10,15}$/.test(menu.waiter.phone ?? ''), 'waiter.phone: número com país e DDD, só dígitos');
  }
  const spot = menu.restaurant?.location;
  if (spot) need(Math.abs(spot.lat) <= 90 && Math.abs(spot.lng) <= 180 && spot.radiusM > 0, 'restaurant.location: informe lat, lng e radiusM (metros)');
  const dishes = allDishes(menu), ids = new Set(), tagIds = new Set((menu.tags ?? []).map(t => t.id));
  const catIds = new Set(menu.categories.map(c => c.id));
  need(catIds.size === menu.categories.length, 'há categorias com id repetido');
  for (const d of dishes) { need(!ids.has(d.id), `prato repetido: ${d.id}`); ids.add(d.id); }
  for (const t of menu.tags ?? []) label(t.label, `selo ${t.id}`);
  for (const c of menu.categories) { label(c.name, `categoria ${c.id}`); label(c.description, `categoria ${c.id}, descrição`); }
  for (const d of dishes) {
    const at = `prato ${d.id}`;
    label(d.name, `${at}, nome`); label(d.description, `${at}, descrição`);
    if (!d.variants?.length) price(d.priceCents, at);
    if (d.promoCents != null) {
      price(d.promoCents, `${at}, promoção`);
      need(!d.variants?.length, `${at}: promoção não se combina com tamanhos`);
      need(d.promoCents < d.priceCents, `${at}: promoção deve ser menor que o preço`);
    }
    for (const v of [...(d.variants ?? []), ...(d.addOns ?? [])]) { price(v.priceCents, `${at}/${v.id}`); label(v.name, `${at}/${v.id}`); }
    for (const t of d.tagIds ?? []) need(tagIds.has(t), `${at}: selo inexistente "${t}"`);
    for (const p of d.pairings ?? []) need(ids.has(p), `${at}: sugestão inexistente "${p}"`);
    for (const k of d.dietary ?? []) need(DIETARY.includes(k), `${at}: característica desconhecida "${k}"`);
    for (const [a, b] of CONFLICTS) need(!(d.dietary?.includes(a) && d.dietary.includes(b)), `${at}: "${a}" contradiz "${b}"`);
  }
  for (const [i, b] of (menu.banners ?? []).entries()) {
    label(b.title, `banner ${i + 1}`); label(b.text, `banner ${i + 1}, texto`);
    if (b.target) need((b.target.type === 'dish' ? ids : catIds).has(b.target.id), `banner ${i + 1}: destino inexistente "${b.target.id}"`);
  }
  return { errors, warnings };
}
