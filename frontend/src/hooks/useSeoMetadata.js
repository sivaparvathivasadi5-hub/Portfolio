import { useEffect } from 'react'
import { isSafeHttpUrl } from '@/utils/validators/portfolio.js'

function setMeta(selector, attr, value) {
  let element = document.head.querySelector(selector)
  if (!element) {
    element = document.createElement('meta')
    document.head.append(element)
  }
  element.setAttribute(attr, value)
  element.content = value
  return element
}

export function useSeoMetadata({ title, description, url, image, person }) {
  useEffect(() => {
    if (!title) return undefined
    const oldTitle = document.title
    document.title = title
    const metas = [
      setMeta('meta[name="description"]', 'name', description || title),
      setMeta('meta[property="og:title"]', 'property', title),
      setMeta('meta[property="og:description"]', 'property', description || title),
      setMeta('meta[property="og:type"]', 'property', 'profile'),
      setMeta('meta[property="og:url"]', 'property', url),
      setMeta('meta[name="twitter:card"]', 'name', 'summary'),
      setMeta('meta[name="twitter:title"]', 'name', title),
      setMeta('meta[name="twitter:description"]', 'name', description || title),
    ]
    const safeImage = isSafeHttpUrl(image)
    if (safeImage) {
      metas.push(
        setMeta('meta[property="og:image"]', 'property', safeImage),
        setMeta('meta[name="twitter:card"]', 'name', 'summary_large_image'),
        setMeta('meta[name="twitter:image"]', 'name', safeImage),
      )
    }
    let canonical = document.head.querySelector('link[rel="canonical"]')
    if (!canonical) {
      canonical = document.createElement('link')
      canonical.rel = 'canonical'
      document.head.append(canonical)
    }
    canonical.href = url
    const schema = document.createElement('script')
    schema.type = 'application/ld+json'
    schema.dataset.portfolioSeo = 'true'
    schema.textContent = JSON.stringify({
      '@context': 'https://schema.org',
      '@type': 'Person',
      ...person,
    }).replace(/</g, '\\u003c')
    document.head.append(schema)
    return () => {
      document.title = oldTitle
      metas.forEach((meta) => meta.remove())
      canonical.remove()
      schema.remove()
    }
  }, [title, description, url, image, person])
}
