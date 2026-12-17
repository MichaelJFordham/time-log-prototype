import { Toast } from 'radix-ui'
import { ChevronLeft, ChevronRight, X } from 'lucide-react'
import { CLIENT } from '../domain/fixtures.js'
import { plannedMinutes, totals } from '../domain/entries.js'
import { fmtDur } from '../domain/format.js'
import { useStore } from '../store.jsx'
import { useReconcile } from '../reconcile/useReconcile.js'
import { ReconcilePanel } from '../reconcile/ReconcilePanel.jsx'
import { Calendar } from './Calendar.jsx'
import { cx } from '../ui/cx.js'

export function Desktop() {
  const { state, now, issues } = useStore()
  const flow = useReconcile('web')
  const { inFlow, current, draft, setPanel } = flow

  const tracked = totals(state.entries, now, state.tasks).minutes
  const over = tracked > plannedMinutes * 1.5

  return (
    <div className="flex h-full min-h-0 flex-col overflow-hidden rounded-xl border border-line bg-surface">
      <div className="flex shrink-0 items-center justify-between border-b border-line px-5 py-3">
        <div className="flex items-center gap-3">
          <div className="flex">
            <button type="button" aria-label="Previous day" className="grid size-8 place-items-center rounded-md text-muted hover:bg-subtle">
              <ChevronLeft size={18} />
            </button>
            <button type="button" aria-label="Next day" className="grid size-8 place-items-center rounded-md text-muted hover:bg-subtle">
              <ChevronRight size={18} />
            </button>
          </div>
          <h1 className="text-lg font-semibold">Yesterday, Wednesday 16 December</h1>
        </div>
        <dl className="flex gap-6 text-sm">
          <div className="flex gap-2">
            <dt className="text-muted">Planned</dt>
            <dd className="font-medium tabular-nums">{fmtDur(plannedMinutes)}</dd>
          </div>
          <div className="flex gap-2">
            <dt className="text-muted">Tracked</dt>
            <dd className={cx('font-medium tabular-nums', over && 'text-warn-ink')}>{fmtDur(tracked)}</dd>
          </div>
        </dl>
      </div>

      <div className="flex min-h-0 flex-1">
        <Calendar
          entries={draft}
          issues={inFlow ? (current ? [current] : []) : issues}
          focus={current}
          now={now}
          showAlerts={!inFlow}
          onOpenIssues={() => setPanel('explain')}
        />
        <aside aria-label={CLIENT} className="flex w-[clamp(290px,36%,360px)] shrink-0 flex-col border-l border-line">
          <ReconcilePanel {...flow} issues={issues} />
        </aside>
      </div>

      <DesktopToast />
    </div>
  )
}

function DesktopToast() {
  const { state, dispatch } = useStore()
  const t = state.desktopToast
  if (!t) return null
  return (
    <Toast.Root
      key={t.id}
      duration={t.undo ? 8000 : 5000}
      onOpenChange={(open) => !open && dispatch({ type: 'CLEAR_DESKTOP_TOAST' })}
      className="flex items-center gap-4 rounded-lg bg-ink px-4 py-3 text-sm text-white shadow-toast data-[state=open]:animate-enter"
    >
      <Toast.Title>{t.text}</Toast.Title>
      {t.undo && (
        <Toast.Action altText="Undo the change" asChild>
          <button type="button" onClick={() => dispatch({ type: 'UNDO' })} className="font-medium text-on-ink-link underline-offset-2 hover:underline">
            Undo
          </button>
        </Toast.Action>
      )}
      <Toast.Close aria-label="Dismiss" className="text-white/70 hover:text-white">
        <X size={16} />
      </Toast.Close>
    </Toast.Root>
  )
}
