'use client'

// Compact search bar floated over the homepage map. Sends the query to the
// Google-style results page (/search), which reads cities, ZIPs and filters
// like "open now" or "tonkotsu" straight from the words.
import { useState, type FormEvent } from 'react'
import { useRouter } from 'next/navigation'
import { Search, X } from 'lucide-react'

export default function HomeSearchBar() {
  const router = useRouter()
  const [q, setQ] = useState('')
  function submit(e: FormEvent) {
    e.preventDefault()
    const v = q.trim()
    router.push(v ? `/search?q=${encodeURIComponent(v)}` : '/search')
  }
  return (
    <form onSubmit={submit} role="search" className="pointer-events-auto w-full sm:w-[36rem] sm:max-w-full sm:mx-auto">
      <label htmlFor="home-q" className="sr-only">Search ramen by city, ZIP or style</label>
      <div className="relative flex items-center h-11 bg-surface/95 backdrop-blur border border-line/12 rounded-full shadow-lg focus-within:border-brand transition-colors">
        <Search className="absolute left-4 w-4 h-4 text-ink-faint pointer-events-none" />
        <input
          id="home-q" type="search" value={q} onChange={e => setQ(e.target.value)} autoComplete="off" enterKeyHint="search"
          placeholder="Search ramen: “tonkotsu open late in Atlanta”"
          className="w-full bg-transparent outline-none text-ink placeholder-ink-faint pl-11 pr-24 text-sm [&::-webkit-search-cancel-button]:hidden"
        />
        {q && (
          <button type="button" onClick={() => setQ('')} aria-label="Clear search" className="absolute right-[5.5rem] p-1 text-ink-faint hover:text-ink">
            <X className="w-4 h-4" />
          </button>
        )}
        <button type="submit" className="absolute right-1.5 px-4 py-1.5 rounded-full bg-brand hover:bg-brand-hi text-white text-xs font-semibold">
          Search
        </button>
      </div>
    </form>
  )
}
