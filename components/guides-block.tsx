import Link from 'next/link'

export const HOME_GUIDES = [
  {
    href: '/blog/best-ramen-bowls-and-spoon-sets',
    title: 'Best Ramen Bowls and Spoon Sets',
    blurb: 'How to choose bowl size, material, and a spoon that actually works with hot broth.',
  },
  {
    href: '/blog/best-instant-ramen-to-buy-online',
    title: 'Best Instant Ramen to Buy Online',
    blurb: 'What to look for in packs, cups, and variety boxes before you order noodles online.',
  },
  {
    href: '/blog/ramen-at-home-starter-kit',
    title: 'Ramen at Home Starter Kit',
    blurb: 'A practical pantry and tool list for cooking a complete bowl after a restaurant visit.',
  },
] as const

export default function GuidesBlock({
  heading = 'Guides',
  intro = 'Buying and cooking guides for bowls, spoons, instant noodles, and a home ramen setup.',
}: {
  heading?: string
  intro?: string
}) {
  return (
    <section className="mt-10" aria-labelledby="guides-heading">
      <h2 id="guides-heading" className="font-serif text-2xl font-bold text-ink">
        {heading}
      </h2>
      <p className="mt-2 text-sm text-ink-soft leading-relaxed">{intro}</p>
      <ul className="mt-4 grid gap-3">
        {HOME_GUIDES.map((guide) => (
          <li key={guide.href} className="rounded-2xl border border-line/10 bg-white p-4">
            <Link href={guide.href} className="font-semibold text-ink hover:text-brand-ink hover:underline">
              {guide.title}
            </Link>
            <p className="mt-1 text-sm text-ink-soft leading-relaxed">{guide.blurb}</p>
          </li>
        ))}
      </ul>
      <p className="mt-3 text-sm">
        <Link href="/blog" className="text-brand-ink hover:underline">
          Browse the ramen blog
        </Link>
      </p>
    </section>
  )
}
