import YahooFinance from 'yahoo-finance2'
import type { StockQuote, StockSearchResult } from '../../shared/types'

const yf = new (YahooFinance as any)()

export async function searchStocks(query: string): Promise<StockSearchResult[]> {
  if (!query || query.trim().length < 1) return []

  try {
    const result = await yf.search(query, {
      quotesCount: 6,
      newsCount: 0
    })

    return (result.quotes || [])
      .filter((q: any) => q.quoteType === 'EQUITY' || q.quoteType === 'ETF' || q.quoteType === 'CRYPTOCURRENCY')
      .slice(0, 6)
      .map((q: any) => ({
        symbol: q.symbol || '',
        name: q.shortname || q.longname || q.symbol || '',
        exchange: q.exchange || '',
        type: q.quoteType || ''
      }))
  } catch (err) {
    console.error('Yahoo search error:', err)
    return []
  }
}

export async function getStockQuote(symbol: string): Promise<StockQuote | null> {
  if (!symbol) return null
  try {
    const result = await yf.quote(symbol)
    if (!result) return null
    return {
      symbol,
      name: (result as any).shortName || (result as any).longName || symbol,
      price: (result as any).regularMarketPrice ?? 0,
      changePercent: (result as any).regularMarketChangePercent ?? 0,
      exchange: (result as any).fullExchangeName || (result as any).exchange || ''
    }
  } catch (err) {
    console.error('Yahoo quote error:', err)
    return null
  }
}
