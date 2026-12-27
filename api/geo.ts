import { geoJsonResponse } from '../lib/visitor-geo'

// Request-time visitor city for the homepage. This lives in /api (Vercel
// Functions, framework "Other") because the site is a static export: a Next
// route handler cannot read request headers at runtime, and app/page.tsx
// must stay static HTML. Local `next dev` has no Vercel IP headers, so the
// homepage fetch misses and the city line stays hidden.
export function GET(request: Request) {
  return geoJsonResponse(request.headers)
}
