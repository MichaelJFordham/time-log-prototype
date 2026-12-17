import { fmtClock, fmtDur } from '../domain/format.js'
import { planFill } from '../domain/fixes.js'

/** One plain-English sentence per problem, for the explanation screen. */
export function describeIssue(issue, entries, now, tasks) {
  const byId = (id) => entries.find((e) => e.id === id)
  if (issue.type === 'overlap') {
    const [a, b] = issue.ids.map(byId)
    return `${a.description} and ${b.description} overlap by ${fmtDur(issue.to - issue.from)}, from ${fmtClock(issue.from)} to ${fmtClock(issue.to)}.`
  }
  if (issue.type === 'gap') {
    const planned = [...new Set(planFill(issue).map((s) => tasks[s.task].name))].join(' and ')
    return `Nothing was tracked from ${fmtClock(issue.from)} to ${fmtClock(issue.to)}, when you’d planned ${planned}.`
  }
  const e = byId(issue.id)
  return `${e.description}, started on your phone at ${fmtClock(e.start)}, is still running. That’s ${fmtDur(now - e.start)} so far.`
}
