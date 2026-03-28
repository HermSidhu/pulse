import { useState, useCallback, useRef, useEffect } from 'react'
import { useAlerts } from '../../hooks/useAlerts'
import { DURATION_MS } from '@shared/types'
import './AlertsTab.css'

interface SearchResult {
  symbol: string
  name: string
  exchange: string
  type: string
}

interface StockQuote {
  symbol: string
  name: string
  price: number
  changePercent: number
  exchange: string
}

interface Alert {
  id: string
  symbol: string
  name: string
  direction: 'above' | 'below'
  targetPrice: number
  duration: string
  createdAt: number
  active: boolean
}

function formatTimeLeft(createdAt: number, duration: string): string {
  if (duration === 'once') return 'fires once'
  if (duration === 'indefinite') return '∞'
  const durationMs = DURATION_MS[duration as keyof typeof DURATION_MS]
  if (!durationMs) return '∞'
  const remaining = (createdAt + durationMs) - Date.now()
  if (remaining <= 0) return 'Expired'
  const hours = Math.floor(remaining / 3600000)
  const days = Math.floor(hours / 24)
  if (days > 0) return `Expires in ${days}d`
  const mins = Math.floor((remaining % 3600000) / 60000)
  if (hours > 0) return `Expires in ${hours}h`
  return `Expires in ${mins}m`
}

async function fetchQuoteWithTimeout(symbol: string): Promise<StockQuote | null> {
  const timeout = new Promise<null>(resolve => setTimeout(() => resolve(null), 8000))
  return Promise.race([window.pulseAlert.getStockQuote(symbol), timeout])
}

async function resolveLogoDataUri(symbol: string): Promise<string | undefined> {
  const sym = symbol.toUpperCase()
  const symLower = symbol.toLowerCase()
  const candidates = [
    `https://s3-symbol-logo.tradingview.com/${symLower}.svg`,
    `https://financialmodelingprep.com/image-stock/${sym}.png`,
    `https://s.yimg.com/lb/brands/150x150/${symLower}.png`,
  ]
  for (const url of candidates) {
    try {
      const res = await fetch(url)
      if (!res.ok) continue
      const blob = await res.blob()
      if (blob.size === 0) continue
      const dataUri = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader()
        reader.onload = () => resolve(reader.result as string)
        reader.onerror = reject
        reader.readAsDataURL(blob)
      })
      return dataUri
    } catch { /* try next */ }
  }
  return undefined
}

function isPriceValid(val: string): boolean {
  if (!val.trim()) return true // empty is not an error, just incomplete
  const n = parseFloat(val.replace(/[^0-9.]/g, ''))
  return !isNaN(n) && n > 0
}

