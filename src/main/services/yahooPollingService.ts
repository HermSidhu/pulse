import YahooFinance from 'yahoo-finance2'

const yf = new (YahooFinance as any)()
import { EventEmitter } from 'events'
import type { PriceUpdate } from '../../shared/types'

export class YahooPollingService extends EventEmitter {
  private symbols: Set<string> = new Set()
  private pollTimer: NodeJS.Timeout | null = null
  private intervalMs: number = 30000

  get isPolling(): boolean {
    return this.pollTimer !== null
  }

  startPolling(symbols: string[], intervalMs?: number): void {
    this.symbols = new Set(symbols)
    if (intervalMs) this.intervalMs = intervalMs
    this.stopPolling()
    this.poll() // immediate first poll
    this.pollTimer = setInterval(() => this.poll(), this.intervalMs)
  }

  stopPolling(): void {
    if (this.pollTimer) {
      clearInterval(this.pollTimer)
      this.pollTimer = null
    }
  }

  addSymbol(symbol: string): void {
    this.symbols.add(symbol)
  }

  removeSymbol(symbol: string): void {
    this.symbols.delete(symbol)
  }

  setInterval(ms: number): void {
    this.intervalMs = ms
    if (this.isPolling) {
      this.startPolling([...this.symbols], ms)
    }
  }

  private async poll(): Promise<void> {
    if (this.symbols.size === 0) return

    for (const symbol of this.symbols) {
      try {
        const quote = await yf.quote(symbol)
        if (quote && quote.regularMarketPrice) {
          const update: PriceUpdate = {
            symbol,
            price: quote.regularMarketPrice,
            timestamp: Date.now(),
            source: 'yahoo-delayed',
            delayMinutes: 15
          }
          this.emit('prices', [update])
        }
      } catch (err) {
        console.error(`Yahoo quote error for ${symbol}:`, err)
      }
    }
  }
}
