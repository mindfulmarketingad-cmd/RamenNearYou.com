import type { Metadata } from 'next'
import Link from 'next/link'
import Footer from '@/components/footer'
import SiteHeader from '@/components/site-header'
import PlusCtaButton from '@/components/plus/plus-cta-button'
import PlusRestoreForm from '@/components/plus/plus-restore-form'
import { jsonLdString } from '@/lib/json-ld'

const CANONICAL = 'https://www.ramennearyou.com/plus'
const TITLE = 'Ramen Near You Plus'

export const metadata: Metadata = {
  title: { absolute: TITLE },
  description:
    'Ramen Near You Plus is a $2.99 one-time unlock for listing filters, liked spots, the Ramen Passport, and an ad-free site.',
  robots: { index: true, follow: true },
  alternates: { canonical: CANONICAL },
  openGraph: {
    title: TITLE,
    description:
      'Unlock listing filters, liked spots, the Ramen Passport, and an ad-free Ramen Near You for $2.99 one time.',
    url: CANONICAL,
    type: 'website',
  },
}

const FAQS = [
  {
    q: 'Is Plus a subscription?',
    a: 'No. Ramen Near You Plus is a one-time $2.99 payment. There is no recurring charge.',
  },
  {
    q: 'How does restore work?',
    a: 'Use Sign in / Restore purchase and enter the email from checkout. We look up the Stripe customer for that email and confirm a paid Plus checkout session.',
  },
  {
    q: 'Which devices does Plus work on?',
    a: 'Plus unlocks in the browser you used to buy or restore. Liked spots and passport check-ins are stored on that device. Use Copy backup on My List to move them, and Restore purchase on another device.',
  },
]

const BENEFITS = [
  { title: 'All filters', body: 'Open now, rating, price, reviews, website, phone, and broth keywords from the listing data.' },
  { title: 'Liked spots list', body: 'Save shops with the heart button and review them later on My List.' },
  { title: 'Ramen Passport with badges', body: 'Check in with Tried it, track shops and states, and earn milestone badges.' },
  { title: 'No ads', body: 'Plus skips the AdSense units and the AdSense script on page load.' },
]

