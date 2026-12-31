'use client'

import { useEffect, useState } from 'react'
import { Leaf, Truck } from 'lucide-react'

const messages = [
  { icon: Truck, content: <>Safe, breathable eco-transit packaging on every plant · Rooted with love in Bengal</> },
  { icon: Leaf, content: <>Wrong plant or transit damage? Claim within 24 hours after delivery with an unedited 360° video from before opening</> },
]

export function AnnouncementBar() {
  const [active, setActive] = useState(0)

  useEffect(() => {
    const interval = window.setInterval(() => setActive((current) => (current + 1) % messages.length), 4000)
    return () => window.clearInterval(interval)
  }, [])

  const MessageIcon = messages[active].icon

  return (
    <div className="w-full bg-[#1A3325]">
      <div className="mx-auto max-w-7xl px-4 py-2.5 sm:px-6 lg:px-8">
        <p key={active} className="flex min-h-5 flex-wrap items-center justify-center gap-x-2 gap-y-1 text-center text-xs font-medium tracking-wide text-white animate-announcement-in sm:text-sm" aria-live="polite">
          <MessageIcon className="size-4 shrink-0 text-[#E5A849]" aria-hidden="true" />
          <span>{messages[active].content}</span>
        </p>
      </div>
    </div>
  )
}
