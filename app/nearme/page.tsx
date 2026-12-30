import type { Metadata } from 'next'
import FinderResults from '@/components/finder-results'
import Footer from '@/components/footer'
import SiteHeader from '@/components/site-header'

const HOME = 'https://www.ramennearyou.com'

export const metadata: Metadata = {
  title: { absolute: 'Nearby ramen' },
  description:
    'Closest ramen shops for your location, ZIP code, or city. Filter by style, hours, and rating, then open a card for directions.',
  robots: { index: false, follow: true },
  alternates: { canonical: HOME },
}

export default function NearMePage() {
  return (
    <>
      <SiteHeader />
      <main className="bg-surface min-h-screen overflow-x-clip">
        <FinderResults />
        <Footer />
      </main>
    </>
  )
}