export default function PlusLandingPage() {
  const faqSchema = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: FAQS.map((item) => ({
      '@type': 'Question',
      name: item.q,
      acceptedAnswer: { '@type': 'Answer', text: item.a },
    })),
  }

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdString(faqSchema) }} />
      <SiteHeader />
      <main className="min-h-screen bg-surface">
        <section className="px-4 pt-10 pb-8 sm:pt-14">
          <div className="max-w-3xl mx-auto">
            <p className="text-brand-ink text-xs font-medium uppercase tracking-widest">One-time unlock</p>
            <h1 className="mt-2 font-serif text-4xl sm:text-5xl font-bold text-ink">Ramen Near You Plus</h1>
            <p className="mt-4 text-ink-soft text-base sm:text-lg leading-relaxed">
              Keep browsing every listing for free. Plus adds filters, a liked spots list, a Ramen Passport,
              and an ad-free site for $2.99, paid once.
            </p>
            <PlusCtaButton className="mt-6 inline-flex h-12 px-6 items-center justify-center rounded-full bg-brand text-white font-semibold" />
          </div>
        </section>

        <section className="px-4 py-8 bg-sunken border-y border-line/10" aria-labelledby="plus-benefits-heading">
          <div className="max-w-3xl mx-auto">
            <h2 id="plus-benefits-heading" className="font-serif text-2xl font-bold text-ink">What Plus unlocks</h2>
            <ul className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-3">
              {BENEFITS.map((item) => (
                <li key={item.title} className="rounded-2xl border border-line/10 bg-white p-4">
                  <h3 className="font-semibold text-ink">{item.title}</h3>
                  <p className="mt-1 text-sm text-ink-soft leading-relaxed">{item.body}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section className="px-4 py-10" aria-labelledby="plus-compare-heading">
          <div className="max-w-3xl mx-auto">
            <h2 id="plus-compare-heading" className="font-serif text-2xl font-bold text-ink">Free vs Plus</h2>
            <div className="mt-4 overflow-x-auto rounded-2xl border border-line/10">
              <table className="w-full text-sm text-left">
                <thead className="bg-sunken text-ink">
                  <tr>
                    <th scope="col" className="px-3 py-2 font-semibold">Feature</th>
                    <th scope="col" className="px-3 py-2 font-semibold">Free</th>
                    <th scope="col" className="px-3 py-2 font-semibold">Plus</th>
                  </tr>
                </thead>
                <tbody className="text-ink-soft">
                  <tr className="border-t border-line/10">
                    <th scope="row" className="px-3 py-2 font-medium text-ink">Listings, maps, and guides</th>
                    <td className="px-3 py-2">Included</td>
                    <td className="px-3 py-2">Included</td>
                  </tr>
                  <tr className="border-t border-line/10">
                    <th scope="row" className="px-3 py-2 font-medium text-ink">Search</th>
                    <td className="px-3 py-2">Included</td>
                    <td className="px-3 py-2">Included</td>
                  </tr>
                  <tr className="border-t border-line/10">
                    <th scope="row" className="px-3 py-2 font-medium text-ink">Filters</th>
                    <td className="px-3 py-2">Locked</td>
                    <td className="px-3 py-2">Unlocked</td>
                  </tr>
                  <tr className="border-t border-line/10">
                    <th scope="row" className="px-3 py-2 font-medium text-ink">Liked spots</th>
                    <td className="px-3 py-2">Locked</td>
                    <td className="px-3 py-2">Unlocked</td>
                  </tr>
                  <tr className="border-t border-line/10">
                    <th scope="row" className="px-3 py-2 font-medium text-ink">Ramen Passport</th>
                    <td className="px-3 py-2">Locked</td>
                    <td className="px-3 py-2">Unlocked</td>
                  </tr>
                  <tr className="border-t border-line/10">
                    <th scope="row" className="px-3 py-2 font-medium text-ink">Ads</th>
                    <td className="px-3 py-2">Shown</td>
                    <td className="px-3 py-2">Removed</td>
                  </tr>
                </tbody>
              </table>
            </div>
            <PlusCtaButton className="mt-6 inline-flex h-12 px-6 items-center justify-center rounded-full bg-brand text-white font-semibold" />
          </div>
        </section>

        <section className="px-4 py-10 bg-sunken border-y border-line/10" aria-labelledby="plus-faq-heading">
          <div className="max-w-3xl mx-auto">
            <h2 id="plus-faq-heading" className="font-serif text-2xl font-bold text-ink">FAQ</h2>
            <div className="mt-5 space-y-5">
              {FAQS.map((item) => (
                <div key={item.q}>
                  <h3 className="font-semibold text-ink">{item.q}</h3>
                  <p className="mt-1 text-ink-soft leading-relaxed">{item.a}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section id="restore" className="px-4 py-10">
          <div className="max-w-3xl mx-auto">
            <h2 className="font-serif text-2xl font-bold text-ink">Sign in / Restore purchase</h2>
            <p className="mt-2 text-sm text-ink-soft">
              Enter the email used at checkout to restore Plus on this device.
            </p>
            <PlusRestoreForm />
            <p className="mt-6 text-sm text-ink-soft leading-relaxed">
              Plus is a one-time digital unlock. If a charge was made in error, contact{' '}
              <a href="mailto:hello@ramennearyououtreach.com" className="text-brand-ink hover:underline">
                hello@ramennearyououtreach.com
              </a>{' '}
              within 14 days for a refund. Use of Plus is also covered by the{' '}
              <Link href="/terms-of-service" className="text-brand-ink hover:underline">Terms of Service</Link>.
            </p>
            <div className="mt-8">
              <PlusCtaButton className="inline-flex h-12 px-6 items-center justify-center rounded-full bg-brand text-white font-semibold" />
            </div>
          </div>
        </section>
        <Footer />
      </main>
    </>
  )
}
