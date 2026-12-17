// All times are minutes from 00:00 on Wednesday 16 December (yesterday).
// "Now" is Thursday 17 December, 09:12, so it sits past 1440.

export const CLIENT = 'Northwind Studio'

export const TASKS = {
  brand: { name: 'Brand identity', rate: 85, color: '#a2522b', tint: '#f7ece6', shape: 'circle' },
  booking: { name: 'Booking feature', rate: 70, color: '#3d6787', tint: '#e8eff5', shape: 'square' },
}

export const DEFAULT_RATE = 70
const BUILT_IN_TASKS = Object.keys(TASKS)
// Every type of work gets a colour AND a shape, so they can be told apart without relying on colour.
// Shape and colour cycle at different lengths (5 and 3), so the first 15 added types are all distinct pairs,
// and the first 5 have a shape no other type uses.
const OTHER_SHAPES = ['triangle', 'diamond', 'hexagon', 'star', 'pentagon']
const OTHER_COLORS = [
  ['#6b6760', '#efede9'],
  ['#5d7a4f', '#ebf1e7'],
  ['#8a6a2d', '#f4eee2'],
]

/** Add a type of work that wasn't part of the plan. Returns its key. */
export function addTask(name, rate) {
  const existing = Object.entries(TASKS).find(([, t]) => t.name.toLowerCase() === name.toLowerCase())
  if (existing) return existing[0]
  const n = Object.keys(TASKS).length - BUILT_IN_TASKS.length
  const [color, tint] = OTHER_COLORS[n % OTHER_COLORS.length]
  const shape = OTHER_SHAPES[n % OTHER_SHAPES.length]
  const key = `other-${n + 1}`
  TASKS[key] = { name, rate, color, tint, shape }
  return key
}

export function resetTasks() {
  for (const key of Object.keys(TASKS)) if (!BUILT_IN_TASKS.includes(key)) delete TASKS[key]
}

export const NOW_BASE = 24 * 60 + 9 * 60 + 12

export const PLANNED = [
  { id: 'p1', start: 13 * 60, end: 15 * 60, task: 'brand' },
  { id: 'p2', start: 15 * 60, end: 17 * 60, task: 'booking' },
]

export const INITIAL_ENTRIES = [
  { id: 'e1', start: 13 * 60, end: 14 * 60 + 10, task: 'brand', description: 'Logo concepts', device: 'web' },
  { id: 'e2', start: 13 * 60 + 50, end: 14 * 60 + 30, task: 'booking', description: 'Booking form layout', device: 'web' },
  { id: 'e3', start: 16 * 60 + 30, end: null, task: 'booking', description: 'Client call', device: 'phone' },
]

/* ---------- formatting ---------- */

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

export const fmtMoney = (v) =>
  '£' + v.toLocaleString('en-GB', { minimumFractionDigits: 2, maximumFractionDigits: 2 })

export function parseTime(s) {
  if (!s || !/^\d{2}:\d{2}$/.test(s)) return null
  const [h, m] = s.split(':').map(Number)
  return h * 60 + m
}

/* ---------- entry maths ---------- */

export const entryEnd = (e, now) => e.end ?? now

export function entryParts(e, now) {
  if (e.split) return e.split
  return [{ task: e.task, description: e.description, minutes: entryEnd(e, now) - e.start }]
}

export const entryMinutes = (e, now) => entryParts(e, now).reduce((s, p) => s + p.minutes, 0)

export const entryAmount = (e, now) =>
  entryParts(e, now).reduce((s, p) => s + (p.minutes / 60) * TASKS[p.task].rate, 0)

export function totals(entries, now) {
  const byTask = {}
  let minutes = 0
  let amount = 0
  for (const e of entries) {
    for (const p of entryParts(e, now)) {
      const a = (p.minutes / 60) * TASKS[p.task].rate
      byTask[p.task] ??= { minutes: 0, amount: 0 }
      byTask[p.task].minutes += p.minutes
      byTask[p.task].amount += a
      minutes += p.minutes
      amount += a
    }
  }
  return { minutes, amount, byTask }
}

export const plannedMinutes = PLANNED.reduce((s, p) => s + p.end - p.start, 0)

