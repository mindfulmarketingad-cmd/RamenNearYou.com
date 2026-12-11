import Navbar from '@/components/navbar'
import Footer from '@/components/footer'
import Link from 'next/link'
import Image from 'next/image'
import { MapPin, Star, Utensils, Phone } from 'lucide-react'
import type { Metadata } from 'next'
import { getSiteStats } from '@/lib/restaurants'

export const metadata: Metadata = {
  title: 'About RamenNearYou',
  description: 'Who runs RamenNearYou, where listing facts come from, and how to correct a restaurant page. Contact hello@ramennearyououtreach.com.',
  alternates: { canonical: 'https://www.ramennearyou.com/about' },
}

export default function AboutPage() {
  const stats = getSiteStats()
  return (
    <main className="min-h-screen bg-surface">
      <Navbar />

      {/* Hero */}
      <section className="pt-28 pb-16 px-4 sm:px-6 lg:px-8 bg-sunken border-b border-line/5">
        <div className="max-w-4xl mx-auto text-center">
          <p className="text-brand-ink text-xs font-medium uppercase tracking-widest mb-3">Our Story</p>
          <h1 className="font-serif text-4xl sm:text-5xl font-bold text-ink mb-5">
            The Ramen Directory Built for Ramen Lovers
          </h1>
          <p className="text-ink-soft text-lg leading-relaxed max-w-2xl mx-auto">
            RamenNearYou is a directory of ramen restaurants in the United States. It lists public business
            facts — address, hours, price range, and Google&apos;s star rating — so you can compare shops
            before you go.
          </p>
        </div>
      </section>

      {/* Journey content selector: in-content ads are auto-placed between
          these full-width sections (no sidebar: each is a full-bleed band). */}
      <div id="page-list-view">
      {/* Meet the author */}
      <section className="py-16 px-4 sm:px-6 lg:px-8">
        <div className="max-w-4xl mx-auto">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-10 items-center">
            <div className="relative aspect-[3/2] rounded-2xl overflow-hidden border border-line/5 shadow-sm">
              <Image
                src="/images/john-jackson.jpg"
                alt="John Jackson, founder of RamenNearYou"
                fill
                sizes="(max-width: 768px) 100vw, 50vw"
                className="object-cover"
                priority
              />
            </div>
            <div>
              <p className="text-brand-ink text-xs font-medium uppercase tracking-widest mb-3">Meet the Author</p>
              <h2 className="font-serif text-3xl font-bold text-ink mb-4">
                Hi, I&apos;m John Jackson
              </h2>
              <p className="text-ink-soft leading-relaxed mb-4">
                I run RamenNearYou. The site started because finding a bowl in a new city meant scrolling a
                generic map with no hours and no way to filter by broth.
              </p>
              <p className="text-ink-soft leading-relaxed">
                I maintain the directory and the practical guides. I do not visit every restaurant, and the
                site does not publish diner quotes, star ratings, or shop names that are not in the listing
                data. If a page is about a specific restaurant, the facts on it come from that record.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Mission */}
      <section className="py-16 px-4 sm:px-6 lg:px-8">
        <div className="max-w-4xl mx-auto">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-12 items-center">
            <div>
              <p className="text-brand-ink text-xs font-medium uppercase tracking-widest mb-3">Our Mission</p>
              <h2 className="font-serif text-3xl font-bold text-ink mb-4">
                Every city has great ramen. We help you find it.
              </h2>
              <p className="text-ink-soft leading-relaxed mb-4">
                To me, ramen is more than a meal — it&apos;s an experience. Whether you&apos;re chasing a perfectly rich tonkotsu
                broth, a spicy tantanmen that hits every note, or a vegan bowl that surprises you at every sip,
                the right bowl is out there.
              </p>
              <p className="text-ink-soft leading-relaxed">
                Listings are organized by city, state, and the details on file — broth words that appear in
                the restaurant&apos;s own listing text, amenities, price range, and the public Google rating.
                The map and filters use those same fields.
              </p>
            </div>
            <div className="grid grid-cols-2 gap-4">
              {[
                { icon: MapPin, label: 'Cities Covered', value: stats.cities.toLocaleString() },
                { icon: Utensils, label: 'Restaurants Listed', value: stats.restaurants.toLocaleString() },
                { icon: Star, label: 'States', value: stats.states.toLocaleString() },
                { icon: Phone, label: 'Corrections', value: 'Email us' },
              ].map(({ icon: Icon, label, value }) => (
                <div key={label} className="bg-sunken rounded-xl border border-line/5 p-5 text-center">
                  <Icon className="w-6 h-6 text-brand-ink mx-auto mb-2" />
                  <p className="text-ink font-bold text-xl font-serif">{value}</p>
                  <p className="text-ink-soft text-xs mt-1">{label}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* How it works */}
      <section className="py-16 px-4 sm:px-6 lg:px-8 bg-sunken border-y border-line/5">
        <div className="max-w-4xl mx-auto">
          <p className="text-brand-ink text-xs font-medium uppercase tracking-widest mb-3 text-center">How It Works</p>
          <h2 className="font-serif text-3xl font-bold text-ink mb-10 text-center">
            Finding great ramen near you is simple
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-8">
            {[
              {
                step: '01',
                title: 'Search by City or Broth',
                description: 'Browse our directory by city, or filter by broth type — tonkotsu, miso, shoyu, spicy, vegan, and more.',
              },
              {
                step: '02',
                title: 'Read Real Details',
                description: 'Each listing includes ratings, address, amenities, phone number, and the distance from your location.',
              },
              {
                step: '03',
                title: 'Find Your Bowl',
                description: 'Open the listing for the address, posted hours, and the public Google rating. Owners can claim a listing to correct those details.',
              },
            ].map(({ step, title, description }) => (
              <div key={step} className="flex flex-col gap-3">
                <span className="text-brand-ink font-serif text-4xl font-bold opacity-60">{step}</span>
                <h3 className="text-ink font-semibold text-lg">{title}</h3>
                <p className="text-ink-soft text-sm leading-relaxed">{description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Data disclaimer */}
      <section className="py-16 px-4 sm:px-6 lg:px-8">
        <div className="max-w-4xl mx-auto">
          <p className="text-brand-ink text-xs font-medium uppercase tracking-widest mb-3">How listings are sourced and updated</p>
          <h2 className="font-serif text-3xl font-bold text-ink mb-4">Editorial policy</h2>
          <div className="space-y-4 text-ink-soft leading-relaxed">
            <p>
              Restaurant name, street address, phone, website, hours, price range, photos, and the star
              rating with its review count come from public business records, including Google place data.
              When a listing has a description from that source, the page shows it. When it does not, the
              page summarizes only the fields on file — it does not invent a menu, a broth program, or a visit.
            </p>
            <p>
              Google ratings are reported as Google ratings. RamenNearYou does not create reviewer names,
              quotes, or scores for taste, noodles, or value. Older pages that did that have been taken down
              or replaced with this policy.
            </p>
            <p>
              Hours and menus change. Confirm with the restaurant before you go. To report a wrong address,
              a closure, or any other error, email{' '}
              <a href="mailto:hello@ramennearyououtreach.com" className="text-brand-ink hover:underline">hello@ramennearyououtreach.com</a>.
              That is the public contact for the directory.
            </p>
            <p>
              Owners who want a verified badge and the ability to edit hours, phone, menu link, and
              description can{' '}
              <Link href="/claim-your-listing" className="text-brand-ink hover:underline">claim their listing</Link>
              {' '}for $49.99 a month. A correction email does not require a claim. Claimed edits appear on
              the next site update.
            </p>
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-16 px-4 sm:px-6 lg:px-8 bg-sunken border-t border-line/5">
        <div className="max-w-2xl mx-auto text-center">
          <h2 className="font-serif text-3xl font-bold text-ink mb-4">Ready to find your next bowl?</h2>
          <p className="text-ink-soft mb-8">Browse ramen restaurants near you across the United States.</p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link
              href="/cities"
              className="px-6 py-3 rounded-none bg-brand hover:bg-brand-hi text-white font-medium text-sm transition-colors"
            >
              Browse by City
            </Link>
            <Link
              href="/contact"
              className="px-6 py-3 rounded-lg border border-line/8 hover:border-brand/40 text-ink-soft hover:text-ink font-medium text-sm transition-colors"
            >
              Contact Us
            </Link>
          </div>
        </div>
      </section>
      </div>

      <Footer />
    </main>
  )
}
