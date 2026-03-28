import { Notification, nativeImage } from 'electron'
import { EventEmitter } from 'events'
import { execFile } from 'child_process'
import { join } from 'path'
import type { Alert, PulseState, PulseStateEvent, PriceUpdate, Settings } from '../../shared/types'
import { DURATION_MS } from '../../shared/types'
import * as store from '../store'

// Pulse icon for notifications — resolved relative to the app resources folder
function getPulseIcon() {
  try {
    const iconPath = join(__dirname, '../../../resources/pulse-icon.png')
    const img = nativeImage.createFromPath(iconPath)
    if (!img.isEmpty()) return img
  } catch { /* ignore */ }
  return undefined
}

const STATE_PRIORITY: Record<PulseState, number> = {
  idle: 0,
  watching: 1,
  alert: 2,
  flying: 3
}

export class AlertEngine extends EventEmitter {
  private cooldowns: Map<string, number> = new Map() // alertId -> last trigger timestamp
  private currentState: PulseState = 'idle'
  private flyQueue: Array<{ alert: Alert; price: number }> = []
  private flyingTimeout: NodeJS.Timeout | null = null

  evaluate(prices: Map<string, PriceUpdate>): void {
    const alerts = store.getAlerts().filter(a => a.active)
    const settings = store.getSettings()
    let highestState: PulseState = 'idle'
    const triggers: Array<{ alert: Alert; price: number }> = []

    for (const alert of alerts) {
      // Check expiry
      if (this.isExpired(alert)) {
        this.handleExpired(alert)
        continue
      }

      const priceData = prices.get(alert.symbol)
      if (!priceData) continue

      const { state } = this.evaluateAlert(alert, priceData.price, settings.watchingThreshold)

      if (state === 'flying' && !this.isInCooldown(alert.id, settings.alertCooldownMinutes)) {
        triggers.push({ alert, price: priceData.price })
      }

      if (STATE_PRIORITY[state] > STATE_PRIORITY[highestState]) {
        highestState = state
      }
    }

    // Handle all triggers — emit one pulse-state event per triggered alert
    if (triggers.length > 0) {
      for (const { alert, price } of triggers) {
        this.handleTrigger(alert, price, settings)
        if (settings.animationsEnabled) {
          const event: PulseStateEvent = {
            state: 'flying',
            symbol: alert.symbol,
            price,
            target: alert.targetPrice,
            name: alert.name,
            logoUrl: alert.logoUrl
          }
          this.emit('pulse-state', event)
        }
      }
      // Reset state so next trigger is always treated as a fresh fly
      this.currentState = 'idle'
      return
    }

    // Emit pulse state if changed (only matters if animations are enabled)
    if (highestState !== this.currentState) {
      this.currentState = highestState
      if (highestState === 'watching' && settings.animationsEnabled && settings.peekEnabled) {
        this.emit('pulse-state', { state: 'watching' } as PulseStateEvent)
      } else if (highestState === 'idle') {
        this.emit('pulse-state', { state: 'idle' } as PulseStateEvent)
      }
    }
  }

  private evaluateAlert(
    alert: Alert,
    currentPrice: number,
    watchingThreshold: number
  ): { state: PulseState; distancePercent: number } {
    let distance: number

    if (alert.direction === 'above') {
      distance = (alert.targetPrice - currentPrice) / alert.targetPrice
    } else {
      distance = (currentPrice - alert.targetPrice) / alert.targetPrice
    }

    let state: PulseState
    if (distance <= 0) {
      state = 'flying' // threshold crossed
    } else if (distance <= watchingThreshold) {
      state = 'watching'
    } else {
      state = 'idle'
    }

    return { state, distancePercent: distance }
  }

  private handleTrigger(alert: Alert, currentPrice: number, settings: Settings): void {
    // Set cooldown
    this.cooldowns.set(alert.id, Date.now())

    // Mark as triggered — deactivate immediately if duration is 'once'
    store.updateAlert(alert.id, {
      triggeredAt: Date.now(),
      ...(alert.duration === 'once' ? { active: false } : {})
    })

    // Always send macOS notification with Pulse icon
    const direction = alert.direction === 'above' ? '↑' : '↓'
    const icon = getPulseIcon()
    const notification = new Notification({
      title: `${alert.symbol} hit $${alert.targetPrice.toFixed(2)} ${direction}`,
      body: `${alert.name} crossed your target of $${alert.targetPrice.toFixed(2)}. Currently at $${currentPrice.toFixed(2)}.`,
      silent: true, // we handle sound ourselves below
      ...(icon ? { icon } : {})
    })
    notification.show()

    // Play sound if enabled
    if (settings.soundEnabled) {
      execFile('afplay', ['/System/Library/Sounds/Funk.aiff'], { timeout: 3000 }, () => {})
    }
  }

  private handleExpired(alert: Alert): void {
    store.updateAlert(alert.id, { active: false })

    const icon = getPulseIcon()
    const notification = new Notification({
      title: `Alert Expired: ${alert.symbol}`,
      body: `Your alert for ${alert.name} ${alert.direction} $${alert.targetPrice.toFixed(2)} has expired without triggering.`,
      silent: true,
      ...(icon ? { icon } : {})
    })
    notification.show()
  }

  private isExpired(alert: Alert): boolean {
    const durationMs = DURATION_MS[alert.duration]
    if (durationMs === null) return false // indefinite
    return Date.now() > alert.createdAt + durationMs
  }

  private isInCooldown(alertId: string, cooldownMinutes: number): boolean {
    const lastTrigger = this.cooldowns.get(alertId)
    if (!lastTrigger) return false
    return Date.now() - lastTrigger < cooldownMinutes * 60 * 1000
  }

  getDistancePercent(alert: Alert, currentPrice: number): number {
    if (alert.direction === 'above') {
      return (alert.targetPrice - currentPrice) / alert.targetPrice
    } else {
      return (currentPrice - alert.targetPrice) / alert.targetPrice
    }
  }
}
