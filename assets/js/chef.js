// Agente do pedido. Hoje responde por regras, sem IA, só com o que está no cardápio.
// Para ligar uma IA, troque o corpo de `ask` por uma chamada ao seu servidor (a chave da IA nunca fica no navegador)
// e devolva o mesmo formato: { key | text, dishes: [id], act: 'order' | 'call' | null }.
import { fold, text, isAvailable } from './menu.js';

const DIET = [
  ['vegan', /\bvegan/], ['vegetarian', /vegetari/], ['glutenFree', /glut/], ['lactoseFree', /lact|laktos/],
  ['alcoholFree', /(sem|without|no|sin|ohne|non).{0,4}(alcool|alcohol|alkohol)|alkoholfrei|alcohol.?free/], ['spicy', /picante|apimentad|pimenta|spicy|scharf/],
];
const ALLERGY = /alerg|allerg|celiac|celiaq|zoliak/, CALL = /garco|waiter|camarer|kellner|service rufen|\bconta\b|\bbill\b|cuenta|rechnung/;
const ORDER = /(meu|my|mi|meine).{0,3}(pedido|order|bestellung)|pedido|\border\b|bestellung/, DRINK = /bebid|beber|drink|getrank|trinken/;
const SUGGEST = /sugi|suger|suges|indi[cq]|recomend|recommend|suggest|empfehl|empfiehl|vorschl/;
const isDrink = d => ['glass', 'bottle'].includes(d.art?.type) || d.attributes?.type === 'wine';

export function localReply(question, { menu, lang, clock }) {
  const q = fold(question), open = menu.categories.flatMap(c => c.dishes.map(d => ({ d, c }))).filter(({ d }) => isAvailable(d, clock));
  const ids = list => list.slice(0, 3).map(({ d }) => d.id), fb = menu.restaurant.locale.default;
  if (ALLERGY.test(q)) return { key: 'chefAllergy', dishes: [], act: 'call' };
  if (CALL.test(q)) return { key: 'chefCall', dishes: [], act: 'call' };
  const diets = DIET.filter(([, r]) => r.test(q)).map(([k]) => k), drink = DRINK.test(q);
  if (diets.length || drink) {
    const hit = open.filter(({ d }) => diets.every(k => d.dietary?.includes(k)) && (!drink || isDrink(d)));
    return hit.length ? { key: diets.some(k => k !== 'spicy') ? 'chefDiet' : 'chefFound', dishes: ids(hit), act: null } : { key: 'chefNone', dishes: [], act: null };
  }
  if (SUGGEST.test(q)) return { key: 'chefSuggest', dishes: ids([...open].filter(({ d }) => !isDrink(d)).sort((a, b) => (b.d.featured ? 2 : 0) + (b.d.tagIds?.length ?? 0) - (a.d.featured ? 2 : 0) - (a.d.tagIds?.length ?? 0))), act: null };
  if (ORDER.test(q)) return { key: 'chefOrder', dishes: [], act: 'order' };
  const words = q.split(/[^\p{L}\p{N}]+/u).filter(w => w.length > 3).map(w => w.replace(/s$/, ''));
  const score = ({ d, c }) => { const h = fold([d.name, d.description, c.name].map(v => text(v, lang, fb)).join(' ')); return words.filter(w => h.includes(w)).length; };
  const hit = open.map(x => ({ ...x, n: score(x) })).filter(x => x.n).sort((a, b) => b.n - a.n);
  return hit.length ? { key: 'chefFound', dishes: ids(hit), act: null } : { key: 'chefUnknown', dishes: [], act: null };
}
export async function ask(question, context) { return localReply(question, context); }
