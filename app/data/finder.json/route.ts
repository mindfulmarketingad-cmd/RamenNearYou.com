import { buildFinderIndex } from '@/lib/finder-index'

// Compact listing index for the homepage search. Written once at build time
// to /data/finder.json — the site is a static export, so search runs in the browser.
export const dynamic = 'force-static'

export function GET() {
  const spots = buildFinderIndex()
  return Response.json(
    { spots },
    { headers: { 'Cache-Control': 'public, max-age=86400' } },
  )
}
