import { describe, expect, it } from 'vitest'
import { INITIAL_ENTRIES, NOW_BASE } from '../fixtures.js'
import { detectIssues, untracked } from '../issues.js'

const now = NOW_BASE

describe('detectIssues', () => {
  it('finds the scenario’s overlap, gap and forgotten timer, in time order', () => {
    const issues = detectIssues(INITIAL_ENTRIES, now, [], 7)
    expect(issues.map((i) => i.type)).toEqual(['overlap', 'gap', 'long'])
    expect(issues[0]).toMatchObject({ ids: ['e1', 'e2'], from: 13 * 60 + 50, to: 14 * 60 + 10 })
    expect(issues[1]).toMatchObject({ key: 'gap:870:990', from: 14 * 60 + 30, to: 16 * 60 + 30 })
    expect(issues[2]).toMatchObject({ key: 'long:e3', id: 'e3' })
  })

  it('skips gaps the person has already accepted', () => {
    const issues = detectIssues(INITIAL_ENTRIES, now, ['gap:870:990'], 7)
    expect(issues.some((i) => i.type === 'gap')).toBe(false)
  })

  it('only flags a timer once it passes the reminder threshold', () => {
    expect(detectIssues(INITIAL_ENTRIES, now, [], 24).some((i) => i.type === 'long')).toBe(false)
  })

  it('finds nothing once the day is clean', () => {
    const clean = [
      { id: 'a', start: 13 * 60, end: 15 * 60, task: 'brand' },
      { id: 'b', start: 15 * 60, end: 17 * 60, task: 'booking' },
    ]
    expect(detectIssues(clean, now, [], 7)).toEqual([])
  })
})

describe('untracked', () => {
  it('merges empty planned time across blocks and ignores slivers under 15 minutes', () => {
    expect(untracked([{ start: 13 * 60, end: 14 * 60 }], now)).toEqual([[14 * 60, 17 * 60]])
    expect(untracked([{ start: 13 * 60, end: 16 * 60 + 50 }], now)).toEqual([])
  })
})
