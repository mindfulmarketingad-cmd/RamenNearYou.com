import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import RestaurantListing from '@/components/restaurant-listing'
import {
  getListingCatalog,
  getListingPage,
  isNoindexListing,
  listingCanonical,
  listingH1,
  listingMetaDescription,
  listingTitle,
} from '@/lib/listing-pages'

export const dynamicParams = false

export function generateStaticParams() {
  return getListingCatalog().pages.map((r) => ({
    city: r.citySlug,
    state: r.stateSlug,
    restaurant: r.slug,
  }))
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ city: string; state: string; restaurant: string }>
}): Promise<Metadata> {
  const { city, state, restaurant } = await params
  const r = getListingPage(city, state, restaurant)
  if (!r) return {}
  const url = listingCanonical(r)
  const title = listingTitle(r)
  const description = listingMetaDescription(r)
  return {
    title: { absolute: title },
    description,
    alternates: { canonical: url },
    robots: isNoindexListing(r) ? { index: false, follow: true } : { index: true, follow: true },
    openGraph: {
      title,
      description,
      url,
      type: 'website',
      images: r.photo ? [{ url: r.photo, alt: listingH1(r) }] : [],
    },
  }
}

export default async function ListingPage({
  params,
}: {
  params: Promise<{ city: string; state: string; restaurant: string }>
}) {
  const { city, state, restaurant } = await params
  const r = getListingPage(city, state, restaurant)
  if (!r) notFound()
  return <RestaurantListing r={r} />
}
