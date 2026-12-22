import { basePrice, fromPrice, lineTotal, lineShare, billOf, variantOf, addOnsTotal, pendingOf, waitLeft } from './pricing.js';
import { text, allDishes, isAvailable, clockIn, inWindows, visibleSections, filterOptions, emptyFilters, countFilters, DAYS, asset, waiterMessage, deliveryMessage } from './menu.js';
import { bannerButton, tagColors, inkOn } from './theme.js';
import { UI, LANG_NAMES, fill } from './i18n.js';
import { artSvg } from './art.js';
import { ask } from './chef.js';
import { locate, place } from './geo.js';
import { postTo } from './send.js';

const menu = JSON.parse(document.getElementById('menu-data').textContent);
const lang = document.documentElement.lang, ui = UI[lang], { restaurant: rest, theme, features = {}, bill = {} } = menu;
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const L = v => text(v, lang, rest.locale.default), T = v => esc(L(v)), t = (k, v) => esc(fill(ui[k], v));
const href = u => /^(https?:|mailto:|tel:)/i.test(u ?? '') ? esc(u) : '#';
const locale = { pt: 'pt-BR', en: 'en', es: 'es', de: 'de' }[lang];
const nf = new Intl.NumberFormat(locale, { style: 'currency', currency: rest.currency, currencyDisplay: 'narrowSymbol' });
const money = c => esc(nf.format(c / 100));
const country = c => new Intl.DisplayNames([locale], { type: 'region' }).of(c);
const byId = new Map(allDishes(menu).map(d => [d.id, d])), tags = new Map((menu.tags ?? []).map(x => [x.id, x]));
const motion = () => matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth';

