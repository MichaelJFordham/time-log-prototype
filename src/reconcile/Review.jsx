import { ArrowLeft } from 'lucide-react'
import { entryEnd, entryMinutes, entryParts, priceOf, totals } from '../domain/entries.js'
import { fmtClock, fmtDur, fmtMoney } from '../domain/format.js'
import { useStore } from '../store.jsx'
import { Button } from '../ui/Button.jsx'
import { PanelHeading } from '../ui/PanelHeading.jsx'
import { TaskMark } from '../ui/TaskMark.jsx'

/** The fixed day, entry by entry, before anything is saved. */
export function Review({ device, draft, steps, setIdx, setPanel, onSave }) {
  const { state, now } = useStore()
  const { tasks } = state
  const after = totals(draft, now, tasks)

  return (
    <div className="flex flex-1 flex-col overflow-y-auto p-5">
      <PanelHeading className="text-lg font-semibold">Here’s yesterday, fixed</PanelHeading>
      <p className="mt-2 text-sm leading-relaxed text-muted">
        {device === 'web' ? 'Changes are outlined in the calendar. Nothing is saved yet.' : 'Nothing is saved yet.'}
      </p>

      <ul className="mt-5">
        {draft.map((e) => (
          <li key={e.id} className="py-3 text-sm [&+&]:border-t [&+&]:border-line">
            <div className="text-[13px] text-muted tabular-nums">
              {fmtClock(e.start)}–{fmtClock(entryEnd(e, now))}
            </div>
            <div className="mt-0.5 flex items-baseline gap-3">
              <span className="min-w-0 flex-1 font-medium">{e.split ? 'Two tasks in parallel' : e.description}</span>
              <span className="shrink-0 tabular-nums">{fmtDur(entryMinutes(e, now))}</span>
            </div>
            {entryParts(e, now).map((p, i) => (
              <div key={i} className="mt-1 flex items-center gap-2 text-[13px] text-muted">
                <TaskMark task={p.task} />
                <span className="min-w-0 flex-1 truncate">{tasks[p.task].name}</span>
                {e.split && <span className="shrink-0 tabular-nums">{fmtDur(p.minutes)}</span>}
                <span className="w-16 shrink-0 text-right tabular-nums">{fmtMoney(priceOf(tasks, [[p.task, p.minutes]]))}</span>
              </div>
            ))}
          </li>
        ))}
      </ul>

      <div className="mt-2 flex items-baseline justify-between border-t border-line-strong pt-3 text-sm font-semibold">
        <span>Total</span>
        <span className="tabular-nums">
          {fmtDur(after.minutes)} · {fmtMoney(after.amount)}
        </span>
      </div>

      <div className="mt-auto flex justify-between pt-6">
        <Button
          variant="ghost"
          onClick={() => {
            if (steps.length) {
              setIdx(steps.length - 1)
              setPanel('step')
            } else setPanel('explain')
          }}
        >
          <ArrowLeft size={16} aria-hidden />
          Back
        </Button>
        <Button onClick={onSave}>Save yesterday</Button>
      </div>
    </div>
  )
}
