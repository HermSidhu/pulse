import { useEffect, useRef, useState } from 'react'

interface FlyingItem {
  key: string
  symbol?: string
  price?: number
  target?: number
  name?: string
  logoUrl?: string
  yIndex: number
}

export function usePulseState() {
  const [watching, setWatching] = useState(false)
  const [flyingQueue, setFlyingQueue] = useState<FlyingItem[]>([])
  const counterRef = useRef(0)

  useEffect(() => {
    const unsub = window.pulseAlert.onPulseState((event) => {
      if (event.state === 'flying') {
        const key = `fly-${Date.now()}-${counterRef.current++}`
        setFlyingQueue(q => {
          const yIndex = q.length
          return [...q, { key, symbol: event.symbol, price: event.price, target: event.target, name: event.name, logoUrl: event.logoUrl, yIndex }]
        })
        // Auto-remove after animation completes
        setTimeout(() => {
          setFlyingQueue(q => {
            const filtered = q.filter(i => i.key !== key)
            // Re-index remaining items
            return filtered.map((item, i) => ({ ...item, yIndex: i }))
          })
        }, 6500)
      } else if (event.state === 'watching') {
        setWatching(true)
      } else if (event.state === 'idle') {
        setWatching(false)
        setFlyingQueue([])
      }
    })
    return unsub
  }, [])

  return { watching, flyingQueue }
}
