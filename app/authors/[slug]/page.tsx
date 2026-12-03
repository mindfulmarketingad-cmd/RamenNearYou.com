import { Fragment } from 'react'
import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import Link from 'next/link'
import Image from 'next/image'
import { ChevronRight } from 'lucide-react'
import Navbar from '@/components/navbar'
import Footer from '@/components/footer'
import AdLayout from '@/components/ads/ad-layout'
import { blogPosts } from '@/lib/blog-posts'
import { slugifyAuthor } from '@/lib/perfect-for'
import { NOINDEX_ROBOTS } from '@/lib/thin-pages'

interface Props {
  params: Promise<{ slug: string }>
}

const AUTHOR_BIOS: Record<string, string> = {}

function getAuthorPosts(slug: string) {
  return blogPosts.filter((p) => p.author && slugifyAuthor(p.author.name) === slug)
}

function getAuthorInfo(slug: string) {
  const posts = getAuthorPosts(slug)
  if (posts.length === 0) return null
  const first = posts.find((p) => p.author)!
  return {
    name: first.author!.name,
    avatar: first.author!.avatar,
    bio: AUTHOR_BIOS[slug] ?? `${first.author!.name} is a byline on older RamenNearYou guides. Those guides are not verified restaurant visits. For who runs the directory and how listings are sourced, see the About page.`,
    posts,
  }
}

// Build-only: every valid page is in generateStaticParams, so anything else
// is a 404 rather than an on-demand render.
export const dynamicParams = false

export function generateStaticParams() {
  const slugs = new Set<string>()
  for (const p of blogPosts) {
    if (p.author) slugs.add(slugifyAuthor(p.author.name))
  }
  return Array.from(slugs).map((slug) => ({ slug }))
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params
  const info = getAuthorInfo(slug)
  if (!info) return {}
  const url = `https://www.ramennearyou.com/authors/${slug}`
  return {
    title: `${info.name} — Contributor Profile | RamenNearYou`,
    description: info.bio,
    robots: NOINDEX_ROBOTS,
    alternates: { canonical: url },
    openGraph: { title: info.name, description: info.bio, url },
  }
}

export default async function AuthorPage({ params }: Props) {
  const { slug } = await params
  const info = getAuthorInfo(slug)
  if (!info) notFound()

  return (
    <>
      <Navbar />
      <main className="min-h-screen bg-page pt-24 pb-20 px-4 sm:px-6 lg:px-8">
        <AdLayout className="max-w-3xl lg:max-w-ad-page-3xl mx-auto">
          <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs text-ink-soft mb-6 flex-wrap pt-2">
            <Link href="/" className="hover:text-ink transition-colors">Home</Link>
            <ChevronRight className="w-3 h-3" />
            <Link href="/blog" className="hover:text-ink transition-colors">Blog</Link>
            <ChevronRight className="w-3 h-3" />
            <span className="text-ink">{info.name}</span>
          </nav>

          <header className="flex flex-col sm:flex-row items-start sm:items-center gap-5 bg-surface rounded-2xl border border-line/8 p-6 sm:p-8 mb-10">
            <Image
              src={info.avatar}
              alt={info.name}
              width={96}
              height={96}
              className="rounded-full border border-line/8 shrink-0"
              unoptimized
            />
            <div>
              <p className="text-brand-ink text-xs font-medium uppercase tracking-widest mb-2">Contributor Profile</p>
              <h1 className="font-serif text-3xl sm:text-4xl font-bold text-ink mb-3">{info.name}</h1>
              <p className="text-ink-soft text-sm leading-relaxed">{info.bio}</p>
            </div>
          </header>

          <h2 className="font-serif text-2xl font-bold text-ink mb-5">
            Articles by {info.name} ({info.posts.length})
          </h2>
          {/* Journey content selector (ads auto-placed between items). */}
          <ul id="page-list-view" className="flex flex-col gap-3">
            {info.posts.map((p, i) => (
              <Fragment key={p.slug}>
              <li>
                <Link
                  href={`/blog/${p.slug}`}
                  className="block bg-surface rounded-xl border border-line/5 p-5 hover:border-brand/40 transition-colors"
                >
                  <div className="flex items-center gap-2 mb-1.5">
                    <span className="text-xs font-medium px-2 py-0.5 rounded-full bg-brand/15 text-brand-ink">
                      {p.category}
                    </span>
                    <span className="text-xs text-ink-soft/60">{p.date}</span>
                  </div>
                  <p className="font-semibold text-ink text-base leading-snug mb-1">
                    {p.h1 ?? p.title}
                  </p>
                  <p className="text-ink-soft text-sm leading-relaxed line-clamp-2">{p.description}</p>
                </Link>
              </li>
              </Fragment>
            ))}
          </ul>
        </AdLayout>
      </main>
      <Footer />
    </>
  )
}
