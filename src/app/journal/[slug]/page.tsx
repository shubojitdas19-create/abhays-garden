import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { CartProvider } from '@/components/store/cart-context'
import { SiteHeader } from '@/components/store/layout/site-header'
import { ArticleReader } from '@/components/store/journal/article-reader'
import { getJournalArticleBySlug, journalArticles, type JournalArticle } from '@/lib/store/journal-data'
import { getStorefrontJournalArticles } from '@/lib/api/storefront'

type JournalArticlePageProps = {
  params: Promise<{ slug: string }>
}

async function resolveArticle(slug: string): Promise<JournalArticle | undefined> {
  const local = getJournalArticleBySlug(slug)
  if (local) return local

  const dbArticles = await getStorefrontJournalArticles()
  const matched = dbArticles.find((d: any) => d.slug === slug)
  if (!matched) return undefined

  let steps = []
  try {
    steps = typeof matched.steps === 'string' ? JSON.parse(matched.steps) : matched.steps || []
  } catch {
    steps = []
  }

  let bodyParagraphs = []
  try {
    bodyParagraphs =
      typeof matched.bodyParagraphs === 'string'
        ? JSON.parse(matched.bodyParagraphs)
        : matched.bodyParagraphs || [matched.excerpt]
  } catch {
    bodyParagraphs = [matched.excerpt]
  }

  let productSlugs = []
  try {
    productSlugs =
      typeof matched.featuredProductSlugs === 'string'
        ? JSON.parse(matched.featuredProductSlugs)
        : matched.featuredProductSlugs || []
  } catch {
    productSlugs = []
  }

  return {
    slug: matched.slug,
    title: matched.title,
    excerpt: matched.excerpt,
    categoryId: (matched.categoryId || 'seasonal-care') as any,
    readTime: matched.readTime || '4 min read',
    publishedAt: new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }).format(
      new Date(matched.publishedAt || matched.createdAt)
    ),
    isoDate: matched.publishedAt || matched.createdAt,
    coverImage: matched.coverImage || '/images/hero-rooftop.png',
    heroCaption: matched.heroCaption || matched.title,
    author: {
      name: matched.authorName || 'Abhay Sen',
      role: matched.authorRole || 'Founder & Master Grower',
      bio: matched.authorBio || 'Cultivating acclimatised indoor foliage on a South Kolkata terrace.',
      avatar: matched.authorAvatar || '/images/customer-1.jpg',
      coverPhoto: matched.coverImage || '/images/hero-rooftop.png',
      nurserySlug: 'abhays-roof-garden',
      nurseryName: "Abhay's Flagship Nursery",
    },
    featuredProductSlugs: productSlugs,
    leadParagraph: matched.leadParagraph || matched.excerpt,
    bodyParagraphs,
    pullQuote: {
      text: matched.careTip || matched.excerpt,
      attribution: matched.authorName || 'Abhay Sen',
    },
    stepsHeading: matched.stepsHeading || 'Essential Care Routine',
    steps,
    closingParagraph: 'With mindful observation, your plants will reward you with lush, radiant growth.',
    careTip: matched.careTip || 'Water thoroughly only when topsoil is dry.',
  }
}

export function generateStaticParams() {
  return journalArticles.map((article) => ({ slug: article.slug }))
}

export async function generateMetadata({ params }: JournalArticlePageProps): Promise<Metadata> {
  const { slug } = await params
  const article = await resolveArticle(slug)

  if (!article) {
    return {
      title: "Guide Not Found | Abhay's Roof Garden Journal",
    }
  }

  return {
    title: `${article.title} | Abhay's Roof Garden Journal`,
    description: article.excerpt,
    openGraph: {
      title: article.title,
      description: article.excerpt,
      type: 'article',
      publishedTime: article.isoDate,
      authors: [article.author.name],
      images: [article.coverImage],
    },
  }
}

export default async function JournalArticlePage({ params }: JournalArticlePageProps) {
  const { slug } = await params
  const article = await resolveArticle(slug)

  if (!article) {
    notFound()
  }

  return (
    <CartProvider>
      <SiteHeader />
      <ArticleReader article={article} />
    </CartProvider>
  )
}

