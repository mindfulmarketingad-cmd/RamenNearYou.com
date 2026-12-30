import { getRestaurantsByCity, type Restaurant } from './restaurants'

const BROTH_KEYWORDS: { label: string; terms: string[] }[] = [
  { label: 'tonkotsu', terms: ['tonkotsu','pork bone broth','hakata ramen','hakata style','jinya ramen','tatsu-ya','tatsuya ramen','ramen tatsu'] },
  { label: 'tsukemen', terms: ['tsukemen','dipping ramen','dipping noodle','okiboru'] },
  { label: 'miso', terms: ['miso ramen','miso broth','miso soup','miso base','moonlight miso','sapporo ramen','sapporo style','red miso','white miso','miso tare','miso'] },
  { label: 'shoyu', terms: ['shoyu','soy sauce broth','soy broth','tokyo ramen','tokyo style','tokyo-style','shoyu tare','soy-based'] },
  { label: 'shio', terms: ['shio','salt broth','shio tare','salt-based ramen','clear broth ramen','shio ramen'] },
  { label: 'chicken', terms: ['tori paitan','chicken broth','chicken ramen','chicken-based','tori ramen','paitan','kin notori','kin no tori','chicken bone broth','poultry broth'] },
  { label: 'spicy', terms: ['spicy','tantanmen','volcano','chili ramen','fire ramen','spicy miso'] },
]

// One factual sentence per style. Used only when the restaurant's own
// name, description, or subtypes mention that style — never as a claim
// that this kitchen simmers a particular broth.
const STYLE_NOTE: Record<string, string> = {
  tonkotsu: 'Tonkotsu is a pork-bone broth style.',
  tsukemen: 'Tsukemen is dipping ramen: noodles served beside a concentrated broth.',
  miso: 'Miso ramen is seasoned with fermented soybean paste.',
  shoyu: 'Shoyu ramen is seasoned with soy sauce.',
  shio: 'Shio ramen is a salt-seasoned broth style.',
  chicken: 'Chicken paitan is a chicken-bone broth style.',
  spicy: 'The listing text mentions a spicy broth or tantanmen-style bowl.',
}

export function detectBrothType(r: Restaurant): string | null {
  const text = `${r.name} ${r.description ?? ''} ${r.subtypes ?? ''}`.toLowerCase()
  const name = r.name.toLowerCase()
  if (name.includes('jinya ramen') || name.includes('tatsu-ya') || name.includes('ramen tatsu')) return 'tonkotsu'
  if (name.includes('okiboru')) return 'tsukemen'
  if (name.includes('moonlight miso')) return 'miso'
  for (const { label, terms } of BROTH_KEYWORDS) {
    if (terms.some(t => text.includes(t))) return label
  }
  return null
}

const DAY_ORDER = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']

// Generated blurbs that were written to sound like a review. Short Google
// place descriptions that do not match these patterns are kept.
const FORMULA_BLURB =
  /is a ramen restaurant|stands out as|\bcome for\b|\bstay for\b|top-rated|popular ramen|highest-rated|well-loved|fan-favorite|prized for|delivering consistently|rotating menu of ramen|classic and creative ramen|comfort and flavor|guests enjoy|well-regarded ramen|standout japanese|solid japanese restaurant|asian destination/i

/** Source blurbs that are a templated sentence, not a place description. */
export function isThinSourceDescription(text: string): boolean {
  const trimmed = text.trim()
  if (!trimmed) return true
  if (FORMULA_BLURB.test(trimmed)) return true
  return trimmed.split(/\s+/).length < 12
}

function mentionedStyles(r: Restaurant): string[] {
  const text = `${r.name} ${r.description ?? ''} ${r.subtypes ?? ''}`.toLowerCase()
  const found: string[] = []
  for (const { label, terms } of BROTH_KEYWORDS) {
    // Skip the bare "miso" token so a stray word doesn't invent a house style.
    const hits = terms.filter((t) => t !== 'miso' && text.includes(t))
    if (hits.length > 0) found.push(label)
  }
  return found
}

