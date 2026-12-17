// Times are minutes from 00:00 yesterday; values past 1440 are today.

const pad = (n) => String(n).padStart(2, '0')

export function fmtClock(min) {
  const m = Math.floor(min) % 1440
  return `${pad(Math.floor(m / 60))}:${pad(m % 60)}`
}

export function fmtDur(min) {
  const t = Math.max(0, Math.round(min))
  const h = Math.floor(t / 60)
  const m = t % 60
  if (!h) return `${m}m`
  return m ? `${h}h ${m}m` : `${h}h`
}

export function fmtTimer(min) {
  const s = Math.max(0, Math.floor(min * 60))
  return `${Math.floor(s / 3600)}:${pad(Math.floor((s % 3600) / 60))}:${pad(s % 60)}`
}

export const fmtMoney = (v) => '£' + v.toLocaleString('en-GB', { minimumFractionDigits: 2, maximumFractionDigits: 2 })

/** How a fix changes billable time, compared with what's recorded now. */
export function fmtBillableChange(minutes) {
  const d = Math.round(minutes)
  if (d === 0) return 'No change to billable time'
  return `${d < 0 ? '−' : '+'}${fmtDur(Math.abs(d))} billable`
}

/** "HH:MM" from a time input, or null if incomplete. */
export function parseTime(s) {
  if (!s || !/^\d{2}:\d{2}$/.test(s)) return null
  const [h, m] = s.split(':').map(Number)
  return h * 60 + m
}
