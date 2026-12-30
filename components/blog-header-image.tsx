import { resolveBlogLcpImage } from '@/lib/blog-lcp-image'

export default function BlogHeaderImage({ src, alt }: { src: string; alt: string }) {
  const imageSrc = resolveBlogLcpImage(src)

  return (
    <>
      <link rel="preload" as="image" href={imageSrc} fetchPriority="high" />
      <img
        src={imageSrc}
        alt={alt}
        className="object-cover"
        fetchPriority="high"
        loading="eager"
        decoding="async"
        style={{
          position: 'absolute',
          height: '100%',
          width: '100%',
          inset: 0,
          color: 'transparent',
        }}
      />
    </>
  )
}
