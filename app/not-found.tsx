import Link from 'next/link'
import Footer from '@/components/footer'
import SiteHeader from '@/components/site-header'

export default function NotFound() {
  return (
    <main className="min-h-screen bg-surface">
      <SiteHeader />
      <section className="max-w-xl mx-auto px-4 py-24 text-center">
        <p className="font-serif text-6xl font-bold text-brand">404</p>
        <h1 className="mt-4 font-serif text-3xl font-bold text-ink">That page is not here</h1>
        <p className="mt-3 text-ink-soft">
          Restaurant, city, and state pages now live in the search on the homepage.
        </p>
        <Link href="/" className="inline-flex mt-8 h-12 px-6 items-center rounded-full bg-brand text-white font-semibold">
          Find ramen
        </Link>
      </section>
      <Footer />
    </main>
  )
}
