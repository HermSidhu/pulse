import { motion } from 'framer-motion'

export default function PulseWatching() {
  return (
    <motion.div
      initial={{ x: 80, opacity: 0 }}
      animate={{
        x: 0,
        opacity: 1,
        rotate: [0, -8, 5, -3, 0]
      }}
      exit={{ x: 80, opacity: 0 }}
      transition={{
        x: { duration: 1, ease: 'easeOut' },
        opacity: { duration: 0.5 },
        rotate: { duration: 3, repeat: Infinity, ease: 'easeInOut', delay: 1 }
      }}
      style={{
        position: 'fixed',
        bottom: 40,
        right: -5,
        fontSize: 56,
        filter: 'drop-shadow(0 4px 12px rgba(0,0,0,0.5))',
        zIndex: 9999
      }}
    >
      🦅
    </motion.div>
  )
}
