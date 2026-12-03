import Link from 'next/link'
import { Search, MapPin, SlidersHorizontal, Navigation, Heart, Plus, Minus, Layers } from 'lucide-react'
import { restaurants, getSiteStats } from '@/lib/restaurants'
import { getFeaturedSlugSet } from '@/lib/paid-listings'
import { priceRangeLabel } from '@/lib/ramen-taxonomy'

// Static preview of the map UI. Cards are real listings from the directory
// (name, city, public rating, price). Pins are unlabeled so this illustration
// does not invent ratings or shops.
const featuredSlugs = getFeaturedSlugSet()
const LISTINGS = [...restaurants]
  .filter((r) => r.businessStatus !== 'CLOSED_PERMANENTLY' && r.rating != null && r.reviewCount > 0)
  .sort((a, b) => b.reviewCount - a.reviewCount || (b.rating ?? 0) - (a.rating ?? 0))
  .slice(0, 3)
  .map((r) => ({
    href: `/${r.citySlug}/${r.stateSlug}/${r.slug}`,
    name: r.name,
    city: `${r.city}, ${r.stateCode}`,
    rating: r.rating!.toFixed(1),
    reviews: r.reviewCount.toLocaleString(),
    price: priceRangeLabel(r.priceRange) || r.priceRange || '',
    featured: featuredSlugs.has(r.slug),
  }))

const PIN_SPOTS = [
  { top: '11%', left: '54%' }, { top: '11%', left: '85%' },
  { top: '36%', left: '49%' }, { top: '35%', left: '74%' },
  { top: '46%', left: '50%' }, { top: '45%', left: '61%' },
  { top: '47%', left: '70%' }, { top: '53%', left: '66%' },
  { top: '53%', left: '83%' }, { top: '60%', left: '47%' },
  { top: '59%', left: '54%' }, { top: '61%', left: '72%' },
  { top: '65%', left: '49%' }, { top: '66%', left: '64%' },
  { top: '70%', left: '54%' }, { top: '76%', left: '61%' },
  { top: '82%', left: '58%' }, { top: '87%', left: '43%' },
  { top: '87%', left: '50%' }, { top: '88%', left: '57%' },
  { top: '92%', left: '49%' },
]

function Pin({ top, left }: { top: string; left: string }) {
  return (
    <span
      className="absolute -translate-x-1/2 -translate-y-1/2 w-3 h-3 rounded-full bg-brand shadow-md ring-2 ring-white"
      style={{ top, left }}
    />
  )
}

