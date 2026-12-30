'use strict'

const {
  purchasesConfigured,
  json,
  unavailable,
  readBody,
  stripeGet,
  sessionEmail,
  sessionIsPaidPlus,
  signPlusToken,
  verifyPlusToken,
  isValidEmail,
} = require('./lib')

async function sessionIdFromReq(req) {
  const url = new URL(req.url || '/', 'http://localhost')
  const fromQuery = url.searchParams.get('session_id')
  if (fromQuery) return fromQuery.trim()
  if (req.method === 'POST') {
    const body = await readBody(req).catch(() => ({}))
    if (body && typeof body.session_id === 'string') return body.session_id.trim()
    if (body && typeof body.token === 'string') return { token: body.token.trim() }
  }
  return ''
}

async function verifyHandler(req, res) {
  if (req.method === 'OPTIONS') {
    res.statusCode = 204
    res.end()
    return
  }
  if (req.method !== 'GET' && req.method !== 'POST') {
    json(res, 405, { ok: false, error: 'method_not_allowed' })
    return
  }
  if (!purchasesConfigured()) {
    unavailable(res)
    return
  }

  const extracted = await sessionIdFromReq(req)
  if (extracted && typeof extracted === 'object' && extracted.token) {
    const checked = verifyPlusToken(extracted.token)
    if (!checked.ok) {
      json(res, 401, { ok: false, error: 'invalid_token' })
      return
    }
    json(res, 200, { ok: true, email: checked.email, session_id: checked.sessionId, token: extracted.token })
    return
  }

  const sessionId = typeof extracted === 'string' ? extracted : ''
  if (!sessionId || !/^cs_[A-Za-z0-9_]+$/.test(sessionId)) {
    json(res, 400, { ok: false, error: 'missing_session', message: 'A Checkout Session id is required.' })
    return
  }

  const stripe = await stripeGet(`/v1/checkout/sessions/${encodeURIComponent(sessionId)}`)
  if (!stripe.ok) {
    json(res, stripe.status === 404 ? 404 : 502, {
      ok: false,
      error: 'stripe_error',
      message: 'Could not verify this checkout session.',
    })
    return
  }

  const session = stripe.data
  if (!sessionIsPaidPlus(session)) {
    json(res, 402, { ok: false, error: 'unpaid', message: 'This checkout session is not a paid Plus purchase.' })
    return
  }

  const email = sessionEmail(session)
  if (!isValidEmail(email)) {
    json(res, 422, { ok: false, error: 'missing_email', message: 'This purchase has no customer email.' })
    return
  }

  const token = signPlusToken(email, session.id || sessionId)
  json(res, 200, { ok: true, email, session_id: session.id || sessionId, token })
}

module.exports = verifyHandler
