import { NextResponse } from 'next/server'
import { computeCityPages } from '@/lib/city-pages-data'

// Written once at build time as /data/city-pages.json: the built /find city
// page for each city, so a city search on /search can link to it.
export const dynamic = 'force-static'

export async function GET() {
  return NextResponse.json(computeCityPages())
}
