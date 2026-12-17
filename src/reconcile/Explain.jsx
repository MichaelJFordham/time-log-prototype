import { CircleDashed, Layers, Timer } from 'lucide-react'
import { CLIENT } from '../domain/fixtures.js'
import { plannedMinutes, totals } from '../domain/entries.js'
import { fmtDur } from '../domain/format.js'
import { useStore } from '../store.jsx'
import { Button } from '../ui/Button.jsx'
import { PanelHeading } from '../ui/PanelHeading.jsx'
import { describeIssue } from './describeIssue.js'

const ICONS = { overlap: Layers, gap: CircleDashed, long: Timer }

export function Explain({ issues, setPanel, onStart }) {
  const { state, now } = useStore()
  const t = totals(state.entries, now, state.tasks)

  if (!issues.length) {
    return (
      <div className="p-5">
        <PanelHeading as="p" className="text-sm text-muted">
          Nothing left to fix.
        </PanelHeading>
        <Button variant="secondary" className="mt-4" onClick={() => setPanel('summary')}>
          Back to summary
        </Button>
      </div>
    )
  }

  return (
    <div className="flex flex-1 flex-col overflow-y-auto p-5">
      <PanelHeading className="text-lg font-semibold">Review yesterday’s logged time</PanelHeading>
      <p className="mt-2 text-sm leading-relaxed text-muted">
        You tracked <span className="font-medium text-ink">{fmtDur(t.minutes)}</span> against {fmtDur(plannedMinutes)} planned for {CLIENT}.
      </p>

      <ul className="mt-5">
        {issues.map((i) => {
          const Icon = ICONS[i.type]
          return (
            <li key={i.key} className="flex gap-3 py-3 text-sm leading-relaxed first:pt-0 [&+&]:border-t [&+&]:border-line">
              <Icon size={16} className="mt-1 shrink-0 text-warn-ink" aria-hidden />
              <span>{describeIssue(i, state.entries, now, state.tasks)}</span>
            </li>
          )
        })}
      </ul>

      <div className="mt-auto pt-6">
        <p className="text-base font-semibold">Let’s resolve this quickly.</p>
        <div className="mt-4 flex gap-2">
          <Button size="lg" onClick={onStart}>
            Fix it with me
          </Button>
          <Button size="lg" variant="ghost" onClick={() => setPanel('summary')}>
            Not now
          </Button>
        </div>
      </div>
    </div>
  )
}
