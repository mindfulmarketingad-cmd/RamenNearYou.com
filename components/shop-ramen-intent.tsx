import Link from 'next/link'
import ProductsCarousel from '@/components/products-carousel'

/** Commercial-intent band: ramen kits, noodles and cookware (Amazon
 *  associates, tag baked into existing product short links) plus a path
 *  back to restaurant listings for dining out, delivery, or pickup. */
export default function ShopRamenIntent({ className = '' }: { className?: string }) {
  return (
    <section className={`mt-10 mb-8 ${className}`.trim()} aria-label="Shop ramen kits and cookware">
      <h2 className="font-serif text-xl sm:text-2xl font-bold text-ink mb-1">
        Ramen kits, noodles &amp; cookware
      </h2>
      <p className="text-ink-soft text-sm leading-relaxed mb-4 max-w-2xl">
        Cooking at home? Browse ramen cookers, ceramic bowls, and chopsticks.
        Eating out? Open a restaurant listing for hours, directions, and the
        shop&apos;s own order link when they offer delivery or pickup. As an
        Amazon Associate we earn from qualifying purchases.
      </p>
      <div className="flex flex-wrap gap-x-4 gap-y-2 text-sm mb-4">
        <Link href="/collections/ramen-cookers" className="text-brand-ink hover:underline">
          Ramen cookers &amp; kits
        </Link>
        <Link href="/collections/ceramic-ramen-bowls" className="text-brand-ink hover:underline">
          Ceramic ramen bowls
        </Link>
        <Link href="/products" className="text-brand-ink hover:underline">
          Shop ramen gear
        </Link>
        <Link href="/find" className="text-brand-ink hover:underline">
          Find a restaurant near you
        </Link>
      </div>
      <ProductsCarousel variant="inline" />
    </section>
  )
}
