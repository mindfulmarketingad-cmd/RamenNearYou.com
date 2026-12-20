import Navbar from '@/components/navbar'
import Footer from '@/components/footer'
import { CheckCircle2, Zap, ShieldCheck, BarChart3 } from 'lucide-react'
import ListingPlans from '@/components/listing-plans'
import Link from 'next/link'
import ClaimSearch from './claim-search'
import RecentlyClaimed from './recently-claimed'
import { CLAIM_PLAN } from '@/lib/paid-listings'

export const metadata = {
  title: 'Claim & Verify Your Restaurant Listing | Ramen Near You',
  description: `Claim and verify your restaurant on RamenNearYou for ${CLAIM_PLAN.price}/${CLAIM_PLAN.period}. Verified Owner badge, owner dashboard, listing edits, a gold crown pin on the maps, and Featured placement at the top of your city and state pages.`,
  alternates: { canonical: 'https://www.ramennearyou.com/claim-your-listing' },
}

const BENEFITS = [
  'Verified Owner badge on your listing page and on city / directory cards',
  'Featured placement at the top of your city page and your state page, labelled Featured, plus a gold crown pin on the maps',
  'Owner dashboard: edit hours, phone, website, menu link, online ordering link, and description',
  'Ad-free listing page, with prominent Menu, Order, and Website buttons when those links are on file',
  'Listing analytics: page views, call taps, direction taps, and review clicks',
]

const STEPS = [
  { title: 'Search your restaurant', text: 'Type your name and tap it from the list. If you opened this page from your listing, it is already selected.' },
  { title: 'Sign in with your email', text: 'We email you a sign-in link — no password. Use your restaurant\'s email address if you have one.' },
  { title: 'Subscribe', text: `Pay ${CLAIM_PLAN.price}/${CLAIM_PLAN.period} at checkout. You're verified as soon as payment clears, and we email you a link to your dashboard.` },
]

const CLAIM_FAQS = [
  {
    q: 'Does this site actually get traffic?',
    a: 'Yes — and you don\'t have to take our word for it. Our traffic numbers are public and live at /dashboard: sessions, unique visitors, searches, and how many people tapped call, directions, or reviews on a listing. Check it before you claim.',
  },
  {
    q: 'How long does verification take?',
    a: `Right after checkout. You sign in, pay ${CLAIM_PLAN.price}/${CLAIM_PLAN.period}, and the listing is verified on the spot. We email you a link to the owner dashboard. Edits to hours and description show up with the next daily site update; the verified badge is live immediately.`,
  },
  {
    q: 'What if my restaurant isn\'t in the search?',
    a: 'Use the form on this page to submit your restaurant name and address. We\'ll add it to the directory so you can claim it.',
  },
  {
    q: `What does the ${CLAIM_PLAN.price}/${CLAIM_PLAN.period} include?`,
    a: 'The owner dashboard and listing analytics, a Verified Owner badge, edits to your hours and listing details, an ad-free listing page, and Featured placement labelled Featured / Sponsored: a gold crown pin on the maps, the top of your city page, and the top of your state page. Yearly, cancel anytime.',
  },
  {
    q: 'What happens if I don\'t claim my listing?',
    a: 'Your listing stays up, but it shows whatever public data we have — which may be wrong hours, an old photo, or a missing menu. Claiming is the only way to control what diners see.',
  },
]

