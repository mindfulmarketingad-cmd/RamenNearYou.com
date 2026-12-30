export type PlusAccount = {
  email: string | null
  plus: boolean
}

export type GateModalStep = 'signup' | 'purchase'

/** Filters, likes, passport, and ad-free all require a paid Plus token. */
export function isPlusUnlocked(account: PlusAccount): boolean {
  return account.plus === true
}

/** A signed-up but unpaid visitor still has to buy Plus. */
export function gateModalStep(account: PlusAccount): GateModalStep {
  if (account.plus) return 'purchase'
  return account.email ? 'purchase' : 'signup'
}

export function shouldGateFilters(account: PlusAccount): boolean {
  return !isPlusUnlocked(account)
}

export function shouldGatePremiumAction(account: PlusAccount): boolean {
  return !isPlusUnlocked(account)
}

export function canApplyFilter(account: PlusAccount): boolean {
  return isPlusUnlocked(account)
}
