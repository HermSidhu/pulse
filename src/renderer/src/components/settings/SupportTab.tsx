import bmcQr from '../../assets/bmc-qr.png'
import './SupportTab.css'

const BMC_URL = 'https://www.buymeacoffee.com/hermsidhu'

export default function SupportTab() {
  return (
    <div className="support-tab">
      <p className="support-desc">
        I build macOS apps solo in my spare time — focused on doing one thing well,
        no subscriptions, no bloat, just tools that get out of your way.
        Your support keeps the ideas alive.
      </p>

      <img src={bmcQr} className="support-qr" alt="Buy Me a Coffee QR code" />

      <button className="support-bmc-btn" onClick={() => window.pulseAlert.openExternal(BMC_URL)}>
        ☕ Buy Me a Coffee
      </button>
    </div>
  )
}
