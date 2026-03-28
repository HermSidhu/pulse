import { useState, useEffect } from 'react'
import { useSettings } from '../../hooks/useSettings'
import './SettingsTabs.css'

type KeyStatus = 'idle' | 'checking' | 'ok' | 'fail' | 'error'

export default function GeneralTab() {
  const { settings, updateSettings } = useSettings()
  const [apiKeyInput, setApiKeyInput] = useState('')
  const [keyStatus, setKeyStatus] = useState<KeyStatus>('idle')

  // Seed input once settings load; if a key is already saved, mark as ok
  useEffect(() => {
    if (settings?.finnhubApiKey !== undefined) {
      setApiKeyInput(settings.finnhubApiKey)
      if (settings.finnhubApiKey) setKeyStatus('ok')
    }
  }, [settings?.finnhubApiKey])

  if (!settings) return null

  const hasKey = keyStatus === 'ok'

  const handleAdd = async () => {
    if (!apiKeyInput.trim()) return
    setKeyStatus('checking')
    const result = await window.pulseAlert.testFinnhubKey(apiKeyInput)
    if (result.ok) {
      await updateSettings({ finnhubApiKey: apiKeyInput })
      setKeyStatus('ok')
    } else {
      setApiKeyInput('')
      setKeyStatus('error')
      setTimeout(() => setKeyStatus('idle'), 3000)
    }
  }

  const handleDelete = async () => {
    await updateSettings({ finnhubApiKey: '' })
    setApiKeyInput('')
    setKeyStatus('idle')
  }

  return (
    <div className="tab-content">
      <div className="setting-row">
        <div className="setting-left">
          <div className="setting-name">Finnhub API Key</div>
          <div className="setting-desc">Required for real-time data. Free at finnhub.io</div>
        </div>
        <div className="setting-input-group">
          <input
            className={`setting-input ${hasKey ? 'input-ok' : keyStatus === 'error' ? 'input-fail' : ''}`}
            type="password"
            placeholder={keyStatus === 'error' ? 'Invalid API key' : 'Enter API key...'}
            value={apiKeyInput}
            onChange={e => { setApiKeyInput(e.target.value); setKeyStatus('idle') }}
            readOnly={hasKey}
          />
          {hasKey ? (
            <button className="api-key-btn delete" onClick={handleDelete}>
              Remove
            </button>
          ) : (
            <button
              className={`api-key-btn ${keyStatus === 'checking' ? 'checking' : ''}`}
              onClick={handleAdd}
              disabled={!apiKeyInput.trim() || keyStatus === 'checking'}
            >
              {keyStatus === 'checking' ? <span className="api-key-spinner" /> : 'Add'}
            </button>
          )}
        </div>
      </div>

      <div className="setting-row">
        <div className="setting-left">
          <div className="setting-name">Launch at Login</div>
          <div className="setting-desc">Start Pulse automatically when you log in.</div>
        </div>
        <button
          className={`toggle ${settings.launchAtLogin ? 'on' : ''}`}
          onClick={() => updateSettings({ launchAtLogin: !settings.launchAtLogin })}
        >
          <span className="toggle-knob" />
        </button>
      </div>

      <div className="setting-row">
        <div className="setting-left">
          <div className="setting-name">Alert Cooldown</div>
          <div className="setting-desc">
            Minimum time between repeated notifications for the same alert.
          </div>
        </div>
        <select
          className="setting-select"
          value={settings.alertCooldownMinutes}
          onChange={e => updateSettings({ alertCooldownMinutes: parseInt(e.target.value) })}
        >
          <option value="1">1 min</option>
          <option value="5">5 min</option>
          <option value="15">15 min</option>
          <option value="30">30 min</option>
        </select>
      </div>

      <div className="setting-row">
        <div className="setting-left">
          <div className="setting-name">Yahoo Fallback Interval</div>
          <div className="setting-desc">
            How often to poll Yahoo Finance when Finnhub is unavailable.
          </div>
        </div>
        <select
          className="setting-select"
          value={settings.yahooIntervalSeconds}
          onChange={e => updateSettings({ yahooIntervalSeconds: parseInt(e.target.value) })}
        >
          <option value="15">15 sec</option>
          <option value="30">30 sec</option>
          <option value="60">60 sec</option>
        </select>
      </div>

      <div className="setting-row" style={{ marginTop: 8 }}>
        <div className="setting-left">
          <div className="setting-name">Reset All Data</div>
          <div className="setting-desc">Delete all alerts and settings. The app will restart.</div>
        </div>
        <button className="api-key-btn delete" style={{ width: 70 }} onClick={() => window.pulseAlert.resetAll()}>
          Reset
        </button>
      </div>
    </div>
  )
}
