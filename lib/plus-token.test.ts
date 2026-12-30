import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'

const require = createRequire(import.meta.url)
const { signPlusToken, verifyPlusToken, parsePlusToken } = require('../api/plus/lib.js')

describe('plus token signing', () => {
  const secret = 'test-plus-secret'

  it('signs and verifies a token for the email and session id', () => {
    const token = signPlusToken('Buyer@Example.com', 'cs_test_123', secret)
    assert.ok(token)
    const checked = verifyPlusToken(token, secret)
    assert.equal(checked.ok, true)
    assert.equal(checked.email, 'buyer@example.com')
    assert.equal(checked.sessionId, 'cs_test_123')
  })

  it('rejects a tampered token', () => {
    const token = signPlusToken('buyer@example.com', 'cs_test_123', secret)
    const parsed = parsePlusToken(token)
    assert.ok(parsed)
    const tampered = token.replace('cs_test_123', 'cs_test_999')
    assert.equal(verifyPlusToken(tampered, secret).ok, false)
    assert.equal(verifyPlusToken(token, 'other-secret').ok, false)
  })
})
