const test = require('node:test')
const assert = require('node:assert/strict')
const { toCents, fromCents, toDecimalString } = require('../server/money.js')

test('toCents rounds to the cent', () => {
  assert.equal(toCents(120), 12000)
  assert.equal(toCents('19.99'), 1999)
  assert.equal(toCents('1.005'), 101)
  assert.equal(toCents(0.1 + 0.2), 30)
})

test('decimal strings round trip exactly', () => {
  assert.equal(toDecimalString(toCents('9.9')), '9.90')
  assert.equal(toDecimalString(toCents('120')), '120.00')
})

test('a cart total in cents is exact where floats drift', () => {
  const prices = ['1.15', '1.15', '1.15']
  const floatSum = prices.reduce((a, p) => a + Number(p), 0)
  const centsSum = prices.reduce((a, p) => a + toCents(p), 0)
  assert.notEqual(floatSum, 3.45)
  assert.equal(centsSum, 345)
  assert.equal(fromCents(centsSum), 3.45)
})

test('the free shipping threshold compares in cents', () => {
  const subtotalCents = ['59.99', '59.99'].reduce((a, p) => a + toCents(p), 0)
  const thresholdCents = toCents('120.00')
  assert.equal(subtotalCents >= thresholdCents, false)
  assert.equal(toCents('59.99') * 3 >= thresholdCents, true)
})
