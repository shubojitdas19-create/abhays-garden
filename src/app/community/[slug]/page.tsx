import type { Metadata } from 'next'
import { CartProvider } from '@/components/store/cart-context'
import { SiteHeader } from '@/components/store/layout/site-header'
import { QuestionThread } from '@/components/store/community/question-thread'
import { initialQuestions, type CommunityQuestion } from '@/lib/store/community-data'
import { getStorefrontCommunity } from '@/lib/api/storefront'

type CommunityThreadPageProps = {
  params: Promise<{ slug: string }>
}

async function resolveQuestion(slug: string): Promise<CommunityQuestion | null> {
  const local = initialQuestions.find((q) => q.slug === slug)
  if (local) return local

  const dbQuestions = await getStorefrontCommunity()
  const found = dbQuestions.find((q: any) => q.slug === slug)
  if (!found) return null

  return {
    id: found.id,
    slug: found.slug,
    title: found.title,
    body: found.body,
    plantName: found.plantName,
    topicId: found.topicId,
    authorName: found.authorName,
    authorCity: found.authorCity || 'Kolkata',
    timeAgo: 'Recently',
    isoDate: found.createdAt,
    upvotes: found.upvotes || 1,
    photo: found.photo || undefined,
    answers: (found.answers || []).map((ans: any) => ({
      id: ans.id,
      authorName: ans.authorName,
      authorCity: ans.authorCity,
      timeAgo: 'Recently',
      isoDate: ans.createdAt,
      body: ans.body,
      upvotes: ans.upvotes || 0,
      photo: ans.photo,
      isOfficialNursery: ans.isOfficialNursery,
      nurseryName: ans.nurseryName,
      nurseryAvatar: ans.nurseryAvatar,
    })),
  }
}

export async function generateMetadata({ params }: CommunityThreadPageProps): Promise<Metadata> {
  const { slug } = await params
  const question = await resolveQuestion(slug)

  if (!question) {
    return {
      title: "Plant Care Discussion | Abhay's Roof Garden Community",
      description: 'Read community plant care advice and verified nursery answers.',
    }
  }

  return {
    title: `${question.title} | Abhay's Roof Garden Clinic`,
    description: question.body.slice(0, 155),
    openGraph: {
      title: question.title,
      description: question.body.slice(0, 155),
      images: question.photo ? [question.photo] : ['/images/pothos.png'],
    },
  }
}

export default async function CommunityThreadPage({ params }: CommunityThreadPageProps) {
  const { slug } = await params
  const question = await resolveQuestion(slug)

  return (
    <CartProvider>
      <SiteHeader />
      <QuestionThread slug={slug} initialQuestion={question} />
    </CartProvider>
  )
}

