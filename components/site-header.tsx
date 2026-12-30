import Link from 'next/link'
import Image from 'next/image'

export default function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 bg-surface/95 backdrop-blur border-b border-line/10">
      <div className="max-w-5xl mx-auto px-4 min-h-14 py-2 flex items-center justify-between gap-3">
        <Link href="/" className="flex items-center gap-2 min-w-0">
          <Image src="/ramen-bowl.svg" alt="" width={28} height={28} className="shrink-0" />
          <span className="font-serif text-[17px] font-bold text-ink tracking-tight truncate">RamenNearYou</span>
        </Link>
        <nav aria-label="Site" className="flex items-center gap-2 sm:gap-4 text-sm flex-wrap justify-end">
          <Link href="/map" className="text-ink-soft hover:text-ink">Map</Link>
          <Link href="/blog" className="text-ink-soft hover:text-ink">Blog</Link>
          <Link href="/about" className="text-ink-soft hover:text-ink hidden sm:inline">About</Link>
          <Link href="/contact" className="text-ink-soft hover:text-ink hidden sm:inline">Contact</Link>
          <Link href="/plus#restore" className="text-ink-soft hover:text-ink whitespace-nowrap">Sign in / Restore purchase</Link>
          <Link
            href="/plus"
            className="h-9 px-3 rounded-full bg-brand text-white font-semibold inline-flex items-center whitespace-nowrap"
          >
            Get Plus
          </Link>
        </nav>
      </div>
    </header>
  )
}
