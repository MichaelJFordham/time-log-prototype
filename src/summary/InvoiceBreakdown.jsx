import { CLIENT } from '../domain/fixtures.js'
import { totals } from '../domain/entries.js'
import { fmtDur, fmtMoney } from '../domain/format.js'
import { useStore } from '../store.jsx'
import { TaskMark } from '../ui/TaskMark.jsx'

/** Yesterday's billable time and amount per task: what goes on the invoice. */
export function InvoiceBreakdown({ className }) {
  const { state, now } = useStore()
  const t = totals(state.entries, now, state.tasks)
  return (
    <div className={className}>
      <h3 className="text-sm font-semibold">{CLIENT}</h3>
      <dl className="mt-3 text-sm">
        {Object.entries(t.byTask).map(([task, v]) => (
          <div key={task} className="flex items-baseline gap-3 py-2 [&+&]:border-t [&+&]:border-line">
            <dt className="flex min-w-0 flex-1 items-baseline gap-2">
              <TaskMark task={task} className="translate-y-px" />
              <span>{state.tasks[task].name}</span>
            </dt>
            <dd className="shrink-0 whitespace-nowrap text-right text-muted tabular-nums">{fmtDur(v.minutes)}</dd>
            <dd className="w-20 shrink-0 text-right tabular-nums">{fmtMoney(v.amount)}</dd>
          </div>
        ))}
      </dl>
      <div className="mt-2 flex items-center gap-2 border-t border-line-strong pt-3 text-sm font-semibold">
        <span className="flex-1">Total</span>
        <span className="shrink-0 whitespace-nowrap text-right tabular-nums">{fmtDur(t.minutes)}</span>
        <span className="w-20 shrink-0 text-right tabular-nums">{fmtMoney(t.amount)}</span>
      </div>
    </div>
  )
}
