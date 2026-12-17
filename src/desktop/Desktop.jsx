import { useEffect, useState } from 'react'
import { Toast } from 'radix-ui'
import { ChevronLeft, ChevronRight, X } from 'lucide-react'
import { CLIENT, TASKS, applyChoices, defaultChoice, detectIssues, entryAmount, entryMinutes, fmtDur, plannedMinutes, totals } from '../data.js'
import { useStore } from '../store.jsx'
import { Calendar } from './Calendar.jsx'
import { Panel } from './Panel.jsx'
import { cx } from '../ui/primitives.jsx'

export function Desktop() {
  const { state, dispatch, now, issues } = useStore()
  const [panel, setPanel] = useState('summary') // summary | explain | step | review
  const [steps, setSteps] = useState([])
  const [idx, setIdx] = useState(0)
  const [choices, setChoices] = useState({})

  // Reset local flow when the prototype is reset.
  useEffect(() => {
    setPanel('summary')
    setSteps([])
    setChoices({})
  }, [state.resetCount])

  const inFlow = panel === 'step' || panel === 'review'
  // A step disappears if it was fixed elsewhere (e.g. the timer was stopped on the phone).
  const openSteps = steps.filter((s) => s.type !== 'long' || state.entries.find((e) => e.id === s.id)?.end == null)
  const resolvedElsewhere = steps.filter((s) => !openSteps.includes(s))
  const current = panel === 'step' ? openSteps[idx] : null
  // While stepping through, the calendar previews only the steps answered so far plus the current one.
  const previewSteps = panel === 'step' ? openSteps.slice(0, idx + 1) : openSteps
  const draft = inFlow ? applyChoices(state.entries, previewSteps, choices, now) : state.entries
  const fullDraft = inFlow ? applyChoices(state.entries, openSteps, choices, now) : state.entries

  useEffect(() => {
    if (panel === 'step' && idx >= openSteps.length) setPanel('review')
  }, [panel, idx, openSteps.length])

  const start = () => {
    setSteps(issues)
    setChoices(Object.fromEntries(issues.map((i) => [i.key, defaultChoice(i)])))
    setIdx(0)
    setPanel('step')
  }

  // What the fix was worth: billable time that would have been lost, and the overcharge a forgotten timer would have caused.
  const measureFix = () => {
    const recovered = []
    let overcharge = state.overchargeAvoided
    for (const s of openSteps) {
      const c = choices[s.key]
      if (s.type === 'gap' && c.mode !== 'none') {
        const added = fullDraft.filter((e) => e.id.startsWith('g-'))
        const minutes = added.reduce((sum, e) => sum + entryMinutes(e, now), 0)
        const amount = added.reduce((sum, e) => sum + entryAmount(e, now), 0)
        if (amount > 0) recovered.push({ key: s.key, minutes, amount, label: 'Untracked work' })
      }
      if (s.type === 'overlap' && c.mode === 'both') {
        const merged = fullDraft.find((e) => e.id === `m-${s.ids[0]}-${s.ids[1]}`)
        if (!merged) continue
        const span = merged.end - merged.start
        const minutes = entryMinutes(merged, now) - span
        const amount = entryAmount(merged, now) - (span / 60) * TASKS[merged.task].rate
        if (amount > 0) recovered.push({ key: s.key, minutes, amount, label: 'Overlapping work kept' })
      }
      if (s.type === 'long') {
        const before = state.entries.find((e) => e.id === s.id)
        const after = fullDraft.find((e) => e.id === s.id)
        if (before && after?.end != null) overcharge += ((now - after.end) / 60) * TASKS[before.task].rate
      }
    }
    recovered.sort((a, b) => b.amount - a.amount)
    return { recovered, overcharge, total: recovered.reduce((sum, r) => sum + r.amount, 0) }
  }

  const save = () => {
    // Any small leftovers inside a gap the person already answered shouldn't nag them again.
    const answeredGaps = openSteps.filter((s) => s.type === 'gap')
    const leftover = detectIssues(fullDraft, now, [], state.reminderHours)
      .filter((i) => i.type === 'gap' && answeredGaps.some((g) => i.from >= g.from && i.to <= g.to))
      .map((i) => i.key)
    dispatch({ type: 'COMMIT', entries: fullDraft.map(({ preview, ...e }) => e), acknowledged: leftover, fix: measureFix(), stoppedTimer: openSteps.some((s) => s.type === 'long') })
    setPanel('summary')
    setSteps([])
  }

  const tracked = totals(state.entries, now).minutes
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
          <Panel
            panel={panel}
            setPanel={setPanel}
            issues={issues}
            steps={openSteps}
            resolvedElsewhere={resolvedElsewhere}
            idx={idx}
            setIdx={setIdx}
            choices={choices}
            setChoices={setChoices}
            draft={fullDraft}
            onStart={start}
            onSave={save}
          />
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
      className="flex items-center gap-4 rounded-lg bg-ink px-4 py-3 text-sm text-white shadow-[0_1px_2px_rgb(0_0_0/0.1),0_4px_12px_rgb(0_0_0/0.12)] data-[state=open]:animate-enter"
    >
      <Toast.Title>{t.text}</Toast.Title>
      {t.undo && (
        <Toast.Action altText="Undo the change" asChild>
          <button type="button" onClick={() => dispatch({ type: 'UNDO' })} className="font-medium text-[#9fd8bd] underline-offset-2 hover:underline">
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
