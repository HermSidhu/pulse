import { useSettings } from '../../hooks/useSettings'
import './SettingsTabs.css'

export default function AnimationsTab() {
  const { settings, updateSettings } = useSettings()

  if (!settings) return null

  const animationsOn = settings.animationsEnabled

  return (
    <div className="tab-content">
      <div className="setting-row">
        <div className="setting-left">
          <div className="setting-name">Alert Animation</div>
          <div className="setting-desc">
            When an alert triggers, the stock icon flies across your screen.
          </div>
        </div>
        <button
          className={`toggle ${animationsOn ? 'on' : ''}`}
          onClick={() => updateSettings({ animationsEnabled: !animationsOn })}
        >
          <span className="toggle-knob" />
        </button>
      </div>

      <div className="setting-row">
        <div className="setting-left">
          <div className="setting-name">Sound Effects</div>
          <div className="setting-desc">Play a sound when an alert triggers.</div>
        </div>
        <button
          className={`toggle ${settings.soundEnabled ? 'on' : ''}`}
          onClick={() => updateSettings({ soundEnabled: !settings.soundEnabled })}
        >
          <span className="toggle-knob" />
        </button>
      </div>
    </div>
  )
}
