'use client'

import { useEffect, useState } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { ArrowRight, ArrowUpRight } from 'lucide-react'
import { useInView } from '@/hooks/use-in-view'
import { getStorefrontCategories, getStorefrontProducts } from '@/lib/api/storefront'
import type { Product } from '@/components/store/products'

type DisplayCategory = {
  name: string
  slug: string
  count: number
  image: string
  alt: string
  href: string
}

const DEFAULT_CATEGORY_IMAGES: Record<string, string> = {
  adenium: '/images/cat-flowering.png',
  bogenvalia: '/images/cat-outdoor1.png',
  cactus: '/images/cat-succulents.png',
  'dendrobium-orchids': '/images/cat-indoor.png',
  'phaleonapsis-orchids': '/images/cat-gifting1.png',
  'pots-media': '/images/cat-pots1.png',
}

const FALLBACK_CATEGORIES: DisplayCategory[] = [
  { name: 'Adenium', slug: 'adenium', count: 0, image: '/images/cat-flowering.png', alt: 'Adenium flowering plants', href: '/shop?category=adenium' },
  { name: 'Bogenvalia', slug: 'bogenvalia', count: 0, image: '/images/cat-outdoor1.png', alt: 'Bogenvalia outdoor plants', href: '/shop?category=bogenvalia' },
  { name: 'Cactus', slug: 'cactus', count: 0, image: '/images/cat-succulents.png', alt: 'Flowering cactus collection', href: '/shop?category=cactus' },
  { name: 'Dendrobium Orchids', slug: 'dendrobium-orchids', count: 0, image: '/images/cat-indoor.png', alt: 'Dendrobium orchids', href: '/shop?category=dendrobium-orchids' },
  { name: 'Phaleonapsis Orchids', slug: 'phaleonapsis-orchids', count: 0, image: '/images/cat-gifting1.png', alt: 'Phaleonapsis orchids', href: '/shop?category=phaleonapsis-orchids' },
  { name: 'Pots & Media', slug: 'pots-media', count: 0, image: '/images/cat-pots1.png', alt: 'Pots and growing media', href: '/shop?category=pots-media' },
]

export function ShopCategories() {
  const [categories, setCategories] = useState<DisplayCategory[]>(FALLBACK_CATEGORIES)

  useEffect(() => {
    Promise.all([getStorefrontCategories(), getStorefrontProducts()]).then(([cats, prods]) => {
      if (cats && cats.length > 0) {
        const mapped: DisplayCategory[] = cats.map((cat) => {
          const matchingProducts = prods.filter(
            (p: Product) =>
              p.categorySlug === cat.slug ||
              p.categoryName?.toLowerCase() === cat.name.toLowerCase()
          )
          const firstProductImg = matchingProducts[0]?.image
          return {
            name: cat.name,
            slug: cat.slug,
            count: matchingProducts.length,
            image: firstProductImg || DEFAULT_CATEGORY_IMAGES[cat.slug] || '/images/cat-flowering.png',
            alt: `${cat.name} plants at Abhay's Roof Garden`,
            href: `/shop?category=${encodeURIComponent(cat.slug)}`,
          }
        })
        setCategories(mapped)
      }
    })
  }, [])
  // Initialize scroll animation hooks
  const { ref: headerRef, isInView: headerInView } = useInView()
  const { ref: gridRef, isInView: gridInView } = useInView({ threshold: 0.15 })

  return (
    // Added overflow-hidden to prevent scrollbars during slide animations
    <section id="categories" aria-labelledby="categories-heading" className="w-full scroll-mt-20 overflow-hidden px-4 pt-8 pb-4 sm:px-6 lg:px-10 xl:px-14 lg:pt-10">
      
      <div className="mx-auto w-full max-w-[100rem]">
        {/* Header Animation Trigger */}
        <div 
          ref={headerRef}
          className={`flex items-end justify-between gap-4 transition-all duration-1000 ease-out ${headerInView ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-6'}`}
        >
          <h2 id="categories-heading" className="font-serif text-2xl font-medium tracking-tight sm:text-3xl">
            Shop by category
          </h2>
          <Link href="/shop" className="group inline-flex items-center gap-1 text-sm font-semibold text-primary transition-colors hover:text-[#1A3325]">
            View all
            <ArrowUpRight className="size-4 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" aria-hidden="true" />
          </Link>
        </div>
        
        {/* Grid Animation Trigger */}
        <ul 
          ref={gridRef}
          className="no-scrollbar -mx-4 mt-5 flex snap-x snap-mandatory scroll-px-4 gap-3 overflow-x-auto px-4 pb-2 sm:mx-0 sm:grid sm:grid-cols-4 sm:gap-x-4 sm:gap-y-8 lg:gap-x-6 xl:gap-x-8 sm:overflow-visible sm:px-0"
        >
          {categories.map((cat, index) => (
            <li 
              key={cat.name} 
              // Staggered cascade animation: Slides from right on mobile, up from bottom on desktop
              className={`w-[42%] shrink-0 snap-start sm:w-auto transition-all duration-700 ease-out ${
                gridInView ? 'opacity-100 translate-x-0 sm:translate-y-0' : 'opacity-0 translate-x-12 sm:translate-x-0 sm:translate-y-12'
              }`}
              style={{ transitionDelay: `${index * 75}ms` }}
            >
              <Link href={cat.href} className="group block">
                <div className="relative aspect-square w-full overflow-hidden rounded-2xl bg-muted shadow-sm transition-[transform,box-shadow] duration-300 ease-out group-hover:-translate-y-1.5 group-hover:shadow-lg">
                  <Image
                    src={cat.image}
                    alt={cat.alt}
                    fill
                    sizes="(min-width: 640px) 25vw, 42vw"
                    className="object-cover transition-transform duration-700 group-hover:scale-105"
                  />
                </div>
                <div className="mt-3 flex items-center justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-semibold text-foreground sm:text-base">{cat.name}</h3>
                    <p className="text-xs text-muted-foreground sm:text-sm">{cat.count} products</p>
                  </div>
                  <span className="hidden size-8 items-center justify-center rounded-full border border-border transition-colors group-hover:border-[#1A3325] group-hover:bg-[#1A3325] group-hover:text-white sm:flex">
                    <ArrowRight className="size-4" aria-hidden="true" />
                  </span>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
