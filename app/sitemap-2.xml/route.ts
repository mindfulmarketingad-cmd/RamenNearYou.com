import { restaurants, getStates, getTonkotsuCities, getCitiesForBroth } from '@/lib/restaurants'
import { getCityFilterStaticParams } from '@/lib/city-filter-pages'
import { getAllComparisons } from '@/lib/broth-comparisons'
import { getAllRecipes } from '@/lib/recipes'
import { blogPosts } from '@/lib/blog-posts'
import { claimsUnverifiedVisit } from '@/lib/unverified-visit'
import { getAllPhoSlugs } from '@/lib/pho'
import { getAllMiscPartnerSlugs } from '@/lib/misc-partners'
import { getCityListicleParams, getCityPhoListicleParams } from '@/lib/city-listicles'
import { CITY_GUIDE_REDIRECTS } from '@/lib/city-guide-migration'
import { isRetiredPage } from '@/lib/retired-pages'
import { isThinListing } from '@/lib/thin-pages'
import { SITEMAP_BASE_URL, SITE_LAUNCH, LAST_CONTENT, LAST_RECIPES, parseContentDate, buildUrlsetXml, xmlResponse, type SitemapEntry } from '@/lib/sitemap-xml'

// Everything except /find (which alone runs ~44.9k URLs and needs its own
// sitemap): states, cities, restaurants, city × filter pages, broth-by-city
// pages, comparisons, /reviews, /recipes, /blog, and static top-level pages.
// Combined this stays well under Google's 50,000-URL cap, so the whole site
// fits in exactly two category sitemaps (see /sitemap-1.xml for /find).
// Generated once at build time and served as a static asset.
export const dynamic = 'force-static'

function blogPostLastModified(value: string): Date {
  return parseContentDate(value)
}

function recipeLastModified(value: string): Date {
  return parseContentDate(value, LAST_RECIPES)
}

function latestBlogLastModified(): Date {
  let latest = SITE_LAUNCH
  for (const post of blogPosts) {
    const d = blogPostLastModified(post.lastModified ?? post.date)
    if (d > latest) latest = d
  }
  return latest
}