function hoursLine(hours: Record<string, string[]> | null): string | null {
  if (!hours || Object.keys(hours).length === 0) return null
  const openDays = DAY_ORDER.filter((d) => hours[d] && hours[d][0] && hours[d][0] !== 'Closed')
  if (openDays.length === 0) return 'The hours on file list the restaurant as closed every day. Confirm before you go.'
  const sig = (d: string) => hours[d].join(', ')
  const first = sig(openDays[0])
  const same = openDays.every((d) => sig(d) === first)
  if (same && openDays.length === 7) return `Posted hours are ${first}, seven days a week.`
  if (same) {
    const closed = DAY_ORDER.filter((d) => !openDays.includes(d))
    const closedBit = closed.length ? ` Closed ${closed.join(', ')}.` : ''
    return `Posted hours are ${first} on ${openDays.join(', ')}.${closedBit}`
  }
  return `Posted hours: ${openDays.map((d) => `${d.slice(0, 3)} ${sig(d)}`).join('; ')}.`
}

function amenityLine(r: Restaurant): string | null {
  const parts: string[] = []
  if (r.amenities.dineIn) parts.push('dine-in')
  if (r.amenities.takeout) parts.push('takeout')
  if (r.amenities.delivery) parts.push('delivery')
  if (r.amenities.outdoorSeating) parts.push('outdoor seating')
  if (r.amenities.acceptsReservations) parts.push('reservations')
  if (r.amenities.alcohol) parts.push('alcohol service')
  if (r.amenities.parking) parts.push('parking')
  if (r.amenities.wheelchairAccessible) parts.push('wheelchair access')
  if (r.amenities.veganOptions) parts.push('vegan options')
  else if (r.amenities.vegetarianOptions) parts.push('vegetarian options')
  if (parts.length === 0) return null
  return `The listing flags ${parts.join(', ')}.`
}

/** Factual profile built only from fields stored for this restaurant. */
export function expandDescription(r: Restaurant): string {
  const existing = r.description?.trim() ?? ''
  const paragraphs: string[] = []

  if (r.businessStatus === 'CLOSED_PERMANENTLY') {
    paragraphs.push(`${r.name} is marked permanently closed in this directory. Confirm with the restaurant before visiting.`)
  }

  const place = r.address?.trim() || `${r.city}, ${r.stateCode}`
  const area = r.county && r.county !== r.city ? ` The area on file is ${r.county}.` : ''
  paragraphs.push(`${r.name} is listed at ${place}.${area}`)

  if (existing && !isThinSourceDescription(existing)) {
    paragraphs.push(existing)
  }

  const styles = mentionedStyles(r)
  if (styles.length > 0) {
    const notes = styles.map((s) => STYLE_NOTE[s]).filter(Boolean)
    paragraphs.push(
      `The restaurant's own name or listing text mentions ${styles.join(', ')}. ${notes.join(' ')} That is a label from the listing, not a menu we tasted.`
    )
  }

  if (r.rating != null && r.reviewCount > 0) {
    paragraphs.push(
      `Google shows ${r.rating.toFixed(1)} stars from ${r.reviewCount.toLocaleString()} reviews. RamenNearYou reports that public rating and does not write diner quotes for this restaurant.`
    )
  } else {
    paragraphs.push('This listing does not have a public star rating on file.')
  }

  if (r.priceRange) {
    paragraphs.push(`The price range on file is ${r.priceRange}.`)
  }

  const hours = hoursLine(r.hours)
  if (hours) paragraphs.push(`${hours} Hours change, so check before you go.`)
  else paragraphs.push('Hours are not on file for this listing. Check the restaurant or Google before you go.')

  const amenities = amenityLine(r)
  if (amenities) paragraphs.push(amenities)

  const peers = getRestaurantsByCity(r.citySlug, r.stateSlug).length
  if (peers > 1) {
    paragraphs.push(
      `RamenNearYou tracks ${peers} ramen listings in ${r.city}, ${r.stateCode}, including this one. Use the city page to compare ratings, hours, and distance.`
    )
  }

  if (r.phone) paragraphs.push(`Phone on file: ${r.phone}.`)

  return paragraphs.join('\n\n')
}
