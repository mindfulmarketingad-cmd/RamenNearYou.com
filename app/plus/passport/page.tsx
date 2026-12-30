import type { Metadata } from 'next'
import Footer from '@/components/footer'
import SiteHeader from '@/components/site-header'
import PlusPassportClient from '@/components/plus/plus-passport-client'

export const metadata: Metadata = {
  title: { absolute: 'Ramen Passport | Ramen Near You Plus' },
  description: 'Track ramen shops you have tried with Ramen Near You Plus.',
  robots: { index: false, follow: false },
  alternates: { canonical: 'https://www.ramennearyou.com/plus/passport' },
}

export default function PlusPassportPage() {
  return (
    <>
      <SiteHeader />
      <main className="min-h-screen bg-surface px-4 py-10">
        <div className="max-w-3xl mx-auto">
          <h1 className="font-serif text-3xl sm:text-4xl font-bold text-ink">Ramen Passport</h1>
          <PlusPassportClient />
        </div>
      </main>
      <Footer />
    </>
  )
}
