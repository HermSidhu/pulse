import { useAlerts } from '../hooks/useAlerts'
import { usePrices } from '../hooks/usePrices'
import { DURATION_MS } from '@shared/types'
import './PopupView.css'

function formatTimeLeft(alert: { createdAt: number; duration: string }): string {
  if (alert.duration === 'once') return 'fires once'
  if (alert.duration === 'indefinite') return '∞'
  const durationMs = DURATION_MS[alert.duration as keyof typeof DURATION_MS]
  if (!durationMs) return '∞'
  const remaining = (alert.createdAt + durationMs) - Date.now()
  if (remaining <= 0) return 'Expired'
  const hours = Math.floor(remaining / 3600000)
  const days = Math.floor(hours / 24)
  if (days > 0) return `${days}d ${hours % 24}h left`
  const mins = Math.floor((remaining % 3600000) / 60000)
  if (hours > 0) return `${hours}h ${mins}m left`
  return `${mins}m left`
}

export default function PopupView() {
  const { alerts } = useAlerts()
  const { prices, dataSource } = usePrices()

  const activeAlerts = alerts.filter(a => a.active)

  return (
    <div className="popup">
      <div className="popup-header">
        <h3>Active Alerts</h3>
        <span className={`data-badge ${dataSource === 'finnhub-realtime' ? 'realtime' : 'delayed'}`}>
          <span className={`data-dot ${dataSource === 'finnhub-realtime' ? 'green' : 'amber'}`} />
          {dataSource === 'finnhub-realtime' ? 'Realtime' : 'Delayed ~15 min'}
        </span>
      </div>

      <div className="popup-list">
        {activeAlerts.length === 0 && (
          <div className="popup-empty">No active alerts. Add one from Settings.</div>
        )}
        {activeAlerts.map(alert => {
          const priceData = prices.get(alert.symbol)
          const currentPrice = priceData?.price
          let distancePercent: number | null = null
          let status: 'dormant' | 'near' | 'hit' = 'dormant'

          if (currentPrice != null) {
            if (alert.direction === 'above') {
              distancePercent = (alert.targetPrice - currentPrice) / alert.targetPrice
            } else {
              distancePercent = (currentPrice - alert.targetPrice) / alert.targetPrice
            }
            if (distancePercent <= 0) status = 'hit'
            else if (distancePercent <= 0.02) status = 'near'
          }

          const arrow = alert.direction === 'above' ? '↑' : '↓'

          return (
            <div key={alert.id} className="wl-item">
              <div className="wl-left">
                <span className="wl-symbol">{alert.symbol}</span>
                <span className="wl-name">{alert.name}</span>
              </div>
              <div className="wl-right">
                <div className="wl-price-col">
                  <span className="wl-current">
                    {currentPrice != null ? `$${currentPrice.toFixed(2)}` : '—'}
                  </span>
                  <span className={`wl-alert-text ${status === 'near' ? 'near' : status === 'hit' ? 'hit' : ''}`}>
                    {status === 'hit'
                      ? `⚡ HIT: $${alert.targetPrice.toFixed(2)} ${arrow}`
                      : distancePercent != null && distancePercent <= 0.02
                        ? `Alert: $${alert.targetPrice.toFixed(2)} ${arrow} (${(distancePercent * 100).toFixed(1)}%)`
                        : `Alert: $${alert.targetPrice.toFixed(2)} ${arrow}`
                    }
                  </span>
                </div>
                <div className={`wl-dot ${status}`} />
              </div>
            </div>
          )
        })}
      </div>

      <div className="popup-footer">
        <button className="popup-btn" onClick={() => window.pulseAlert.openSettings('alerts')}>
          Alerts
        </button>
        <span className="popup-copyright">© {new Date().getFullYear()} Herm Corp™</span>
        <button className="popup-btn" onClick={() => window.pulseAlert.openSettings('settings')}>
          Settings
        </button>
      </div>
    </div>
  )
}
