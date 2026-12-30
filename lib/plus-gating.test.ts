import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import {
  canApplyFilter,
  gateModalStep,
  isPlusUnlocked,
  shouldGateFilters,
  shouldGatePremiumAction,
} from './plus-gating'

describe('plus gating', () => {
  it('locks filters and premium actions until Plus is paid', () => {
    const guest = { email: null, plus: false }
    const signedUp = { email: 'guest@example.com', plus: false }
    const paid = { email: 'guest@example.com', plus: true }

    assert.equal(isPlusUnlocked(guest), false)
    assert.equal(shouldGateFilters(guest), true)
    assert.equal(shouldGatePremiumAction(signedUp), true)
    assert.equal(canApplyFilter(signedUp), false)
    assert.equal(canApplyFilter(paid), true)
    assert.equal(shouldGateFilters(paid), false)
  })

  it('asks guests to sign up and signed-up unpaid users to purchase', () => {
    assert.equal(gateModalStep({ email: null, plus: false }), 'signup')
    assert.equal(gateModalStep({ email: 'guest@example.com', plus: false }), 'purchase')
    assert.equal(gateModalStep({ email: 'guest@example.com', plus: true }), 'purchase')
  })
})
