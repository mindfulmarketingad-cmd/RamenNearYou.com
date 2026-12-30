const GALLERY = [
  {
    src: '/images/tonkotsu-ramen-near-me.webp',
    alt: 'Steaming bowl of creamy Japanese tonkotsu ramen with seared chashu pork belly, soft-boiled ajitama egg, scallions, and nori served at a local ramen shop',
    title: 'Tonkotsu ramen',
    caption: 'Creamy pork-bone broth, chashu, and a jammy egg — a classic bowl to look for near you.',
  },
  {
    src: '/images/spicy-miso-ramen-near-me.webp',
    alt: 'Spicy miso ramen bowl topped with chili oil, seasoned ground pork, charred sweet corn, bamboo shoots, bean sprouts, and scallions',
    title: 'Spicy miso ramen',
    caption: 'Chili oil, ground pork, and charred corn for anyone hunting a richer, hotter bowl.',
  },
  {
    src: '/images/local-japanese-ramen-restaurant-counter.webp',
    alt: 'Cozy local Japanese ramen restaurant counter with warm pendant lighting and freshly served steaming bowls of ramen',
    title: 'Local ramen counters',
    caption: 'Neighborhood shops serve steaming bowls at the counter, close to wherever you are.',
  },
  {
    src: '/images/shoyu-mushroom-ramen-bowl.webp',
    alt: 'Clear amber shoyu ramen with wavy noodles, glazed shiitake mushrooms, baby bok choy, menma bamboo shoots, narutomaki, and toasted sesame seeds',
    title: 'Shoyu mushroom ramen',
    caption: 'A clear soy broth with shiitake, bok choy, and menma from local Japanese kitchens.',
  },
] as const

export default function HomeRamenGallery() {
  return (
    <section
      id="popular-ramen-styles"
      className="border-t border-line/10"
      aria-labelledby="popular-ramen-styles-heading"
    >
      <div className="max-w-6xl mx-auto px-4 py-12 sm:py-16">
        <h2 id="popular-ramen-styles-heading" className="font-serif text-2xl sm:text-3xl font-bold text-ink">
          Popular Ramen Styles & Local Shops
        </h2>
        <p className="mt-3 max-w-3xl text-ink-soft leading-relaxed">
          Tonkotsu, spicy miso, and shoyu bowls show up at ramen shops across the country.
          Browse a few styles here, then use Find Ramen above to locate a nearby shop.
        </p>
        <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {GALLERY.map((item) => (
            <li key={item.src}>
              <figure className="rounded-2xl border border-line/10 bg-white overflow-hidden min-w-0">
                <img
                  src={item.src}
                  alt={item.alt}
                  width={960}
                  height={720}
                  loading="lazy"
                  decoding="async"
                  className="aspect-[4/3] w-full h-auto object-cover bg-sunken"
                />
                <figcaption className="p-4">
                  <p className="font-semibold text-ink leading-snug">{item.title}</p>
                  <p className="mt-1 text-sm text-ink-soft leading-relaxed">{item.caption}</p>
                </figcaption>
              </figure>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
