import Link from 'next/link'
import Image from 'next/image'

export default function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 bg-surface/95 backdrop-blur border-b border-line/10">
      <div className="max-w-5xl mx-auto px-4 h-14 flex items-center justify-between gap-4">
        <Link href="/" className="flex items-center gap-2 min-w-0">
          <Image src="/ramen-bowl.svg" alt="" width={28} height={28} className="shrink-0" />
          <span className="font-serif text-[17px] font-bold text-ink tracking-tight truncate">RamenNearYou</span>
        </Link>
        <nav aria-label="Site" className="flex items-center gap-4 text-sm">
          <Link href="/map" className="text-ink-soft hover:text-ink">Map</Link>
          <Link href="/blog" className="text-ink-soft hover:text-ink">Blog</Link>
          <Link href="/about" className="text-ink-soft hover:text-ink">About</Link>
          <Link href="/contact" className="text-ink-soft hover:text-ink">Contact</Link>
        </nav>
      </div>
    </header>
  )
}
