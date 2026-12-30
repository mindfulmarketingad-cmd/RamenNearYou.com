import type { Metadata } from 'next'
import Footer from '@/components/footer'
import SiteHeader from '@/components/site-header'
import PlusMyListClient from '@/components/plus/plus-my-list-client'

export const metadata: Metadata = {
  title: { absolute: 'My List | Ramen Near You Plus' },
  description: 'Liked ramen spots saved with Ramen Near You Plus.',
  robots: { index: false, follow: false },
  alternates: { canonical: 'https://www.ramennearyou.com/plus/my-list' },
}

export default function PlusMyListPage() {
  return (
    <>
      <SiteHeader />
      <main className="min-h-screen bg-surface px-4 py-10">
        <div className="max-w-3xl mx-auto">
          <h1 className="font-serif text-3xl sm:text-4xl font-bold text-ink">My List</h1>
          <PlusMyListClient />
        </div>
      </main>
      <Footer />
    </>
  )
}
