import {
  Product,
  Nursery,
  ProductFilter,
  products as fallbackProducts,
  nurseries as fallbackNurseries,
} from '@/components/store/products'

export const VANIJ_API_BASE =
  process.env.NEXT_PUBLIC_VANIJ_API_URL || 'http://localhost:3000'
export const VANIJ_STORE_SLUG =
  process.env.NEXT_PUBLIC_VANIJ_STORE_SLUG || 'abhays-roof-garden'
export const VANIJ_STORE_ID =
  process.env.NEXT_PUBLIC_VANIJ_STORE_ID || '2721d18f-21b0-440c-86e2-deba28965d0d'

const defaultPots = [
  { id: 'nursery-pot', name: 'Nursery Grow Bag / Pot', price: 0, image: '/images/pot-terracotta.jpg' },
]

/**
 * Transform raw backend product row into frontend Product object
 */
export function transformDbProduct(raw: any): Product {
  let specs: any = {}
  try {
    specs = typeof raw.specifications === 'string'
      ? JSON.parse(raw.specifications)
      : (raw.specifications || {})
  } catch {
    specs = {}
  }

  // Derive gallery & primary image
  const gallery = Array.isArray(raw.media) && raw.media.length > 0
    ? raw.media.map((m: any) => m.url)
    : [raw.image || '/images/monstera.png']
  const primaryImage = gallery[0] || '/images/monstera.png'

  // Resolve selling price vs compare-at (MRP) price
  const rawBase = Number(raw.basePrice || 0)
  const rawDiscount = raw.discountPrice != null ? Number(raw.discountPrice) : 0
  const hasHigherCompare = rawDiscount > rawBase && rawBase > 0
  const hasLowerSale = rawDiscount > 0 && rawDiscount < rawBase
  const sellingBase = hasLowerSale ? rawDiscount : rawBase
  const compareBase = hasHigherCompare ? rawDiscount : hasLowerSale ? rawBase : undefined

  // Derive sizes from variants
  let sizes = []
  if (Array.isArray(raw.variants) && raw.variants.length > 0) {
    sizes = raw.variants.map((v: any) => {
      const vPrice = Number(v.priceOverride || sellingBase || 0)
      return {
        label: v.title as 'S' | 'M' | 'L',
        price: vPrice,
        mrp: compareBase && compareBase > vPrice ? compareBase : undefined,
        height: '',
      }
    })
  } else {
    sizes = [
      {
        label: 'M' as const,
        price: sellingBase,
        mrp: compareBase && compareBase > sellingBase ? compareBase : undefined,
        height: '',
      },
    ]
  }

  // Map nursery
  let nursery: Nursery = fallbackNurseries[0]
  if (raw.seller) {
    nursery = {
      id: raw.seller.id,
      slug: raw.seller.slug,
      name: raw.seller.name,
      tagline: raw.seller.specialty || 'Verified Partner Nursery',
      location: raw.seller.location || 'Kolkata, West Bengal',
      rating: Number(raw.seller.rating || 4.9),
      reviewsCount: Number(raw.seller.reviewsCount || 100),
      image: raw.seller.bannerUrl || '/images/hero-rooftop.png',
      avatar: raw.seller.avatarUrl || '/images/customer-1.jpg',
      verified: Boolean(raw.seller.isVerified ?? true),
      specialty: raw.seller.specialty || 'Botanical Nursery',
      bio: raw.seller.bio || 'Curated partner nursery.',
    }
  } else if (specs.nurserySlug) {
    const matched = fallbackNurseries.find((n) => n.slug === specs.nurserySlug)
    if (matched) nursery = matched
  }

  return {
    id: raw.id,
    slug: raw.slug,
    tag: specs.tag || raw.category?.name || 'LIVE PLANT',
    name: raw.name,
    botanical: specs.botanical || raw.category?.name || raw.name,
    description: raw.description || '',
    careSummary: specs.careSummary || {
      light: 'Bright indirect',
      water: 'Once a week',
      difficulty: 1,
      petFriendly: true,
      airPurifying: true,
    },
    image: primaryImage,
    gallery,
    rating: Number(specs.rating || 4.9),
    reviews: Number(specs.reviewsCount || 0),
    badge: specs.badge || (raw.isFeatured ? 'Best Seller' : undefined),
    isFeatured: Boolean(raw.isFeatured),
    categoryName: raw.category?.name || undefined,
    categorySlug: raw.category?.slug || undefined,
    sizes,
    pots: defaultPots,
    filters: Array.isArray(specs.filters) ? specs.filters : (['all'] as ProductFilter[]),
    nursery,
    inStock: !raw.isArchived,
  }
}

