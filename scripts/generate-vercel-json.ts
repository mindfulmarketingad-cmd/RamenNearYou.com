// Writes vercel.json for the static export. Old directory, city, and state
// URLs 301 to /. Individual listing pages at /{city}/{state}/{slug} stay live.
// /map and /map/{state} stay live. Legal pages, the blog, /api, and
// extensioned files (ads.txt, robots.txt, sitemap.xml, images, /data/*.json)
// are not caught.
// Restored /blog/best-ramen-restaurants-* city listicles stay live. Other city
// listicles and /blog/best-pho-restaurants-* still 301 to /.
//
//   npx tsx --tsconfig tsconfig.json scripts/generate-vercel-json.ts
import fs from 'fs'
import path from 'path'
import { legacyRedirectSource } from '../lib/legacy-redirect'

type Redirect = { source: string; destination: string; statusCode?: number }

const redirects: Redirect[] = [
  { source: '/sitemap-1.xml', destination: '/sitemap.xml', statusCode: 301 },
  { source: '/sitemap-2.xml', destination: '/sitemap.xml', statusCode: 301 },
  { source: '/blog/best-low-sodium-ramen', destination: '/blog', statusCode: 301 },
  { source: '/blog/best-low-sodium-ramen-hourglass', destination: '/blog', statusCode: 301 },
  { source: '/blog/how-to-cook-ramen-in-beef-broth-for-better-taste', destination: '/blog', statusCode: 301 },
  { source: '/blog/what-are-ramen-noodles-of-the-complete-guide', destination: '/blog', statusCode: 301 },
  { source: '/blog/what-are-the-hottest-nodes-in-the-world', destination: '/blog', statusCode: 301 },
  { source: '/blog/what-is-the-lightest-ramen-style', destination: '/blog', statusCode: 301 },
  { source: '/blog/what-is-the-scoville-rating-of-fire-bull-ramen-and-why-it-matters', destination: '/blog', statusCode: 301 },
  { source: '/blog/what-is-the-spiciest-noodles', destination: '/blog', statusCode: 301 },
  { source: legacyRedirectSource(), destination: '/', statusCode: 301 },
]

const csp = [
  "default-src 'self'",
  "base-uri 'self'",
  "object-src 'none'",
  "frame-ancestors 'self'",
  "form-action 'self'",
  "script-src 'self' 'unsafe-inline' 'unsafe-eval' https://script.crazyegg.com https://*.crazyegg.com https://fundingchoicesmessages.google.com https://*.fundingchoicesmessages.google.com https://pagead2.googlesyndication.com https://*.googlesyndication.com https://www.googletagmanager.com https://www.google-analytics.com https://*.google-analytics.com https://js.stripe.com https://www.google.com https://adservice.google.com https://*.googleadservices.com https://tpc.googlesyndication.com https://*.doubleclick.net https://*.google.com https://*.adtrafficquality.google https://www.googleadservices.com",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https:",
  "font-src 'self' data: https:",
  "connect-src 'self' https://*.crazyegg.com https://fundingchoicesmessages.google.com https://*.fundingchoicesmessages.google.com https://*.supabase.co https://api.stripe.com https://*.googlesyndication.com https://*.google-analytics.com https://*.googleapis.com https://pagead2.googlesyndication.com https://api.zippopotam.us https://adservice.google.com https://*.googleadservices.com https://*.doubleclick.net https://*.google.com https://*.adtrafficquality.google https://www.googleadservices.com",
  "frame-src https://fundingchoicesmessages.google.com https://js.stripe.com https://*.googlesyndication.com https://www.google.com https://googleads.g.doubleclick.net https://tpc.googlesyndication.com https://*.doubleclick.net https://*.google.com https://*.adtrafficquality.google https://www.youtube.com https://www.youtube-nocookie.com https://www.stay22.com https://*.stay22.com",
  "worker-src 'self' blob:",
].join('; ')

const config = {
  $schema: 'https://openapi.vercel.sh/vercel.json',
  framework: null,
  buildCommand: 'npm run build',
  outputDirectory: 'out',
  cleanUrls: true,
  trailingSlash: false,
  headers: [
    {
      source: '/(.*)',
      headers: [
        { key: 'Content-Security-Policy-Report-Only', value: csp },
        { key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains' },
        { key: 'X-Content-Type-Options', value: 'nosniff' },
        { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
        { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
        { key: 'Permissions-Policy', value: 'camera=(), microphone=(), payment=(), geolocation=(self), browsing-topics=()' },
        { key: 'X-DNS-Prefetch-Control', value: 'on' },
      ],
    },
    {
      source: '/data/(.*)',
      headers: [{ key: 'Cache-Control', value: 'public, max-age=86400' }],
    },
    // Shared homepage searches (?q=) redirect in the browser to /nearme.
    // Keep those URLs, and the results page itself, out of the index.
    {
      source: '/',
      has: [{ type: 'query', key: 'q' }],
      headers: [{ key: 'X-Robots-Tag', value: 'noindex, follow' }],
    },
    {
      source: '/nearme',
      headers: [{ key: 'X-Robots-Tag', value: 'noindex, follow' }],
    },
    {
      source: '/plus/unlock',
      headers: [{ key: 'X-Robots-Tag', value: 'noindex, nofollow' }],
    },
    {
      source: '/plus/my-list',
      headers: [{ key: 'X-Robots-Tag', value: 'noindex, nofollow' }],
    },
    {
      source: '/plus/passport',
      headers: [{ key: 'X-Robots-Tag', value: 'noindex, nofollow' }],
    },
  ],
  redirects,
}

const json = JSON.stringify(config) + '\n'
fs.writeFileSync(path.join(__dirname, '..', 'vercel.json'), json)
console.log(`vercel.json: ${json.length} bytes, ${redirects.length} redirects`)