const P = { hat: '<path d="M7 13.500V20h10v-6.500M7 17h10M7 13.500A4 4 0 1 1 8.300 5.900a4 4 0 0 1 7.400 0A4 4 0 1 1 17 13.500"/><path class="dots3" d="M8.700 10.800h.01M12 10.800h.01M15.300 10.800h.01"/>', pin: '<path d="M12 21s7-6.200 7-11.500a7 7 0 0 0-14 0C5 14.800 12 21 12 21z"/><circle cx="12" cy="9.500" r="2.500"/>', send: '<path d="M4 12 20 4l-5 16-3.500-6.500zM11.500 13.500 20 4"/>', home: '<path d="M4 11l8-7 8 7v9h-5v-6H9v6H4z"/>', bell: '<path d="M4 18h16M5.500 18a6.500 6.500 0 0 1 13 0M12 11.500V9M10 8.500h4"/>', search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/>', filter: '<path d="M4 6h16M7 12h10M10 18h4"/>', plus: '<path d="M12 5v14M5 12h14"/>', minus: '<path d="M5 12h14"/>', check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>', x: '<path d="M6 6l12 12M18 6 6 18"/>', back: '<path d="m14 6-6 6 6 6"/>', order: '<path d="M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6"/>', star: '<path d="m12 4 2.4 5 5.6.7-4.1 3.8 1.1 5.5-5-2.8-5 2.8 1.100-5.500L4 9.700 9.600 9z"/>', insta: '<rect x="4" y="4" width="16" height="16" rx="5"/><circle cx="12" cy="12" r="3.500"/><path d="M16.500 7.500h.01"/>', chat: '<path d="M4 20l1.500-4A8 8 0 1 1 8 18.500z"/>', pause: '<path d="M9 6v12M15 6v12"/>', play: '<path d="M8 5.500v13l10-6.500z"/>', trash: '<path d="M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13"/>', chev: '<path d="m7 10 5 5 5-5"/>' };
const icon = n => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${P[n]}</svg>`;
const FLAGS = { pt: '<rect width="24" height="24" fill="#1a9b4b"/><path d="M12 4.500 22 12 12 19.500 2 12z" fill="#ffd93b"/><circle cx="12" cy="12" r="4" fill="#21409a"/>', en: '<rect width="24" height="24" fill="#24408e"/><path d="M0 0l24 24M24 0L0 24" stroke="#fff" stroke-width="5"/><path d="M12 0v24M0 12h24" stroke="#fff" stroke-width="8"/><path d="M12 0v24M0 12h24" stroke="#d0243a" stroke-width="4"/>', es: '<rect width="24" height="24" fill="#c8202f"/><path d="M0 6h24v12H0z" fill="#ffc72c"/>', de: '<rect width="24" height="24" fill="#f7c600"/><path d="M0 0h24v16H0z" fill="#d8232a"/><path d="M0 0h24v8H0z" fill="#111"/>' };
for (const k in FLAGS) FLAGS[k] = `<svg class="flag" viewBox="0 0 24 24" aria-hidden="true">${FLAGS[k]}</svg>`;
const hero = rest.logoShape === 'hero'; // logo inteira no topo; ao rolar, vira a logo pequena
const logoHtml = () => hero ? `<img class="lf" src="${esc(asset(rest.splashLogoUrl))}" alt=""><img class="ls" src="${esc(asset(rest.logoUrl))}" alt="">` : rest.logoUrl ? `<img src="${esc(asset(rest.logoUrl))}" alt="">` : `<span style="color:${inkOn(rest.logoBg ?? theme.accent)}">${esc(rest.name.split(/\s+/).map(w => w[0]).join('').slice(0, 2))}</span>`;
const picture = (o, ground = theme.surface, tint) => o.imageUrl ? `<img src="${esc(asset(o.imageUrl))}" alt="" loading="lazy" decoding="async">` : artSvg(o.art, o.id ?? L(o.title), ground, tint);

// ---------- estado ----------
const KEY = `cardapio:${rest.slug}:pedido`, TTL = 6 * 3600e3;
const state = { query: '', filters: emptyFilters(), order: load(), draft: null, service: true, cover: true };
function load() {
  try {
    const s = JSON.parse(localStorage.getItem(KEY));
    if (!s || Date.now() - s.at > TTL) return [];
    return s.lines.filter(l => byId.has(l.dishId) && (variantOf(byId.get(l.dishId), l.variantId)?.id ?? null) === l.variantId)
      .map(l => ({ dishId: l.dishId, variantId: l.variantId, qty: clamp(l.qty, 1, 99), people: clamp(l.people, 1, 100), addOns: l.addOns ?? {}, ...(l.sent?.addOns ? { sent: { qty: clamp(l.sent.qty, 0, 99), addOns: l.sent.addOns } } : {}) }));
  } catch { return []; }
}
function save() { try { localStorage.setItem(KEY, JSON.stringify({ at: Date.now(), lines: state.order })); } catch { /* modo privado: segue só em memória */ } }
function clamp(n, a, b) { return Math.min(b, Math.max(a, Math.round(+n) || a)); }
const clock = () => clockIn(rest.timezone);
const findLine = (dishId, variantId) => state.order.find(l => l.dishId === dishId && l.variantId === variantId);
const orderCount = () => state.order.reduce((n, l) => n + l.qty, 0);

/** Troca o HTML sem perder foco nem rolagem. */
function paint(el, html) {
  const k = el.contains(document.activeElement) ? document.activeElement.dataset.k : null, y = el.scrollTop, by = el.querySelector('.body')?.scrollTop;
  el.innerHTML = html; el.scrollTop = y; if (by) el.querySelector('.body').scrollTop = by;
  if (k) el.querySelector(`[data-k="${CSS.escape(k)}"]`)?.focus({ preventScroll: true });
}

// ---------- cardápio ----------
const tagList = d => (d.tagIds ?? []).map(id => { const c = tagColors(tags.get(id)); return `<span class="tag" style="background:${c.bg};color:${c.fg}">${T(tags.get(id).label)}</span>`; }).join('');
const price = d => {
  if (d.variants?.length) return `<span class="price"><small>${t('from')}</small> ${money(fromPrice(d))}</span>`;
  return `<span class="price">${money(basePrice(d))}${d.promoCents != null ? ` <s>${money(d.priceCents)}</s>` : ''}</span>`;
};
function quick(d, key) {
  if (features.order === false || !isAvailable(d, clock())) return '';
  const name = L(d.name), multi = d.variants?.length, on = state.order.some(l => l.dishId === d.id);
  const label = multi ? t('choose', { name }) : t(on ? 'removeFrom' : 'addTo', { name });
  return `<button class="quick${on ? ' on' : ''}" data-act="${multi ? 'dish' : 'toggle'}" data-id="${esc(d.id)}" data-k="${key}-${esc(d.id)}" aria-label="${label}">${icon(on ? 'check' : 'plus')}</button>`;
}
function card(d) {
  const off = !isAvailable(d, clock()), w = d.attributes?.type === 'wine' ? d.attributes : null;
  const sizes = (d.variants ?? []).slice(0, 2).map(v => `<li><span>${T(v.name)}</span><b>${money(v.priceCents)}</b></li>`).join('');
  const rest_ = (d.variants?.length ?? 0) - 2;
  return `<article class="card${d.featured ? ' big' : ''}${off ? ' off' : ''}"><div class="pic">${picture(d)}</div><div class="info">
    <div class="tags">${tagList(d)}${off ? `<span class="tag late">${t('unavailable')}</span>` : ''}</div>
    <h3><a href="?dish=${encodeURIComponent(d.id)}" data-act="dish" data-id="${esc(d.id)}">${T(d.name)}</a></h3><p>${T(d.description)}</p>
    ${w ? `<p class="meta">${esc(ui.wine[w.wineType])} · ${esc(country(w.country))}</p>` : ''}
    ${sizes ? `<ul class="sizes">${sizes}${rest_ > 0 ? `<li class="meta">${t('more', { n: rest_ })}</li>` : ''}</ul>` : ''}${price(d)}</div>${quick(d, 'q')}</article>`;
}
function renderSections() {
  const secs = visibleSections(menu, { query: state.query, filters: state.filters, lang, fallback: rest.locale.default }, clock());
  const active = state.query.trim() || countFilters(state.filters), n = secs.reduce((s, c) => s + c.dishes.length, 0);
  $('#status').textContent = active ? fill(ui.results, { n }) : '';
  $('#showcase').hidden = !!active;
  paint($('#sections'), secs.length ? secs.map(c => `<section id="c-${esc(c.id)}" aria-labelledby="h-${esc(c.id)}"><h2 id="h-${esc(c.id)}">${T(c.name)}</h2>${c.description ? `<p class="lead">${T(c.description)}</p>` : ''}<div class="grid">${c.dishes.map(card).join('')}</div></section>`).join('')
    : `<div class="empty"><h2>${t('noResults')}</h2><p>${t('noResultsHint')}</p><button class="btn" data-act="reset">${t('clearAll')}</button></div>`);
  $('#pills').innerHTML = secs.map(c => `<a href="#c-${esc(c.id)}" data-act="cat" data-id="${esc(c.id)}">${T(c.name)}</a>`).join('');
  const f = countFilters(state.filters);
  $('#fcount').textContent = f || ''; $('#fcount').hidden = !f;
  spy();
}
function renderCounts() { const n = orderCount(); for (const e of document.querySelectorAll('.ocount')) { e.textContent = n || ''; e.hidden = !n; } }

function hoursHtml() {
  const order = [1, 2, 3, 4, 5, 6, 0], today = DAYS.indexOf(clock().day);
  return order.map(i => { const w = rest.openingHours.filter(h => h.days.includes(DAYS[i])); return `<li${i === today ? ' class="today"' : ''}><span>${esc(ui.days[i])}</span><span>${w.length ? w.map(h => esc(`${h.from}–${h.to}`)).join(', ') : t('closed')}</span></li>`; }).join('');
}
function renderShell() {
  const open = inWindows(rest.openingHours ?? [], clock()), li = rest.links ?? {}, banners = features.banners === false ? [] : menu.banners ?? [];
  const langs = rest.locale.published;
  $('#app').innerHTML = `
  <header id="bar"><div class="wrap"><div class="panel">
    <div class="logo" id="logo" style="background:${['wide', 'free', 'hero'].includes(rest.logoShape) ? 'none' : esc(rest.logoBg ?? theme.accent)}">${logoHtml()}</div>
    <div class="ident"><div><h1>${esc(rest.name)}</h1><p>${esc(rest.address)}</p>
      ${rest.openingHours?.length ? `<details class="hours"><summary><i class="${open ? 'yes' : ''}"></i>${t(open ? 'openNow' : 'closedNow')} · ${t('hours')}${icon('chev')}</summary><ul>${hoursHtml()}</ul></details>` : ''}</div></div>
    <div class="tools"><label class="find">${icon('search')}<span class="sr">${t('search')}</span><input id="q" type="search" placeholder="${t('search')}" autocomplete="off" enterkeyhint="search"></label>
      ${langs.length > 1 ? `<label class="lang"><span class="sr">${t('language')}</span>${FLAGS[lang]}${icon('chev')}<select id="lang" data-act="lang">${langs.map(l => `<option value="${l}"${l === lang ? ' selected' : ''}>${LANG_NAMES[l]}</option>`).join('')}</select></label>` : ''}</div>
    ${features.filters === false ? '' : `<button class="filter" data-act="filters" aria-label="${t('filters')}">${icon('filter')}<span class="word">${t('filters')}</span><b id="fcount" class="count" hidden></b></button>`}</div></div>
    <nav class="pills" aria-label="${t('categories')}"><div class="wrap" id="pills"></div></nav></header>
  ${rest.notice ? `<p class="wrap notice">${T(rest.notice)}</p>` : ''}<p id="status" class="wrap status" role="status"></p>
  <div id="showcase"><nav class="wrap cats" aria-label="${t('categories')}">${menu.categories.map(c => `<a href="#c-${esc(c.id)}" data-act="cat" data-id="${esc(c.id)}">${picture(c, theme.surface)}<span>${T(c.name)}</span></a>`).join('')}</nav>
    ${banners.length ? `<div class="wrap"><div class="banners"><div class="track" id="track">${banners.map((b, i) => bannerHtml(b, i)).join('')}</div>${banners.length > 1 ? `<div class="dots"><button data-act="pause" id="pause" aria-label="${t('pause')}">${icon('pause')}</button>${banners.map((_, i) => `<button class="dot" data-act="dot" data-i="${i}" aria-label="${t('goBanner', { n: i + 1 })}"><i></i></button>`).join('')}</div>` : ''}</div></div>` : ''}</div>
  <main id="sections" class="wrap"></main>
  <nav class="dock" aria-label="${t('menu')}"><button data-act="home">${icon('home')}${t('home')}</button>${li.instagram ? `<a href="${href(li.instagram)}" target="_blank" rel="noopener">${icon('insta')}Instagram</a>` : ''}${li.whatsapp ? `<a href="${href(li.whatsapp)}" target="_blank" rel="noopener">${icon('chat')}WhatsApp</a>` : ''}${li.reviews?.length ? `<button data-act="review">${icon('star')}${t('review')}</button>` : ''}${features.order === false ? '' : `<button data-act="order">${icon('order')}${t('order')}<b class="count ocount" hidden></b></button>`}</nav>
  ${features.chef === false ? '' : `<button class="fab" data-act="chef" aria-label="${t('chefOpen')}">${icon('hat')}</button>`}`;
}
const bannerHtml = (b, i) => { const c = tagColors({ bg: b.bg, fg: '#ffffff' }).fg, k = bannerButton(b.bg, c, theme.accent); const go = b.target ? `<a class="go" style="background:${k.bg};color:${k.fg}" href="${b.target.type === 'dish' ? '?dish=' + encodeURIComponent(b.target.id) : '#c-' + esc(b.target.id)}" data-act="${b.target.type === 'dish' ? 'dish' : 'cat'}" data-id="${esc(b.target.id)}">${t('seeMore')}</a>` : ''; return `<div class="banner" data-i="${i}" style="background:${b.bg};color:${c}"><div class="bt"><h2>${T(b.title)}</h2><p>${T(b.text)}</p>${go}</div><div class="bp">${picture(b, b.bg, 0)}</div></div>`; };

// ---------- detalhe ----------
const ATTRS = ['wineType', 'grape', 'country', 'region', 'vintage', 'alcohol', 'volumeMl', 'producer', 'process', 'roast', 'notes'];
const attrValue = (k, v) => k === 'wineType' ? ui.wine[v] : k === 'country' ? country(v) : k === 'alcohol' ? v.toLocaleString(locale) + '%' : k === 'volumeMl' ? v + ' ml' : L(v);
function detailHtml(d) {
  const dr = state.draft, line = findLine(d.id, dr.variantId), off = !isAvailable(d, clock()), can = features.order !== false && !off;
  const total = lineTotal(d, { variantId: dr.variantId, qty: 1, addOns: dr.addOns });
  const specs = ATTRS.filter(k => d.attributes?.[k] != null).map(k => `<div><dt>${esc(ui.attr[k])}</dt><dd>${esc(attrValue(k, d.attributes[k]))}</dd></div>`).join('');
  const pair = (d.pairings ?? []).map(id => byId.get(id)).filter(p => isAvailable(p, clock()) || p.availability.outside === 'show');
  return `<button class="round close" data-act="close" data-k="close" aria-label="${t('close')}">${icon('x')}</button><div class="hero">${picture(d)}</div><div class="body">
    <div class="tags">${tagList(d)}${off ? `<span class="tag late">${t('unavailable')}</span>` : ''}</div><h2 id="dt">${T(d.name)}</h2>
    <p class="now" aria-live="polite">${money(total)}${d.promoCents != null ? ` <s>${money(d.priceCents)}</s>` : ''}</p><p>${T(d.description)}</p>
    ${d.variants?.length ? `<fieldset><legend>${t('option')}</legend>${d.variants.map(v => `<label class="opt"><input type="radio" name="variant" value="${esc(v.id)}" data-act="variant" data-k="v-${esc(v.id)}"${v.id === dr.variantId ? ' checked' : ''}><span>${T(v.name)}</span><b>${money(v.priceCents)}</b></label>`).join('')}</fieldset>` : ''}
    ${d.addOns?.length ? `<fieldset><legend>${t('addOns')}</legend>${d.addOns.map(a => `<label class="opt"><input type="checkbox" value="${esc(a.id)}" data-act="addon" data-k="a-${esc(a.id)}"${dr.addOns[a.id] ? ' checked' : ''}${can ? '' : ' disabled'}><span>${T(a.name)}</span><b>+ ${money(a.priceCents)}</b></label>`).join('')}</fieldset>` : ''}
    ${can ? `<p class="meta note">${t('addOnsNote')}</p>` : ''}
    ${d.dietary?.length ? `<h3>${t('diet')}</h3><ul class="chips">${d.dietary.map(k => `<li>${esc(ui.dietary[k])}</li>`).join('')}</ul>` : ''}
    ${specs ? `<h3>${t('sheet')}</h3><dl class="specs">${specs}</dl>` : ''}
    ${pair.length ? `<h3>${t('goesWith')}</h3><div class="pairs">${pair.map(p => `<a href="?dish=${encodeURIComponent(p.id)}" data-act="dish" data-id="${esc(p.id)}"><span class="mini">${picture(p)}</span><span>${T(p.name)}</span>${price(p)}</a>`).join('')}</div>` : ''}</div>
    ${can ? `<div class="foot">${line ? `<button class="btn ghost" data-act="toggle-draft" data-k="main">${icon('check')}${t('inOrder')} · ${t('remove')}</button>` : `<button class="btn" data-act="toggle-draft" data-k="main">${icon('plus')}${t('add')} · ${money(total)}</button>`}</div>` : ''}`;
}

// ---------- pedido ----------
const stepper = (act, i, n, name, extra = '') => `<span class="step"><button data-act="${act}" data-i="${i}" ${extra} data-d="-1" data-k="${act}-${i}-${name}-m" aria-label="${t('less', { name })}">${icon('minus')}</button><output>${n}</output><button data-act="${act}" data-i="${i}" ${extra} data-d="1" data-k="${act}-${i}-${name}-p" aria-label="${t('plus', { name })}">${icon('plus')}</button></span>`;
function orderHtml() {
  const now = clock(), rows = state.order.map((line, i) => ({ line, i, dish: byId.get(line.dishId), ok: isAvailable(byId.get(line.dishId), now) }));
  const head = `<header class="sheet-h"><h2 id="dt">${t('order')}</h2><button class="round" data-act="close" data-k="close" aria-label="${t('close')}">${icon('x')}</button></header>`;
  if (!rows.length) return head + `<div class="body empty"><h3>${t('empty')}</h3><p>${t('emptyHint')}</p><button class="btn" data-act="close">${t('seeMenu')}</button><button class="btn ghost" data-act="call">${icon('bell')}${t('call')}</button></div>`;
  const b = billOf(rows.filter(r => r.ok), bill, state);
  return head + `<div class="body"><p class="meta">${t('orderHint')}</p><ul class="lines">${rows.map(({ line, i, dish, ok }) => {
    const v = variantOf(dish, line.variantId), name = L(dish.name), adds = (dish.addOns ?? []).filter(a => line.addOns[a.id]);
    return `<li class="${ok ? '' : 'off'}"><div class="lt"><span class="mini">${picture(dish)}</span><div><h3>${esc(name)}</h3><p class="meta">${v ? T(v.name) + ' · ' : ''}${money(basePrice(dish, line.variantId))}</p>${line.sent ? `<p class="was">${icon('check')}${t('sentTag')}${pendingOf(line).qty ? ` ${line.sent.qty}/${line.qty}` : ''}</p>` : ''}</div><button class="round" data-act="del" data-i="${i}" data-k="del-${i}" aria-label="${t('removeFrom', { name })}">${icon('trash')}</button></div>
      <div class="lr"><span>${t('qty')}</span>${stepper('qty', i, line.qty, esc(name))}</div>
      ${adds.map(a => `<div class="lr"><span>${T(a.name)} <small>+ ${money(a.priceCents)}</small></span>${stepper('aqty', i, line.addOns[a.id], T(a.name), `data-a="${esc(a.id)}"`)}</div>`).join('')}
      <div class="lr"><span>${t('split')}</span><span class="step"><button data-act="ppl" data-i="${i}" data-d="-1" data-k="ppl-${i}-m" aria-label="${t('less', { name: ui.split })}">${icon('minus')}</button><output>${line.people === 1 ? t('person') : t('people', { n: line.people })}</output><button data-act="ppl" data-i="${i}" data-d="1" data-k="ppl-${i}-p" aria-label="${t('plus', { name: ui.split })}">${icon('plus')}</button></span></div>
      <div class="lr sum"><span>${ok ? t('yourShare') : t('unavailableBill')}</span>${ok ? `<b>${money(lineShare(dish, line))}</b>` : ''}</div></li>`; }).join('')}</ul></div>
  <div class="foot total"><div class="lr"><span>${t('items')}</span><span>${money(b.items)}</span></div>
    ${bill.servicePercent ? `<label class="lr"><span><input type="checkbox" data-act="service" data-k="service"${state.service ? ' checked' : ''}> ${t('service', { n: bill.servicePercent })} <small>${t('serviceNote')}</small></span><span>${money(b.serviceCents)}</span></label>` : ''}
    ${bill.coverCents ? `<label class="lr"><span>${bill.coverRemovable ? `<input type="checkbox" data-act="cover" data-k="cover"${state.cover ? ' checked' : ''}> ` : ''}${t('cover')}</span><span>${money(b.coverCents)}</span></label>` : ''}
    <div class="lr grand" aria-live="polite"><span>${t('total')}</span><b>${money(b.total)}</b></div><p class="meta">${t('estimate')} ${t('privacy')}</p>
    <button class="btn" data-act="call" data-k="call">${icon('bell')}${t('call')}</button>
    <button class="link" data-act="ask-clear" data-k="clear">${t('clearOrder')}</button></div>`;
}
function filtersHtml() {
  const o = filterOptions(menu), n = visibleSections(menu, { query: state.query, filters: state.filters, lang, fallback: rest.locale.default }, clock()).reduce((s, c) => s + c.dishes.length, 0);
  const group = (k, label, name) => o[k].length ? `<fieldset><legend>${label}</legend><div class="chips">${o[k].map(v => `<label class="chip"><input type="checkbox" data-act="f" data-g="${k}" value="${esc(v)}" data-k="f-${k}-${esc(v)}"${state.filters[k].includes(v) ? ' checked' : ''}><span>${esc(name(v))}</span></label>`).join('')}</div></fieldset>` : '';
  return `<header class="sheet-h"><h2 id="dt">${t('filters')}</h2><button class="round" data-act="close" data-k="close" aria-label="${t('close')}">${icon('x')}</button></header><div class="body">${group('dietary', t('dishes'), v => ui.dietary[v])}${group('wineType', t('wineType'), v => ui.wine[v])}${group('country', t('country'), country)}<p class="meta">${t('safety')}</p></div>
    <div class="foot two"><button class="btn ghost" data-act="clear-f" data-k="cf">${t('clear')}</button><button class="btn" data-act="close" data-k="ap">${t('apply', { n })}</button></div>`;
}
const reviewHtml = () => `<header class="sheet-h"><h2 id="dt">${t('reviewTitle')}</h2><button class="round" data-act="close" aria-label="${t('close')}">${icon('x')}</button></header><div class="body stack">${rest.links.reviews.map(r => `<a class="btn ghost" href="${href(r.url)}" target="_blank" rel="noopener">${esc(r.platform)}</a>`).join('')}</div>`;
const clearHtml = () => `<div class="body stack"><h2 id="dt">${t('clearConfirm')}</h2><button class="btn" data-act="do-clear">${t('yes')}</button><button class="btn ghost" data-act="order-back">${t('no')}</button></div>`;

// ---------- chamar garçom ----------
// Canais: "screen" mostra a tela, "whatsapp" abre a mensagem pronta, "webhook" envia ao sistema do restaurante.
const TABLE = `cardapio:${rest.slug}:mesa`, cleanTable = v => String(v ?? '').replace(/[^\p{L}\p{N}-]/gu, '').slice(0, 6);
const waiter = { table: '', reason: null, error: false };
try {
  const q = cleanTable(new URLSearchParams(location.search).get('mesa'));
  if (q) sessionStorage.setItem(TABLE, q);
  waiter.table = sessionStorage.getItem(TABLE) ?? '';
} catch { /* segue sem lembrar a mesa */ }
const channel = menu.waiter?.channel ?? 'screen', byWhats = channel === 'whatsapp', byHook = channel === 'webhook', isDemo = channel === 'demo', WHY = { order: 'whyOrder', bill: 'whyBill', help: 'whyHelp' };
const pending = () => state.order.map(line => ({ line, d: byId.get(line.dishId), l: pendingOf(line) })).filter(({ d, l }) => (l.qty || Object.keys(l.addOns).length) && isAvailable(d, clock()));
const waiterItems = () => pending().flatMap(({ d, l }) => {
  const name = [L(d.name), L(variantOf(d, l.variantId)?.name)].filter(Boolean).join(', '), adds = (d.addOns ?? []).filter(a => l.addOns[a.id]);
  // Adicional incluído depois do envio vai como item próprio, citando o prato.
  return l.qty ? [{ qty: l.qty, name, extras: adds.map(a => `${l.addOns[a.id]}x ${L(a.name)}`) }] : adds.map(a => ({ qty: l.addOns[a.id], name: `${L(a.name)} (${name})`, extras: [] }));
});
// Espera entre pedidos. Vale para mesa e entrega; pedir a conta ou ajuda não espera.
const LAST = `cardapio:${rest.slug}:ultimo`, WAIT = menu.waiter?.cooldownSec ?? 45;
let last = 0; try { last = +localStorage.getItem(LAST) || 0; } catch { /* idem */ }
const left = () => waitLeft(last, Date.now(), WAIT), waitText = () => fill(ui.waitFor, { s: `${Math.floor(left() / 60)}:${String(left() % 60).padStart(2, '0')}` });
const waiting = () => left() > 0 && `<span data-wait>${esc(waitText())}</span>`;
let timer = null;
function tickWait() {
  clearInterval(timer);
  timer = setInterval(() => {
    const n = left();
    document.querySelectorAll('[data-wait]').forEach(e => { e.textContent = waitText(); });
    if (!n) { clearInterval(timer); if (['waiter', 'delivery', 'sent'].includes(view)) show(view, false); }
  }, 500);
}
function markSent() {
  for (const { line } of pending()) line.sent = { qty: line.qty, addOns: { ...line.addOns } };
  last = Date.now(); try { localStorage.setItem(LAST, last); } catch { /* idem */ }
  save(); tickWait();
}
if (left()) tickWait();
function waiterHtml() {
  const has = waiterItems().length, hold = waiter.reason === 'order' && waiting();
  return `<header class="sheet-h"><h2 id="dt">${t('call')}</h2><button class="round" data-act="order-back" data-k="close" aria-label="${t('backOrder')}">${icon('x')}</button></header><div class="body">
    <label class="field"><span>${t('tableNo')}</span><input id="table" data-k="table" inputmode="numeric" autocomplete="off" maxlength="6" value="${esc(waiter.table)}"${waiter.error ? ' aria-invalid="true" aria-describedby="terr"' : ''}></label>${waiter.error ? `<p id="terr" class="err" role="alert">${t('needTable')}</p>` : ''}
    <fieldset><legend>${t('why')}</legend>${Object.entries(WHY).filter(([k]) => has || k !== 'order').map(([k, w]) => `<label class="opt"><input type="radio" name="why" value="${k}" data-act="why" data-k="why-${k}"${waiter.reason === k ? ' checked' : ''}><span>${t(w)}</span></label>`).join('')}</fieldset>
    <p class="meta">${t(byHook || isDemo ? 'hookHint' : byWhats ? 'waHint' : 'screenHint')}</p>${waiter.failed ? `<p class="err" role="alert">${t('sendFail')}</p><button class="btn ghost" data-act="call-sign">${t('showWaiter')}</button>` : ''}</div><div class="foot"><button class="btn" data-act="call-go" data-k="go"${busy || hold ? ' disabled' : ''}>${icon('bell')}${hold || t(busy ? 'sending' : byHook || isDemo ? 'sendCall' : byWhats ? 'sendWa' : 'showWaiter')}</button></div>`;
}
const signHtml = () => { const items = waiter.reason === 'order' ? waiterItems() : []; return `<div class="sign"><p>${t(WHY[waiter.reason])}</p><h2 id="dt">${t('table', { n: waiter.table })}</h2>${items.length ? `<ul>${items.map(i => `<li><b>${i.qty}x</b><span>${esc(i.name)}${i.extras.length ? `<small>${esc(i.extras.join(', '))}</small>` : ''}</span></li>`).join('')}</ul>` : ''}<p>${t('raise')}</p><button class="btn" data-act="order-back">${t('backOrder')}</button></div>`; };

// ---------- localização e entrega ----------
let busy = false, spotSeen = null, spotFail = false;
// Só em localhost: ?gps=perto, ?gps=longe ou ?gps=negado simulam a posição para testar.
const fakeGps = ['localhost', '127.0.0.1'].includes(location.hostname) ? new URLSearchParams(location.search).get('gps') : null;
const position = async () => {
  if (!fakeGps) return locate();
  if (fakeGps === 'negado') throw Error('negado');
  return { lat: rest.location.lat + (fakeGps === 'longe' ? .03 : 0), lng: rest.location.lng, accuracy: 20 };
};
const km = m => esc(new Intl.NumberFormat(locale, { style: 'unit', unit: m < 1000 ? 'meter' : 'kilometer', maximumFractionDigits: m < 1000 ? 0 : 1 }).format(m < 1000 ? Math.round(m / 10) * 10 : m / 1000));
const sheetHead = title => `<header class="sheet-h"><h2 id="dt">${title}</h2><button class="round" data-act="close" data-k="close" aria-label="${t('close')}">${icon('x')}</button></header>`;
const MOTO = `<svg class="moto" viewBox="0 0 220 160" aria-hidden="true"><ellipse cx="110" cy="148" rx="92" ry="6" fill="#ebddbe"/><g fill="none" stroke="#2b2418" stroke-width="9"><circle cx="52" cy="126" r="17" fill="#fff"/><circle cx="172" cy="126" r="17" fill="#fff"/></g><path d="M28 112q2-26 30-26h38l12 24h22l16-44h12l16 56h-12l-9-26-14 30H76q-4-18-24-18-14 0-20 8z" fill="var(--accent)" stroke="#2b2418" stroke-width="4" stroke-linejoin="round"/><path d="M144 66h20M160 78l12 4" stroke="#2b2418" stroke-width="6" stroke-linecap="round"/><rect x="22" y="34" width="46" height="46" rx="6" fill="#fff" stroke="#2b2418" stroke-width="4"/><path d="M22 50h46" stroke="#2b2418" stroke-width="4"/><circle cx="45" cy="65" r="6" fill="var(--accent)"/><path d="M84 84l34 2 6 28h14" fill="none" stroke="#2b2418" stroke-width="13" stroke-linecap="round" stroke-linejoin="round"/><path d="M76 86q-2-40 22-42 16 0 18 18l-2 24z" fill="#ebddbe" stroke="#2b2418" stroke-width="4" stroke-linejoin="round"/><path d="M102 56l18 16 26-4" fill="none" stroke="#2b2418" stroke-width="13" stroke-linecap="round" stroke-linejoin="round"/><path d="M102 56l18 16 22-3.500" fill="none" stroke="#ebddbe" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/><path d="M88 32a20 20 0 0 1 40-3v13H98q-10 0-10-10z" fill="var(--accent)" stroke="#2b2418" stroke-width="4" stroke-linejoin="round"/><path d="M110 24h18v11h-14q-4 0-4-4z" fill="#fff" stroke="#2b2418" stroke-width="4" stroke-linejoin="round"/></svg>`;
const locatingHtml = () => sheetHead(t('locTitle')) + `<div class="body stack mid"><span class="pin${spotFail ? '' : ' wait'}">${icon('pin')}</span><p role="status">${t(spotFail ? 'locFail' : 'locText')}</p>${spotFail ? `<button class="btn" data-act="call" data-k="retry">${t('retry')}</button>` : ''}<button class="btn ghost" data-act="here" data-k="here">${t('iAmHere')}</button><p class="meta">${t('locPrivacy')}</p></div>`;
const farHtml = () => sheetHead(t('farTitle')) + `<div class="body stack mid">${MOTO}<button class="btn" data-act="delivery">${t('delivery')}</button><p>${esc(ui.farText).replace('{d}', km(spotSeen.meters))}</p><button class="link" data-act="here">${t('iAmHere')}</button></div>`;
const ship = { name: '', phone: '', address: '', error: false, failed: false };
const shipTotal = () => pending().reduce((n, { d, l }) => n + basePrice(d, l.variantId) * l.qty + addOnsTotal(d, l.addOns), 0);
function deliveryHtml() {
  const items = waiterItems(), hold = waiting();
  if (!items.length) return sheetHead(t('delivery')) + `<div class="body stack mid">${MOTO}<p>${t(state.order.length ? 'allSent' : 'emptyDelivery')}</p>${waiting() ? `<p class="hold">${waiting()}</p>` : ''}<button class="btn" data-act="close">${t('seeMenu')}</button></div>`;
  const field = (k, extra) => `<label class="field"><span>${t(k)}</span><input data-k="s-${k}" data-ship="${k}" value="${esc(ship[k])}" ${extra}${ship.error && !ship[k].trim() ? ' aria-invalid="true" aria-describedby="serr"' : ''}></label>`;
  return sheetHead(t('delivery')) + `<div class="body"><ul class="ship">${items.map(i => `<li><b>${i.qty}x</b><span>${esc(i.name)}${i.extras.length ? `<small>${esc(i.extras.join(', '))}</small>` : ''}</span></li>`).join('')}</ul>
    <div class="lr grand"><span>${t('subtotal')}</span><b>${money(shipTotal())}</b></div><p class="meta">${t('feeNote')}</p>
    ${field('name', 'autocomplete="name" maxlength="80"')}${field('phone', 'type="tel" autocomplete="tel" maxlength="30"')}${field('address', 'autocomplete="street-address" maxlength="200"')}
    ${ship.error ? `<p id="serr" class="err" role="alert">${t('needAll')}</p>` : ''}${ship.failed ? `<p class="err" role="alert">${t('sendFail')}</p>` : ''}</div>
    <div class="foot"><button class="btn" data-act="ship" data-k="ship"${busy || hold ? ' disabled' : ''}>${hold || t(busy ? 'sending' : byWhats ? 'sendWa' : 'sendOrder')}</button></div>`;
}
let sent = null;
const sentHtml = () => sheetHead(t(sent.order ? 'sentOrder' : 'sentTitle')) + `<div class="body stack mid">${sent.type === 'delivery' ? MOTO : `<span class="pin">${icon('check')}</span>`}${sent.type === 'delivery' ? '' : `<h3>${t('table', { n: sent.table })} · ${t(WHY[sent.reason])}</h3>`}
  ${sent.items.length ? `<ul class="ship">${sent.items.map(i => `<li><b>${i.qty}x</b><span>${esc(i.name)}${i.extras.length ? `<small>${esc(i.extras.join(', '))}</small>` : ''}</span></li>`).join('')}</ul>` : ''}${sent.type === 'delivery' ? `<h3>${t('address')}</h3><p>${esc(sent.customer.address)}</p>` : ''}
  <p${isDemo ? ' class="demo"' : ''} role="status">${t(isDemo ? 'demoNote' : 'sentText')}</p>${sent.order && waiting() ? `<p class="hold">${waiting()}</p>` : ''}<button class="btn" data-act="close">${t('seeMenu')}</button></div>`;
const demoHtml = () => sheetHead(t('demoTitle')) + `<div class="body stack mid">${MOTO}<p>${t('demoText')}</p><button class="btn" data-act="close">${t('seeMenu')}</button></div>`;
const whats = text => open(`https://wa.me/${menu.waiter.phone}?text=${encodeURIComponent(text)}`, '_blank', 'noopener');
/** Mesmo id ao tentar de novo, para o sistema do restaurante não duplicar o chamado. */
async function deliver(box, from, payload) {
  if (busy) return;
  const key = JSON.stringify(payload);
  if (box.key !== key) { box.key = key; box.id = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`; }
  busy = true; box.failed = false; show(from, false);
  let ok = false;
  try { if (isDemo) await new Promise(r => setTimeout(r, 700)); else await postTo(menu.waiter.url, { id: box.id, restaurant: rest.slug, at: new Date().toISOString(), lang, ...payload }); ok = true; box.key = null; } catch { box.failed = true; }
  busy = false;
  if (ok) { sent = { ...payload, order: payload.type === 'delivery' || payload.reason === 'order' }; if (sent.order) markSent(); }
  if (view === from) ok ? show('sent') : show(from, false);
}
function openWaiter() { waiter.error = waiter.failed = false; waiter.reason = waiterItems().length ? 'order' : 'help'; show('waiter'); }

// ---------- chef ----------
const chef = { log: [{ key: 'chefHello' }], draft: '', wait: false };
function chefHtml() {
  const row = d => `<div class="cd"><span class="mini">${picture(d)}</span><a href="?dish=${encodeURIComponent(d.id)}" data-act="dish" data-id="${esc(d.id)}">${T(d.name)}${price(d)}</a>${quick(d, 'c')}</div>`;
  return `<header class="sheet-h"><span class="hat">${icon('hat')}</span><h2 id="dt">${t('chef')}</h2><button class="round" data-act="close" data-k="close" aria-label="${t('close')}">${icon('x')}</button></header><p class="demo">${t('chefDemo')}</p>
  <div class="body log" role="log">${chef.log.map(m => m.me ? `<p class="msg me">${esc(m.me)}</p>` : `<div class="msg"><p>${m.text ? esc(m.text) : t(m.key)}</p>${(m.dishes ?? []).map(id => byId.get(id)).filter(Boolean).map(row).join('')}${m.act ? `<button class="btn" data-act="${m.act}">${icon(m.act === 'call' ? 'bell' : 'order')}${t(m.act)}</button>` : ''}</div>`).join('')}${chef.wait ? `<p class="msg">${t('chefThinking')}</p>` : ''}</div>
  <div class="foot"><div class="asks">${['chefQ1', 'chefQ2', 'chefQ3', 'chefQ4'].map(k => `<button data-act="chef-ask" data-q="${t(k)}" data-k="${k}">${t(k)}</button>`).join('')}</div>
  <form class="say" id="say"><input id="cq" data-k="cq" value="${esc(chef.draft)}" placeholder="${t('chefAsk')}" aria-label="${t('chefAsk')}" autocomplete="off" maxlength="300" enterkeyhint="send"><button class="round" aria-label="${t('chefSend')}">${icon('send')}</button></form></div>`;
}
const chefEnd = () => { const b = dlg.querySelector('.log'); if (b) b.scrollTop = b.scrollHeight; };
async function chefAsk(q) {
  q = q.trim(); if (!q || chef.wait) return;
  chef.log.push({ me: q }); chef.draft = ''; chef.wait = true; show('chef', false); chefEnd();
  let r; try { [r] = await Promise.all([ask(q, { menu, lang, clock: clock(), order: state.order }), new Promise(z => setTimeout(z, 350))]); } catch { r = { key: 'sendFail' }; }
  chef.wait = false; chef.log.push(r); if (view === 'chef') { show('chef', false); chefEnd(); }
}

// ---------- janela única, guiada pelo endereço ----------
const dlg = $('#dlg'); let view = null;
const VIEWS = { dish: () => detailHtml(byId.get(state.draft.id)), order: orderHtml, filters: filtersHtml, review: reviewHtml, clear: clearHtml, waiter: waiterHtml, sign: signHtml, locating: locatingHtml, far: farHtml, delivery: deliveryHtml, sent: sentHtml, demo: demoHtml, chef: chefHtml };
function show(name, fresh = true) {
  view = name; dlg.className = name;
  if (fresh) { dlg.innerHTML = VIEWS[name](); dlg.scrollTop = 0; } else paint(dlg, VIEWS[name]());
  if (!dlg.open) dlg.showModal();
  if (fresh) dlg.focus();
}
function hide() { view = null; if (dlg.open) dlg.close(); }
function route() {
  const q = new URLSearchParams(location.search), d = byId.get(q.get('dish'));
  if (d) {
    const line = state.order.find(l => l.dishId === d.id);
    state.draft = { id: d.id, variantId: line?.variantId ?? variantOf(d)?.id ?? null, addOns: { ...line?.addOns } }; show('dish');
  } else if (q.get('view') === 'order' && features.order !== false) show('order');
  else if (q.get('view') === 'chef' && features.chef !== false) { show('chef'); chefEnd(); }
  else hide();
}
function go(params) { history.pushState({ depth: (history.state?.depth ?? 0) + 1 }, '', location.pathname + params); route(); }
function close() {
  if (['dish', 'order', 'clear', 'waiter', 'sign', 'locating', 'far', 'delivery', 'sent', 'demo', 'chef'].includes(view)) {
    if (history.state?.depth) history.go(-history.state.depth); else { history.replaceState(null, '', location.pathname); route(); }
  } else hide();
}
dlg.addEventListener('cancel', e => { e.preventDefault(); close(); });
dlg.addEventListener('click', e => { if (e.target === dlg) close(); });
addEventListener('popstate', route);

function changed() { save(); renderCounts(); renderSections(); if (view) show(view, false); }
function addLine(dishId, variantId, addOns = {}) { state.order.push({ dishId, variantId, qty: 1, people: 1, addOns: { ...addOns } }); }
function goCategory(id) { const jump = () => document.getElementById('c-' + id)?.scrollIntoView({ behavior: motion(), block: 'start' }); if (view) { close(); setTimeout(jump, 60); } else jump(); }

const actions = {
  dish: el => go('?dish=' + encodeURIComponent(el.dataset.id)), order: () => go('?view=order'), close,
  filters: () => show('filters'), review: () => show('review'), cat: el => goCategory(el.dataset.id),
  toggle: el => { const id = el.dataset.id, i = state.order.findIndex(l => l.dishId === id); i >= 0 ? state.order.splice(i, 1) : addLine(id, null); changed(); },
  'toggle-draft': () => { const d = state.draft, line = findLine(d.id, d.variantId); line ? state.order.splice(state.order.indexOf(line), 1) : addLine(d.id, d.variantId, d.addOns); changed(); },
  del: el => { state.order.splice(+el.dataset.i, 1); changed(); if (!dlg.contains(document.activeElement)) dlg.querySelector('[data-act=close]').focus(); },
  qty: el => { const l = state.order[el.dataset.i]; l.qty = clamp(l.qty + +el.dataset.d, 1, 99); changed(); },
  ppl: el => { const l = state.order[el.dataset.i]; l.people = clamp(l.people + +el.dataset.d, 1, 100); changed(); },
  aqty: el => { const l = state.order[el.dataset.i], a = el.dataset.a, n = l.addOns[a] + +el.dataset.d; if (n < 1) delete l.addOns[a]; else l.addOns[a] = Math.min(n, 99); changed(); },
  'ask-clear': () => show('clear'), 'order-back': () => show('order'), 'do-clear': () => { state.order = []; save(); renderCounts(); renderSections(); show('order'); },
  chef: () => go('?view=chef'), 'chef-ask': el => chefAsk(el.dataset.q),
  call: async () => {
    if (!rest.location) return openWaiter();
    if (!spotSeen || Date.now() - spotSeen.at > 10 * 60e3) {
      spotFail = false; show('locating');
      let r = null; try { r = place(await position(), rest.location); } catch { /* negado, sem sinal ou tempo esgotado */ }
      if (r && r.where !== 'unknown') spotSeen = { ...r, at: Date.now() };
      if (view !== 'locating') return;
      if (!r || r.where === 'unknown') { spotFail = true; return show('locating'); }
    }
    spotSeen.where === 'far' ? show('far') : openWaiter();
  },
  here: () => { spotSeen = { where: 'near', meters: 0, at: Date.now() }; openWaiter(); },
  delivery: () => { ship.error = ship.failed = false; show('delivery'); },
  ship: () => {
    if (left()) return show('delivery', false);
    ship.error = !['name', 'phone', 'address'].every(k => ship[k].trim());
    if (ship.error) { ship.failed = false; show('delivery', false); dlg.querySelector('[aria-invalid]').focus(); return; }
    const data = { name: ship.name.trim(), phone: ship.phone.trim(), address: ship.address.trim() }, items = waiterItems();
    if (byHook || isDemo) return deliver(ship, 'delivery', { type: 'delivery', customer: data, items, totalCents: shipTotal(), currency: rest.currency });
    if (!byWhats) return show('demo');
    whats(deliveryMessage({ brand: rest.name, title: ui.delivery, items, total: `${ui.subtotal}: ${nf.format(shipTotal() / 100)}`, ...data })); markSent(); show('delivery', false);
  },
  'call-sign': () => show('sign'),
  'call-go': () => {
    waiter.table = cleanTable($('#table').value); waiter.error = !waiter.table;
    if (waiter.error) { show('waiter', false); $('#table').focus(); return; }
    try { sessionStorage.setItem(TABLE, waiter.table); } catch { /* idem */ }
    if (waiter.reason === 'order' && left()) return show('waiter', false);
    if (byHook || isDemo) return deliver(waiter, 'waiter', { type: 'waiter', table: waiter.table, reason: waiter.reason, items: waiter.reason === 'order' ? waiterItems() : [] });
    if (!byWhats) return show('sign');
    const text = waiterMessage({ brand: rest.name, table: fill(ui.table, { n: waiter.table }), reason: ui[WHY[waiter.reason]], items: waiter.reason === 'order' ? waiterItems() : [] });
    whats(text); if (waiter.reason === 'order') { markSent(); waiter.reason = 'help'; } show('waiter', false);
  },
  home: () => { if (view) hide(); if (state.query || countFilters(state.filters)) { state.query = ''; $('#q').value = ''; state.filters = emptyFilters(); renderSections(); } if (location.search) history.replaceState(null, '', location.pathname); scrollTo({ top: 0, behavior: motion() }); },
  'clear-f': () => { state.filters = emptyFilters(); renderSections(); show('filters', false); },
  reset: () => { state.filters = emptyFilters(); state.query = ''; $('#q').value = ''; renderSections(); $('#q').focus(); },
  dot: el => slide(+el.dataset.i), pause: () => { paused = !paused; $('#pause').innerHTML = icon(paused ? 'play' : 'pause'); $('#pause').setAttribute('aria-label', ui[paused ? 'play' : 'pause']); },
};
const changes = {
  why: el => { waiter.reason = el.value; show('waiter', false); },
  variant: el => { state.draft.variantId = el.value; const line = findLine(state.draft.id, el.value); if (line) state.draft.addOns = { ...line.addOns }; show('dish', false); },
  addon: el => { const { addOns, id, variantId } = state.draft; if (el.checked) addOns[el.value] = 1; else delete addOns[el.value]; const line = findLine(id, variantId); if (line) { line.addOns = { ...addOns }; changed(); } else show('dish', false); },
  f: el => { const g = state.filters[el.dataset.g]; el.checked ? g.push(el.value) : g.splice(g.indexOf(el.value), 1); renderSections(); show('filters', false); },
  service: el => { state.service = el.checked; show('order', false); }, cover: el => { state.cover = el.checked; show('order', false); },
  lang: el => { location.href = `../${el.value}/${location.search}`; },
};
document.addEventListener('click', e => { const el = e.target.closest('[data-act]'); if (!el || !actions[el.dataset.act] || e.metaKey || e.ctrlKey) return; e.preventDefault(); actions[el.dataset.act](el); });
document.addEventListener('input', e => { const el = e.target; if (el.dataset?.ship) ship[el.dataset.ship] = el.value; else if (el.id === 'cq') chef.draft = el.value; else if (el.id === 'table') waiter.table = cleanTable(el.value); });
document.addEventListener('submit', e => { if (e.target.id === 'say') { e.preventDefault(); chefAsk($('#cq').value); } });
document.addEventListener('change', e => changes[e.target.dataset?.act]?.(e.target));

// ---------- rolagem e banners ----------
// Cabeçalho fixo com espaço reservado: encolher não desloca o conteúdo.
let collapsed = false;
function measure() { if (!collapsed) document.documentElement.style.setProperty('--head', $('#bar').offsetHeight + 'px'); }
function collapse() {
  const next = collapsed ? scrollY > 12 : scrollY > 44;
  if (next !== collapsed) { collapsed = next; document.body.classList.toggle('compact', collapsed); }
}
function spy() {
  const bar = $('#bar').getBoundingClientRect(), secs = [...document.querySelectorAll('main section')];
  const first = secs[0]?.getBoundingClientRect().top ?? 0;
  collapse();
  document.body.classList.toggle('scrolled', collapsed && first < bar.bottom + 70);
  let cur = secs[0]; for (const s of secs) if (s.getBoundingClientRect().top <= bar.bottom + 90) cur = s;
  if (innerHeight + scrollY >= document.documentElement.scrollHeight - 4) cur = secs.at(-1);
  for (const a of $('#pills').children) {
    const on = 'c-' + a.dataset.id === cur?.id;
    if (on && a.getAttribute('aria-current') !== 'true') { const w = $('#pills'); w.scrollTo({ left: a.offsetLeft - w.clientWidth / 2 + a.clientWidth / 2, behavior: motion() }); }
    a.setAttribute('aria-current', on);
  }
}
let tick = false; addEventListener('scroll', () => { if (!tick) { tick = true; requestAnimationFrame(() => { tick = false; spy(); }); } }, { passive: true });
let paused = motion() === 'auto';
const track = () => $('#track'), slideNow = () => Math.round(track().scrollLeft / track().clientWidth);
function slide(i) { track().scrollTo({ left: i * track().clientWidth, behavior: motion() }); }
function dots() { document.querySelectorAll('.dot').forEach((d, i) => d.setAttribute('aria-current', i === slideNow())); }

renderShell(); measure(); renderSections(); renderCounts();
document.querySelector('.hours')?.addEventListener('toggle', measure);
$('.panel').addEventListener('transitionend', e => { if (e.target === e.currentTarget) measure(); });
addEventListener('resize', measure); document.fonts?.ready.then(measure);
$('#q').addEventListener('input', e => { state.query = e.target.value; renderSections(); if (document.body.classList.contains('scrolled') || collapsed) scrollTo({ top: $('#status').offsetTop - 92 }); });
if (document.querySelector('.dot')) {
  dots(); track().addEventListener('scroll', dots, { passive: true });
  if (paused) { paused = false; actions.pause(); }
  setInterval(() => { if (!paused && !view && !document.hidden && !document.querySelector('.banners:hover, .banners:focus-within')) slide((slideNow() + 1) % document.querySelectorAll('.dot').length); }, 6000);
}
route();

// ---------- abertura: a logo sobe do centro até o lugar dela e o site entra junto ----------
async function intro() {
  const el = $('#splash'); if (!el) return;
  const logo = $('#logo'), big = el.querySelector('.sl'), field = el.querySelector('.sb'), wait = ms => new Promise(r => setTimeout(r, ms));
  const swap = !!rest.splashLogoUrl && !hero, wide = rest.logoShape === 'wide' || hero; // logo da abertura diferente da do topo: uma some enquanto a outra aparece
  if (!swap) logo.style.visibility = 'hidden';
  const fade = on => on ? [{ opacity: 1 }, { opacity: 1, offset: .55 }, { opacity: 0 }] : [{ opacity: 1 }, { opacity: 1 }];
  try {
    await Promise.all([wait(900), Promise.race([Promise.all([document.fonts?.ready, big.querySelector('img')?.decode().catch(() => {})]), wait(2000)])]);
    measure();
    const to = logo.getBoundingClientRect(), from = big.getBoundingClientRect(), W = innerWidth, H = innerHeight;
    const x = to.x + to.width / 2, y = to.y + to.height / 2, opt = { duration: 850, easing: 'cubic-bezier(.7,0,.18,1)', fill: 'both' };
    const run = [
      big.animate(fade(swap), opt), field.animate(fade(swap || wide), opt),
      big.animate([{ transform: 'none' }, { transform: `translate(${x - from.x - from.width / 2}px,${y - from.y - from.height / 2}px) scale(${to.width / from.width})` }], opt),
      field.animate([{ clipPath: `circle(${Math.hypot(W, H)}px at ${W / 2}px ${H / 2}px)` }, { clipPath: `circle(${to.width / 2}px at ${x}px ${y}px)` }], opt),
      ...[...document.querySelectorAll('#status,#showcase,#sections')].map((n, i) => n.animate([{ transform: `translateY(${120 + i * 50}px)` }, { transform: 'none' }], { ...opt, fill: 'backwards' })),
    ];
    el.addEventListener('pointerdown', () => run.forEach(a => a.finish()));
    await Promise.all(run.map(a => a.finished));
  } finally { logo.style.visibility = ''; el.remove(); $('meta[name=theme-color]').content = theme.bg; }
}
intro();
