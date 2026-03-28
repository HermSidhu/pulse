import { contextBridge, ipcRenderer } from 'electron'
import type { Alert, AlertDirection, AlertDuration, DataSource, PulseStateEvent, PriceUpdate, Settings, StockQuote, StockSearchResult } from '../shared/types'

const api = {
  // Stock search
  searchStocks: (query: string): Promise<StockSearchResult[]> =>
    ipcRenderer.invoke('stock:search', query),

  getStockQuote: (symbol: string): Promise<StockQuote | null> =>
    ipcRenderer.invoke('stock:quote', symbol),

  testFinnhubKey: (apiKey: string): Promise<{ ok: boolean }> =>
    ipcRenderer.invoke('finnhub:test', apiKey),

  // Price updates
  onPricesUpdate: (callback: (prices: PriceUpdate[]) => void) => {
    const handler = (_: Electron.IpcRendererEvent, data: PriceUpdate[]) => callback(data)
    ipcRenderer.on('stock:prices-update', handler)
    return () => ipcRenderer.removeListener('stock:prices-update', handler)
  },

  onDataSource: (callback: (source: DataSource) => void) => {
    const handler = (_: Electron.IpcRendererEvent, data: DataSource) => callback(data)
    ipcRenderer.on('stock:data-source', handler)
    return () => ipcRenderer.removeListener('stock:data-source', handler)
  },

  // Alerts
  addAlert: (alert: {
    symbol: string
    name: string
    direction: AlertDirection
    targetPrice: number
    duration: AlertDuration
  }): Promise<Alert> => ipcRenderer.invoke('alert:add', alert),

  removeAlert: (id: string): Promise<void> =>
    ipcRenderer.invoke('alert:remove', id),

  updateAlert: (id: string, updates: {
    direction?: AlertDirection
    targetPrice?: number
    duration?: AlertDuration
  }): Promise<void> => ipcRenderer.invoke('alert:update', id, updates),

  getAlerts: (): Promise<Alert[]> =>
    ipcRenderer.invoke('alert:list'),

  onAlertsUpdate: (callback: (alerts: Alert[]) => void) => {
    const handler = (_: Electron.IpcRendererEvent, data: Alert[]) => callback(data)
    ipcRenderer.on('alert:list', handler)
    return () => ipcRenderer.removeListener('alert:list', handler)
  },

  // Settings
  getSettings: (): Promise<Settings> =>
    ipcRenderer.invoke('settings:get'),

  setSettings: (settings: Partial<Settings>): Promise<Settings> =>
    ipcRenderer.invoke('settings:set', settings),

  // Pulse state
  onPulseState: (callback: (state: PulseStateEvent) => void) => {
    const handler = (_: Electron.IpcRendererEvent, data: PulseStateEvent) => callback(data)
    ipcRenderer.on('pulse:state', handler)
    return () => ipcRenderer.removeListener('pulse:state', handler)
  },

  // Navigation
  openSettings: (tab?: string): void => {
    ipcRenderer.send('app:open-settings', tab)
  },

  onSetTab: (callback: (tab: string) => void) => {
    const handler = (_: Electron.IpcRendererEvent, tab: string) => callback(tab)
    ipcRenderer.on('settings:set-tab', handler)
    return () => ipcRenderer.removeListener('settings:set-tab', handler)
  },

  resetAll: (): Promise<void> =>
    ipcRenderer.invoke('app:reset-all'),

  openExternal: (url: string): void => { ipcRenderer.send('app:open-external', url) },
}

contextBridge.exposeInMainWorld('pulseAlert', api)

export type PulseAPI = typeof api
