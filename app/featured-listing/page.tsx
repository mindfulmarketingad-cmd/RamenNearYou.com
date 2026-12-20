import Link from 'next/link'
import { Crown } from 'lucide-react'
import Navbar from '@/components/navbar'
import Footer from '@/components/footer'
import ListingPlans from '@/components/listing-plans'
import { CLAIM_PLAN } from '@/lib/paid-listings'

export const metadata = {
  title: 'Claim & Verify Your Listing | Ramen Near You',
  description:
    `Claim and verify your ramen restaurant for ${CLAIM_PLAN.price}/${CLAIM_PLAN.period}. Includes a Verified Owner badge, a gold crown pin on the maps, and Featured placement at the top of your city and state pages.`,
  alternates: { canonical: 'https://www.ramennearyou.com/featured-listing' },
}

export default function FeaturedListingPage() {
  return (
    <main className="min-h-screen bg-surface">
      <Navbar />
      <div className="max-w-3xl mx-auto px-4 sm:px-6 pt-28 pb-20">
        <div className="text-center mb-10">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-500/10 border border-amber-500/20 mb-4">
            <Crown className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
            <span className="text-amber-600 dark:text-amber-400 text-xs font-medium uppercase tracking-widest">
              For restaurant owners
            </span>
          </div>
          <h1 className="font-serif text-4xl sm:text-5xl font-bold text-ink mb-4">
            Claim your listing
          </h1>
          <p className="text-ink-soft leading-relaxed">
            {CLAIM_PLAN.price}/{CLAIM_PLAN.period} includes the owner dashboard, listing analytics, a Verified Owner badge,
            an ad-free listing page, and Featured placement labelled Featured / Sponsored: a gold crown pin on the maps,
            the top of your city page, and the top of your state page.
          </p>
        </div>
        <ListingPlans cardBg="bg-surface" />
        <p className="text-center text-sm text-ink-soft mt-8">
          <Link href="/claim-your-listing" className="text-brand-ink font-semibold hover:underline">Find your restaurant and claim it</Link>
        </p>
      </div>
      <Footer />
    </main>
  )
}
