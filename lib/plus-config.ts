/** Public Plus checkout URL. Override with NEXT_PUBLIC_PLUS_PAYMENT_LINK. */
export const PLUS_PAYMENT_LINK_DEFAULT = 'https://buy.stripe.com/bJebJ282e8kUgj4cBUfrW1F'

/** Stripe Payment Link id used to confirm a Checkout Session belongs to Plus. */
export const PLUS_PAYMENT_LINK_ID_DEFAULT = 'plink_1UsQIgLlgxXvIOfelQkxMfkn'

export const PLUS_PRICE_LABEL = '$2.99'
export const PLUS_TOKEN_KEY = 'rny-plus-token'
export const PLUS_EMAIL_KEY = 'rny-plus-email'
export const PLUS_LIKES_KEY = 'rny-plus-likes'
export const PLUS_PASSPORT_KEY = 'rny-plus-passport'

export function plusPaymentLink(): string {
  const fromEnv = (process.env.NEXT_PUBLIC_PLUS_PAYMENT_LINK ?? '').trim()
  return fromEnv || PLUS_PAYMENT_LINK_DEFAULT
}

export function plusCheckoutUrl(email?: string | null): string {
  const base = plusPaymentLink()
  if (!base) return ''
  if (!email) return base
  const join = base.includes('?') ? '&' : '?'
  return `${base}${join}prefilled_email=${encodeURIComponent(email)}`
}
