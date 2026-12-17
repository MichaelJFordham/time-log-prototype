import { useEffect, useRef, useState } from 'react'
import { Dialog, RadioGroup } from 'radix-ui'
import { AlertTriangle, BarChart3, BatteryFull, CalendarDays, CheckCircle2, CloudCheck, Signal, Timer, Wifi, X } from 'lucide-react'
import { TASKS, entryMinutes, fmtClock, fmtDur, fmtTimer, parseTime, plannedBlockAt, suggestedEnd, totals } from '../data.js'
import { useStore } from '../store.jsx'
import { useReconcile } from '../reconcile.js'
import { Celebration, InvoiceBreakdown, Panel } from '../desktop/Panel.jsx'
import { Button, TaskMark, cx } from '../ui/primitives.jsx'

/** Whether a running timer has outlived its planned block, and/or the hours threshold. */
export function timerAlerts(state, running, now) {
  if (!running) return { block: null, pastPlan: false, pastHours: false }
  const block = plannedBlockAt(running.start)
  return {
    block,
    pastPlan: state.planReminderOn && !!block && now >= block.end,
    pastHours: now - running.start >= state.reminderHours * 60,
  }
}

export function Phone() {
  const { state, dispatch, now, issues } = useStore()
  const screenRef = useRef(null)
  const [screenEl, setScreenEl] = useState(null)
  const [stopOpen, setStopOpen] = useState(false)
  const [celebrating, setCelebrating] = useState(false)
  const flow = useReconcile('phone')

  useEffect(() => setScreenEl(screenRef.current), [])
  useEffect(() => setCelebrating(false), [state.resetCount])

  const running = state.entries.find((e) => e.end == null)
  const runningMinutes = running ? now - running.start : 0
  const { block, pastPlan, pastHours } = timerAlerts(state, running, now)
  const needsAttention = pastPlan || pastHours
  const yesterday = [...state.entries].sort((a, b) => b.start - a.start)
  const flagged = new Set(issues.flatMap((i) => i.ids))
  const t = totals(state.entries, now)
  const reviewing = flow.panel !== 'summary' || celebrating

  const onStop = () => {
    if (needsAttention) setStopOpen(true)
    else dispatch({ type: 'STOP_TIMER', id: running.id, end: now, source: 'phone', now })
  }

  const saveOnPhone = () => {
    flow.onSave()
    setCelebrating(true)
  }

  return (
    <div className="relative h-[720px] w-[340px] max-w-full shrink-0 rounded-[46px] border-[10px] border-ink bg-ink">
      <div ref={screenRef} className="relative flex h-full flex-col overflow-hidden rounded-[36px] bg-page">
        {/* status bar */}
        <div className="flex h-11 shrink-0 items-center justify-between px-7 pt-1 text-[13px] font-semibold">
          <span className="tabular-nums">{fmtClock(now)}</span>
          <span className="flex items-center gap-1" aria-hidden>
            <Signal size={14} />
            <Wifi size={14} />
            <BatteryFull size={18} />
          </span>
        </div>

        {/* running timer */}
        <div className="shrink-0 px-4 pb-3">
          {running ? (
            <div className={cx('rounded-2xl bg-surface p-4', needsAttention && 'ring-1 ring-warn')}>
              <div className="flex items-baseline gap-3">
                <div className="min-w-0 flex-1">
                  <div className="truncate text-[15px] font-medium">{running.description}</div>
                  <div className="mt-0.5 flex items-center gap-1.5 text-[13px] text-muted">
                    <TaskMark task={running.task} />
                    {TASKS[running.task].name}
                  </div>
                </div>
                <div className="shrink-0 text-[15px] font-medium tabular-nums">{fmtTimer(runningMinutes)}</div>
              </div>
              <div className="mt-3 border-t border-line pt-3">
                {needsAttention && (
                  <p className="mb-2 text-[13px] leading-normal text-warn-ink">
                    {pastPlan
                      ? `Your ${TASKS[block.task].name} block ended at ${fmtClock(block.end)} yesterday. Did you forget to stop it?`
                      : `Running since yesterday at ${fmtClock(running.start)}. Did you forget to stop it?`}
                  </p>
                )}
                <Button size="sm" variant="secondary" className="h-10 w-full" onClick={onStop}>
                  {needsAttention ? 'Stop and fix the time' : 'Stop timer'}
                </Button>
              </div>
            </div>
          ) : (
            <div className="flex items-center gap-3 rounded-2xl bg-surface p-4">
              <span className="flex-1 text-[15px] text-muted">What are you working on?</span>
              <span className="grid size-11 place-items-center rounded-full bg-accent text-white" aria-hidden>
                <Timer size={18} />
              </span>
            </div>
          )}
        </div>

        {/* entries */}
        <div className="min-h-0 flex-1 overflow-y-auto px-4 pb-4">
          <div className="flex items-baseline justify-between px-1 pt-2">
            <h2 className="text-sm font-semibold">Yesterday</h2>
            <span className="text-[13px] text-muted tabular-nums">{fmtDur(t.minutes)}</span>
          </div>
          <div className="mt-2 text-[13px]">
            {issues.length ? (
              <button
                type="button"
                onClick={() => flow.setPanel('explain')}
                className="flex min-h-11 w-full items-center gap-2 rounded-2xl bg-warn-tint px-4 text-left text-warn-ink hover:bg-[#fae8c8]"
              >
                <AlertTriangle size={13} aria-hidden />
                <span className="flex-1">{issues.length === 1 ? '1 thing' : `${issues.length} things`} to check</span>
                <span className="font-medium">Review</span>
              </button>
            ) : (
              <span className="flex min-h-11 items-center gap-1.5 px-1 text-accent">
                <CheckCircle2 size={13} aria-hidden />
                Ready to invoice
              </span>
            )}
          </div>

          <ul className="mt-2 rounded-2xl bg-surface px-4">
            {yesterday.map((e) => (
              <li key={e.id} className="flex items-center gap-3 py-3 [&+&]:border-t [&+&]:border-line">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    {flagged.has(e.id) && <AlertTriangle size={13} aria-label="Needs a look" className="shrink-0 text-warn-ink" />}
                    <span className="truncate text-sm font-medium">{e.split ? 'Two tasks in parallel' : e.description}</span>
                  </div>
                  <div className="mt-0.5 flex items-center gap-1.5 text-[13px] text-muted">
                    {(e.split ?? [e]).map((p, i) => (
                      <TaskMark key={i} task={p.task} />
                    ))}
                    <span className="sr-only">{(e.split ?? [e]).map((p) => TASKS[p.task].name).join(' and ')},</span>
                    <span className="truncate tabular-nums">
                      {fmtClock(e.start)}–{e.end == null ? 'now' : fmtClock(e.end)}
                    </span>
                  </div>
                </div>
                <span className="shrink-0 text-sm tabular-nums">{fmtDur(entryMinutes(e, now))}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* tab bar */}
        <nav className="flex h-16 shrink-0 items-start justify-around border-t border-line bg-surface pt-2 text-[11px]">
          {[
            [Timer, 'Timer', true],
            [CalendarDays, 'Calendar'],
            [BarChart3, 'Reports'],
          ].map(([Icon, label, active]) => (
            <span key={label} className={cx('flex flex-col items-center gap-0.5', active ? 'text-ink' : 'text-muted')}>
              <Icon size={20} aria-hidden />
              {label}
            </span>
          ))}
        </nav>

        {reviewing && (
          <ReviewScreen
            flow={flow}
            celebrating={celebrating}
            onSave={saveOnPhone}
            onClose={() => {
              flow.setPanel('summary')
              setCelebrating(false)
            }}
          />
        )}

        <PhoneToast />
        <Notification running={running} onStop={() => setStopOpen(true)} />
        {running && <StopSheet container={screenEl} open={stopOpen} onOpenChange={setStopOpen} entry={running} />}
      </div>
    </div>
  )
}

/** Full-screen fix for yesterday on the phone, using the same steps and rules as the web. */
function ReviewScreen({ flow, celebrating, onSave, onClose }) {
  const { state, issues } = useStore()
  return (
    <section aria-label="Fix yesterday" className="absolute inset-x-0 bottom-0 top-11 z-20 flex flex-col bg-surface motion-safe:animate-rise">
      <div className="flex h-12 shrink-0 items-center justify-between border-b border-line pl-5 pr-2">
        <span className="text-sm font-semibold">Yesterday</span>
        <button type="button" onClick={onClose} aria-label="Close" className="grid size-11 place-items-center rounded-full text-muted hover:bg-subtle">
          <X size={18} />
        </button>
      </div>
      {celebrating ? (
        <div className="flex min-h-0 flex-1 flex-col overflow-y-auto p-5 motion-safe:animate-enter">
          {state.lastFix && <Celebration fix={state.lastFix} />}
          <InvoiceBreakdown className="mt-6" />
          <div className="mt-auto space-y-2 pt-6">
            <Button size="lg" className="w-full">
              Create invoice
            </Button>
            <Button size="lg" variant="ghost" className="w-full" onClick={onClose}>
              Done
            </Button>
          </div>
        </div>
      ) : (
        <Panel {...flow} issues={issues} onSave={onSave} />
      )}
    </section>
  )
}

function PhoneToast() {
  const { state, dispatch } = useStore()
  const t = state.phoneToast
  useEffect(() => {
    if (!t) return
    const id = setTimeout(() => dispatch({ type: 'CLEAR_PHONE_TOAST' }), 4000)
    return () => clearTimeout(id)
  }, [t, dispatch])
  if (!t) return null
  return (
    <div
      key={t.id}
      role="status"
      className="absolute inset-x-4 bottom-20 z-30 flex items-center gap-2 rounded-xl bg-ink px-4 py-3 text-[13px] text-white motion-safe:animate-enter"
    >
      <CloudCheck size={16} aria-hidden />
      {t.text}
    </div>
  )
}

/**
 * Preview of the push notification. With the plan reminder on, it fires when the planned block ends;
 * otherwise after the set number of hours.
 */
function Notification({ running, onStop }) {
  const { state, dispatch, now } = useStore()
  if (!state.notificationOpen || !running) return null
  const block = plannedBlockAt(running.start)
  const fromPlan = state.planReminderOn && !!block
  const firedAt = fromPlan ? block.end : running.start + state.reminderHours * 60
  const planEnd = suggestedEnd(running)
  return (
    <div className="absolute inset-x-3 top-12 z-40 rounded-2xl border border-line bg-surface p-4 shadow-[0_1px_2px_rgb(0_0_0/0.08),0_8px_24px_rgb(0_0_0/0.12)] motion-safe:animate-drop">
      <div className="flex items-center justify-between text-xs text-muted">
        <span className="font-semibold text-ink">Tick</span>
        <span>Yesterday {fmtClock(firedAt)}</span>
      </div>
      <p className="mt-1.5 text-sm font-medium">{fromPlan ? `Your ${TASKS[block.task].name} block has ended` : 'Your timer is still running'}</p>
      <p className="mt-0.5 text-[13px] leading-normal text-muted">
        {fromPlan
          ? `${running.description} is still running. Still working?`
          : `${running.description} has been going for ${state.reminderHours} hours. Still on it?`}
      </p>
      <div className="mt-3 grid grid-cols-2 gap-2">
        <Button size="sm" className="h-10" onClick={() => dispatch({ type: 'STOP_TIMER', id: running.id, end: planEnd, source: 'phone', now })}>
          Stop at {fmtClock(planEnd)}
        </Button>
        <Button
          size="sm"
          variant="secondary"
          className="h-10"
          onClick={() => {
            dispatch({ type: 'HIDE_NOTIFICATION' })
            onStop()
          }}
        >
          Other time
        </Button>
      </div>
      <button
        type="button"
        onClick={() => dispatch({ type: 'HIDE_NOTIFICATION' })}
        className="mt-2 h-9 w-full rounded-lg text-[13px] text-muted hover:bg-subtle"
      >
        Keep running
      </button>
    </div>
  )
}

function StopSheet({ container, open, onOpenChange, entry }) {
  const { dispatch, now } = useStore()
  const planEnd = suggestedEnd(entry)
  const [mode, setMode] = useState('plan')
  const [custom, setCustom] = useState('17:30')
  const customEnd = parseTime(custom)
  const customValid = customEnd != null && customEnd > entry.start
  const end = mode === 'plan' ? planEnd : mode === 'now' ? now : customValid ? customEnd : null
  const discarding = mode === 'discard'

  const options = [
    ['plan', `${fmtClock(planEnd)}`, 'End of your planned block', planEnd - entry.start],
    ['custom', 'Another time', null, customValid ? customEnd - entry.start : null],
    ['now', 'Now', null, now - entry.start],
    ['discard', 'Discard it', null, null],
  ]

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal container={container}>
        <Dialog.Overlay className="absolute inset-0 z-20 bg-ink/30" />
        <Dialog.Content className="absolute inset-x-0 bottom-0 z-30 rounded-t-3xl bg-surface px-5 pb-6 pt-3 motion-safe:animate-rise">
          <div className="mx-auto mb-4 h-1 w-9 rounded-full bg-line-strong" aria-hidden />
          <Dialog.Title className="text-base font-semibold">When did you stop?</Dialog.Title>
          <Dialog.Description className="mt-1 text-[13px] text-muted">
            {entry.description} started yesterday at {fmtClock(entry.start)}.
          </Dialog.Description>

          <RadioGroup.Root value={mode} onValueChange={setMode} className="mt-4" aria-label="Stop time">
            {options.map(([value, title, detail, mins]) => (
              <div key={value} className="py-1 [&+&]:border-t [&+&]:border-line">
                <label htmlFor={`stop-${value}`} className="flex min-h-12 cursor-pointer items-center gap-3">
                  <RadioGroup.Item
                    id={`stop-${value}`}
                    value={value}
                    className="grid size-5 shrink-0 place-items-center rounded-full border border-line-strong data-[state=checked]:border-accent"
                  >
                    <RadioGroup.Indicator className="size-2.5 rounded-full bg-accent" />
                  </RadioGroup.Item>
                  <span className="flex-1">
                    <span className="block text-sm font-medium">{title}</span>
                    {detail && <span className="block text-[13px] text-muted">{detail}</span>}
                  </span>
                  {mins != null && <span className="text-sm text-muted tabular-nums">{fmtDur(mins)}</span>}
                </label>
                {value === 'custom' && mode === 'custom' && (
                  <div className="pb-2 pl-8">
                    <input
                      type="time"
                      aria-label="Stopped at"
                      value={custom}
                      onChange={(e) => setCustom(e.target.value)}
                      className={cx('h-11 w-32 rounded-lg border px-3 text-base tabular-nums', customValid ? 'border-line-strong' : 'border-warn')}
                    />
                    {!customValid && <p className="mt-1 text-[13px] text-warn-ink">Pick a time after {fmtClock(entry.start)}.</p>}
                  </div>
                )}
              </div>
            ))}
          </RadioGroup.Root>

          <Button
            size="lg"
            className="mt-4 w-full"
            disabled={!discarding && end == null}
            onClick={() => {
              if (discarding) dispatch({ type: 'DISCARD_TIMER', id: entry.id, source: 'phone', now })
              else dispatch({ type: 'STOP_TIMER', id: entry.id, end, source: 'phone', now })
              onOpenChange(false)
            }}
          >
            {discarding ? 'Discard timer' : end == null ? 'Stop timer' : `Stop timer · ${fmtDur(end - entry.start)}`}
          </Button>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
