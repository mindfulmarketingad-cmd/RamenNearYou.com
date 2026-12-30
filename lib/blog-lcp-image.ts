import mapping from './blog-lcp-images.json'

type BlogLcpImage = {
  src: string
}

const images = mapping as Record<string, BlogLcpImage>

/** Serve a resized self-hosted header when we have one; otherwise keep the original URL. */
export function resolveBlogLcpImage(src: string): string {
  return images[src]?.src ?? src
}
