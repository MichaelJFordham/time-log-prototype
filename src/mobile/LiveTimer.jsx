import { useNow } from '../clock.js'
import { fmtTimer } from '../domain/format.js'

/** The only part of the app that redraws every second. */
export function LiveTimer({ start, className }) {
  const now = useNow(1000)
  return <span className={className}>{fmtTimer(now - start)}</span>
}
