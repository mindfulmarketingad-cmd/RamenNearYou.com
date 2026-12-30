import type { Metadata } from 'next'
import Footer from '@/components/footer'
import SiteHeader from '@/components/site-header'
import PlusUnlockClient from '@/components/plus/plus-unlock-client'

export const metadata: Metadata = {
  title: { absolute: 'Unlock Ramen Near You Plus' },
  description: 'Finish unlocking Ramen Near You Plus after checkout.',
  robots: { index: false, follow: false },
  alternates: { canonical: 'https://www.ramennearyou.com/plus/unlock' },
}

export default function PlusUnlockPage() {
  return (
    <>
      <SiteHeader />
      <main className="min-h-screen bg-surface px-4 py-12">
        <div className="max-w-lg mx-auto">
          <h1 className="font-serif text-3xl font-bold text-ink">Unlocking Plus</h1>
          <PlusUnlockClient />
        </div>
      </main>
      <Footer />
    </>
  )
}
