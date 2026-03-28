import { EventEmitter } from 'events'
import { FinnhubService } from './finnhubService'
import { YahooPollingService } from './yahooPollingService'
import type { DataSource, PriceUpdate } from '../../shared/types'

export class StockDataService extends EventEmitter {
  private finnhub: FinnhubService
  private yahoo: YahooPollingService
  private prices: Map<string, PriceUpdate> = new Map()
  private _activeSource: DataSource = 'yahoo-delayed'
  private symbols: Set<string> = new Set()
  private yahooIntervalMs: number = 30000

  constructor() {
    super()
    this.finnhub = new FinnhubService()
    this.yahoo = new YahooPollingService()

    this.finnhub.on('prices', (updates: PriceUpdate[]) => {
      this.handleUpdates(updates)
    })

    this.yahoo.on('prices', (updates: PriceUpdate[]) => {
      this.handleUpdates(updates)
    })
  }

  get activeSource(): DataSource {
    return this._activeSource
  }

  getPrice(symbol: string): PriceUpdate | undefined {
    return this.prices.get(symbol)
  }

  getAllPrices(): PriceUpdate[] {
    return [...this.prices.values()]
  }

  async start(symbols: string[], apiKey?: string, yahooIntervalMs?: number): Promise<void> {
    if (symbols.length === 0) return

    this.symbols = new Set(symbols)
    this.yahooIntervalMs = yahooIntervalMs || 30000

    // Always start Yahoo as baseline
    this.yahoo.startPolling(symbols, this.yahooIntervalMs)
    this._activeSource = 'yahoo-delayed'
    this.emit('source-change', this._activeSource)

    // Try Finnhub if key provided
    if (apiKey) {
      try {
        await this.finnhub.connect(apiKey, symbols)
        this._activeSource = 'finnhub-realtime'
        this.emit('source-change', this._activeSource)
        // Stop Yahoo for symbols Finnhub supports, keep it for those it doesn't (e.g. BTC-USD)
        this.yahoo.stopPolling()
        const yahooFallbackSymbols = this.getUnsupportedByFinnhub()
        if (yahooFallbackSymbols.length > 0) {
          this.yahoo.startPolling(yahooFallbackSymbols, this.yahooIntervalMs)
        }
      } catch (err) {
        console.warn('Finnhub connection failed, using Yahoo fallback:', err)
      }
    }

    // Listen for Finnhub disconnect — fall back to Yahoo for everything
    this.finnhub.on('close', () => {
      if (this._activeSource === 'finnhub-realtime') {
        this._activeSource = 'yahoo-delayed'
        this.emit('source-change', this._activeSource)
        this.yahoo.startPolling([...this.symbols], this.yahooIntervalMs)
      }
    })
  }

  // Reconnect Finnhub with a new API key (called when user saves key in settings)
  async reconnectFinnhub(apiKey: string): Promise<void> {
    if (!apiKey || this.symbols.size === 0) return
    this.finnhub.disconnect()
    try {
      await this.finnhub.connect(apiKey, [...this.symbols])
      this._activeSource = 'finnhub-realtime'
      this.emit('source-change', this._activeSource)
      this.yahoo.stopPolling()
      const yahooFallbackSymbols = this.getUnsupportedByFinnhub()
      if (yahooFallbackSymbols.length > 0) {
        this.yahoo.startPolling(yahooFallbackSymbols, this.yahooIntervalMs)
      }
    } catch (err) {
      console.warn('Finnhub reconnect failed, staying on Yahoo:', err)
    }
  }

  // Update Yahoo polling interval (called when user changes setting)
  updateYahooInterval(intervalMs: number): void {
    this.yahooIntervalMs = intervalMs
    // Only restart Yahoo if it's currently the active source
    if (this._activeSource === 'yahoo-delayed') {
      this.yahoo.setInterval(intervalMs)
    }
  }

  // Symbols containing '-' (e.g. BTC-USD, ETH-USD) aren't supported by Finnhub's WebSocket
  private getUnsupportedByFinnhub(): string[] {
    return [...this.symbols].filter(s => s.includes('-'))
  }

  addSymbol(symbol: string): void {
    this.symbols.add(symbol)
    if (this.finnhub.isConnected && !symbol.includes('-')) {
      this.finnhub.subscribe(symbol)
    } else if (symbol.includes('-')) {
      // Crypto/forex — always use Yahoo regardless of Finnhub status
      this.yahoo.addSymbol(symbol)
    }
  }

  removeSymbol(symbol: string): void {
    this.symbols.delete(symbol)
    this.finnhub.unsubscribe(symbol)
    this.yahoo.removeSymbol(symbol)
    this.prices.delete(symbol)
  }

  stop(): void {
    this.finnhub.disconnect()
    this.yahoo.stopPolling()
    this.prices.clear()
  }

  private handleUpdates(updates: PriceUpdate[]): void {
    for (const update of updates) {
      this.prices.set(update.symbol, update)
    }
    this.emit('prices', updates)
  }
}