function ListingCard({ l }: { l: typeof LISTINGS[number] }) {
  return (
    <Link href={l.href} className={`block p-3 ${l.featured ? 'bg-raised border-b border-brand/20' : 'border-b border-line/5'} hover:bg-sunken`}>
      <div className="flex gap-3">
        <div className="w-12 h-12 rounded-lg bg-gradient-to-br from-[#2a2722] to-[#0f0d0b] flex-shrink-0 flex items-center justify-center text-lg">🍜</div>
        <div className="flex-1 min-w-0">
          {l.featured && (
            <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-[#F4C430]/25 text-[#9a6b00] text-[9px] font-bold uppercase tracking-wide mb-1">
              👑 Featured
            </span>
          )}
          <div className="font-bold text-sm text-ink truncate">{l.name}</div>
          <div className="text-[11px] text-ink-soft">{l.city}</div>
          <div className="flex items-center gap-1.5 text-[11px] mt-0.5">
            <span className="text-[#F4C430]">★</span>
            <span className="font-semibold text-ink">{l.rating}</span>
            <span className="text-ink-soft">({l.reviews})</span>
            {l.price && <span className="text-ink-soft">{l.price}</span>}
          </div>
        </div>
        <Heart className="w-4 h-4 text-[#C9C4BD] flex-shrink-0" />
      </div>
      <p className="text-[10px] text-ink-soft mt-2 pl-[60px]">Open listing</p>
    </Link>
  )
}

export default function SearchMapShowcase() {
  const { restaurants: restaurantCount } = getSiteStats()
  return (
    <section className="bg-sunken">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12">
        <div className="mb-8">
          <p className="text-brand-ink text-xs font-semibold uppercase tracking-widest mb-1">Map preview</p>
          <h2 className="font-serif text-2xl sm:text-3xl font-bold text-ink mb-2">
            Search ramen on the map
          </h2>
          <p className="text-ink-soft text-sm max-w-xl">
            This preview uses three real listings from the directory, with the public rating stored for each one. The pins are a picture of the interface, not live results. Open the map to search by ZIP, broth, hours, and distance.
          </p>
        </div>

        {/* Search map preview card */}
        <div className="rounded-2xl border border-line/8 shadow-lg overflow-hidden bg-surface">
          {/* Top toolbar */}
          <div className="flex items-center justify-between gap-3 px-4 py-3 border-b border-line/8 bg-surface">
            <div className="flex items-center gap-2 flex-1 max-w-sm">
              <div className="flex items-center gap-2 flex-1 rounded-full border border-line/10 px-3 py-1.5">
                <MapPin className="w-3.5 h-3.5 text-brand-ink" />
                <span className="text-xs text-ink-soft">ZIP code</span>
                <span className="ml-auto text-[10px] font-bold text-white bg-brand rounded-full px-2 py-0.5">Go</span>
              </div>
              <div className="flex items-center gap-1.5 rounded-full border border-line/10 px-3 py-1.5">
                <SlidersHorizontal className="w-3.5 h-3.5 text-ink" />
                <span className="text-xs font-semibold text-ink">Filters</span>
              </div>
            </div>
            <div className="hidden sm:flex items-center gap-3">
              <span className="flex items-center gap-1.5 text-xs text-ink-soft">
                <span className="font-semibold text-ink">{restaurantCount.toLocaleString()}</span> listings in the directory
              </span>
            </div>
          </div>

          <div className="flex h-[460px]">
            {/* Sidebar */}
            <div className="w-[300px] flex-shrink-0 border-r border-line/8 flex flex-col bg-surface">
              <div className="p-3 border-b border-line/8">
                <div className="flex items-center gap-2 rounded-lg border border-line/10 px-3 py-2">
                  <Search className="w-3.5 h-3.5 text-ink-soft" />
                  <span className="text-xs text-ink-soft">Search restaurants…</span>
                </div>
                <p className="text-sm font-bold text-ink mt-3">{restaurantCount.toLocaleString()} ramen listings</p>
              </div>
              <div className="flex-1 overflow-hidden">
                {LISTINGS.map((l, i) => <ListingCard key={i} l={l} />)}
              </div>
            </div>

            {/* Map */}
            <div className="relative flex-1 bg-[#e8edd9] overflow-hidden">
              {/* faux map texture */}
              <div
                className="absolute inset-0 opacity-90"
                style={{
                  backgroundImage:
                    'linear-gradient(0deg, rgba(0,0,0,0.04) 1px, transparent 1px), linear-gradient(90deg, rgba(0,0,0,0.04) 1px, transparent 1px), radial-gradient(circle at 80% 50%, #add0e6 0%, #add0e6 22%, transparent 23%)',
                  backgroundSize: '40px 40px, 40px 40px, 100% 100%',
                }}
              />
              {/* roads */}
              <div className="absolute inset-0">
                <div className="absolute top-[30%] left-0 right-0 h-[3px] bg-[#f3c98b]/70" />
                <div className="absolute top-[55%] left-0 right-[30%] h-[3px] bg-[#f3c98b]/70" />
                <div className="absolute left-[35%] top-0 bottom-0 w-[3px] bg-[#f0a8a8]/60" />
                <div className="absolute left-[62%] top-0 bottom-0 w-[2px] bg-[#f3c98b]/60" />
              </div>

              {/* zoom controls */}
              <div className="absolute top-3 left-3 flex flex-col rounded-lg overflow-hidden shadow border border-line/10 bg-surface">
                <span className="p-1.5 border-b border-line/10"><Plus className="w-3.5 h-3.5 text-ink" /></span>
                <span className="p-1.5"><Minus className="w-3.5 h-3.5 text-ink" /></span>
              </div>

              {/* use my location */}
              <div className="absolute top-3 left-1/2 -translate-x-1/2 flex items-center gap-1.5 rounded-full bg-brand text-white text-xs font-semibold px-3 py-1.5 shadow">
                <Navigation className="w-3.5 h-3.5" /> Use my location
              </div>

              {/* satellite toggle */}
              <div className="absolute bottom-3 left-3 flex items-center gap-1.5 rounded-full bg-surface text-xs font-semibold text-ink px-3 py-1.5 shadow border border-line/10">
                <Layers className="w-3.5 h-3.5" /> Satellite
              </div>

              {/* rating pins */}
              {PIN_SPOTS.map((p, i) => <Pin key={i} {...p} />)}
            </div>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3 mt-8">
          <Link
            href="/#map"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-brand text-white text-sm font-semibold hover:bg-brand-hi transition-colors"
          >
            Open the live map →
          </Link>
          <Link
            href="/find"
            className="text-sm text-ink-soft hover:text-brand-ink transition-colors"
          >
            Browse all ramen pages →
          </Link>
        </div>
      </div>
    </section>
  )
}