/**
 * Fetch all products with dynamic category, seller or query filters
 */
export async function getStorefrontProducts(params?: {
  category?: string
  seller?: string
  q?: string
}): Promise<Product[]> {
  try {
    const url = new URL(`${VANIJ_API_BASE}/api/storefront/products`)
    url.searchParams.set('storeId', VANIJ_STORE_ID)
    url.searchParams.set('limit', '100')
    if (params?.category) url.searchParams.set('category', params.category)
    if (params?.seller) url.searchParams.set('seller', params.seller)
    if (params?.q) url.searchParams.set('q', params.q)

    const res = await fetch(url.toString(), {
      next: { revalidate: 30 },
    })

    if (!res.ok) throw new Error(`Status ${res.status}`)
    const json = await res.json()
    if (!json.success || !Array.isArray(json.data) || json.data.length === 0) {
      return fallbackProducts
    }

    return json.data.map(transformDbProduct)
  } catch (err) {
    console.warn('[Storefront SDK] Using fallback products catalog:', err)
    return fallbackProducts
  }
}

/**
 * Fetch a single product by slug
 */
export async function getStorefrontProductBySlug(slug: string): Promise<Product | null> {
  try {
    const url = new URL(`${VANIJ_API_BASE}/api/storefront/products`)
    url.searchParams.set('storeId', VANIJ_STORE_ID)
    url.searchParams.set('slug', slug)

    const res = await fetch(url.toString(), {
      next: { revalidate: 30 },
    })

    if (!res.ok) throw new Error(`Status ${res.status}`)
    const json = await res.json()
    if (json.success && Array.isArray(json.data) && json.data.length > 0) {
      return transformDbProduct(json.data[0])
    }

    return fallbackProducts.find((p) => p.slug === slug) || null
  } catch (err) {
    console.warn(`[Storefront SDK] Falling back for slug ${slug}:`, err)
    return fallbackProducts.find((p) => p.slug === slug) || null
  }
}

/**
 * Fetch all registered partner nurseries
 */
export async function getStorefrontNurseries(): Promise<Nursery[]> {
  try {
    const res = await fetch(
      `${VANIJ_API_BASE}/api/storefront/${VANIJ_STORE_SLUG}/sellers`,
      { next: { revalidate: 120 } }
    )
    if (!res.ok) throw new Error(`Status ${res.status}`)
    const json = await res.json()
    const sellersList = Array.isArray(json.data) ? json.data : Array.isArray(json.sellers) ? json.sellers : []
    if (!json.success || sellersList.length === 0) {
      return [fallbackNurseries[0]]
    }

    return [
      fallbackNurseries[0], // Keep Flagship rooftop nursery as anchor
      ...sellersList.map((s: any) => {
        const fallback = fallbackNurseries.find((fn) => 
          fn.slug === s.slug || 
          fn.name.toLowerCase() === s.name.toLowerCase() ||
          (fn.slug.includes('eden-green') && s.slug.includes('eden-green')) ||
          (fn.slug.includes('salt-lake') && s.slug.includes('salt-lake')) ||
          (fn.slug.includes('bonsai') && s.slug.includes('bonsai'))
        )

        return {
          id: s.id,
          slug: s.slug || fallback?.slug || 'nursery',
          name: s.name,
          tagline: s.specialty || fallback?.tagline || 'Verified Partner Nursery',
          location: s.city || s.location || fallback?.location || 'Kolkata, West Bengal',
          distanceKm: fallback?.distanceKm,
          rating: Number(s.rating || fallback?.rating || 4.9),
          reviewsCount: Number(s.productsCount ? s.productsCount * 30 : fallback?.reviewsCount || 100),
          image: s.bannerUrl || fallback?.image || '/images/hero-rooftop.png',
          avatar: s.logoUrl || s.avatarUrl || fallback?.avatar || '/images/customer-1.jpg',
          verified: Boolean(s.isVerified ?? true),
          specialty: s.specialty || fallback?.specialty || 'Botanical Nursery',
          bio: s.bio || fallback?.bio || 'Homegrown specialist nursery.',
        }
      }),
    ]
  } catch (err) {
    console.warn('[Storefront SDK] Falling back to default nurseries:', err)
    return [fallbackNurseries[0]]
  }
}

