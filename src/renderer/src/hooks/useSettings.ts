import { useEffect, useState, useCallback } from 'react'

interface Settings {
  finnhubApiKey: string
  launchAtLogin: boolean
  animationsEnabled: boolean
  peekEnabled: boolean
  soundEnabled: boolean
  animationSpeed: 'slow' | 'normal' | 'fast'
  alertCooldownMinutes: number
  yahooIntervalSeconds: number
  watchingThreshold: number
}

export function useSettings() {
  const [settings, setSettingsState] = useState<Settings | null>(null)

  useEffect(() => {
    window.pulseAlert.getSettings().then(setSettingsState)
  }, [])

  const updateSettings = useCallback(async (updates: Partial<Settings>) => {
    const result = await window.pulseAlert.setSettings(updates)
    setSettingsState(result)
  }, [])

  return { settings, updateSettings }
}
