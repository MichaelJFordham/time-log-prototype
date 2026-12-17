import { PLANNED } from './fixtures.js'
import { entryEnd } from './entries.js'

const MIN_GAP = 15

/** Planned time with nothing tracked against it, merged into continuous stretches. */
export function untracked(entries, now) {
  let segs = PLANNED.map((p) => [p.start, p.end])
  for (const e of entries) {
    const s = e.start
    const en = entryEnd(e, now)
    segs = segs.flatMap(([a, b]) => {
      if (en <= a || s >= b) return [[a, b]]
      const out = []
      if (s > a) out.push([a, s])
      if (en < b) out.push([en, b])
      return out
    })
  }
  segs.sort((x, y) => x[0] - y[0])
  const merged = []
  for (const seg of segs) {
    const last = merged[merged.length - 1]
    if (last && last[1] >= seg[0]) last[1] = Math.max(last[1], seg[1])
    else merged.push([...seg])
  }
  return merged.filter(([a, b]) => b - a >= MIN_GAP)
}

/**
 * Everything about the day that needs a decision: overlapping entries, planned time left untracked
 * (unless already acknowledged), and timers running longer than the reminder threshold.
 * Keys are stable, so a fix made on one device can be recognised on the other.
 */
export function detectIssues(entries, now, acknowledged, reminderHours) {
  const issues = []
  for (let i = 0; i < entries.length; i++) {
    for (let j = i + 1; j < entries.length; j++) {
      const a = entries[i]
      const b = entries[j]
      const from = Math.max(a.start, b.start)
      const to = Math.min(entryEnd(a, now), entryEnd(b, now))
      if (to > from) {
        const [first, second] = a.start <= b.start ? [a, b] : [b, a]
        issues.push({ key: `overlap:${first.id}:${second.id}`, type: 'overlap', ids: [first.id, second.id], from, to, at: from })
      }
    }
  }
  for (const [from, to] of untracked(entries, now)) {
    const key = `gap:${from}:${to}`
    if (!acknowledged.includes(key)) issues.push({ key, type: 'gap', ids: [], from, to, at: from })
  }
  for (const e of entries) {
    if (e.end == null && now - e.start >= reminderHours * 60) {
      issues.push({ key: `long:${e.id}`, type: 'long', ids: [e.id], id: e.id, from: e.start, to: now, at: e.start })
    }
  }
  return issues.sort((a, b) => a.at - b.at)
}
