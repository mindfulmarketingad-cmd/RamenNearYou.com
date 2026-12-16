import { NextResponse } from 'next/server'
import { computeSearchPlaces } from '@/lib/search-places-data'

// Written once at build time as a static file (/data/search-places.json) for
// the Google-style /search results and the /map explorer.
export const dynamic = 'force-static'

export async function GET() {
  const data = await computeSearchPlaces()
  return NextResponse.json(data)
}
