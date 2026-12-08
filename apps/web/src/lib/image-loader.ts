/**
 * next/image loader for both Sanity CDN and legacy Cloudinary URLs (until media is migrated).
 * Configured via `images.loaderFile` so it also works for client components.
 */
type LoaderArgs = { src: string; width: number; quality?: number }

export default function imageLoader({ src, width, quality }: LoaderArgs): string {
  if (src.startsWith('https://cdn.sanity.io/')) {
    const url = new URL(src)
    const w = Number(url.searchParams.get('w'))
    const h = Number(url.searchParams.get('h'))
    if (w && h) url.searchParams.set('h', String(Math.round((h / w) * width)))
    url.searchParams.set('w', String(width))
    url.searchParams.set('q', String(quality ?? 75))
    url.searchParams.set('auto', 'format')
    return url.toString()
  }
  if (src.includes('res.cloudinary.com/')) {
    const [base, rest = ''] = src.split('/image/upload/')
    // Editorial crop must run before resizing – otherwise the crop box falls outside the image
    const [first, ...others] = rest.split('/')
    const crop = first?.startsWith('c_crop') ? `${first}/` : ''
    const path = crop ? others.join('/') : rest
    return `${base}/image/upload/${crop}w_${width},c_limit,q_${quality ?? 'auto'},f_auto/${path}`
  }
  return src
}
