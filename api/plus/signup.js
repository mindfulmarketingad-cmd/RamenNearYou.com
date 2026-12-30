'use strict'

const { json, readBody, isValidEmail, normalizeEmail, env, clientIp, rateLimit } = require('./lib')

async function sendWelcome(email) {
  const key = env('RESEND_API_KEY')
  if (!key) return
  try {
    await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${key}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: 'Ramen Near You <noreply@ramennearyou.com>',
        to: [email],
        subject: 'Your Ramen Near You account',
        text:
          'Thanks for creating a Ramen Near You account.\n\n' +
          'You can unlock Ramen Near You Plus for a one-time $2.99 payment. ' +
          'Filters, liked spots, the Ramen Passport, and an ad-free site are included.\n\n' +
          'https://www.ramennearyou.com/plus\n',
      }),
    })
  } catch {
    // Signup still succeeds if the welcome email cannot be sent.
  }
}

async function signupHandler(req, res) {
  if (req.method === 'OPTIONS') {
    res.statusCode = 204
    res.end()
    return
  }
  if (req.method !== 'POST') {
    json(res, 405, { ok: false, error: 'method_not_allowed' })
    return
  }
  if (!rateLimit(`signup:${clientIp(req)}`, 10, 15 * 60 * 1000)) {
    json(res, 429, { ok: false, error: 'rate_limited', message: 'Too many sign-up attempts. Try again later.' })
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
    json(res, 400, { ok: false, error: 'invalid_email', message: 'Enter a valid email address.' })
    return
  }

  await sendWelcome(email)
  json(res, 200, { ok: true, email })
}

module.exports = signupHandler
