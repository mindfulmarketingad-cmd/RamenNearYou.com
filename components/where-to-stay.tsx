import Stay22Embed from '@/components/stay22-embed'
import { listingHasMapLocation } from '@/lib/listing-location'
import { stay22AllezUrl, stay22EmbedUrl, stayIntro } from '@/lib/stay22'
import type { Restaurant } from '@/lib/restaurants'

export default function WhereToStay({ r }: { r: Restaurant }) {
  if (!listingHasMapLocation(r)) return null
  const embed = stay22EmbedUrl(r)
  const allez = stay22AllezUrl(r)
  if (!embed || !allez) return null

  return (
    <section id="where-to-stay" className="mt-10" aria-labelledby="where-to-stay-heading">
      <h2 id="where-to-stay-heading" className="font-serif text-2xl font-bold text-ink">
        Where to Stay Near {r.name}
      </h2>
      <p className="mt-3 text-ink-soft leading-relaxed">{stayIntro(r)}</p>
      <div className="mt-4">
        <Stay22Embed src={embed} title={`Places to stay near ${r.name}`} />
      </div>
      <p className="mt-4">
        <a
          href={allez}
          target="_blank"
          rel="sponsored nofollow noopener"
          className="h-11 px-4 inline-flex items-center rounded-full bg-ink text-white text-sm font-semibold"
        >
          See stays near {r.name}
        </a>
      </p>
      <p className="mt-3 text-xs text-ink-soft leading-relaxed">
        Stay links are affiliate links. If you book through Stay22 we may earn a commission at no extra cost to you.
      </p>
    </section>
  )
}
