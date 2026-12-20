// ── Paid restaurant listings ─────────────────────────────────────────────────
//
// One product: a Verified Listing Claim at $59/year. Paying includes Featured
// placement, labelled Featured / Sponsored:
//   • a larger gold crown pin on the homepage map (and every other map)
//   • the top of the restaurant's city page
//   • the top of the restaurant's state page
// Postgres turns that on after checkout (supabase/listing-subscriptions.sql).
// The homepage billboard in lib/homepage-billboard.ts is a separate slot and
// is not part of this offer.
//
// PAID_LISTINGS is a manual overlay for demos and comps. It is not a Stripe
// subscription. Live customers are not added here.
//
// Checkout URL / Price ID can be overridden at build time:
//   NEXT_PUBLIC_CLAIM_CHECKOUT_URL
//   NEXT_PUBLIC_CLAIM_PRICE_ID
//   NEXT_PUBLIC_CLAIM_PRODUCT_ID
//   NEXT_PUBLIC_CLAIM_PAYMENT_LINK_ID
// After creating the $59/year Payment Link in Stripe, set those (or edit the
// defaults below) and redeploy. See docs/monetization.md.

export type PaidTier = 'featured' | 'premium'

export type PaidListing = {
  /** Restaurant slug, i.e. the last segment of /{city}/{state}/{slug}. */
  slug: string
  tier: PaidTier
  /** YYYY-MM-DD the subscription started — for your records only. */
  since: string
  /** Stripe subscription id (sub_…), so you can match it when it cancels. */
  stripeSubscription?: string
}

export const PAID_LISTINGS: PaidListing[] = [
  // Demo only — not a paying customer. Gold crown pin on the homepage map,
  // and Featured at the top of the Marietta city page and the Georgia state page.
  { slug: 'shibuya-ramen-atlanta', tier: 'featured', since: '2026-11-06' },
]

function envOr(name: string, fallback: string): string {
  const v = (typeof process !== 'undefined' ? process.env[name] : undefined)?.trim()
  return v || fallback
}

/**
 * Verified Listing Claim. $59/year, no trial.
 *
 * Defaults still point at the previous $49.99/month Payment Link until Dave
 * creates the $59/year product and sets NEXT_PUBLIC_CLAIM_CHECKOUT_URL (or
 * replaces the constants below). Postgres accepts both prices so existing
 * monthly subscribers stay verified.
 */
export const CLAIM_PLAN = {
  price: '$59',
  period: 'year',
  periodShort: 'yr',
  amountCents: 5900,
  checkoutUrl: envOr('NEXT_PUBLIC_CLAIM_CHECKOUT_URL', 'https://buy.stripe.com/5kQaEY3LY7gQ3wi6dwfrW0A'),
  priceId: envOr('NEXT_PUBLIC_CLAIM_PRICE_ID', 'price_1UYsNILlgxXvIOfePjTxwMqP'),
  productId: envOr('NEXT_PUBLIC_CLAIM_PRODUCT_ID', 'prod_Va2SyTAj3XBfep'),
  paymentLinkId: envOr('NEXT_PUBLIC_CLAIM_PAYMENT_LINK_ID', 'plink_1UYsNULlgxXvIOfeAIQZ8BV5'),
  /** Previous monthly price, still honoured for existing subscribers. */
  legacyMonthlyPriceId: 'price_1UYsNILlgxXvIOfePjTxwMqP',
} as const

export const CLAIM_CTA_LABEL = `Claim & Verify This Listing — ${CLAIM_PLAN.price}/${CLAIM_PLAN.periodShort}`

export const CLAIM_PRICE_LABEL = `${CLAIM_PLAN.price}/${CLAIM_PLAN.period}`

/** Payment Link for a signed-in owner. client_reference_id is the restaurant slug. */
export function listingCheckoutUrl(slug: string, email?: string | null): string {
  const u = new URL(CLAIM_PLAN.checkoutUrl)
  if (/^[a-z0-9-]{1,200}$/.test(slug)) u.searchParams.set('client_reference_id', slug)
  if (email) u.searchParams.set('prefilled_email', email)
  return u.toString()
}

/** One-time "Support RamenNearYou" tip (customer chooses the amount, $3 min). */
export const SUPPORT_TIP_URL = 'https://donate.stripe.com/bJe14ogyK7gQ8QCdFYfrW0u'

const BY_SLUG = new Map(PAID_LISTINGS.map(l => [l.slug, l.tier]))

export function getPaidTier(slug: string | null | undefined): PaidTier | null {
  return (slug && BY_SLUG.get(slug)) || null
}

/** Claimed / demo listings that are pinned and labelled Featured. */
export function getFeaturedSlugSet(): Set<string> {
  return new Set(PAID_LISTINGS.map(l => l.slug))
}

/** Legacy helper. The $59/year claim uses Featured, not a separate Premium tier. */
export function getPremiumSlugSet(): Set<string> {
  return new Set(PAID_LISTINGS.filter(l => l.tier === 'premium').map(l => l.slug))
}

/** Stable-moves the matching items to the front, keeping everyone else's order. */
export function pinToTop<T>(items: T[], isPinned: (item: T) => boolean): T[] {
  const pinned: T[] = []
  const rest: T[] = []
  for (const it of items) (isPinned(it) ? pinned : rest).push(it)
  return pinned.length ? [...pinned, ...rest] : items
}
