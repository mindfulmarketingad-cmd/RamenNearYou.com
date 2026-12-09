import { getRestaurant, type Restaurant } from './restaurants'

// Brand queries in the Nov 11–Dec 8, 2026 Search Console export land on the
// homepage. These two listings are the shops we actually have. Titles stay
// at or under 60 characters and are rendered absolute so the layout template
// does not append " | Ramen Near You".
export type BrandListing = {
  citySlug: string
  stateSlug: string
  slug: string
  title: string
}

export const BRAND_LISTINGS: BrandListing[] = [
  {
    citySlug: 'miami',
    stateSlug: 'florida',
    slug: 'momi-ramen',
    title: 'Momi Ramen menu, hours, Miami',
  },
  {
    citySlug: 'sacramento',
    stateSlug: 'california',
    slug: 'chef-mak-noodle-house',
    title: 'Chef Mak Noodle House menu, hours, Sacramento',
  },
]

export function brandListingFor(citySlug: string, stateSlug: string, slug: string): BrandListing | null {
  return BRAND_LISTINGS.find((b) => b.citySlug === citySlug && b.stateSlug === stateSlug && b.slug === slug) ?? null
}

export function brandListingDescription(r: Restaurant): string {
  const rating = r.rating != null && r.reviewCount > 0
    ? ` Rated ${r.rating.toFixed(1)}/5 from ${r.reviewCount.toLocaleString()} reviews.`
    : ''
  const hours = r.hours && Object.keys(r.hours).length > 0
    ? ' Posted hours are listed on this page.'
    : ' Weekly hours are not stored on this listing.'
  return `${r.name}, ${r.address}.${rating}${hours}`
}

const DAY_ORDER = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'] as const

/** Posted hours, grouped only across consecutive days that share the same slots. */
export function postedHoursSummary(hours: Restaurant['hours']): string {
  if (!hours || Object.keys(hours).length === 0) return 'Weekly hours are not stored on this listing.'
  const groups: { days: string[]; label: string }[] = []
  let prevIndex = -2
  DAY_ORDER.forEach((day, index) => {
    const slots = hours[day]
    if (!slots?.length) {
      prevIndex = -2
      return
    }
    const label = slots.length === 1 && slots[0] === 'Closed' ? 'Closed' : slots.join(', ')
    const last = groups[groups.length - 1]
    if (last && last.label === label && index === prevIndex + 1) last.days.push(day)
    else groups.push({ days: [day], label })
    prevIndex = index
  })
  const span = (days: string[]) => (days.length === 1 ? days[0] : `${days[0]}–${days[days.length - 1]}`)
  return `Posted hours: ${groups.map((g) => `${span(g.days)} ${g.label}`).join('; ')}.`
}

for (const listing of BRAND_LISTINGS) {
  if (listing.title.length > 60) {
    throw new Error(`${listing.slug} title is ${listing.title.length} characters`)
  }
  const restaurant = getRestaurant(listing.citySlug, listing.stateSlug, listing.slug)
  if (!restaurant) throw new Error(`Brand listing ${listing.slug} is not in the restaurant dataset`)
  const description = brandListingDescription(restaurant)
  if (description.length > 160) {
    throw new Error(`${listing.slug} description is ${description.length} characters`)
  }
}
