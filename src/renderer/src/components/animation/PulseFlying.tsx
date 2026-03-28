import { motion } from 'framer-motion'

interface Props {
  logoUrl?: string
  price?: number
  target?: number
  name?: string
  yIndex?: number
}

export default function PulseFlying({ logoUrl, yIndex = 0 }: Props) {
  const screenWidth = window.innerWidth
  const screenHeight = window.innerHeight
  // Stagger each animation 110px vertically so multiple alerts don't overlap
  const startY = screenHeight * 0.25 + yIndex * 110
  const duration = 5

  return (
    <motion.div
      initial={{ x: screenWidth + 100, y: startY }}
      animate={{
        x: -100,
        y: [startY, startY - 60, startY + 20, startY - 40, startY - 10]
      }}
      exit={{ opacity: 0 }}
      transition={{
        duration,
        ease: 'linear',
        y: { duration, ease: 'easeInOut' }
      }}
      style={{
        position: 'fixed',
        zIndex: 9999,
        filter: 'drop-shadow(0 8px 20px rgba(0,0,0,0.6))',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      {logoUrl ? (
        <motion.div
          animate={{ rotate: [-3, 3, -3] }}
          transition={{ duration: 0.4, repeat: Infinity, ease: 'easeInOut' }}
          style={{
            width: 72,
            height: 72,
            borderRadius: '50%',
            overflow: 'hidden',
            background: '#fff',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            boxShadow: '0 4px 24px rgba(0,0,0,0.6)',
            flexShrink: 0,
          }}
        >
          <img
            src={logoUrl}
            style={{
              width: 72,
              height: 72,
              objectFit: 'cover',
              borderRadius: '50%',
              display: 'block',
            }}
          />
        </motion.div>
      ) : (
        <motion.span
          animate={{ scaleY: [1, 0.8, 1] }}
          transition={{ duration: 0.25, repeat: Infinity, ease: 'easeInOut' }}
          style={{ display: 'inline-block', fontSize: 64 }}
        >
          🦅
        </motion.span>
      )}
    </motion.div>
  )
}
