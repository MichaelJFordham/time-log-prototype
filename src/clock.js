import { useEffect, useState } from 'react'
import { NOW_BASE } from './domain/fixtures.js'

// The prototype's "now" starts at Thursday 09:12 and then moves in real time.
const startedAt = Date.now()

/** Minutes since 00:00 yesterday, right now. */
export const currentNow = () => NOW_BASE + (Date.now() - startedAt) / 60000

/**
 * Re-renders on an interval with the current time. Most of the app only needs minute-level precision;
 * use a short interval only where seconds are shown (the running timer).
 */
export function useNow(intervalMs) {
  const [now, setNow] = useState(currentNow)
  useEffect(() => {
    const t = setInterval(() => setNow(currentNow()), intervalMs)
    return () => clearInterval(t)
  }, [intervalMs])
  return now
}