export default function AlertsTab() {
  const { alerts, addAlert, removeAlert, updateAlert } = useAlerts()

  // Form state
  const [searchQuery, setSearchQuery] = useState('')
  const [searchResults, setSearchResults] = useState<SearchResult[]>([])
  const [showResults, setShowResults] = useState(false)
  const [selectedStock, setSelectedStock] = useState<SearchResult | null>(null)
  const [stockQuote, setStockQuote] = useState<StockQuote | null>(null)
  const [quoteLoading, setQuoteLoading] = useState(false)
  const [quoteError, setQuoteError] = useState(false)
  const [direction, setDirection] = useState<'above' | 'below'>('above')
  const [targetPrice, setTargetPrice] = useState('')
  const [duration, setDuration] = useState('once')
  const [highlightedIndex, setHighlightedIndex] = useState(-1)

  // Form visibility + edit mode
  const [formOpen, setFormOpen] = useState(false)
  const [logoUrl, setLogoUrl] = useState<string | undefined>(undefined)
  const [editingId, setEditingId] = useState<string | null>(null)

  const searchTimerRef = useRef<NodeJS.Timeout | null>(null)
  const wrapperRef = useRef<HTMLDivElement>(null)
  const formRef = useRef<HTMLDivElement>(null)
  const listRef = useRef<HTMLDivElement>(null)

  const isEditing = editingId !== null
  const priceInvalid = targetPrice !== '' && !isPriceValid(targetPrice)

  // Reset highlighted index when results change
  useEffect(() => {
    setHighlightedIndex(-1)
  }, [searchResults])

  // Scroll highlighted item into view
  useEffect(() => {
    if (highlightedIndex >= 0 && listRef.current) {
      const items = listRef.current.querySelectorAll('.search-item')
      items[highlightedIndex]?.scrollIntoView({ block: 'nearest' })
    }
  }, [highlightedIndex])

  // Debounced search — disabled when editing (symbol is locked)
  const handleSearch = useCallback((query: string) => {
    setSearchQuery(query)
    setSelectedStock(null)
    setStockQuote(null)
    setQuoteError(false)
    if (searchTimerRef.current) clearTimeout(searchTimerRef.current)
    if (query.trim().length < 1) {
      setSearchResults([])
      setShowResults(false)
      return
    }
    searchTimerRef.current = setTimeout(async () => {
      const results = await window.pulseAlert.searchStocks(query)
      setSearchResults(results)
      setShowResults(results.length > 0)
    }, 300)
  }, [])

  // Click outside to close dropdown
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target as Node)) {
        setShowResults(false)
      }
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [])

  const loadQuote = async (symbol: string) => {
    setQuoteLoading(true)
    setStockQuote(null)
    setQuoteError(false)
    try {
      const quote = await fetchQuoteWithTimeout(symbol)
      if (quote) {
        setStockQuote(quote)
      } else {
        setQuoteError(true)
      }
    } catch {
      setQuoteError(true)
    } finally {
      setQuoteLoading(false)
    }
  }

  const handleSelectStock = async (result: SearchResult) => {
    setSelectedStock(result)
    setSearchQuery(result.symbol)
    setShowResults(false)
    setHighlightedIndex(-1)
    const [, dataUri] = await Promise.all([loadQuote(result.symbol), resolveLogoDataUri(result.symbol)])
    setLogoUrl(dataUri)
  }

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!showResults || searchResults.length === 0) return

    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setHighlightedIndex(i => Math.min(i + 1, searchResults.length - 1))
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setHighlightedIndex(i => Math.max(i - 1, 0))
    } else if (e.key === 'Enter') {
      e.preventDefault()
      if (highlightedIndex >= 0 && highlightedIndex < searchResults.length) {
        handleSelectStock(searchResults[highlightedIndex])
      }
    } else if (e.key === 'Escape') {
      setShowResults(false)
      setHighlightedIndex(-1)
    }
  }

  const resetForm = () => {
    setSearchQuery('')
    setSelectedStock(null)
    setStockQuote(null)
    setQuoteError(false)
    setTargetPrice('')
    setDirection('above')
    setDuration('once')
    setLogoUrl(undefined)
    setEditingId(null)
    setShowResults(false)
    setHighlightedIndex(-1)
    setFormOpen(false)
  }

  const handleEdit = async (alert: Alert) => {
    setFormOpen(true)
    setEditingId(alert.id)
    setSelectedStock({ symbol: alert.symbol, name: alert.name, exchange: '', type: '' })
    setSearchQuery(alert.symbol)
    setDirection(alert.direction)
    setTargetPrice(String(alert.targetPrice))
    setDuration(alert.duration)
    setShowResults(false)
    setHighlightedIndex(-1)
    setTimeout(() => formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 50)
    await loadQuote(alert.symbol)
  }

  const handleSubmit = async () => {
    const price = parseFloat(targetPrice.replace(/[^0-9.]/g, ''))
    if (isNaN(price) || price <= 0) return

    if (isEditing) {
      await updateAlert(editingId!, { direction, targetPrice: price, duration })
    } else {
      if (!selectedStock) return
      await addAlert({ symbol: selectedStock.symbol, name: selectedStock.name, direction, targetPrice: price, duration, logoUrl })
    }
    resetForm()
  }

  const handleDeleteClick = (e: React.MouseEvent, alertId: string) => {
    e.stopPropagation()
    if (editingId === alertId) resetForm()
    removeAlert(alertId)
  }

  const canSubmit = isEditing
    ? (!!targetPrice && !priceInvalid)
    : (!!selectedStock && !!targetPrice && !priceInvalid)

  const activeAlerts = alerts.filter(a => a.active)
  const changePositive = stockQuote && stockQuote.changePercent >= 0

  return (
    <div className="alerts-tab" ref={formRef}>

      {/* Collapsible form */}
      {formOpen ? (
        <>
          <div className="form-section-header">
            {isEditing ? (
              <span className="form-section-title">Editing: <strong>{selectedStock?.symbol}</strong></span>
            ) : (
              <span className="form-section-title">New Alert</span>
            )}
            <button className="cancel-edit-btn" onClick={resetForm}>✕ Cancel</button>
          </div>

          {/* Stock search — locked when editing */}
          <div className="form-group">
            <label className="form-label">
              {isEditing ? 'Stock (locked)' : 'Search Stock'}
            </label>
            <div className="search-wrapper" ref={wrapperRef}>
              <input
                className={`input input-wide ${isEditing ? 'input-locked' : ''}`}
                placeholder="Search by name or symbol..."
                value={searchQuery}
                onChange={e => !isEditing && handleSearch(e.target.value)}
                onFocus={() => !isEditing && searchResults.length > 0 && setShowResults(true)}
                onKeyDown={!isEditing ? handleKeyDown : undefined}
                readOnly={isEditing}
              />
              {showResults && !isEditing && (
                <div className="search-results" ref={listRef}>
                  {searchResults.map((r, i) => (
                    <div
                      key={r.symbol}
                      className={`search-item ${highlightedIndex === i ? 'highlighted' : ''}`}
                      onMouseDown={() => handleSelectStock(r)}
                      onMouseEnter={() => setHighlightedIndex(i)}
                    >
                      <span className="search-symbol">{r.symbol}</span>
                      <span className="search-name">{r.name}</span>
                      <span className="search-exchange">{r.exchange}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Ticker info card */}
            {selectedStock && stockQuote && (
              <div className="ticker-card">
                <div className="ticker-card-left">
                  <span className="ticker-card-symbol">{selectedStock.symbol}</span>
                  <span className="ticker-card-name">{stockQuote?.name || selectedStock.name}</span>
                  {stockQuote?.exchange && (
                    <span className="ticker-card-exchange">{stockQuote.exchange}</span>
                  )}
                </div>
                <div className="ticker-card-right">
                  {quoteLoading ? (
                    <span className="ticker-card-loading">Loading...</span>
                  ) : quoteError ? (
                    <span className="ticker-card-loading">Unavailable</span>
                  ) : stockQuote ? (
                    <>
                      <span className="ticker-card-price">${stockQuote.price.toFixed(2)}</span>
                      <span className={`ticker-card-change ${changePositive ? 'positive' : 'negative'}`}>
                        {changePositive ? '+' : ''}{stockQuote.changePercent.toFixed(2)}%
                      </span>
                    </>
                  ) : null}
                </div>
              </div>
            )}
          </div>

          {/* Condition row */}
          <div className="form-group">
            <label className="form-label">Alert Condition</label>
            <div className="form-row">
              <select
                className="select"
                value={direction}
                onChange={e => setDirection(e.target.value as 'above' | 'below')}
              >
                <option value="above">Goes above ↑</option>
                <option value="below">Goes below ↓</option>
              </select>
              <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 4 }}>
                <input
                  className={`input ${priceInvalid ? 'input-error' : ''}`}
                  placeholder="Target price"
                  value={targetPrice}
                  onChange={e => setTargetPrice(e.target.value)}
                  style={{ width: '100%' }}
                />
                {priceInvalid && (
                  <span className="price-error">Enter a valid price</span>
                )}
              </div>
              <select
                className="select"
                value={duration}
                onChange={e => setDuration(e.target.value)}
                style={{ minWidth: 120 }}
              >
                <option value="once">1 Alert</option>
                <option value="1h">1 hour</option>
                <option value="6h">6 hours</option>
                <option value="24h">24 hours</option>
                <option value="7d">7 days</option>
                <option value="30d">30 days</option>
                <option value="indefinite">Indefinite</option>
              </select>
            </div>
            <div className="form-sublabels">
              <span style={{ flex: '0 0 100px' }}>Direction</span>
              <span style={{ flex: 1 }}>Price target</span>
              <span style={{ flex: '0 0 120px' }}>Duration</span>
            </div>
          </div>

          <button
            className={`btn-primary ${isEditing ? 'btn-save' : ''}`}
            onClick={handleSubmit}
            disabled={!canSubmit}
            tabIndex={-1}
          >
            {isEditing ? '✓ Save Changes' : '+ Add Alert'}
          </button>
        </>
      ) : (
        <button
          className="btn-primary"
          onClick={() => setFormOpen(true)}
          tabIndex={-1}
        >
          + New Alert
        </button>
      )}

      {/* Alert list */}
      <div className="alert-list">
        <label className="form-label" style={{ marginTop: 24, display: 'block' }}>Active Alerts</label>
        {activeAlerts.length === 0 ? (
          <div className="alerts-empty">
            No active alerts yet.
          </div>
        ) : (
          activeAlerts.map(alert => (
            <div
              key={alert.id}
              className={`alert-item ${editingId === alert.id ? 'alert-item-editing' : ''}`}
            >
              <div className="alert-left">
                <span className="alert-symbol">{alert.symbol}</span>
                <span className="alert-detail">
                  {alert.direction === 'above' ? 'Above' : 'Below'}{' '}
                  <span className="highlight">${alert.targetPrice.toFixed(2)}</span>
                </span>
              </div>
              <div className="alert-right">
                <span className="alert-active-badge">active</span>
                <span className="alert-expires">{formatTimeLeft(alert.createdAt, alert.duration)}</span>
                <button
                  className="alert-edit"
                  onClick={() => editingId === alert.id ? resetForm() : handleEdit(alert)}
                  title="Edit alert"
                >
                  {editingId === alert.id ? '✕' : '✎'}
                </button>
                <button
                  className="alert-delete"
                  onClick={e => handleDeleteClick(e, alert.id)}
                  title="Delete alert"
                >
                  🗑
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  )
}
