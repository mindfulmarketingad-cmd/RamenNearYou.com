import SiteHeader from '@/components/site-header'
import Footer from '@/components/footer'
import type { Metadata } from 'next'
import Link from 'next/link'

export const metadata: Metadata = {
  title: 'Affiliate Disclosure',
  description:
    'How RamenNearYou uses Amazon Associates and other affiliate links, and how those links relate to ads and editorial content.',
  robots: { index: true, follow: true },
  alternates: { canonical: 'https://www.ramennearyou.com/affiliate-disclosure' },
}

export default function AffiliateDisclosurePage() {
  const lastUpdated = 'December 30, 2026'

  return (
    <main className="min-h-screen bg-surface">
      <SiteHeader />

      <section className="pt-28 pb-16 px-4 sm:px-6 lg:px-8">
        <div className="max-w-3xl mx-auto">
          <p className="text-brand-ink text-xs font-medium uppercase tracking-widest mb-3">Legal</p>
          <h1 className="font-serif text-4xl sm:text-5xl font-bold text-ink mb-3">Affiliate Disclosure</h1>
          <p className="text-ink-soft text-sm mb-12">Last updated: {lastUpdated}</p>

          <div className="prose prose-invert max-w-none space-y-10 text-ink-soft leading-relaxed">
            <section>
              <h2 className="text-ink text-xl font-semibold mb-3">Amazon Associates</h2>
              <p>
                As an Amazon Associate we earn from qualifying purchases. Some links on RamenNearYou are affiliate
                links. If you click an Amazon link and buy a qualifying product, we may earn a commission at no extra
                cost to you.
              </p>
            </section>

            <section>
              <h2 className="text-ink text-xl font-semibold mb-3">Other affiliate links</h2>
              <p>
                Some pages also include Stay22 links for places to stay near a restaurant. If you book through those
                links, we may earn a commission at no extra cost to you. Affiliate links are marked with sponsored
                and nofollow attributes.
              </p>
            </section>

            <section>
              <h2 className="text-ink text-xl font-semibold mb-3">Editorial independence</h2>
              <p>
                Affiliate relationships do not change the restaurant facts on listing pages. Buying guides describe
                product categories and what to look for. Prices, availability, and product details can change on the
                retailer site, so check the current listing before you buy.
              </p>
            </section>

            <section>
              <h2 className="text-ink text-xl font-semibold mb-3">Advertising</h2>
              <p>
                The site also displays ads, including ads served by Google AdSense. Ads are separate from affiliate
                links and are not endorsements of the advertised products. See the{' '}
                <Link href="/disclaimer" className="text-brand-ink hover:underline">
                  disclaimer
                </Link>{' '}
                and{' '}
                <Link href="/privacy-policy" className="text-brand-ink hover:underline">
                  privacy policy
                </Link>{' '}
                for more information.
              </p>
            </section>

            <section>
              <h2 className="text-ink text-xl font-semibold mb-3">Contact</h2>
              <p>
                Questions about this disclosure can be sent to{' '}
                <a href="mailto:hello@ramennearyououtreach.com" className="text-brand-ink hover:underline">
                  hello@ramennearyououtreach.com
                </a>
                .
              </p>
            </section>
          </div>
        </div>
      </section>

      <Footer />
    </main>
  )
}
