import { describe, expect, it } from 'vitest'
import { fmtBillableChange, fmtClock, fmtDur, fmtMoney, fmtTimer, parseTime } from '../format.js'

describe('formatting', () => {
  it('shows clock times, wrapping into today', () => {
    expect(fmtClock(13 * 60 + 5)).toBe('13:05')
    expect(fmtClock(24 * 60 + 9 * 60 + 12)).toBe('09:12')
  })

  it('shows durations in hours and minutes', () => {
    expect(fmtDur(130)).toBe('2h 10m')
    expect(fmtDur(60)).toBe('1h')
    expect(fmtDur(5)).toBe('5m')
    expect(fmtDur(-3)).toBe('0m')
  })

  it('shows a running timer with seconds', () => {
    expect(fmtTimer(62.5)).toBe('1:02:30')
  })

  it('shows money in pounds', () => {
    expect(fmtMoney(1314.833)).toBe('£1,314.83')
  })

  it('describes the change in billable time', () => {
    expect(fmtBillableChange(-20)).toBe('−20m billable')
    expect(fmtBillableChange(90)).toBe('+1h 30m billable')
    expect(fmtBillableChange(0.2)).toBe('No change to billable time')
  })

  it('reads time inputs, ignoring incomplete ones', () => {
    expect(parseTime('17:30')).toBe(17 * 60 + 30)
    expect(parseTime('')).toBeNull()
    expect(parseTime('7:3')).toBeNull()
  })
})
