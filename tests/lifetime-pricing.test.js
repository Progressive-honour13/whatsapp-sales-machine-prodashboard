import test from 'node:test';
import assert from 'node:assert/strict';
import { billingProductAt, lifetimeAmountAt, LIFETIME_INTRO_END_AT } from '../billing-pricing.js';
const products = { lifetime_pro: { amount: 100000000, currency: 'NGN', kind: 'core', tier: 4, label: 'Lifetime PRO', period: 'lifetime' }, pro_lifetime: { amount: 35000000, currency: 'NGN', kind: 'core', tier: 4, label: 'Legacy lifetime', period: 'lifetime' } };
test('Lifetime PRO introductory amount is NGN 1,000,000 before the two-month cutoff', () => {
  assert.equal(lifetimeAmountAt(Date.parse('2026-12-31T23:59:59+01:00')), 100000000);
});
test('Lifetime PRO switches to NGN 1,500,000 exactly at the cutoff', () => {
  assert.equal(lifetimeAmountAt(LIFETIME_INTRO_END_AT - 1), 100000000);
  assert.equal(lifetimeAmountAt(LIFETIME_INTRO_END_AT), 150000000);
});
test('Checkout product uses the correct price at transaction creation time', () => {
  assert.equal(billingProductAt(products, 'lifetime_pro', LIFETIME_INTRO_END_AT - 1000).amount, 100000000);
  assert.equal(billingProductAt(products, 'lifetime_pro', LIFETIME_INTRO_END_AT + 1000).amount, 150000000);
});
test('Legacy Lifetime product code and historical price remain unchanged', () => {
  assert.equal(billingProductAt(products, 'pro_lifetime', LIFETIME_INTRO_END_AT).amount, 35000000);
});
test('Unknown billing products are rejected by the pricing helper', () => {
  assert.equal(billingProductAt(products, 'not_a_plan'), null);
});
