import { useEffect, useRef, useState } from 'react'
import { AlertTriangle, BarChart3, BatteryFull, CalendarDays, CheckCircle2, CloudCheck, Signal, Timer, Wifi } from 'lucide-react'
import { entryMinutes, timerAlerts, totals } from '../domain/entries.js'
import { fmtClock, fmtDur } from '../domain/format.js'
import { useStore } from '../store.jsx'
import { useReconcile } from '../reconcile/useReconcile.js'
import { Button } from '../ui/Button.jsx'
import { TaskMark } from '../ui/TaskMark.jsx'
import { cx } from '../ui/cx.js'
import { LiveTimer } from './LiveTimer.jsx'
import { Notification } from './Notification.jsx'
import { ReviewSheet } from './ReviewSheet.jsx'
import { StopSheet } from './StopSheet.jsx'

export function Phone() {
  const { state, dispatch, now, issues } = useStore()
  const screenRef = useRef(null)
  const reviewTriggerRef = useRef(null)
  const stopTriggerRef = useRef(null)
  const yesterdayRef = useRef(null)
  const [screenEl, setScreenEl] = useState(null)
  const [stopOpen, setStopOpen] = useState(false)
  const [celebrating, setCelebrating] = useState(false)
  const flow = useReconcile('phone')

  useEffect(() => setScreenEl(screenRef.current), [])
  useEffect(() => setCelebrating(false), [state.resetCount])

  const { tasks } = state
  const running = state.entries.find((e) => e.end == null)
  const { block, pastPlan, pastHours } = timerAlerts(state, running, now)
  const needsAttention = pastPlan || pastHours
  const yesterday = [...state.entries].sort((a, b) => b.start - a.start)
  const flagged = new Set(issues.flatMap((i) => i.ids))
  const t = totals(state.entries, now, tasks)
  const reviewing = flow.panel !== 'summary' || celebrating
  // While any sheet is up, the screen behind it can't be reached, as on a real phone.
  const sheetOpen = reviewing || stopOpen || (state.notificationOpen && !!running)

  const onStop = () => {
    if (needsAttention) setStopOpen(true)
    else dispatch({ type: 'STOP_TIMER', id: running.id, end: now, now })
  }

  // After a sheet closes, go back to what opened it; if fixing removed that control, go to the day's heading.
  const focusBack = (ref) => () => (ref.current ?? yesterdayRef.current)?.focus()

  const closeReview = () => {
    flow.setPanel('summary')
    setCelebrating(false)
  }

  return (
    <div className="relative h-[720px] w-[340px] max-w-full shrink-0 rounded-[46px] border-[10px] border-ink bg-ink">
      <div ref={screenRef} className="relative flex h-full flex-col overflow-hidden rounded-[36px] bg-page">
        <div inert={sheetOpen} className="flex min-h-0 flex-1 flex-col">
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
                      {tasks[running.task].name}
                    </div>
                  </div>
                  <LiveTimer start={running.start} className="shrink-0 text-[15px] font-medium tabular-nums" />
                </div>
                <div className="mt-3 border-t border-line pt-3">
                  {needsAttention && (
                    <p className="mb-2 text-[13px] leading-normal text-warn-ink">
                      {pastPlan
                        ? `Your ${tasks[block.task].name} block ended at ${fmtClock(block.end)} yesterday. Did you forget to stop it?`
                        : `Running since yesterday at ${fmtClock(running.start)}. Did you forget to stop it?`}
                    </p>
                  )}
                  <Button ref={stopTriggerRef} size="touch" variant="secondary" className="w-full" onClick={onStop}>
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

          {/* yesterday */}
          <div className="min-h-0 flex-1 overflow-y-auto px-4 pb-4">
            <div className="flex items-baseline justify-between px-1 pt-2">
              <h2 ref={yesterdayRef} tabIndex={-1} className="text-sm font-semibold outline-none">
                Yesterday
              </h2>
              <span className="text-[13px] text-muted tabular-nums">{fmtDur(t.minutes)}</span>
            </div>
            <div className="mt-2 text-[13px]">
              {issues.length ? (
                <button
                  ref={reviewTriggerRef}
                  type="button"
                  onClick={() => flow.setPanel('explain')}
                  className="flex min-h-11 w-full items-center gap-2 rounded-2xl bg-warn-tint px-4 text-left text-warn-ink hover:bg-warn-tint-hover"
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
                      <span className="sr-only">{(e.split ?? [e]).map((p) => tasks[p.task].name).join(' and ')},</span>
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

          {/* Mock tab bar: shows where this screen sits in the app, but isn't part of the prototype. */}
          <div aria-hidden className="flex h-16 shrink-0 items-start justify-around border-t border-line bg-surface pt-2 text-[11px]">
            {[
              [Timer, 'Timer', true],
              [CalendarDays, 'Calendar'],
              [BarChart3, 'Reports'],
            ].map(([Icon, label, active]) => (
              <span key={label} className={cx('flex flex-col items-center gap-0.5', active ? 'text-ink' : 'text-muted')}>
                <Icon size={20} />
                {label}
              </span>
            ))}
          </div>
        </div>

        <ReviewSheet
          container={screenEl}
          open={reviewing}
          flow={flow}
          celebrating={celebrating}
          onSave={() => {
            flow.onSave()
            setCelebrating(true)
          }}
          onClose={closeReview}
          returnFocus={focusBack(reviewTriggerRef)}
        />
        <PhoneToast />
        <Notification container={screenEl} running={running} onOtherTime={() => setStopOpen(true)} />
        {running && (
          <StopSheet container={screenEl} open={stopOpen} onOpenChange={setStopOpen} entry={running} returnFocus={focusBack(stopTriggerRef)} />
        )}
      </div>
    </div>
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
  return (
    <div role="status" className="absolute inset-x-4 bottom-20 z-50">
      {t && (
        <div key={t.id} className="flex items-center gap-2 rounded-xl bg-ink px-4 py-3 text-[13px] text-white motion-safe:animate-enter">
          <CloudCheck size={16} aria-hidden />
          {t.text}
        </div>
      )}
    </div>
  )
}
