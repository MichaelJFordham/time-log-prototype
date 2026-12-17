import { PLANNED } from './fixtures.js'
import { entryAmount, entryEnd, entryMinutes, plannedBlockAt, priceOf, suggestedEnd } from './entries.js'
import { detectIssues } from './issues.js'
import { fmtClock, parseTime } from './format.js'

/**
 * The live version of a step's issue, keeping the step's key so its answer still applies. Null once the
 * problem is gone (e.g. fixed on the other device); a gap that grew or shrank is still the same step.
 */
export function matchStep(step, issues) {
  const same = issues.find((i) => i.key === step.key)
  if (same) return same
  if (step.type !== 'gap') return null
  const moved = issues.find((i) => i.type === 'gap' && i.from < step.to && i.to > step.from)
  return moved ? { ...moved, key: step.key } : null
}

/** The suggested answer for each kind of issue, pre-selected so the person can just confirm. */
export function defaultChoice(issue, entries) {
  if (issue.type === 'overlap') {
    // Default to the clock time: never bill the client for more time than passed unless the person chooses to.
    return { mode: 'clock', tasks: {}, clockTask: null }
  }
  if (issue.type === 'gap') {
    const task = plannedBlockAt(issue.from)?.task ?? PLANNED[0].task
    return { mode: 'plan', from: fmtClock(issue.from), to: fmtClock(issue.to), task }
  }
  const entry = entries.find((e) => e.id === issue.id)
  return { mode: 'plan', custom: fmtClock(suggestedEnd(entry)) }
}

/** The planned blocks that cover an untracked stretch, clipped to it. */
export function planFill(issue) {
  return PLANNED.map((p) => ({ task: p.task, start: Math.max(p.start, issue.from), end: Math.min(p.end, issue.to) })).filter(
    (s) => s.end > s.start,
  )
}

/** When a running timer should end for the chosen answer, or null if a custom time isn't valid yet. */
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

/** Whether a step's answer is complete enough to move on. */
export function isChoiceValid(step, choice, entries) {
  if (step.type === 'gap' && choice.mode === 'custom') return !!resolveGapRange(choice)
  if (step.type === 'long' && choice.mode === 'custom') {
    const e = entries.find((x) => x.id === step.id)
    return !!e && resolveLongEnd(e, choice) != null
  }
  return true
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

/**
 * What a fix was worth: billable time that would otherwise have been lost, and the overcharge a forgotten
 * timer would have caused. `overchargeAvoided` carries any timer already stopped on another device.
 */
export function measureFix({ base, draft, steps, choices, now, tasks, overchargeAvoided = 0 }) {
  const recovered = []
  let overcharge = overchargeAvoided
  for (const s of steps) {
    const c = choices[s.key]
    if (s.type === 'gap' && c.mode !== 'none') {
      const added = draft.filter((e) => e.id.startsWith('g-'))
      const minutes = added.reduce((sum, e) => sum + entryMinutes(e, now), 0)
      const amount = added.reduce((sum, e) => sum + entryAmount(e, now, tasks), 0)
      if (amount > 0) recovered.push({ key: s.key, minutes, amount, label: 'Untracked work' })
    }
    if (s.type === 'overlap' && c.mode === 'both') {
      // Compared with counting the time once, which is what merging would otherwise do.
      const merged = draft.find((e) => e.id === `m-${s.ids[0]}-${s.ids[1]}`)
      if (!merged) continue
      const span = merged.end - merged.start
      const minutes = entryMinutes(merged, now) - span
      const amount = entryAmount(merged, now, tasks) - priceOf(tasks, [[merged.task, span]])
      if (amount > 0) recovered.push({ key: s.key, minutes, amount, label: 'Overlapping work kept' })
    }
    if (s.type === 'long') {
      const before = base.find((e) => e.id === s.id)
      const after = draft.find((e) => e.id === s.id)
      // A discarded timer bills nothing, so everything it had counted is avoided.
      const billedUntil = after ? after.end : before?.start
      if (before && billedUntil != null) overcharge += priceOf(tasks, [[before.task, now - billedUntil]])
    }
  }
  recovered.sort((a, b) => b.amount - a.amount)
  return { recovered, overcharge, total: recovered.reduce((sum, r) => sum + r.amount, 0) }
}

/** Planned time still empty after a full review: it's deliberate, so it shouldn't be flagged again. */
export function leftoverGapKeys(draft, now, reminderHours) {
  return detectIssues(draft, now, [], reminderHours)
    .filter((i) => i.type === 'gap')
    .map((i) => i.key)
}
