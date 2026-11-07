export const LIFETIME_INTRO_END_AT = Date.parse('2027-01-07T18:19:00+01:00');
export const LIFETIME_INTRO_AMOUNT_KOBO = 100000000;
export const LIFETIME_STANDARD_AMOUNT_KOBO = 150000000;
export const lifetimeAmountAt = (timestamp=Date.now()) => Number(timestamp) < LIFETIME_INTRO_END_AT ? LIFETIME_INTRO_AMOUNT_KOBO : LIFETIME_STANDARD_AMOUNT_KOBO;
export const billingProductAt = (products, code, timestamp=Date.now()) => {
  const product = products[String(code || '')];
  if (!product) return null;
  if (code === 'lifetime_pro') return { ...product, amount: lifetimeAmountAt(timestamp), label: Number(timestamp) < LIFETIME_INTRO_END_AT ? 'Lifetime PRO · Launch offer' : 'Lifetime PRO' };
  return product;
};
