'use strict'

const {
  purchasesConfigured,
  json,
  unavailable,
  readBody,
  clientIp,
  rateLimit,
  isValidEmail,
  normalizeEmail,
  stripeGet,
  sessionIsPaidPlus,
  signPlusToken,
} = require('./lib')

async function findPaidPlusSession(email) {
  const customers = await stripeGet(`/v1/customers?email=${encodeURIComponent(email)}&limit=10`)
  if (!customers.ok) return { error: 'stripe_error' }
  const list = Array.isArray(customers.data?.data) ? customers.data.data : []
  for (const customer of list) {
    if (!customer?.id) continue
    const sessions = await stripeGet(
      `/v1/checkout/sessions?customer=${encodeURIComponent(customer.id)}&limit=100`,
    )
    if (!sessions.ok) continue
    const rows = Array.isArray(sessions.data?.data) ? sessions.data.data : []
    const paid = rows.find((session) => sessionIsPaidPlus(session))
    if (paid) return { session: paid, email }
  }
  return { session: null }
}

async function restoreHandler(req, res) {
  if (req.method === 'OPTIONS') {
    res.statusCode = 204
    res.end()
    return
  }
  if (req.method !== 'POST') {
    json(res, 405, { ok: false, error: 'method_not_allowed' })
    return
  }
  if (!purchasesConfigured()) {
    unavailable(res)
    return
  }
  if (!rateLimit(`restore:${clientIp(req)}`, 5, 15 * 60 * 1000)) {
    json(res, 429, { ok: false, error: 'rate_limited', message: 'Too many restore attempts. Try again later.' })
    return
  }

  let body
  try {
    body = await readBody(req)
  } catch {
    json(res, 400, { ok: false, error: 'invalid_json' })
    return
  }

  const email = normalizeEmail(body?.email)
  if (!isValidEmail(email)) {
    json(res, 400, { ok: false, error: 'invalid_email', message: 'Enter the email used at checkout.' })
    return
  }

  const found = await findPaidPlusSession(email)
  if (found.error) {
    json(res, 502, { ok: false, error: 'stripe_error', message: 'Could not look up this purchase.' })
    return
  }
  if (!found.session) {
    json(res, 404, { ok: false, error: 'not_found', message: 'No paid Plus purchase was found for that email.' })
    return
  }

  const token = signPlusToken(email, found.session.id)
  json(res, 200, { ok: true, email, session_id: found.session.id, token })
}

module.exports = restoreHandler
