import type { Metadata } from 'next'
import Navbar from '@/components/navbar'
import Footer from '@/components/footer'
import MapExplorer from '@/components/search/map-explorer'

// Full-screen ramen map in a Google Maps layout: list of what's in view on
// the left (a slide-up sheet on phones), clustered pins on the right.
// Kept out of Google's index so it doesn't compete with the homepage map,
// which ranks for "ramen map"; its links are still followed.
export const metadata: Metadata = {
  title: 'Ramen Map: Explore Ramen Restaurants Near You',
  description: 'Explore every ramen restaurant we list on one map. Filter by open now, broth style, vegetarian, delivery and price, and see what is close to you.',
  robots: { index: false, follow: true },
}

export default function MapPage() {
  return (
    <main className="bg-page">
      <Navbar />
      <MapExplorer />
      <Footer />
    </main>
  )
}
