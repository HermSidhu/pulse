import { useState, useEffect } from 'react'
import AlertsTab from '../components/settings/AlertsTab'
import AnimationsTab from '../components/settings/AnimationsTab'
import GeneralTab from '../components/settings/GeneralTab'
import SupportTab from '../components/settings/SupportTab'
import './SettingsView.css'

type Tab = 'alerts' | 'animations' | 'settings' | 'support'

const TAB_LABELS: Record<Tab, string> = {
  alerts: 'Alerts',
  animations: 'Animations',
  settings: 'Settings',
  support: '☕'
}

export default function SettingsView() {
  const [activeTab, setActiveTab] = useState<Tab>('settings')

  useEffect(() => {
    const unsub = window.pulseAlert.onSetTab((tab) => {
      setActiveTab(tab as Tab)
    })
    return unsub
  }, [])

  return (
    <div className="settings">
      <div className="settings-titlebar">
        <span className="titlebar-text">Pulse — Settings</span>
      </div>

      <div className="settings-tabs">
        {(['alerts', 'animations', 'settings', 'support'] as Tab[]).map(tab => (
          <button
            key={tab}
            className={`settings-tab ${activeTab === tab ? 'active' : ''}`}
            onClick={() => setActiveTab(tab)}
          >
            {TAB_LABELS[tab]}
          </button>
        ))}
      </div>

      <div className="settings-body">
        {activeTab === 'alerts' && <AlertsTab />}
        {activeTab === 'animations' && <AnimationsTab />}
        {activeTab === 'settings' && <GeneralTab />}
        {activeTab === 'support' && <SupportTab />}
      </div>

      <div className="settings-copyright">
        © {new Date().getFullYear()} Herm Corp™
      </div>
    </div>
  )
}
