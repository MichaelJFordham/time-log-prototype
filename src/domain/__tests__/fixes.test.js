import { describe, expect, it } from 'vitest'
import { INITIAL_ENTRIES, INITIAL_TASKS, NOW_BASE } from '../fixtures.js'
import { detectIssues } from '../issues.js'
import { applyChoices, defaultChoice, isChoiceValid, leftoverGapKeys, matchStep, measureFix } from '../fixes.js'
import { totals } from '../entries.js'

const now = NOW_BASE
const tasks = INITIAL_TASKS
const entries = INITIAL_ENTRIES
const issues = detectIssues(entries, now, [], 7)
const [overlap, gap, timer] = issues
const defaults = Object.fromEntries(issues.map((i) => [i.key, defaultChoice(i, entries)]))
const fix = (patch) => applyChoices(entries, issues, { ...defaults, ...patch }, now)

describe('defaultChoice', () => {
  it('suggests the safest answer for each problem', () => {
    expect(defaults[overlap.key].mode).toBe('clock') // never bills more time than passed
    expect(defaults[gap.key]).toMatchObject({ mode: 'plan', task: 'brand', from: '14:30', to: '16:30' })
    expect(defaults[timer.key]).toMatchObject({ mode: 'plan', custom: '17:00' })
  })
})

describe('applyChoices', () => {
  it('with the suggested answers, matches the plan: 4h billable', () => {
    const day = fix({})
    expect(totals(day, now, tasks).minutes).toBe(240)
    expect(day.every((e) => e.end != null)).toBe(true)
    expect(detectIssues(day, now, [], 7)).toEqual([])
  })

  it('counts overlapping time once in one block', () => {
    const merged = fix({}).find((e) => e.id === 'm-e1-e2')
    expect(merged).toMatchObject({ start: 13 * 60, end: 14 * 60 + 30, task: 'brand' })
  })

  it('trims the earlier entry where the later one starts', () => {
    const day = fix({ [overlap.key]: { ...defaults[overlap.key], mode: 'trim' } })
    expect(day.find((e) => e.id === 'e1').end).toBe(13 * 60 + 50)
    expect(day.find((e) => e.id === 'e2').start).toBe(13 * 60 + 50)
  })

  it('can bill each overlapping task for its own time', () => {
    const day = fix({ [overlap.key]: { mode: 'both', tasks: {}, clockTask: null } })
    const merged = day.find((e) => e.id === 'm-e1-e2')
    expect(merged.split.map((p) => [p.task, p.minutes])).toEqual([
      ['brand', 70],
      ['booking', 40],
    ])
  })

  it('fills a gap from the plan, split by planned block', () => {
    const added = fix({}).filter((e) => e.id.startsWith('g-'))
    expect(added.map((e) => [e.start, e.end, e.task])).toEqual([
      [14 * 60 + 30, 15 * 60, 'brand'],
      [15 * 60, 16 * 60 + 30, 'booking'],
    ])
  })

  it('fills a gap with custom hours, or leaves it empty', () => {
    const custom = fix({ [gap.key]: { mode: 'custom', from: '15:00', to: '16:15', task: 'booking' } })
    expect(custom.filter((e) => e.id.startsWith('g-')).map((e) => [e.start, e.end])).toEqual([[15 * 60, 16 * 60 + 15]])
    expect(fix({ [gap.key]: { mode: 'none' } }).some((e) => e.id.startsWith('g-'))).toBe(false)
  })

  it('stops a forgotten timer at the chosen time, or discards it', () => {
    expect(fix({}).find((e) => e.id === 'e3').end).toBe(17 * 60)
    expect(fix({ [timer.key]: { mode: 'custom', custom: '19:30' } }).find((e) => e.id === 'e3').end).toBe(19 * 60 + 30)
    expect(fix({ [timer.key]: { mode: 'discard' } }).some((e) => e.id === 'e3')).toBe(false)
  })

  it('leaves the timer running if a custom time is invalid', () => {
    expect(fix({ [timer.key]: { mode: 'custom', custom: '15:00' } }).find((e) => e.id === 'e3').end).toBeNull()
  })

  it('never changes the original record', () => {
    fix({})
    expect(entries.find((e) => e.id === 'e3').end).toBeNull()
  })
})

describe('isChoiceValid', () => {
  it('blocks custom times that end before they start', () => {
    expect(isChoiceValid(gap, { mode: 'custom', from: '16:00', to: '15:00' }, entries)).toBe(false)
    expect(isChoiceValid(timer, { mode: 'custom', custom: '16:00' }, entries)).toBe(false)
    expect(isChoiceValid(timer, { mode: 'custom', custom: '18:00' }, entries)).toBe(true)
  })
})

describe('measureFix', () => {
  const measure = (choices, overchargeAvoided) =>
    measureFix({ base: entries, draft: fix(choices), steps: issues, choices: { ...defaults, ...choices }, now, tasks, overchargeAvoided })

  it('counts filled gaps as recovered and the timer’s extra hours as overcharge avoided', () => {
    const result = measure({})
    expect(result.recovered).toEqual([expect.objectContaining({ label: 'Untracked work', minutes: 120, amount: 147.5 })])
    expect(result.total).toBe(147.5)
    expect(result.overcharge).toBeCloseTo(((now - 17 * 60) / 60) * 70)
  })

  it('only counts overlap as recovered when both tasks are billed in full', () => {
    expect(measure({}).recovered.some((r) => r.label === 'Overlapping work kept')).toBe(false)
    const both = measure({ [overlap.key]: { mode: 'both', tasks: {}, clockTask: null } })
    expect(both.recovered.find((r) => r.label === 'Overlapping work kept').amount).toBeCloseTo(18.33, 2)
  })

  it('treats the whole of a discarded timer as overcharge avoided', () => {
    expect(measure({ [timer.key]: { mode: 'discard' } }).overcharge).toBeCloseTo(((now - 16 * 60 - 30) / 60) * 70)
  })

  it('adds any overcharge already avoided on the other device', () => {
    expect(measure({}, 10).overcharge).toBeCloseTo(measure({}).overcharge + 10)
  })
})

describe('leftoverGapKeys', () => {
  it('records planned time still empty after review, so it isn’t flagged again', () => {
    const day = fix({ [gap.key]: { mode: 'none' } })
    expect(leftoverGapKeys(day, now, 7)).toEqual(['gap:870:990'])
  })
})

describe('matchStep', () => {
  it('drops a step once its problem is fixed elsewhere', () => {
    const stopped = entries.map((e) => (e.id === 'e3' ? { ...e, end: 17 * 60 } : e))
    expect(matchStep(timer, detectIssues(stopped, now, [], 7))).toBeNull()
  })

  it('keeps a gap that grew as the same step, with its new times', () => {
    const discarded = entries.filter((e) => e.id !== 'e3')
    const live = matchStep(gap, detectIssues(discarded, now, [], 7))
    expect(live).toMatchObject({ key: gap.key, from: 14 * 60 + 30, to: 17 * 60 })
  })
})
