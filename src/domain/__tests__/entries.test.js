import { describe, expect, it } from 'vitest'
import { INITIAL_ENTRIES, INITIAL_TASKS, NOW_BASE } from '../fixtures.js'
import { entryMinutes, plannedBlockAt, priceOf, suggestedEnd, timerAlerts, totals } from '../entries.js'

const tasks = INITIAL_TASKS
const now = NOW_BASE
const running = INITIAL_ENTRIES.find((e) => e.end == null)

describe('entries', () => {
  it('prices time at each task’s hourly rate', () => {
    expect(priceOf(tasks, [['brand', 60]])).toBe(85)
    expect(priceOf(tasks, [['brand', 30], ['booking', 30]])).toBe(77.5)
  })

  it('counts a running entry up to now', () => {
    expect(entryMinutes(running, now)).toBe(now - running.start)
  })

  it('totals parallel work by task', () => {
    const split = {
      id: 'm',
      start: 780,
      end: 870,
      task: 'brand',
      split: [
        { task: 'brand', minutes: 70 },
        { task: 'booking', minutes: 40 },
      ],
    }
    const t = totals([split], now, tasks)
    expect(t.minutes).toBe(110)
    expect(t.byTask.brand.minutes).toBe(70)
    expect(t.byTask.booking.minutes).toBe(40)
  })

  it('suggests stopping a forgotten timer when its planned block ended', () => {
    expect(plannedBlockAt(990).end).toBe(17 * 60)
    expect(suggestedEnd(running)).toBe(17 * 60)
    expect(suggestedEnd({ start: 20 * 60 })).toBe(21 * 60) // outside the plan: one hour on
  })

  it('flags a timer past its plan and past the hours threshold', () => {
    const settings = { planReminderOn: true, reminderHours: 7 }
    expect(timerAlerts(settings, running, now)).toMatchObject({ pastPlan: true, pastHours: true })
    expect(timerAlerts(settings, running, 16 * 60 + 45)).toMatchObject({ pastPlan: false, pastHours: false })
    expect(timerAlerts({ ...settings, planReminderOn: false }, running, 17 * 60 + 5).pastPlan).toBe(false)
  })
})
