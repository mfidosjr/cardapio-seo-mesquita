// Confere se o cliente está no restaurante. Tudo roda no aparelho: a posição não é enviada nem guardada.
const rad = g => g * Math.PI / 180;
export function distanceM(a, b) {
  const h = Math.sin(rad(b.lat - a.lat) / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(rad(b.lng - a.lng) / 2) ** 2;
  return 2 * 6371000 * Math.asin(Math.min(1, Math.sqrt(h)));
}
/** O GPS erra, sobretudo em lugar fechado. Só diz "far" quando nem a margem de erro alcança o raio. */
export function place(pos, spot) {
  const meters = distanceM(pos, spot), acc = pos.accuracy ?? 0;
  if (meters - acc > spot.radiusM) return { where: 'far', meters };
  return { where: acc <= Math.max(200, spot.radiusM) ? 'near' : 'unknown', meters };
}
export const locate = () => new Promise((ok, no) => {
  if (!navigator.geolocation) return no(Error('sem GPS'));
  navigator.geolocation.getCurrentPosition(p => ok({ lat: p.coords.latitude, lng: p.coords.longitude, accuracy: p.coords.accuracy }), no,
    { enableHighAccuracy: true, timeout: 12000, maximumAge: 60000 });
});