export default function ClaimYourListingPage() {
  return (
    <main className="min-h-screen bg-sunken">
      <Navbar />
      <div className="max-w-xl mx-auto px-4 sm:px-6 pt-24 pb-20">
        <div className="text-center mb-6">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-brand/10 border border-brand/20 mb-3">
            <span className="text-brand-ink text-xs font-medium uppercase tracking-widest">For Restaurant Owners</span>
          </div>
          <h1 className="font-serif text-3xl sm:text-4xl font-bold text-ink mb-2">
            Claim &amp; Verify Your Listing
          </h1>
          <p className="text-ink-soft text-sm leading-relaxed max-w-md mx-auto">
            Thousands of diners use RamenNearYou to decide where to eat tonight.
            Put <strong className="text-ink">your</strong> hours, menu, and ordering links in front of them —
            and get found first. <strong className="text-ink">{CLAIM_PLAN.price}/{CLAIM_PLAN.period}</strong>.
          </p>

          <div className="flex flex-wrap items-center justify-center gap-2 mt-4">
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-surface border border-line/8 text-ink text-xs font-semibold">
              <ShieldCheck className="w-3.5 h-3.5 text-brand-ink" /> Verified Owner badge
            </span>
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-surface border border-line/8 text-ink text-xs font-semibold">
              <Zap className="w-3.5 h-3.5 text-brand-ink" /> {CLAIM_PLAN.price}/{CLAIM_PLAN.periodShort}
            </span>
          </div>
        </div>

        <ClaimSearch />

        <div id="plans" className="mt-6 scroll-mt-24">
          <ListingPlans cardBg="bg-surface" />
        </div>

        <div className="mt-6 bg-surface rounded-2xl border border-line/8 p-6 sm:p-8">
          <h2 className="font-serif text-xl font-bold text-ink mb-4">What a Verified listing gets you</h2>
          <ul className="space-y-3">
            {BENEFITS.map((text) => (
              <li key={text} className="flex items-start gap-3 text-sm text-ink">
                <CheckCircle2 className="w-4 h-4 text-brand-ink shrink-0 mt-0.5" />
                {text}
              </li>
            ))}
          </ul>
        </div>

        <div className="mt-6 bg-surface rounded-2xl border border-line/8 p-6 sm:p-8">
          <h2 className="font-serif text-xl font-bold text-ink mb-1">How it works</h2>
          <p className="text-ink-soft text-sm mb-5">{CLAIM_PLAN.price}/{CLAIM_PLAN.period}. No password to remember.</p>
          <ol className="space-y-5">
            {STEPS.map((step, i) => (
              <li key={step.title} className="flex items-start gap-4">
                <span className="flex items-center justify-center w-7 h-7 rounded-full bg-brand text-white text-sm font-bold shrink-0">
                  {i + 1}
                </span>
                <div>
                  <p className="text-sm font-semibold text-ink">{step.title}</p>
                  <p className="text-sm text-ink-soft leading-relaxed">{step.text}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>

        <div className="mt-6 bg-surface rounded-2xl border border-line/8 p-6 sm:p-8">
          <div className="flex items-start gap-3">
            <div className="w-9 h-9 rounded-lg bg-brand/15 flex items-center justify-center shrink-0">
              <BarChart3 className="w-5 h-5 text-brand-ink" />
            </div>
            <div className="min-w-0">
              <h2 className="font-serif text-xl font-bold text-ink mb-1.5">
                See our traffic first
              </h2>
              <p className="text-ink-soft text-sm leading-relaxed mb-4">
                Restaurant owners can view this site&apos;s analytics at{' '}
                <Link href="/dashboard" className="text-brand-ink font-semibold hover:underline">
                  /dashboard
                </Link>
                . It&apos;s public and updates in real time — sessions, unique visitors, on-site searches,
                and how many diners tapped call, directions, or reviews. No sign-in required.
              </p>
              <Link
                href="/dashboard"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-none bg-brand hover:bg-brand-ink text-white text-sm font-bold transition-colors"
              >
                <BarChart3 className="w-4 h-4" /> View Site Analytics
              </Link>
            </div>
          </div>
        </div>

        <div className="mt-6 bg-surface rounded-2xl border border-line/8 p-6 sm:p-8">
          <h2 className="font-serif text-xl font-bold text-ink mb-1">Frequently asked questions</h2>
          <p className="text-ink-soft text-sm mb-5">Everything owners usually ask before claiming.</p>
          <div className="space-y-2.5">
            {CLAIM_FAQS.map(({ q, a }) => (
              <details key={q} className="group border border-line/8 rounded-xl overflow-hidden">
                <summary className="flex items-center justify-between gap-3 px-4 py-3.5 cursor-pointer font-semibold text-sm text-ink list-none">
                  {q}
                  <span className="text-brand-ink shrink-0 group-open:rotate-45 transition-transform">+</span>
                </summary>
                <p className="px-4 pb-4 text-sm text-ink-soft leading-relaxed">{a}</p>
              </details>
            ))}
          </div>
        </div>

        <p className="text-center text-xs text-ink-soft/70 mt-6">
          Unclaimed listings show whatever public data we have — claiming is the only way to control it.
        </p>

        <RecentlyClaimed />
      </div>
      <Footer />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            '@context': 'https://schema.org',
            '@type': 'FAQPage',
            mainEntity: CLAIM_FAQS.map(({ q, a }) => ({
              '@type': 'Question',
              name: q,
              acceptedAnswer: { '@type': 'Answer', text: a },
            })),
          }),
        }}
      />
    </main>
  )
}