/** The planned block a moment falls in, if any. */
export const plannedBlockAt = (min) => PLANNED.find((p) => min >= p.start && min < p.end) ?? null

/** Where a forgotten timer most likely should have stopped: the end of the plan block it started in. */
export function suggestedEnd(entry) {
  const p = PLANNED.find((p) => entry.start >= p.start && entry.start < p.end)
  return p ? p.end : entry.start + 60
}

/* ---------- issue detection ---------- */

function untracked(entries, now) {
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
  return merged.filter(([a, b]) => b - a >= 15)
}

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

/* ---------- reconciliation ---------- */

export function defaultChoice(issue) {
  if (issue.type === 'overlap') {
    // Default to the clock time: never bill the client for more time than passed unless the person chooses to.
    return { mode: 'clock', tasks: {}, clockTask: null }
  }
  if (issue.type === 'gap') {
    return { mode: 'plan', from: fmtClock(issue.from), to: fmtClock(issue.to), task: 'booking' }
  }
  return { mode: 'plan', custom: '17:30' }
}

export function planFill(issue) {
  return PLANNED.map((p) => ({ task: p.task, start: Math.max(p.start, issue.from), end: Math.min(p.end, issue.to) })).filter(
    (s) => s.end > s.start,
  )
}

export function resolveLongEnd(entry, choice) {
  if (choice.mode === 'plan') return suggestedEnd(entry)
  const t = parseTime(choice.custom)
  return t != null && t > entry.start ? t : null
}

export function resolveGapRange(choice) {
  const from = parseTime(choice.from)
  const to = parseTime(choice.to)
  return from != null && to != null && to > from ? { from, to } : null
}

/** Apply each step's chosen fix to a copy of the record. New or changed entries are flagged `preview`. */
export function applyChoices(base, steps, choices, now) {
  let list = base.map((e) => ({ ...e }))
  for (const step of steps) {
    const c = choices[step.key]
    if (!c) continue

    if (step.type === 'overlap') {
      const a = list.find((e) => e.id === step.ids[0])
      const b = list.find((e) => e.id === step.ids[1])
      if (!a || !b) continue
      if (c.mode === 'trim') {
        // The earlier entry ends where the later one starts; both keep their own task.
        const [first, second] = a.start <= b.start ? [a, b] : [b, a]
        list = list.map((e) => (e === first ? { ...e, end: second.start, preview: true } : e))
        continue
      }
      list = list.filter((e) => e !== a && e !== b)
      const start = Math.min(a.start, b.start)
      const end = Math.max(entryEnd(a, now), entryEnd(b, now))
      const taskA = c.tasks[a.id] ?? a.task
      const taskB = c.tasks[b.id] ?? b.task
      const merged = { id: `m-${a.id}-${b.id}`, start, end, device: 'web', preview: true, description: `${a.description} + ${b.description}` }
      if (c.mode === 'both') {
        list.push({
          ...merged,
          task: taskA,
          split: [
            { task: taskA, description: a.description, minutes: entryEnd(a, now) - a.start },
            { task: taskB, description: b.description, minutes: entryEnd(b, now) - b.start },
          ],
        })
      } else {
        list.push({ ...merged, task: c.clockTask ?? a.task })
      }
    }

    if (step.type === 'gap') {
      if (c.mode === 'plan') {
        for (const s of planFill(step)) {
          list.push({ id: `g-${s.start}`, start: s.start, end: s.end, task: s.task, description: 'From your plan', device: 'web', preview: true })
        }
      } else if (c.mode === 'custom') {
        const r = resolveGapRange(c)
        if (r) list.push({ id: `g-${r.from}`, start: r.from, end: r.to, task: c.task, description: 'Added manually', device: 'web', preview: true })
      }
    }

    if (step.type === 'long') {
      const i = list.findIndex((e) => e.id === step.id)
      if (i === -1 || list[i].end != null) continue
      if (c.mode === 'discard') {
        list = list.filter((e) => e.id !== step.id)
        continue
      }
      const end = resolveLongEnd(list[i], c)
      if (end != null) list[i] = { ...list[i], end, preview: true }
    }
  }
  return list.sort((a, b) => a.start - b.start)
}
