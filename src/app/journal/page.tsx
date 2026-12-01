import type { Metadata } from 'next'
import { CartProvider } from '@/components/store/cart-context'
import { SiteHeader } from '@/components/store/layout/site-header'
import { JournalIndex } from '@/components/store/journal/journal-index'
import { getStorefrontJournalArticles } from '@/lib/api/storefront'
import type { JournalArticle } from '@/lib/store/journal-data'

export const metadata: Metadata = {
  title: "The Rooftop Journal: Plant Care Guides & Stories | Abhay's Roof Garden",
  description:
    'Read seasonal Indian plant care manuals, chunky soil recipes, balcony styling blueprints, and grower notes from Abhay’s Roof Garden Collective.',
  openGraph: {
    title: "The Rooftop Journal | Abhay's Roof Garden",
    description:
      'Editorial botanical stories, repotting manuals, and urban gardening wisdom written by local rooftop growers.',
    images: ['/images/rooftop.png'],
  },
}

export default async function JournalPage() {
  const data = await getStorefrontJournalArticles()
  const initialArticles: JournalArticle[] = (data || []).map((d: any) => {
    let steps = []
    try {
      steps = typeof d.steps === 'string' ? JSON.parse(d.steps) : d.steps || []
    } catch {
      steps = []
    }

    let bodyParagraphs = []
    try {
      bodyParagraphs =
        typeof d.bodyParagraphs === 'string'
          ? JSON.parse(d.bodyParagraphs)
          : d.bodyParagraphs || [d.excerpt]
    } catch {
      bodyParagraphs = [d.excerpt]
    }

    let productSlugs = []
    try {
      productSlugs =
        typeof d.featuredProductSlugs === 'string'
          ? JSON.parse(d.featuredProductSlugs)
          : d.featuredProductSlugs || []
    } catch {
      productSlugs = []
    }

    return {
      slug: d.slug,
      title: d.title,
      excerpt: d.excerpt,
      categoryId: (d.categoryId || 'seasonal-care') as any,
      readTime: d.readTime || '4 min read',
      publishedAt: new Intl.DateTimeFormat('en-IN', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      }).format(new Date(d.publishedAt || d.createdAt)),
      isoDate: d.publishedAt || d.createdAt,
      coverImage: d.coverImage || '/images/hero-rooftop.png',
      heroCaption: d.heroCaption || d.title,
      author: {
        name: d.authorName || 'Abhay Sen',
        role: d.authorRole || 'Founder & Master Grower',
        bio: d.authorBio || 'Cultivating acclimatised indoor foliage on a South Kolkata terrace.',
        avatar: d.authorAvatar || '/images/customer-1.jpg',
        coverPhoto: d.coverImage || '/images/hero-rooftop.png',
        nurserySlug: 'abhays-roof-garden',
        nurseryName: "Abhay's Flagship Nursery",
      },
      featuredProductSlugs: productSlugs,
      leadParagraph: d.leadParagraph || d.excerpt,
      bodyParagraphs,
      pullQuote: {
        text: d.careTip || d.excerpt,
        attribution: d.authorName || 'Abhay Sen',
      },
      stepsHeading: d.stepsHeading || 'Essential Care Routine',
      steps,
      closingParagraph:
        'With mindful observation, your plants will reward you with lush, radiant growth.',
      careTip: d.careTip || 'Water thoroughly only when topsoil is dry.',
    }
  })

  return (
    <CartProvider>
      <SiteHeader />
      <JournalIndex initialArticles={initialArticles} />
    </CartProvider>
  )
}

