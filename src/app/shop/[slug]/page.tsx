import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { ProductDetail } from '@/components/store/product/product-detail'
import { CartProvider } from '@/components/store/cart-context'
import { SiteHeader } from '@/components/store/layout/site-header'
import { products } from '@/components/store/products'
import { getStorefrontProductBySlug, getStorefrontProducts } from '@/lib/api/storefront'

type ProductPageProps = {
  params: Promise<{ slug: string }>
}

export function generateStaticParams() {
  return products.map(({ slug }) => ({ slug }))
}

export async function generateMetadata({ params }: ProductPageProps): Promise<Metadata> {
  const { slug } = await params
  const product = (await getStorefrontProductBySlug(slug)) || products.find((item) => item.slug === slug)

  if (!product) return { title: 'Plant not found | Abhay’s Roof Garden' }

  return {
    title: `${product.name} | Abhay’s Roof Garden`,
    description: `${product.description} Shop from ${product.nursery.name}. Wrong-plant or transit-damage claims require a continuous, unedited 360° unboxing video starting before opening the seal or tape, within 24 hours after delivery.`,
    openGraph: {
      title: `${product.name} | Abhay’s Roof Garden`,
      description: product.description,
      images: [{ url: product.image, alt: product.name }],
    },
    twitter: {
      card: 'summary_large_image',
      title: `${product.name} | Abhay’s Roof Garden`,
      description: product.description,
      images: [product.image],
    },
  }
}

export default async function ProductPage({ params }: ProductPageProps) {
  const { slug } = await params
  const product = (await getStorefrontProductBySlug(slug)) || products.find((item) => item.slug === slug)

  if (!product) notFound()

  const allProducts = await getStorefrontProducts()
  const relatedProducts = allProducts.filter((item) => item.id !== product.id && item.slug !== product.slug)
  const basePrice = product.sizes?.[0]?.price ?? 0
  const productJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: product.name,
    image: product.gallery?.length ? product.gallery : [product.image],
    description: product.description,
    brand: { '@type': 'Brand', name: product.nursery.name },
    offers: {
      '@type': 'Offer',
      priceCurrency: 'INR',
      price: basePrice,
      availability: product.inStock ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock',
    },
  }

  return (
    <CartProvider>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(productJsonLd) }}
      />
      <SiteHeader />
      <ProductDetail product={product} relatedProducts={relatedProducts} />
    </CartProvider>
  )
}
