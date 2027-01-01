import type { MetadataRoute } from 'next'
import { getStorefrontProducts } from '@/lib/api/storefront'

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = 'https://www.abhaysroofgarden.in'
  const staticRoutes = ['', '/shop', '/nurseries', '/community', '/journal', '/reviews', '/sell', '/guarantee', '/shipping', '/refunds', '/terms', '/privacy']

  let productRoutes: MetadataRoute.Sitemap = []
  try {
    const products = await getStorefrontProducts()
    productRoutes = products.map((p) => ({
      url: `${baseUrl}/shop/${p.slug}`,
      lastModified: new Date(),
      changeFrequency: 'weekly',
      priority: 0.8,
    }))
  } catch {
    productRoutes = []
  }

  return [
    ...staticRoutes.map((route) => ({
      url: `${baseUrl}${route}`,
      lastModified: new Date(),
      changeFrequency: 'weekly' as const,
      priority: route === '' ? 1 : 0.7,
    })),
    ...productRoutes,
  ]
}
