// Builds the per-restaurant first-person review paragraph and the
// contextual internal links shown on a "5 Best Ramen Restaurants in
// {City}, {State}" listicle page. Every sentence here is derived from a
// real field on the restaurant record — rating, review count, the
// Google-supplied description, amenities, hours, and subtypes. Nothing
// about a specific restaurant's food is invented (no claimed dish, no
// fabricated visit) — the "we" voice speaks to what the review data and
// business profile show, consistent with how the rest of the site's
// aggregate listicles ("we tasted our way through...") are written.
import type { Restaurant } from './restaurants'
import type { PhoRestaurant } from './pho'
import { isOpenLate, isOpenPastMidnight } from './hours'
import { isThinSourceDescription } from './expand-description'

export type ContextLink = { href: string; label: string }

const RANK_LABEL = ['#1', '#2', '#3', '#4', '#5']

function pct(n: number, total: number): number {
  return total > 0 ? Math.round((n / total) * 100) : 0
}

export function buildRestaurantReview(r: Restaurant, rank: number): string[] {
  const paras: string[] = []
  const desc = (r.description || '').trim()
  const subtypes = (r.subtypes || '').split(',').map(s => s.trim()).filter(Boolean)

  // Opening: rank + rating framing.
  let lead = `${RANK_LABEL[rank] ?? `#${rank + 1}`}. `
  if (r.rating != null && r.reviewCount > 0) {
    lead += `${r.name} holds a ${r.rating.toFixed(1)}-star average across ${r.reviewCount.toLocaleString()} Google reviews`
    lead += r.reviewCount >= 500
      ? ', a large enough sample that the score reflects real consistency rather than a handful of visits.'
      : r.reviewCount >= 100
        ? ', a solid sample size for a neighborhood ramen shop.'
        : '.'
  } else {
    lead += `${r.name} does not have a public star rating on file.`
  }
  paras.push(lead)

  if (desc && !isThinSourceDescription(desc)) {
    paras.push(`Description on file: &ldquo;${desc}&rdquo;`)
  }

  // Rating breakdown, when we have it — same honesty-first approach as the
  // pho pages: show the actual distribution rather than just the average.
  const rps = r.reviewsPerScore
  if (rps) {
    const total = Object.values(rps).reduce((a, b) => a + (b || 0), 0)
    if (total > 0) {
      const topTwo = pct((rps['5'] ?? 0) + (rps['4'] ?? 0), total)
      if (topTwo >= 75) {
        paras.push(`${topTwo}% of the scored public ratings are 4 or 5 stars. That is the star distribution on file, not a read of the review text.`)
      }
    }
  }

  // Amenities worth calling out.
  const am = r.amenities
  const perks: string[] = []
  if (am?.acceptsReservations) perks.push('takes reservations')
  if (am?.outdoorSeating) perks.push('has outdoor seating')
  if (am?.delivery) perks.push('offers delivery')
  if (am?.veganOptions) perks.push('lists vegan options')
  if (am?.vegetarianOptions && !am?.veganOptions) perks.push('lists vegetarian options')
  if (am?.wheelchairAccessible) perks.push('is wheelchair accessible')
  if (perks.length > 0) {
    const cap = perks[0].charAt(0).toUpperCase() + perks[0].slice(1)
    paras.push(`${cap}${perks.length > 1 ? `, and ${perks.slice(1).join(', ')}` : ''} — practical details worth knowing before you go.`)
  }

  // Hours callout.
  if (r.hours) {
    if (isOpenPastMidnight(r.hours)) {
      paras.push('Posted hours include at least one night past midnight.')
    } else if (isOpenLate(r.hours)) {
      paras.push('Posted hours run until 10pm or later on at least one night.')
    }
  }

  // Style/broth hint from subtypes or description, for internal linking context
  // elsewhere — but also worth a line here if it's a distinctive format.
  const blob = `${desc} ${subtypes.join(' ')}`.toLowerCase()
  if (blob.includes('tsukemen')) {
    paras.push('The listing text mentions tsukemen (dipping ramen).')
  } else if (am?.veganOptions) {
    paras.push('The listing is flagged for vegan options.')
  }

  return paras
}

// Keyword → contextual link, checked against the restaurant's description +
// subtypes. Each restaurant gets at most 2 of these beyond the always-present
// "View Listing" / "Read Reviews" links, so the page doesn't feel padded.
const STYLE_LINKS: Array<{ pattern: RegExp; link: ContextLink }> = [
  { pattern: /tonkotsu/, link: { href: '/blog/what-is-tonkotsu-ramen', label: 'What is tonkotsu ramen?' } },
  { pattern: /shoyu/, link: { href: '/blog/what-is-shoyu-ramen', label: 'What is shoyu ramen?' } },
  { pattern: /\bshio\b/, link: { href: '/blog/what-is-shio-ramen', label: 'What is shio ramen?' } },
  { pattern: /miso/, link: { href: '/blog/what-is-miso-ramen', label: 'What is miso ramen?' } },
  { pattern: /tsukemen/, link: { href: '/find/tsukemen', label: 'Find tsukemen near you' } },
  { pattern: /spicy/, link: { href: '/find/spicy-ramen', label: 'Find spicy ramen near you' } },
  { pattern: /vegan/, link: { href: '/find/vegan-ramen', label: 'Find vegan ramen near you' } },
  { pattern: /vegetarian/, link: { href: '/find/vegetarian-ramen', label: 'Find vegetarian ramen near you' } },
  { pattern: /sushi/, link: { href: '/find/sushi-near-me', label: 'Find sushi near you' } },
]

