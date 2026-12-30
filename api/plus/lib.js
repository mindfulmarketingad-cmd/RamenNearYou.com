'use strict'

const crypto = require('crypto')

const PLUS_PAYMENT_LINK_ID_DEFAULT = 'plink_1UsQIgLlgxXvIOfelQkxMfkn'
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const TOKEN_PREFIX = 'v1'

function env(name) {
  const value = process.env[name]
  return value == null ? '' : String(value).trim()
}

function paymentLinkId() {
  return env('STRIPE_PLUS_PAYMENT_LINK_ID') || PLUS_PAYMENT_LINK_ID_DEFAULT
}

function stripeKey() {
  return env('STRIPE_RESTRICTED_KEY')
}

function tokenSecret() {
  return env('PLUS_TOKEN_SECRET')
}

function purchasesConfigured() {
  return Boolean(stripeKey() && tokenSecret())
}

function normalizeEmail(value) {
  return String(value ?? '').trim().toLowerCase()
}

function isValidEmail(value) {
  const email = normalizeEmail(value)
  return email.length >= 5 && email.length <= 254 && EMAIL_RE.test(email)
}

function hmac(secret, payload) {
  return crypto.createHmac('sha256', secret).update(payload).digest('base64url')
}

function signPlusToken(email, sessionId, secret = tokenSecret()) {
  const normalized = normalizeEmail(email)
  const sid = String(sessionId ?? '').trim()
  if (!secret || !normalized || !sid) return null
  const payload = `${normalized}\n${sid}`
  const sig = hmac(secret, payload)
  const emailPart = Buffer.from(normalized, 'utf8').toString('base64url')
  return `${TOKEN_PREFIX}.${emailPart}.${sid}.${sig}`
}

function parsePlusToken(token) {
  const raw = String(token ?? '').trim()
  const parts = raw.split('.')
  if (parts.length !== 4 || parts[0] !== TOKEN_PREFIX) return null
  let email = ''
  try {
    email = Buffer.from(parts[1], 'base64url').toString('utf8')
  } catch {
    return null
  }
  const sessionId = parts[2]
  const sig = parts[3]
  if (!isValidEmail(email) || !sessionId || !sig) return null
  return { email: normalizeEmail(email), sessionId, sig }
}

function verifyPlusToken(token, secret = tokenSecret()) {
  if (!secret) return { ok: false, reason: 'unconfigured' }
  const parsed = parsePlusToken(token)
  if (!parsed) return { ok: false, reason: 'invalid' }
  const expected = hmac(secret, `${parsed.email}\n${parsed.sessionId}`)
  const a = Buffer.from(parsed.sig)
  const b = Buffer.from(expected)
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return { ok: false, reason: 'invalid' }
  }
  return { ok: true, email: parsed.email, sessionId: parsed.sessionId }
}

function json(res, status, body) {
  res.statusCode = status
  res.setHeader('Cache-Control', 'private, no-store')
  res.setHeader('Content-Type', 'application/json; charset=utf-8')
  res.end(JSON.stringify(body))
}

function unavailable(res) {
  json(res, 503, {
    ok: false,
    error: 'purchases_unavailable',
    message: 'Purchases are temporarily unavailable.',
  })
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    if (req.body && typeof req.body === 'object') {
      resolve(req.body)
      return
    }
    if (typeof req.body === 'string') {
      try {
        resolve(req.body ? JSON.parse(req.body) : {})
      } catch (err) {
        reject(err)
      }
      return
    }
    const chunks = []
    req.on('data', (chunk) => chunks.push(chunk))
    req.on('end', () => {
      const raw = Buffer.concat(chunks).toString('utf8')
      if (!raw) {
        resolve({})
        return
      }
      try {
        resolve(JSON.parse(raw))
      } catch (err) {
        reject(err)
      }
    })
    req.on('error', reject)
  })
}

function clientIp(req) {
  const forwarded = req.headers['x-forwarded-for']
  if (typeof forwarded === 'string' && forwarded.trim()) return forwarded.split(',')[0].trim()
  if (Array.isArray(forwarded) && forwarded[0]) return String(forwarded[0]).split(',')[0].trim()
  return req.socket?.remoteAddress || 'unknown'
}

const rateBuckets = new Map()

function rateLimit(key, limit, windowMs) {
  const now = Date.now()
  const bucket = rateBuckets.get(key) || []
  const recent = bucket.filter((ts) => now - ts < windowMs)
  if (recent.length >= limit) {
    rateBuckets.set(key, recent)
    return false
  }
  recent.push(now)
  rateBuckets.set(key, recent)
  return true
}

async function stripeGet(path) {
  const key = stripeKey()
  const res = await fetch(`https://api.stripe.com${path}`, {
    headers: {
      Authorization: `Bearer ${key}`,
    },
  })
  const data = await res.json().catch(() => ({}))
  return { ok: res.ok, status: res.status, data }
}

function sessionEmail(session) {
  return normalizeEmail(
    session?.customer_details?.email || session?.customer_email || session?.customer?.email || '',
  )
}

function sessionPaymentLinkId(session) {
  const link = session?.payment_link
  if (!link) return ''
  if (typeof link === 'string') return link
  return String(link.id || '')
}

function sessionIsPaidPlus(session) {
  if (!session || session.payment_status !== 'paid') return false
  const expected = paymentLinkId()
  if (!expected) return true
  const actual = sessionPaymentLinkId(session)
  if (actual && actual !== expected) return false
  const meta = session.metadata || {}
  if (meta.product && meta.product !== 'plus' && meta.product !== 'ramen-near-you-plus') return false
  return true
}

module.exports = {
  PLUS_PAYMENT_LINK_ID_DEFAULT,
  env,
  paymentLinkId,
  stripeKey,
  tokenSecret,
  purchasesConfigured,
  normalizeEmail,
  isValidEmail,
  signPlusToken,
  parsePlusToken,
  verifyPlusToken,
  json,
  unavailable,
  readBody,
  clientIp,
  rateLimit,
  stripeGet,
  sessionEmail,
  sessionPaymentLinkId,
  sessionIsPaidPlus,
}
