import Link from 'next/link'
import Image from 'next/image'
import { Instagram, Facebook, Twitter, Utensils, MapPin, Landmark } from 'lucide-react'
import { getSiteStats } from '@/lib/restaurants'
import { SUPPORT_TIP_URL } from '@/lib/paid-listings'
import AdUnit from '@/components/ads/ad-unit'

const SOCIAL_LINKS = [
  { label: 'Instagram', href: 'https://instagram.com/ramennearyou', Icon: Instagram },
  { label: 'Facebook', href: 'https://facebook.com/ramennearyou', Icon: Facebook },
  { label: 'Twitter', href: 'https://twitter.com/ramennearyou', Icon: Twitter },
]

const footerLinks = {
  'This site': [
    { label: 'Find ramen', href: '/' },
    { label: 'Ramen map', href: '/map' },
    { label: 'Plus', href: '/plus' },
    { label: 'Blog', href: '/blog' },
    { label: 'About', href: '/about' },
    { label: 'Contact', href: '/contact' },
    { label: 'Disclaimer', href: '/disclaimer' },
    { label: 'Affiliate Disclosure', href: '/affiliate-disclosure' },
    { label: 'Privacy Policy', href: '/privacy-policy' },
    { label: 'Terms of Service', href: '/terms-of-service' },
  ],
}

const STATS_ICONS = [
  { Icon: Utensils, key: 'restaurants', label: 'Ramen Restaurants Listed' },
  { Icon: MapPin, key: 'cities', label: 'Cities Covered' },
  { Icon: Landmark, key: 'states', label: 'States' },
] as const

export default function Footer() {
  // Real dataset counts — same source as everywhere else on the site, just
  // surfaced here as a quick "by the numbers" credibility strip.
  const stats = getSiteStats()

  return (
    <>
    <div className="max-w-4xl mx-auto px-4 sm:px-6">
      <AdUnit placement="footer" />
    </div>
    <footer id="footer" className="bg-sunken border-t border-line/5 relative">
      {/* Thin copper accent line — a small signature so the footer doesn't
          just look like the page ran out of content. */}
      <div className="h-[3px] bg-gradient-to-r from-transparent via-brand to-transparent opacity-60" />

      {/* By-the-numbers trust strip */}
      <div className="border-b border-line/5">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 grid grid-cols-3 gap-4 sm:gap-8">
          {STATS_ICONS.map(({ Icon, key, label }) => (
            <div key={key} className="flex flex-col sm:flex-row items-center sm:items-center gap-2 sm:gap-3 text-center sm:text-left">
              <span className="w-10 h-10 rounded-full bg-brand/10 flex items-center justify-center shrink-0">
                <Icon className="w-5 h-5 text-brand-ink" />
              </span>
              <div>
                <p className="font-serif text-xl sm:text-2xl font-bold text-ink leading-none">
                  {stats[key].toLocaleString()}
                </p>
                <p className="text-ink-soft text-[11px] sm:text-xs mt-1">{label}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-10">
          {/* Brand column */}
          <div className="lg:col-span-1">
            <Link href="/" className="flex items-center gap-2 group mb-4">
              <Image src="/ramen-bowl.svg" alt="RamenNearYou" width={32} height={32} className="flex-shrink-0" />
              <span className="font-serif text-base font-bold text-ink">RamenNearYou</span>
            </Link>
            <p className="text-ink-soft text-sm leading-relaxed">
              Search ramen restaurants by city, ZIP, neighborhood, or name. Ratings, hours, and directions on one page.
            </p>
            <a href="mailto:hello@ramennearyououtreach.com" className="inline-block mt-3 text-xs text-brand-ink hover:underline">
              hello@ramennearyououtreach.com
            </a>
            <div className="flex items-center gap-3 mt-4">
              {SOCIAL_LINKS.map(({ label, href, Icon }) => (
                <a
                  key={label}
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={label}
                  className="w-9 h-9 flex items-center justify-center rounded-full border border-line/10 text-ink-soft hover:text-white hover:bg-brand hover:border-brand hover:-translate-y-0.5 transition-all"
                >
                  <Icon className="w-4 h-4" />
                </a>
              ))}
            </div>
          </div>

          {/* Link columns */}
          {Object.entries(footerLinks).map(([category, links]) => (
            <div key={category}>
              <h4 className="text-ink text-sm font-semibold mb-4 pb-2 border-b-2 border-brand/25 inline-block">
                {category}
              </h4>
              <ul className="space-y-2.5 mt-2">
                {links.map((link) => (
                  <li key={link.label}>
                    <Link
                      href={link.href}
                      className="link-underline text-ink-soft text-sm hover:text-ink transition-colors"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        {/* Bottom bar */}
        <div className="mt-10 pt-6 border-t border-line/5 flex flex-col items-center gap-5 text-ink-soft text-xs">
          <div className="flex flex-wrap items-center justify-center gap-4">
            <Link href="/" className="hover:text-ink transition-colors">Home</Link>
            <Link href="/map" className="hover:text-ink transition-colors">Map</Link>
            <Link href="/plus" className="hover:text-ink transition-colors">Plus</Link>
            <Link href="/blog" className="hover:text-ink transition-colors">Blog</Link>
            <Link href="/about" className="hover:text-ink transition-colors">About</Link>
            <Link href="/contact" className="hover:text-ink transition-colors">Contact</Link>
            <Link href="/disclaimer" className="hover:text-ink transition-colors">Disclaimer</Link>
            <Link href="/affiliate-disclosure" className="hover:text-ink transition-colors">Affiliate Disclosure</Link>
            <Link href="/privacy-policy" className="hover:text-ink transition-colors">Privacy</Link>
            <Link href="/terms-of-service" className="hover:text-ink transition-colors">Terms</Link>
            <a href="/sitemap.xml" className="hover:text-ink transition-colors">Sitemap</a>
            <a href={SUPPORT_TIP_URL} target="_blank" rel="noopener" className="hover:text-ink transition-colors">Support RamenNearYou</a>
          </div>
          <p className="text-center">&copy; {new Date().getFullYear()} RamenNearYou. All rights reserved.</p>
          <div className="flex items-center justify-center gap-3">
            {SOCIAL_LINKS.map(({ label, href, Icon }) => (
              <a
                key={label}
                href={href}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={label}
                className="w-9 h-9 flex items-center justify-center rounded-full border border-line/10 text-ink-soft hover:text-white hover:bg-brand hover:border-brand transition-colors"
              >
                <Icon className="w-4 h-4" />
              </a>
            ))}
          </div>
        </div>
      </div>
    </footer>
    </>
  )
}
