import WebSocket from 'ws'
import { EventEmitter } from 'events'
import type { PriceUpdate } from '../../shared/types'

export class FinnhubService extends EventEmitter {
  private ws: WebSocket | null = null
  private apiKey: string = ''
  private symbols: Set<string> = new Set()
  private reconnectTimer: NodeJS.Timeout | null = null
  private reconnectDelay = 1000
  private maxReconnectDelay = 30000
  private connected = false
  private heartbeatTimer: NodeJS.Timeout | null = null

  get isConnected(): boolean {
    return this.connected
  }

  async connect(apiKey: string, symbols: string[]): Promise<void> {
    this.apiKey = apiKey
    this.symbols = new Set(symbols)

    if (!apiKey) {
      throw new Error('No Finnhub API key provided')
    }

    return new Promise((resolve, reject) => {
      try {
        this.ws = new WebSocket(`wss://ws.finnhub.io?token=${apiKey}`)

        this.ws.on('open', () => {
          console.log('Finnhub WebSocket connected')
          this.connected = true
          this.reconnectDelay = 1000
          this.subscribeAll()
          this.startHeartbeat()
          resolve()
        })

        this.ws.on('message', (data: WebSocket.Data) => {
          try {
            const msg = JSON.parse(data.toString())
            if (msg.type === 'trade' && msg.data) {
              const updates: PriceUpdate[] = msg.data.map((trade: any) => ({
                symbol: trade.s,
                price: trade.p,
                timestamp: trade.t,
                source: 'finnhub-realtime' as const
              }))
              this.emit('prices', updates)
            }
          } catch (e) {
            // ignore parse errors
          }
        })

        this.ws.on('close', () => {
          console.log('Finnhub WebSocket closed')
          this.connected = false
          this.stopHeartbeat()
          this.scheduleReconnect()
        })

        this.ws.on('error', (err) => {
          console.error('Finnhub WebSocket error:', err.message)
          if (!this.connected) {
            reject(err)
          }
        })
      } catch (err) {
        reject(err)
      }
    })
  }

  private subscribeAll(): void {
    for (const symbol of this.symbols) {
      this.subscribe(symbol)
    }
  }

  subscribe(symbol: string): void {
    this.symbols.add(symbol)
    if (this.ws && this.connected) {
      this.ws.send(JSON.stringify({ type: 'subscribe', symbol }))
    }
  }

  unsubscribe(symbol: string): void {
    this.symbols.delete(symbol)
    if (this.ws && this.connected) {
      this.ws.send(JSON.stringify({ type: 'unsubscribe', symbol }))
    }
  }

  private startHeartbeat(): void {
    this.stopHeartbeat()
    this.heartbeatTimer = setInterval(() => {
      if (this.ws && this.connected) {
        try {
          this.ws.ping()
        } catch {
          // will trigger close event
        }
      }
    }, 30000)
  }

  private stopHeartbeat(): void {
    if (this.heartbeatTimer) {
      clearInterval(this.heartbeatTimer)
      this.heartbeatTimer = null
    }
  }

  private scheduleReconnect(): void {
    if (this.reconnectTimer) return
    console.log(`Finnhub reconnecting in ${this.reconnectDelay}ms...`)
    this.reconnectTimer = setTimeout(async () => {
      this.reconnectTimer = null
      try {
        await this.connect(this.apiKey, [...this.symbols])
      } catch {
        this.reconnectDelay = Math.min(this.reconnectDelay * 2, this.maxReconnectDelay)
        this.scheduleReconnect()
      }
    }, this.reconnectDelay)
  }

  disconnect(): void {
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer)
      this.reconnectTimer = null
    }
    this.stopHeartbeat()
    if (this.ws) {
      this.ws.removeAllListeners()
      this.ws.close()
      this.ws = null
    }
    this.connected = false
  }
}