export async function GET() {
  const states = getStates()

  const statePages: SitemapEntry[] = states.map((s) => ({
    url: `${SITEMAP_BASE_URL}/${s.stateSlug}`,
    lastModified: LAST_CONTENT,
    changeFrequency: 'weekly',
    priority: 0.85,
  }))

  // City pages live at /find/{city}-{st} (sitemap-1.xml); /{city}/{state}
  // only ever redirects there, so it isn't listed.

  // Every dataset listing, including cities with a single listing (getCities()
  // only returns 2+ listing cities, which left those listings out).
  // Thin listings (lib/thin-pages.ts) are built but noindexed, so they're
  // left out.
  // Non-ASCII slugs (e.g. café, 珍宝楼) don't resolve on the static export and serve the
  // not-found page (soft 404), so keep them out of the sitemap.
  const restaurantPaths = new Set(restaurants.filter((r) => !isThinListing(r) && /^[\x00-\x7F]+$/.test(r.slug)).map((r) => `/${r.citySlug}/${r.stateSlug}/${r.slug}`))
  const restaurantPages: SitemapEntry[] = [...restaurantPaths].map((p) => ({
    url: `${SITEMAP_BASE_URL}${p}`,
    lastModified: LAST_CONTENT,
    changeFrequency: 'monthly' as const,
    priority: 0.7,
  }))

  // City × filter pages (e.g. /atlanta/georgia/tonkotsu-ramen)
  const cityFilterPages: SitemapEntry[] = getCityFilterStaticParams().map((p) => ({
    url: `${SITEMAP_BASE_URL}/${p.city}/${p.state}/${p.restaurant}`,
    lastModified: LAST_CONTENT,
    changeFrequency: 'weekly',
    priority: 0.6,
  }))

  // Broth-by-city pages (e.g. /tonkotsu/houston/texas, /miso/chicago/illinois)
  const tonkotsuCityPages: SitemapEntry[] = getTonkotsuCities(1).map((c) => ({
    url: `${SITEMAP_BASE_URL}/tonkotsu/${c.citySlug}/${c.stateSlug}`,
    lastModified: LAST_CONTENT,
    changeFrequency: 'weekly',
    priority: 0.6,
  }))
  const misoCityPages: SitemapEntry[] = getCitiesForBroth('Miso', 2).map((c) => ({
    url: `${SITEMAP_BASE_URL}/miso/${c.citySlug}/${c.stateSlug}`,
    lastModified: LAST_CONTENT,
    changeFrequency: 'weekly',
    priority: 0.6,
  }))
  const spicyCityPages: SitemapEntry[] = getCitiesForBroth('Spicy', 2).map((c) => ({
    url: `${SITEMAP_BASE_URL}/spicy/${c.citySlug}/${c.stateSlug}`,
    lastModified: LAST_CONTENT,
    changeFrequency: 'weekly',
    priority: 0.6,
  }))
  const veganCityPages: SitemapEntry[] = getCitiesForBroth('Vegan', 5).map((c) => ({
    url: `${SITEMAP_BASE_URL}/vegan/${c.citySlug}/${c.stateSlug}`,
    lastModified: LAST_CONTENT,
    changeFrequency: 'weekly',
    priority: 0.6,
  }))

  // Broth-type comparison pages (e.g. /comparisons/tonkotsu-ramen-vs-miso-ramen)
  const comparisonPages: SitemapEntry[] = getAllComparisons().map((c) => ({
    url: `${SITEMAP_BASE_URL}/comparisons/${c.slug}`,
    lastModified: LAST_CONTENT,
    changeFrequency: 'monthly',
    priority: 0.6,
  }))

  // /reviews hub + one page per restaurant
  // Per-restaurant /reviews pages repeat the listing and used to carry
  // generated quotes. They stay built (no 404s) but are noindex, so they
  // are not listed here. The /reviews hub remains in staticPages.

  // /recipes hub + individual recipes
  const recipePages: SitemapEntry[] = getAllRecipes().map((r) => ({
    url: `${SITEMAP_BASE_URL}/recipes/${r.slug}`,
    lastModified: recipeLastModified(r.date),
    changeFrequency: 'monthly',
    priority: 0.6,
  }))

  // /blog hub + individual posts (excludes posts that just permanent-redirect
  // to a city guide page)
  const blogPostPages: SitemapEntry[] = blogPosts
    .filter((post) => !CITY_GUIDE_REDIRECTS[post.slug])
    .filter((post) => !claimsUnverifiedVisit(`${post.content} ${post.outroContent ?? ''} ${post.description}`, post.category))
    .map((post) => ({
      url: `${SITEMAP_BASE_URL}/blog/${post.slug}`,
      lastModified: blogPostLastModified(post.lastModified ?? post.date),
      changeFrequency: 'monthly',
      priority: 0.5,
    }))

  // "5 Best Ramen/Pho Restaurants in {City}, {State}" listicles, served
  // through the /blog/[slug] catch-all (see lib/city-listicles.ts)
  const cityListiclePages: SitemapEntry[] = [...getCityListicleParams(), ...getCityPhoListicleParams()].map((slug) => ({
    url: `${SITEMAP_BASE_URL}/blog/${slug}`,
    lastModified: LAST_CONTENT,
    changeFrequency: 'monthly',
    priority: 0.55,
  }))

  // Pho and misc partner listings (/partners/{slug})
  const phoPages: SitemapEntry[] = [...getAllPhoSlugs(), ...getAllMiscPartnerSlugs()].map((slug) => ({
    url: `${SITEMAP_BASE_URL}/partners/${slug}`,
    lastModified: LAST_CONTENT,
    changeFrequency: 'monthly',
    priority: 0.6,
  }))

  const staticPages: SitemapEntry[] = [
    { url: SITEMAP_BASE_URL, lastModified: LAST_CONTENT, changeFrequency: 'daily', priority: 1.0 },
    { url: `${SITEMAP_BASE_URL}/cities`, lastModified: LAST_CONTENT, changeFrequency: 'weekly', priority: 0.9 },
    { url: `${SITEMAP_BASE_URL}/featured-listing`, lastModified: LAST_CONTENT, changeFrequency: 'monthly', priority: 0.7 },
    { url: `${SITEMAP_BASE_URL}/advertise`, lastModified: LAST_CONTENT, changeFrequency: 'monthly', priority: 0.5 },
    { url: `${SITEMAP_BASE_URL}/broth`, lastModified: LAST_CONTENT, changeFrequency: 'weekly', priority: 0.7 },
    { url: `${SITEMAP_BASE_URL}/comparisons`, lastModified: LAST_CONTENT, changeFrequency: 'weekly', priority: 0.7 },
    { url: `${SITEMAP_BASE_URL}/menu/jinya-ramen-bar-menu`, lastModified: LAST_CONTENT, changeFrequency: 'monthly', priority: 0.6 },
    { url: `${SITEMAP_BASE_URL}/catering`, lastModified: LAST_CONTENT, changeFrequency: 'monthly', priority: 0.6 },
    { url: `${SITEMAP_BASE_URL}/blog`, lastModified: latestBlogLastModified(), changeFrequency: 'weekly', priority: 0.7 },
    { url: `${SITEMAP_BASE_URL}/products`, lastModified: LAST_CONTENT, changeFrequency: 'weekly', priority: 0.7 },
    { url: `${SITEMAP_BASE_URL}/collections`, lastModified: LAST_CONTENT, changeFrequency: 'weekly', priority: 0.7 },
    { url: `${SITEMAP_BASE_URL}/recipes`, lastModified: LAST_RECIPES, changeFrequency: 'weekly', priority: 0.7 },
    { url: `${SITEMAP_BASE_URL}/collections/ceramic-ramen-bowls`, lastModified: LAST_CONTENT, changeFrequency: 'monthly', priority: 0.6 },
    { url: `${SITEMAP_BASE_URL}/collections/ramen-cookers`, lastModified: LAST_CONTENT, changeFrequency: 'monthly', priority: 0.6 },
    { url: `${SITEMAP_BASE_URL}/faq`, lastModified: LAST_CONTENT, changeFrequency: 'monthly', priority: 0.6 },
    { url: `${SITEMAP_BASE_URL}/reviews`, lastModified: LAST_CONTENT, changeFrequency: 'weekly', priority: 0.7 },
    { url: `${SITEMAP_BASE_URL}/partners`, lastModified: LAST_CONTENT, changeFrequency: 'weekly', priority: 0.7 },
    { url: `${SITEMAP_BASE_URL}/about`, lastModified: SITE_LAUNCH, changeFrequency: 'yearly', priority: 0.5 },
    { url: `${SITEMAP_BASE_URL}/contact`, lastModified: SITE_LAUNCH, changeFrequency: 'yearly', priority: 0.4 },
    { url: `${SITEMAP_BASE_URL}/privacy-policy`, lastModified: SITE_LAUNCH, changeFrequency: 'yearly', priority: 0.3 },
    { url: `${SITEMAP_BASE_URL}/terms-of-service`, lastModified: SITE_LAUNCH, changeFrequency: 'yearly', priority: 0.3 },
    { url: `${SITEMAP_BASE_URL}/disclaimer`, lastModified: SITE_LAUNCH, changeFrequency: 'yearly', priority: 0.3 },
  ]

  const entries: SitemapEntry[] = [
    ...staticPages,
    ...comparisonPages,
    ...statePages,
    ...cityFilterPages,
    ...tonkotsuCityPages,
    ...misoCityPages,
    ...spicyCityPages,
    ...veganCityPages,
    ...restaurantPages,
    ...recipePages,
    ...blogPostPages,
    ...cityListiclePages,
    ...phoPages,
  ]
    // Pages retired for zero search impressions (lib/retired-pages.ts) now
    // redirect, so they don't belong in a sitemap.
    .filter((e) => !isRetiredPage(e.url.slice(SITEMAP_BASE_URL.length)))

  return xmlResponse(buildUrlsetXml(entries))
}