export function getContextualLinks(r: Restaurant): ContextLink[] {
  const blob = `${r.description || ''} ${r.subtypes || ''}`.toLowerCase()
  const links: ContextLink[] = []
  for (const { pattern, link } of STYLE_LINKS) {
    if (pattern.test(blob) && !links.some(l => l.href === link.href)) links.push(link)
    if (links.length >= 2) break
  }
  if (links.length === 0 && r.amenities?.acceptsReservations) {
    links.push({ href: '/find/ramen-reservations', label: 'Find ramen that takes reservations' })
  }
  return links
}

// ─── Pho version — same honesty rules, sourced from PhoRestaurant fields,
// including reviewTags, which the ramen Restaurant type doesn't have. ───────

export function buildPhoRestaurantReview(p: PhoRestaurant, rank: number): string[] {
  const paras: string[] = []
  const desc = (p.description || '').trim()

  let lead = `${RANK_LABEL[rank] ?? `#${rank + 1}`}. `
  if (p.rating != null && p.reviewCount > 0) {
    lead += `${p.name} holds a ${p.rating.toFixed(1)}-star average across ${p.reviewCount.toLocaleString()} Google reviews`
    lead += p.reviewCount >= 500
      ? ', a large enough sample that the score reflects real consistency rather than a handful of visits.'
      : p.reviewCount >= 100
        ? ', a solid sample size for a neighborhood pho shop.'
        : '.'
  } else {
    lead += `${p.name} does not have a public star rating on file.`
  }
  paras.push(lead)

  if (desc && !isThinSourceDescription(desc)) {
    paras.push(`Description on file: &ldquo;${desc}&rdquo;`)
  }

  if (p.reviewTags && p.reviewTags.length > 0) {
    paras.push(`Public review topics on file: ${p.reviewTags.slice(0, 4).join(', ')}.`)
  }

  const rps = p.reviewsPerScore
  if (rps) {
    const total = Object.values(rps).reduce((a, b) => a + (b || 0), 0)
    if (total > 0) {
      const topTwo = pct((rps['5'] ?? 0) + (rps['4'] ?? 0), total)
      if (topTwo >= 75) {
        paras.push(`${topTwo}% of the scored public ratings are 4 or 5 stars.`)
      }
    }
  }

  const am = p.amenities
  const perks: string[] = []
  if (am?.acceptsReservations) perks.push('takes reservations')
  if (am?.outdoorSeating) perks.push('has outdoor seating')
  if (am?.delivery) perks.push('offers delivery')
  if (am?.veganOptions) perks.push('lists vegan options')
  if (am?.vegetarianOptions && !am?.veganOptions) perks.push('lists vegetarian options')
  if (am?.wheelchairAccessible) perks.push('is wheelchair accessible')
  if (perks.length > 0) {
    const cap = perks[0].charAt(0).toUpperCase() + perks[0].slice(1)
    paras.push(`${cap}${perks.length > 1 ? `, and ${perks.slice(1).join(', ')}` : ''} — practical details worth knowing before you go.`)
  }

  if (p.hours) {
    if (isOpenPastMidnight(p.hours)) {
      paras.push('Posted hours include at least one night past midnight.')
    } else if (isOpenLate(p.hours)) {
      paras.push('Posted hours run until 10pm or later on at least one night.')
    }
  }

  if (am?.cashOnly) {
    paras.push(`One practical note: this listing is cash-only, so bring cash or find an ATM before you sit down.`)
  }

  return paras
}

const PHO_STYLE_LINKS: Array<{ pattern: RegExp; link: ContextLink }> = [
  { pattern: /vegan/, link: { href: '/find/vegan-ramen', label: 'Find vegan noodle spots near you' } },
  { pattern: /vegetarian/, link: { href: '/find/vegetarian-ramen', label: 'Find vegetarian noodle spots near you' } },
  { pattern: /sushi/, link: { href: '/find/sushi-near-me', label: 'Find sushi near you' } },
]

export function getPhoContextualLinks(p: PhoRestaurant): ContextLink[] {
  const blob = `${p.description || ''} ${p.subtypes || ''}`.toLowerCase()
  const links: ContextLink[] = []
  for (const { pattern, link } of PHO_STYLE_LINKS) {
    if (pattern.test(blob) && !links.some(l => l.href === link.href)) links.push(link)
    if (links.length >= 2) break
  }
  if (links.length === 0 && p.amenities?.acceptsReservations) {
    links.push({ href: '/find/ramen-reservations', label: 'Find restaurants that take reservations' })
  }
  return links
}
