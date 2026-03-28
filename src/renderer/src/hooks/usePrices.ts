import { useEffect, useState } from 'react'

interface PriceUpdate {
  symbol: string
  price: number
  timestamp: number
  source: 'finnhub-realtime' | 'yahoo-delayed'
  delayMinutes?: number
}

type DataSource = 'finnhub-realtime' | 'yahoo-delayed'

export function usePrices() {
  const [prices, setPrices] = useState<Map<string, PriceUpdate>>(new Map())
  const [dataSource, setDataSource] = useState<DataSource>('yahoo-delayed')

  useEffect(() => {
    const unsubPrices = window.pulseAlert.onPricesUpdate((updates) => {
      setPrices(prev => {
        const next = new Map(prev)
        for (const u of updates) {
          next.set(u.symbol, u)
        }
        return next
      })
    })

    const unsubSource = window.pulseAlert.onDataSource((source) => {
      setDataSource(source)
    })

    return () => {
      unsubPrices()
      unsubSource()
    }
  }, [])

  return { prices, dataSource }
}
