// Única fonte de preço do sistema. Tudo em centavos inteiros.
export const variantOf = (dish, id) =>
  dish.variants?.length ? dish.variants.find(v => v.id === id) ?? dish.variants[0] : null;

export const basePrice = (dish, variantId) =>
  variantOf(dish, variantId)?.priceCents ?? dish.promoCents ?? dish.priceCents;

export const fromPrice = dish =>
  dish.variants?.length ? Math.min(...dish.variants.map(v => v.priceCents)) : basePrice(dish);

export const addOnsTotal = (dish, addOns = {}) =>
  (dish.addOns ?? []).reduce((sum, a) => sum + a.priceCents * (addOns[a.id] ?? 0), 0);

/** Prato x quantidade + adicionais (cada adicional tem quantidade própria). */
export const lineTotal = (dish, line) =>
  basePrice(dish, line.variantId) * line.qty + addOnsTotal(dish, line.addOns);

/** O que ainda não foi enviado de uma linha do pedido: evita que a cozinha receba o mesmo prato duas vezes. */
export function pendingOf(line) {
  const sent = line.sent ?? { qty: 0, addOns: {} };
  return { variantId: line.variantId, qty: Math.max(0, line.qty - sent.qty),
    addOns: Object.fromEntries(Object.entries(line.addOns ?? {}).map(([k, n]) => [k, n - (sent.addOns[k] ?? 0)]).filter(([, n]) => n > 0)) };
}
/** Segundos que faltam para liberar outro pedido. */
export const waitLeft = (last, now, sec = 45) => Math.min(sec, Math.max(0, Math.ceil(sec - (now - (last || 0)) / 1000)));

export const lineShare = (dish, line) => Math.round(lineTotal(dish, line) / (line.people || 1));

export function billOf(entries, bill = {}, { service = true, cover = true } = {}) {
  const items = entries.reduce((sum, { dish, line }) => sum + lineShare(dish, line), 0);
  const serviceCents = service ? Math.round(items * (bill.servicePercent ?? 0) / 100) : 0;
  const coverCents = items && (cover || !bill.coverRemovable) ? bill.coverCents ?? 0 : 0;
  return { items, serviceCents, coverCents, total: items + serviceCents + coverCents };
}
