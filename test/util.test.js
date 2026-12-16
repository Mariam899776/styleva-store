const test = require('node:test')
const assert = require('node:assert/strict')
const { likeTerm, summariseCustomers } = require('../server/util.js')

test('likeTerm removes the characters that broke the admin search', () => {
  // A term with a parenthesis used to end up inside the PostgREST or= filter and return 500.
  const term = likeTerm('dress (blue)')
  assert.equal(term, 'dress blue')
  assert.equal(/[(),"\\*%_]/.test(term), false)
})

test('likeTerm keeps ordinary searches intact', () => {
  assert.equal(likeTerm('  black  hoodie '), 'black hoodie')
  assert.equal(likeTerm('a,b%c'), 'a b c')
  assert.equal(likeTerm(''), '')
  assert.equal(likeTerm(null), '')
})

test('customers are summarised from their own orders only', () => {
  const profiles = [
    { id: 1, email: 'a@example.com' },
    { id: 2, email: 'b@example.com' },
    { id: 3, email: 'c@example.com' }
  ]
  const orders = [
    { id: 'o1', user_id: 1, email: 'a@example.com', total: '19.99', status: 'delivered', created_at: '2026-01-01T10:00:00Z' },
    { id: 'o2', user_id: 1, email: 'a@example.com', total: '19.99', status: 'delivered', created_at: '2026-01-02T10:00:00Z' },
    { id: 'o3', user_id: 1, email: 'a@example.com', total: '50.00', status: 'cancelled', created_at: '2026-01-03T10:00:00Z' },
    { id: 'o4', user_id: null, email: 'B@example.com', total: '5.50', status: 'pending', created_at: '2026-01-04T10:00:00Z' }
  ]
  const rows = summariseCustomers(profiles, orders)
  const a = rows.find((r) => r.id === 1)
  const b = rows.find((r) => r.id === 2)
  const c = rows.find((r) => r.id === 3)
  assert.equal(a.order_count, 3)
  assert.equal(a.spent, 39.98)                    // cancelled order not counted
  assert.equal(a.last_order.status, 'cancelled')
  assert.equal(b.spent, 5.5)                      // guest order matched on email
  assert.equal(c.spent, 0)
  assert.equal(c.last_order, null)
})

test('a customer summary keeps only the ten most recent orders', () => {
  const orders = Array.from({ length: 12 }, (_, i) => ({
    id: `o${i}`, user_id: 1, email: 'a@example.com', total: '10.00', status: 'delivered',
    created_at: `2026-02-${String(i + 1).padStart(2, '0')}T10:00:00Z`
  }))
  const row = summariseCustomers([{ id: 1, email: 'a@example.com' }], orders)[0]
  assert.equal(row.order_count, 12)
  assert.equal(row.orders.length, 10)
  assert.equal(row.orders[0].id, 'o11')
  assert.equal(row.spent, 120)
})
