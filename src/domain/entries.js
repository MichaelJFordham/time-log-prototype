import { PLANNED } from './fixtures.js'

/** A running entry has no end yet; it counts up to "now". */
export const entryEnd = (e, now) => e.end ?? now

/** The billable pieces of an entry. Only entries kept as parallel work have more than one. */
export function entryParts(e, now) {
  if (e.split) return e.split
  return [{ task: e.task, description: e.description, minutes: entryEnd(e, now) - e.start }]
}

export const entryMinutes = (e, now) => entryParts(e, now).reduce((s, p) => s + p.minutes, 0)

/** Price of [task, minutes] pairs at each task's hourly rate. */
export const priceOf = (tasks, pairs) => pairs.reduce((s, [task, m]) => s + (m / 60) * tasks[task].rate, 0)

export const entryAmount = (e, now, tasks) => priceOf(tasks, entryParts(e, now).map((p) => [p.task, p.minutes]))

export function totals(entries, now, tasks) {
  const byTask = {}
  let minutes = 0
  let amount = 0
  for (const e of entries) {
    for (const p of entryParts(e, now)) {
      const a = priceOf(tasks, [[p.task, p.minutes]])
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

/** Where a forgotten timer most likely should have stopped: the end of the planned block it started in. */
export function suggestedEnd(entry) {
  return plannedBlockAt(entry.start)?.end ?? entry.start + 60
}

/** Whether a running timer has outlived its planned block and/or the reminder threshold. */
export function timerAlerts(settings, running, now) {
  if (!running) return { block: null, pastPlan: false, pastHours: false }
  const block = plannedBlockAt(running.start)
  return {
    block,
    pastPlan: settings.planReminderOn && !!block && now >= block.end,
    pastHours: now - running.start >= settings.reminderHours * 60,
  }
}
