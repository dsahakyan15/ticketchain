export const USDC_RATE = 390;
const roundUp = (v: number, digits: number) => {
  const mag = 10 ** (Math.floor(Math.log10(v)) - digits + 1);
  return Math.ceil(v / mag) * mag;
};
export function finalFromFace(face: number): number {
  if (face <= 0) return 0;
  const raw = face + Math.round(face * 0.1);
  const fin = roundUp(raw, 2);
  return (fin - raw) / raw > 0.05 ? roundUp(raw, 3) : fin;
}
export function faceFromFinal(fin: number): number {
  let face = Math.floor(fin / 1.1 / 50) * 50;
  while (finalFromFace(face + 50) === fin) face += 50;
  return face;
}
export function breakdown(fin: number) {
  const face = faceFromFinal(fin),
    platform = Math.round(face * 0.1);
  return { face, platform, fee: fin - face - platform, final: fin };
}
export const discounted = (fin: number, pct: number) =>
  Math.ceil((fin * (1 - pct)) / 100) * 100;
export const resale = (price: number) => ({
  fee: Math.round(price * 0.07),
  seller: price - Math.round(price * 0.07),
});
export const resaleRange = (g: { price: number; resaleMin?: number }) => ({
  min: Math.max(g.resaleMin || 1100, 1100),
  max: g.price + 10000,
});
export const validResalePrice = (
  price: number,
  g: { price: number; resaleMin?: number },
) =>
  Number.isInteger(price) &&
  price >= resaleRange(g).min &&
  price <= resaleRange(g).max;
export function applyDiscount(fin: number, promo = 0, souvenir = 0) {
  if (promo && souvenir) throw new Error("DISCOUNT_STACK");
  const b = breakdown(fin),
    final = discounted(fin, promo || souvenir);
  return { ...b, final, face: b.face - (fin - final), discount: fin - final };
}
export const amdToUsdc = (amd: number) => amd / USDC_RATE;
export const usdcToAmd = (usdc: number) => Math.round(usdc * USDC_RATE);
export const remainingLimit = (limit: number, owned: number, held = 0) =>
  Math.max(0, limit - owned - held);
