import type { PulseAPI } from './index'

declare global {
  interface Window {
    pulseAlert: PulseAPI
  }
}