/**
 * Submit checkout order to backend
 */
export async function submitStorefrontCheckout(orderData: {
  customerName: string
  customerEmail: string
  customerPhone: string
  shippingAddress: any
  totalAmount: number
  paymentMethod: 'COD' | 'ONLINE'
  items: Array<{
    productId: string
    variantId?: string
    price: number
    quantity: number
    name?: string
  }>
}) {
  const res = await fetch(
    `${VANIJ_API_BASE}/api/storefront/${VANIJ_STORE_SLUG}/checkout`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(orderData),
    }
  )

  const json = await res.json()
  return json
}

/**
 * Fetch live order tracking details
 */
export async function getStorefrontOrderDetails(orderNumber: string) {
  const res = await fetch(
    `${VANIJ_API_BASE}/api/storefront/${VANIJ_STORE_SLUG}/orders/${orderNumber}`,
    { cache: 'no-store' }
  )
  if (!res.ok) return null
  const json = await res.json()
  return json.success ? json.order : null
}

/**
 * Submit inbound grower partner application
 */
export async function submitGrowerApplication(data: {
  name: string
  phone: string
  email: string
  nurseryName: string
  location: string
  specialty?: string
  experienceYears?: number
  plantTypes?: string
  message?: string
  aadhaarNumber?: string
  aadhaarDocUrl?: string
  termsAccepted?: boolean
  marketingConsent?: boolean
}) {
  const res = await fetch(
    `${VANIJ_API_BASE}/api/storefront/${VANIJ_STORE_SLUG}/sellers/apply`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    }
  )
  return res.json()
}

export async function getGrowerApplicationStatus(email: string) {
  try {
    const res = await fetch(
      `${VANIJ_API_BASE}/api/storefront/${VANIJ_STORE_SLUG}/sellers/apply?email=${encodeURIComponent(email)}`,
      { cache: 'no-store' }
    )
    return res.json()
  } catch {
    return { success: false, data: null }
  }
}

/**
 * Fetch customer reviews
 */
export async function getStorefrontReviews(productId?: string) {
  try {
    const url = new URL(`${VANIJ_API_BASE}/api/storefront/${VANIJ_STORE_SLUG}/reviews`)
    if (productId) url.searchParams.set('productId', productId)

    const res = await fetch(url.toString(), { next: { revalidate: 60 } })
    if (!res.ok) return []
    const json = await res.json()
    return Array.isArray(json.reviews) ? json.reviews : []
  } catch (err) {
    console.warn('[Storefront SDK] Review fetch error:', err)
    return []
  }
}

/**
 * Submit a customer review
 */
export async function submitStorefrontReview(data: {
  customerName: string
  email: string
  phone: string
  rating: number
  text: string
  location?: string
  productId?: string
}) {
  const res = await fetch(
    `${VANIJ_API_BASE}/api/storefront/${VANIJ_STORE_SLUG}/reviews`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: data.customerName,
        customerName: data.customerName,
        email: data.email,
        phone: data.phone,
        rating: data.rating,
        text: data.text,
        location: data.location || 'Kolkata',
        productId: data.productId,
      }),
    }
  )
  return res.json()
}

/**
 * Submit consultation or newsletter lead
 */
export async function submitStorefrontLead(data: {
  name: string
  phone: string
  email?: string
  address?: string
  message?: string
  marketingConsent?: boolean
  claimDiscount?: boolean
}) {
  try {
    const res = await fetch(`${VANIJ_API_BASE}/api/storefront/${VANIJ_STORE_SLUG}/leads`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: data.name,
        phone: data.phone,
        email: data.email,
        address: data.address || 'Kolkata, West Bengal',
        message: data.message || 'Storefront Consultation Request',
        marketingConsent: data.marketingConsent,
        claimDiscount: data.claimDiscount,
      }),
    })
    return res.json()
  } catch (err) {
    console.warn('[Storefront SDK] Lead submission warning:', err)
    return { success: false }
  }
}

