import Store from 'electron-store'
import type { Alert, Settings } from '../shared/types'
import { DEFAULT_SETTINGS } from '../shared/types'

interface StoreSchema {
  alerts: Alert[]
  settings: Settings
}

const store = new Store<StoreSchema>({
  defaults: {
    alerts: [],
    settings: DEFAULT_SETTINGS
  }
})

export function getAlerts(): Alert[] {
  return store.get('alerts')
}

export function setAlerts(alerts: Alert[]): void {
  store.set('alerts', alerts)
}

export function addAlert(alert: Alert): void {
  const alerts = getAlerts()
  alerts.push(alert)
  setAlerts(alerts)
}

export function removeAlert(id: string): void {
  const alerts = getAlerts().filter(a => a.id !== id)
  setAlerts(alerts)
}

export function updateAlert(id: string, updates: Partial<Alert>): void {
  const alerts = getAlerts().map(a => a.id === id ? { ...a, ...updates } : a)
  setAlerts(alerts)
}

export function getSettings(): Settings {
  return { ...DEFAULT_SETTINGS, ...store.get('settings') }
}

export function setSettings(updates: Partial<Settings>): Settings {
  const current = getSettings()
  const merged = { ...current, ...updates }
  store.set('settings', merged)
  return merged
}

export function resetAll(): void {
  store.clear()
  store.set('alerts', [])
  store.set('settings', DEFAULT_SETTINGS)
}

export default store
