export type AlertDirection = 'above' | 'below'

export type AlertDuration = 'once' | '1h' | '6h' | '24h' | '7d' | '30d' | 'indefinite'

export const DURATION_MS: Record<AlertDuration, number | null> = {
  'once': null,
  '1h': 60 * 60 * 1000,
  '6h': 6 * 60 * 60 * 1000,
  '24h': 24 * 60 * 60 * 1000,
  '7d': 7 * 24 * 60 * 60 * 1000,
  '30d': 30 * 24 * 60 * 60 * 1000,
  'indefinite': null
}

export const DURATION_LABELS: Record<AlertDuration, string> = {
  'once': '1 Alert',
  '1h': '1 hour',
  '6h': '6 hours',
  '24h': '24 hours',
  '7d': '7 days',
  '30d': '30 days',
  'indefinite': 'Indefinite'
}

export interface Alert {
  id: string
  symbol: string
  name: string
  direction: AlertDirection
  targetPrice: number
  duration: AlertDuration
  createdAt: number
  triggeredAt?: number
  active: boolean
  logoUrl?: string
}

export type PulseState = 'idle' | 'watching' | 'alert' | 'flying'

export type DataSource = 'finnhub-realtime' | 'yahoo-delayed'

export interface PriceUpdate {
  symbol: string
  price: number
  timestamp: number
  source: DataSource
  delayMinutes?: number
}

export interface StockSearchResult {
  symbol: string
  name: string
  exchange: string
  type: string
}

export interface StockQuote {
  symbol: string
  name: string
  price: number
  changePercent: number
  exchange: string
}

export interface PulseStateEvent {
  state: PulseState
  symbol?: string
  price?: number
  target?: number
  name?: string
  logoUrl?: string
}

export interface Settings {
  finnhubApiKey: string
  launchAtLogin: boolean
  animationsEnabled: boolean
  peekEnabled: boolean
  soundEnabled: boolean
  animationSpeed: 'slow' | 'normal' | 'fast'
  alertCooldownMinutes: number
  yahooIntervalSeconds: number
  watchingThreshold: number // 0.02 = 2%
}

export const DEFAULT_SETTINGS: Settings = {
  finnhubApiKey: '',
  launchAtLogin: false,
  animationsEnabled: true,
  peekEnabled: false,
  soundEnabled: true,
  animationSpeed: 'normal',
  alertCooldownMinutes: 5,
  yahooIntervalSeconds: 15,
  watchingThreshold: 0.02
}

// IPC Channel names
export const IPC = {
  PRICES_UPDATE: 'stock:prices-update',
  DATA_SOURCE: 'stock:data-source',
  ALERT_ADD: 'alert:add',
  ALERT_REMOVE: 'alert:remove',
  ALERT_UPDATE: 'alert:update',
  ALERT_LIST: 'alert:list',
  SETTINGS_GET: 'settings:get',
  SETTINGS_SET: 'settings:set',
  STOCK_SEARCH: 'stock:search',
  STOCK_QUOTE: 'stock:quote',
  PULSE_STATE: 'pulse:state',
  OPEN_SETTINGS: 'app:open-settings',
  SETTINGS_SET_TAB: 'settings:set-tab',
  FINNHUB_TEST: 'finnhub:test',
  RESET_ALL: 'app:reset-all',
} as const
