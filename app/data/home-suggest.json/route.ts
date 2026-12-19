import { NextResponse } from 'next/server'
import { computeHomeSuggest } from '@/lib/home-data'

// Written once at build time as /data/home-suggest.json for the homepage
// search box's suggestions.
export const dynamic = 'force-static'

export async function GET() {
  return NextResponse.json(await computeHomeSuggest())
}
