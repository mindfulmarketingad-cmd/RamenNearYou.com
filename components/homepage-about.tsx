import Link from 'next/link'
import { Utensils, MapPin, Landmark } from 'lucide-react'
import { getSiteStats } from '@/lib/restaurants'
import { CTR_UPDATED_LABEL, HOMEPAGE_CTR_LINKS } from '@/lib/ctr-pages'

const STATS_ICONS = [
  { Icon: Utensils, key: 'restaurants', label: 'restaurants tracked' },
  { Icon: MapPin, key: 'cities', label: 'cities covered' },
  { Icon: Landmark, key: 'states', label: 'states' },
] as const

// Editorial SEO section explaining what RamenNearYou is, who it's for, and
// how it helps — targets "ramen near me" and its close variants with
// substantive, first-person content rather than thin keyword stuffing.
export default function HomepageAbout() {
  const stats = getSiteStats()

  return (
    <section className="bg-surface py-14 sm:py-16">
      <div className="max-w-3xl mx-auto px-4 sm:px-6">
        <p className="text-brand-ink text-xs font-semibold uppercase tracking-widest mb-2">About RamenNearYou</p>
        <h2 className="font-serif text-2xl sm:text-3xl font-bold text-ink mb-4">
          The Fastest Way to Find Ramen Near Me
        </h2>

        {/* Real-data credibility row — same counts used in the nav/footer,
            placed here so the "About" pitch opens with proof, not just claims. */}
        <div className="flex flex-wrap items-center gap-x-6 gap-y-2 mb-6 pb-6 border-b border-line/5">
          {STATS_ICONS.map(({ Icon, key, label }) => (
            <span key={key} className="flex items-center gap-1.5 text-sm text-ink">
              <Icon className="w-4 h-4 text-brand-ink" />
              <strong className="font-semibold">{stats[key].toLocaleString()}</strong>
              <span className="text-ink-soft">{label}</span>
            </span>
          ))}
        </div>

        <p className="text-ink-deep text-[15px] leading-relaxed mb-4 pl-4 border-l-2 border-brand/30">
          RamenNearYou exists to answer one question as fast and as accurately as possible: where is the best
          bowl of ramen near me, right now? We built a live search map covering thousands of ramen
          restaurants across the United States — from tiny counter-seat shops to full ramen bars — so that
          typing &ldquo;ramen near me&rdquo; into a search engine isn&apos;t the end of your search, it&apos;s
          the beginning of a much better one. Drop in your ZIP code or tap &ldquo;Use my location,&rdquo; and
          the map instantly sorts every nearby restaurant by distance, rating, and review count, so the
          closest great bowl is always right at the top.
        </p>
        <p className="text-ink-deep text-[15px] leading-relaxed mb-4">
          What makes RamenNearYou different from a generic maps search is depth. Every listing carries real
          ratings and review counts, current hours so you know if a kitchen is actually open before you
          drive over, and broth-style tags — tonkotsu, miso, shoyu, shio, tantanmen, and more — so you can
          filter down to exactly the kind of bowl you&apos;re craving instead of scrolling through results
          that don&apos;t match what you want tonight. Craving something rich and creamy? Filter to tonkotsu.
          Want something light and clean after a big lunch? Filter to shio. Need a bowl that&apos;s still
          serving at 11pm? The Open Late filter handles that in one tap.
        </p>

        <h3 className="font-serif text-xl font-bold text-ink mt-8 mb-3 flex items-center gap-2.5">
          <span className="w-1.5 h-5 rounded-full bg-brand" />
          Who RamenNearYou Is For
        </h3>
        <p className="text-ink-deep text-[15px] leading-relaxed mb-4">
          If you&apos;re new to a city and searching &ldquo;ramen near me&rdquo; on your phone, standing
          outside a restaurant deciding whether it&apos;s worth the wait, or a longtime ramen regular hunting
          for the next great bowl in your own neighborhood, this site is built for exactly that moment. We
          also built dedicated pages for specific cravings — <Link href="/find/ramen-open-now" className="link-underline text-brand-ink font-medium">ramen open now</Link> (see <Link href="/blog/ramen-open-now" className="link-underline text-brand-ink font-medium">how open-now hours are checked</Link>),{' '}
          <Link href="/find/vegan-ramen" className="link-underline text-brand-ink font-medium">vegan ramen</Link>,{' '}
          <Link href="/find/tonkotsu-ramen" className="link-underline text-brand-ink font-medium">tonkotsu ramen</Link>, and{' '}
          <Link href="/find/ramen-delivery" className="link-underline text-brand-ink font-medium">ramen delivery</Link> — so
          you never have to wade through irrelevant results to get to the bowl you actually want.
        </p>

        <h3 className="font-serif text-xl font-bold text-ink mt-8 mb-3 flex items-center gap-2.5">
          <span className="w-1.5 h-5 rounded-full bg-brand" />
          How RamenNearYou Helps You Decide
        </h3>
        <p className="text-ink-deep text-[15px] leading-relaxed mb-4">
          A star rating is the public Google score stored with the listing, next to how many reviews that
          score comes from. RamenNearYou does not turn that number into a tasting note or a diner quote.
          Each listing also shows the address, posted hours, price range, and amenity flags on file, and
          links out to Google when you want the original reviews. Combine that with distance sorting and
          the broth, hours, and price filters, and you can narrow the map to the bowl you want tonight.
          Read <Link href="/about" className="link-underline text-brand-ink font-medium">how listings are sourced</Link> before
          you rely on a page.
        </p>
        <h3 className="font-serif text-xl font-bold text-ink mt-8 mb-3 flex items-center gap-2.5">
          <span className="w-1.5 h-5 rounded-full bg-brand" />
          Best Ramen Near Me in These Cities
        </h3>
        <p className="text-ink-deep text-[15px] leading-relaxed mb-3">
          {CTR_UPDATED_LABEL}. These guides answer &ldquo;best ramen near me&rdquo; with the restaurants we
          actually track, including ratings and posted hours where we have them.
        </p>
        <ul className="flex flex-col gap-2 mb-6">
          {HOMEPAGE_CTR_LINKS.map((l) => (
            <li key={l.href}>
              <Link href={l.href} className="link-underline text-brand-ink font-medium">{l.label}</Link>
            </li>
          ))}
        </ul>
        <p className="text-ink-deep text-[15px] leading-relaxed">
          Ready to find your next bowl? <Link href="/find" className="link-underline text-brand-ink font-semibold">Search ramen near you</Link> or{' '}
          <Link href="/cities" className="link-underline text-brand-ink font-semibold">browse every city and state</Link> in
          our directory.
        </p>
      </div>
    </section>
  )
}
