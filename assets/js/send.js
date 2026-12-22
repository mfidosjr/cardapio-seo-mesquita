// Entrega chamados e pedidos ao restaurante. "webhook" manda ao sistema dele; só vale como enviado com resposta 2xx.
export async function postTo(url, payload, ms = 10000) {
  const r = await fetch(url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(payload), signal: AbortSignal.timeout(ms) });
  if (!r.ok) throw Error('HTTP ' + r.status);
}
