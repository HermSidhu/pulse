import { useEffect, useState, useCallback } from 'react'

// Inline the types since renderer can't import from shared directly in all builds
interface Alert {
  id: string
  symbol: string
  name: string
  direction: 'above' | 'below'
  targetPrice: number
  duration: string
  createdAt: number
  triggeredAt?: number
  active: boolean
}

export function useAlerts() {
  const [alerts, setAlerts] = useState<Alert[]>([])

  const refresh = useCallback(async () => {
    const list = await window.pulseAlert.getAlerts()
    setAlerts(list)
  }, [])

  useEffect(() => {
    // Initial fetch
    refresh()

    // Listen for broadcasts from main process (add/remove/update from any window)
    const unsub = window.pulseAlert.onAlertsUpdate((list) => {
      setAlerts(list)
    })
    return unsub
  }, [refresh])

  const addAlert = useCallback(async (alert: {
    symbol: string
    name: string
    direction: 'above' | 'below'
    targetPrice: number
    duration: string
    logoUrl?: string
  }) => {
    await window.pulseAlert.addAlert(alert as any)
    await refresh()
  }, [refresh])

  const removeAlert = useCallback(async (id: string) => {
    await window.pulseAlert.removeAlert(id)
    await refresh()
  }, [refresh])

  const updateAlert = useCallback(async (id: string, updates: {
    direction?: 'above' | 'below'
    targetPrice?: number
    duration?: string
  }) => {
    await window.pulseAlert.updateAlert(id, updates as any)
    await refresh()
  }, [refresh])

  return { alerts, addAlert, removeAlert, updateAlert, refresh }
}