export async function validateStorefrontPromoCode(code: string, subtotal: number) {
  try {
    const res = await fetch(`${VANIJ_API_BASE}/api/storefront/${VANIJ_STORE_SLUG}/coupons/validate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code, subtotal }),
    })
    return res.json()
  } catch {
    return { success: false, error: 'Could not validate promo code.' }
  }
}

export interface StorefrontSettings {
  storeName: string
  currency: string
  storeModel: string
  isQuoteBased: boolean
  isCodEnabled: boolean
  paymentProvider: string
}

/**
 * Fetch store public settings (COD enabled, payment provider, currency)
 */
export async function getStorefrontSettings(): Promise<StorefrontSettings | null> {
  try {
    const res = await fetch(`${VANIJ_API_BASE}/api/storefront/${VANIJ_STORE_SLUG}/settings`)
    if (!res.ok) return null
    const json = await res.json()
    return json.success ? json.data : null
  } catch (err) {
    console.warn('[Storefront SDK] Settings fetch error:', err)
    return null
  }
}

/**
 * Fetch permanent community questions & answers from database
 */
export async function getStorefrontCommunity() {
  try {
    const res = await fetch(`${VANIJ_API_BASE}/api/storefront/${VANIJ_STORE_SLUG}/community`, {
      next: { revalidate: 30 },
    })
    if (!res.ok) return []
    const json = await res.json()
    return json.success && Array.isArray(json.data) ? json.data : []
  } catch (err) {
    console.warn('[Storefront SDK] Community fetch warning:', err)
    return []
  }
}

/**
 * Submit community question to permanent database
 */
export async function submitStorefrontCommunityQuestion(data: {
  title: string
  body: string
  plantName: string
  topicId: string
  authorName: string
  authorCity?: string
  photo?: string
  slug?: string
}) {
  try {
    const res = await fetch(`${VANIJ_API_BASE}/api/storefront/${VANIJ_STORE_SLUG}/community`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    })
    return res.json()
  } catch (err) {
    console.warn('[Storefront SDK] Community question submit error:', err)
    return { success: false }
  }
}

/**
 * Submit community answer to permanent database
 */
export async function submitStorefrontCommunityAnswer(data: {
  questionId: string
  authorName: string
  authorCity?: string
  body: string
  photo?: string
  isOfficialNursery?: boolean
  nurseryName?: string
}) {
  try {
    const res = await fetch(`${VANIJ_API_BASE}/api/storefront/${VANIJ_STORE_SLUG}/community`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...data, type: 'answer' }),
    })
    return res.json()
  } catch (err) {
    console.warn('[Storefront SDK] Community answer submit error:', err)
    return { success: false }
  }
}

/**
 * Fetch published journal articles from database
 */
export async function getStorefrontJournalArticles() {
  try {
    const res = await fetch(`${VANIJ_API_BASE}/api/storefront/${VANIJ_STORE_SLUG}/journal`, {
      next: { revalidate: 60 },
    })
    if (!res.ok) return []
    const json = await res.json()
    return json.success && Array.isArray(json.data) ? json.data : []
  } catch (err) {
    console.warn('[Storefront SDK] Journal fetch warning:', err)
    return []
  }
}

export async function getStorefrontCategories(): Promise<Array<{ id: string; name: string; slug: string }>> {
  try {
    const res = await fetch(`${VANIJ_API_BASE}/api/storefront/filters?storeId=${VANIJ_STORE_ID}`, {
      next: { revalidate: 30 },
    })
    if (!res.ok) return []
    const json = await res.json()
    const list = json.data?.categories ?? json.categories
    return json.success && Array.isArray(list) ? list : []
  } catch {
    return []
  }
}

export async function getStorefrontCustomerOrders(params: { email?: string; phone?: string }) {
  try {
    const url = new URL(`${VANIJ_API_BASE}/api/storefront/${VANIJ_STORE_SLUG}/orders`)
    if (params.email) url.searchParams.set('email', params.email)
    if (params.phone) url.searchParams.set('phone', params.phone)
    const res = await fetch(url.toString(), { cache: 'no-store' })
    if (!res.ok) return []
    const json = await res.json()
    return json.success && Array.isArray(json.orders) ? json.orders : []
  } catch {
    return []
  }
}



