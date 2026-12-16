import { NextResponse } from 'next/server'
import { computeHomeTop } from '@/lib/home-data'

// Written once at build time as /data/home-top.json for the homepage carousel
// and "I'm Feeling Lucky".
export const dynamic = 'force-static'

export async function GET() {
  return NextResponse.json(await computeHomeTop())
}
