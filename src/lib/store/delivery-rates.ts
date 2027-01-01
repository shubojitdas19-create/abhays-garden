export type PlantSize = 'S' | 'M' | 'L' | 'XL' | 'XXL'

const SIZE_RANK: Record<PlantSize, number> = {
  S: 1,
  M: 2,
  L: 3,
  XL: 4,
  XXL: 5,
}

export function normalizeSize(raw?: string): PlantSize {
  const upper = (raw || 'M').trim().toUpperCase()
  if (upper === 'XXL') return 'XXL'
  if (upper === 'XL') return 'XL'
  if (upper === 'L') return 'L'
  if (upper === 'S') return 'S'
  return 'M'
}

/**
 * West Bengal PIN codes span 700001–743999, excluding 737xxx (Sikkim).
 * Returns true if the 6-digit PIN belongs to West Bengal.
 */
export function isWestBengalPincode(pin: string): boolean | null {
  const digits = pin.replace(/\D/g, '')
  if (digits.length !== 6) return null
  const num = Number(digits)
  if (num >= 737000 && num <= 737999) return false // Sikkim
  return num >= 700001 && num <= 743999
}

export function resolveDeliveryZone(state: string, postalCode: string): {
  isWB: boolean
  mismatch: boolean
  pinChecked: boolean
} {
  const pinWB = isWestBengalPincode(postalCode)
  const stateWB = state.trim().toLowerCase() === 'west bengal'
  if (pinWB !== null) {
    return {
      isWB: pinWB,
      mismatch: pinWB !== stateWB,
      pinChecked: true,
    }
  }
  return {
    isWB: stateWB,
    mismatch: false,
    pinChecked: false,
  }
}

export function calculateDeliveryCharge(
  items: Array<{ size?: string; quantity: number }>,
  state: string,
  postalCode: string
): {
  fee: number
  isWB: boolean
  mismatch: boolean
  pinChecked: boolean
  highestSize: PlantSize
  totalPlants: number
} {
  const { isWB, mismatch, pinChecked } = resolveDeliveryZone(state, postalCode)

  let totalPlants = 0
  let highestSize: PlantSize = 'S'

  for (const item of items) {
    const qty = Math.max(1, Number(item.quantity || 1))
    totalPlants += qty
    const sz = normalizeSize(item.size)
    if (SIZE_RANK[sz] > SIZE_RANK[highestSize]) {
      highestSize = sz
    }
  }

  if (totalPlants === 0) {
    return { fee: 0, isWB, mismatch, pinChecked, highestSize: 'M', totalPlants: 0 }
  }

  let fee = 0
  if (highestSize === 'S') {
    if (totalPlants <= 4) fee = isWB ? 79 : 99
    else if (totalPlants <= 10) fee = isWB ? 89 : 119
    else fee = isWB ? 99 : 129
  } else if (highestSize === 'M') {
    if (totalPlants <= 2) fee = isWB ? 89 : 109
    else if (totalPlants <= 7) fee = isWB ? 99 : 119
    else if (totalPlants <= 10) fee = isWB ? 119 : 129
    else fee = isWB ? 149 : 169
  } else if (highestSize === 'L') {
    if (totalPlants <= 3) fee = isWB ? 79 : 99
    else if (totalPlants <= 7) fee = isWB ? 109 : 139
    else if (totalPlants <= 10) fee = isWB ? 165 : 219
    else if (totalPlants <= 15) fee = isWB ? 199 : 249
    else fee = isWB ? 299 : 349
  } else if (highestSize === 'XL') {
    const parcels = Math.ceil(totalPlants / 2)
    fee = parcels * (isWB ? 169 : 229)
  } else {
    // XXL
    fee = totalPlants * (isWB ? 189 : 319)
  }

  return { fee, isWB, mismatch, pinChecked, highestSize, totalPlants }
}
