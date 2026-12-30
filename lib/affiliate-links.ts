export const AMAZON_ASSOCIATE_TAG = 'mindfulmar026-20'

export function amazonSearchUrl(query: string): string {
  return `https://www.amazon.com/s?k=${encodeURIComponent(query)}&tag=${AMAZON_ASSOCIATE_TAG}`
}

export function amazonSearchLink(query: string, label = 'Check price on Amazon'): string {
  return `<a href="${amazonSearchUrl(query)}" target="_blank" rel="sponsored nofollow noopener" style="display:inline-block;background:#B57F50;color:#fff;font-weight:600;font-size:0.875rem;padding:0.6rem 1.25rem;border-radius:8px;text-decoration:none;margin-top:0.5rem;">${label}</a>`
}

export function amazonTextLink(query: string, label: string): string {
  return `<a href="${amazonSearchUrl(query)}" target="_blank" rel="sponsored nofollow noopener">${label}</a>`
}

export function affiliateCard(title: string, body: string, query: string): string {
  return `<div style="border:1px solid rgba(0,0,0,0.08);border-radius:12px;padding:1.1rem 1.2rem;margin:1.25rem 0;background:#F5F4F0;">
  <h3 style="margin:0 0 0.5rem;font-size:1.1rem;font-weight:700;color:#1E2026;">${title}</h3>
  <p style="margin:0 0 0.75rem;">${body}</p>
  ${amazonSearchLink(query)}
</div>`
}

export const AFFILIATE_DISCLOSURE_HTML = `<p style="font-size:0.9rem;color:#6B6862;background:#F5F4F0;border:1px solid rgba(0,0,0,0.08);border-radius:10px;padding:0.85rem 1rem;">As an Amazon Associate we earn from qualifying purchases. Some links are affiliate links. Read the full <a href="/affiliate-disclosure">affiliate disclosure</a>.</p>`
