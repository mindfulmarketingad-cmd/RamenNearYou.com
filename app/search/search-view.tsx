'use client'

import type { ReactNode } from 'react'
import { useSearchParams } from 'next/navigation'
import Serp from './serp'

// The results half of /search. The page is static HTML, so the query is read
// from the URL here in the browser. With no query, the server-rendered
// landing state passed in as `landing` shows; with one, the Google-style
// results page (serp.tsx) runs against the static search data.
export default function SearchView({ landing }: { landing: ReactNode }) {
  const params = useSearchParams()
  const query = params.get('q')?.trim() ?? ''
  if (!query) return <>{landing}</>
  return <Serp query={query} />
}
