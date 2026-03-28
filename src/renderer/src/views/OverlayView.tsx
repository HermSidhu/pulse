import { useEffect } from 'react'
import { AnimatePresence } from 'framer-motion'
import { usePulseState } from '../hooks/usePulseState'
import PulseWatching from '../components/animation/PulseWatching'
import PulseFlying from '../components/animation/PulseFlying'
import './OverlayView.css'

export default function OverlayView() {
  const { watching, flyingQueue } = usePulseState()

  useEffect(() => {
    document.body.classList.add('overlay')
    return () => document.body.classList.remove('overlay')
  }, [])

  return (
    <div className="overlay-container">
      <AnimatePresence>
        {watching && flyingQueue.length === 0 && (
          <PulseWatching key="watching" />
        )}
        {flyingQueue.map(item => (
          <PulseFlying
            key={item.key}
            logoUrl={item.logoUrl}
            price={item.price}
            target={item.target}
            name={item.name}
            yIndex={item.yIndex}
          />
        ))}
      </AnimatePresence>
    </div>
  )
}
