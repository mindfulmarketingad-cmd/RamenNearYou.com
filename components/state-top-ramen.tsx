import { isTopRatedHighlight } from '@/lib/top-rated'
import {
  getStateTopRamen,
  stateAnchorId,
  stateTopHeading,
} from '@/lib/state-top-ramen'

export default function StateTopRamen() {
  const states = getStateTopRamen()
  const shopCount = states.reduce((sum, state) => sum + state.shops.length, 0)

  return (
    <section
      id="top-ramen-by-state"
      className="border-t border-line/10"
      aria-labelledby="top-ramen-by-state-heading"
    >
      <div className="max-w-6xl mx-auto px-4 py-12 sm:py-16">
        <h2 id="top-ramen-by-state-heading" className="font-serif text-2xl sm:text-3xl font-bold text-ink">
          Top 10 Ramen Restaurants by State
        </h2>
        <p className="mt-3 max-w-3xl text-ink-soft leading-relaxed">
          Each list ranks ramen shops in our directory by Google rating, weighted so a handful of
          reviews cannot outrank a well-reviewed shop. Jump to a state below, then use Find Ramen
          above for the closest bowls to you.
        </p>
        <p className="mt-2 text-sm text-ink-faint">
          {shopCount.toLocaleString('en-US')} shops across {states.length} states.
        </p>

        <nav className="mt-6" aria-label="Jump to a state">
          <ul className="flex flex-wrap gap-1.5">
            {states.map((state) => (
              <li key={state.code}>
                <a
                  href={`#${stateAnchorId(state.slug)}`}
                  className="inline-flex items-center justify-center min-w-9 h-8 px-2 rounded-full border border-line/15 bg-white text-xs font-semibold text-ink hover:border-brand/50 hover:text-brand-ink"
                  title={state.name}
                >
                  {state.code}
                </a>
              </li>
            ))}
          </ul>
        </nav>

        <div className="mt-8 grid items-start gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {states.map((state) => (
            <article
              key={state.code}
              id={stateAnchorId(state.slug)}
              className="scroll-mt-20 rounded-2xl border border-line/10 bg-white p-4 min-w-0"
            >
              <h3 className="font-serif text-lg font-bold text-ink leading-snug">
                {stateTopHeading(state.name, state.shops.length)}
              </h3>
              <ol className="mt-3 space-y-2">
                {state.shops.map((shop, index) => {
                  const topRated = isTopRatedHighlight(shop.rating)
                  return (
                    <li key={`${shop.name}|${shop.city}|${index}`} className="flex gap-2 min-w-0 text-sm leading-snug">
                      <span className="w-4 shrink-0 tabular-nums text-ink-faint">{index + 1}.</span>
                      <span className="min-w-0">
                        <span className="font-semibold text-ink">{shop.name}</span>
                        <span className="block text-ink-soft">
                          {shop.city}
                          {' · '}
                          <span className={topRated ? 'font-semibold text-[#8A6A12]' : 'text-ink'}>
                            {shop.rating.toFixed(1)}
                          </span>
                          {' · '}
                          {shop.reviewCount.toLocaleString('en-US')} reviews
                        </span>
                      </span>
                    </li>
                  )
                })}
              </ol>
            </article>
          ))}
        </div>
      </div>
    </section>
  )
}
