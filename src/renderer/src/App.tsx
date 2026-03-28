import { useEffect, useState } from 'react'
import PopupView from './views/PopupView'
import SettingsView from './views/SettingsView'
import OverlayView from './views/OverlayView'

function App() {
  const [view, setView] = useState<'popup' | 'settings' | 'overlay'>('popup')

  useEffect(() => {
    const hash = window.location.hash.replace('#', '') || 'popup'
    setView(hash as any)

    const onHashChange = () => {
      const h = window.location.hash.replace('#', '') || 'popup'
      setView(h as any)
    }
    window.addEventListener('hashchange', onHashChange)
    return () => window.removeEventListener('hashchange', onHashChange)
  }, [])

  switch (view) {
    case 'settings':
      return <SettingsView />
    case 'overlay':
      return <OverlayView />
    default:
      return <PopupView />
  }
}

export default App
