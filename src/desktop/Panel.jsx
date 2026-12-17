import { useEffect, useState } from 'react'
import { RadioGroup, Select, Switch } from 'radix-ui'
import { AlertTriangle, ArrowLeft, CheckCircle2, ChevronDown, CircleDashed, Layers, Monitor, ShieldCheck, Smartphone, Timer } from 'lucide-react'
import {
  CLIENT,
  TASKS,
  entryEnd,
  entryMinutes,
  entryParts,
  fmtClock,
  fmtDur,
  fmtMoney,
  planFill,
  resolveGapRange,
  resolveLongEnd,
  plannedMinutes,
  suggestedEnd,
  totals,
} from '../data.js'
import { useStore } from '../store.jsx'
import { Button, OptionCard, TaskMark, TaskSelect, TimeField, cx } from '../ui/primitives.jsx'

export function Panel(props) {
  const { panel } = props
  return (
    <div key={panel + (panel === 'step' ? props.idx : '')} className="flex min-h-0 flex-1 flex-col motion-safe:animate-enter">
      {panel === 'summary' && <Summary {...props} />}
      {panel === 'explain' && <Explain {...props} />}
      {panel === 'step' && <Step {...props} />}
      {panel === 'review' && <Review {...props} />}
    </div>
  )
}

/* ---------------- summary ---------------- */

function Summary({ issues, setPanel }) {
  const { state, now } = useStore()
  const t = totals(state.entries, now)
  const clean = issues.length === 0

  return (
    <div className="flex-1 overflow-y-auto p-5">
      {clean && state.lastFix && (state.lastFix.total > 0 || state.lastFix.overcharge > 0) ? (
        <Celebration fix={state.lastFix} />
      ) : clean ? (
        <div className="flex items-start gap-3">
          <CheckCircle2 size={20} className="mt-0.5 shrink-0 text-accent" aria-hidden />
          <div>
            <h2 className="text-base font-semibold">Ready to invoice</h2>
            <p className="mt-1 text-sm leading-relaxed text-muted">
              {fmtDur(t.minutes)} for {CLIENT}, with nothing overlapping or left running.
            </p>
          </div>
        </div>
      ) : (
        <div className="rounded-lg border border-warn/60 bg-warn-tint p-4">
          <div className="flex items-start gap-3">
            <AlertTriangle size={18} className="mt-0.5 shrink-0 text-warn-ink" aria-hidden />
            <div>
              <h2 className="text-sm font-semibold text-warn-ink">Yesterday afternoon needs a look</h2>
              <p className="mt-1 text-sm leading-relaxed text-warn-ink">
                {issues.length === 1 ? 'One thing doesn’t' : `${issues.length} things don’t`} match how the afternoon went.
              </p>
              <Button size="sm" variant="secondary" className="mt-3" onClick={() => setPanel('explain')}>
                See what’s wrong
              </Button>
            </div>
          </div>
        </div>
      )}

      <InvoiceBreakdown className="mt-8" />

      {clean && (
        <>
          <Button className="mt-6 w-full">Create invoice</Button>
          <ReminderSetting />
        </>
      )}
    </div>
  )
}

/** Counts up to a value once, so the recovered amount lands with a little weight. Skipped with reduced motion. */
function useCountUp(target, duration = 700) {
  const reduce = typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const [value, setValue] = useState(reduce ? target : 0)
  useEffect(() => {
    if (reduce) return setValue(target)
    let frame
    const start = performance.now()
    const tick = (t) => {
      const p = Math.min((t - start) / duration, 1)
      setValue(target * (1 - Math.pow(1 - p, 3)))
      if (p < 1) frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [target, duration, reduce])
  return value
}

export function Celebration({ fix }) {
  const { state, now } = useStore()
  const hasRecovered = fix.total > 0
  // Lead with what Tick recovered; if nothing needed recovering, lead with the clean amount ready to bill.
  const headline = hasRecovered ? fix.total : totals(state.entries, now).amount
  const shown = useCountUp(headline)

  return (
    <section aria-label="Yesterday reconciled" className="rounded-xl bg-accent p-5 text-white">
      <p className="text-sm text-white/85">{hasRecovered ? 'Tick helped you recover' : `Ready to bill ${CLIENT}`}</p>
      <p className="mt-1 text-[40px] font-semibold leading-[1.1] tracking-[-0.02em] tabular-nums" aria-label={fmtMoney(headline)}>
        {fmtMoney(shown)}
      </p>

      {hasRecovered && (
        <ul className="mt-4 border-t border-white/20 pt-3 text-sm">
          {fix.recovered.map((r) => (
            <li key={r.key} className="flex items-baseline gap-3 py-1">
              <span className="flex-1">
                {r.label}
                <span className="text-white/75"> · {fmtDur(r.minutes)}</span>
              </span>
              <span className="font-medium tabular-nums">{fmtMoney(r.amount)}</span>
            </li>
          ))}
        </ul>
      )}

      {fix.overcharge > 0 && (
        <div className={cx('flex gap-3 text-sm', hasRecovered ? 'mt-3 border-t border-white/20 pt-4' : 'mt-4 border-t border-white/20 pt-4')}>
          <ShieldCheck size={18} className="mt-0.5 shrink-0" aria-hidden />
          <p className="leading-relaxed">
            <span className="font-semibold tabular-nums">{fmtMoney(fix.overcharge)}</span> overcharge avoided from timer left running.
          </p>
        </div>
      )}
    </section>
  )
}

/** Yesterday's billable time and amount per task: what goes on the invoice. */
export function InvoiceBreakdown({ className }) {
  const { state, now } = useStore()
  const t = totals(state.entries, now)
  return (
    <div className={className}>
        <h3 className="text-sm font-semibold">{CLIENT}</h3>
        <dl className="mt-3 text-sm">
          {Object.entries(t.byTask).map(([task, v]) => (
            <div key={task} className="flex items-baseline gap-3 py-2 [&+&]:border-t [&+&]:border-line">
              <dt className="flex min-w-0 flex-1 items-baseline gap-2">
                <TaskMark task={task} className="translate-y-px" />
                <span>{TASKS[task].name}</span>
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

function Toggle({ id, checked, onChange }) {
  return (
    <Switch.Root
      id={id}
      checked={checked}
      onCheckedChange={onChange}
      className="relative h-6 w-10 shrink-0 rounded-full bg-line-strong transition-colors data-[state=checked]:bg-accent"
    >
      <Switch.Thumb className="block size-5 translate-x-0.5 rounded-full bg-white transition-transform data-[state=checked]:translate-x-[18px]" />
    </Switch.Root>
  )
}

function ReminderSetting() {
  const { state, dispatch } = useStore()
  return (
    <div className="mt-8 border-t border-line pt-5">
      <h3 className="text-sm font-medium">Remind me about running timers</h3>

      <div className="mt-3 flex items-center justify-between gap-4">
        <label htmlFor="reminder-plan" className="text-[13px] text-ink">
          When a planned block ends
        </label>
        <Toggle id="reminder-plan" checked={state.planReminderOn} onChange={(plan) => dispatch({ type: 'SET_REMINDER', plan })} />
      </div>

      <div className="mt-3 flex items-center justify-between gap-4">
        <label htmlFor="reminder" className="text-[13px] text-ink">
          When a timer runs too long
        </label>
        <Toggle id="reminder" checked={state.reminderOn} onChange={(on) => dispatch({ type: 'SET_REMINDER', on })} />
      </div>
      {state.reminderOn && (
        <div className="mt-2 flex items-center gap-3 motion-safe:animate-enter">
          <span id="reminder-after" className="flex-1 text-balance text-[13px] leading-normal text-muted">
            Send notification when timer runs past
          </span>
          <Select.Root value={String(state.reminderHours)} onValueChange={(v) => dispatch({ type: 'SET_REMINDER', hours: Number(v) })}>
            <Select.Trigger
              aria-labelledby="reminder-after"
              className="inline-flex h-9 w-32 shrink-0 items-center justify-between gap-2 rounded-md border border-line-strong px-2.5 text-[13px]"
            >
              <Select.Value />
              <ChevronDown size={14} className="text-muted" />
            </Select.Trigger>
            <Select.Portal>
              <Select.Content
                position="popper"
                sideOffset={4}
                className="z-50 min-w-[var(--radix-select-trigger-width)] rounded-lg border border-line bg-surface p-1 shadow-[0_1px_2px_rgb(0_0_0/0.06),0_4px_12px_rgb(0_0_0/0.06)]"
              >
                <Select.Viewport>
                  {[4, 6, 7, 8, 10].map((h) => (
                    <Select.Item key={h} value={String(h)} className="flex h-8 cursor-default items-center rounded-md px-2 text-[13px] outline-none data-[highlighted]:bg-subtle">
                      <Select.ItemText>{h} hours</Select.ItemText>
                    </Select.Item>
                  ))}
                </Select.Viewport>
              </Select.Content>
            </Select.Portal>
          </Select.Root>
        </div>
      )}
    </div>
  )
}

/* ---------------- plain-English explanation ---------------- */

const ICONS = { overlap: Layers, gap: CircleDashed, long: Timer }

function describe(issue, entries, now) {
  const byId = (id) => entries.find((e) => e.id === id)
  if (issue.type === 'overlap') {
    const [a, b] = issue.ids.map(byId)
    return `${a.description} and ${b.description} overlap by ${fmtDur(issue.to - issue.from)}, from ${fmtClock(issue.from)} to ${fmtClock(issue.to)}.`
  }
  if (issue.type === 'gap') {
    const planned = [...new Set(planFill(issue).map((s) => TASKS[s.task].name))].join(' and ')
    return `Nothing was tracked from ${fmtClock(issue.from)} to ${fmtClock(issue.to)}, when you’d planned ${planned}.`
  }
  const e = byId(issue.id)
  return `${e.description}, started on your phone at ${fmtClock(e.start)}, is still running. That’s ${fmtDur(now - e.start)} so far.`
}

function Explain({ issues, setPanel, onStart }) {
  const { state, now } = useStore()
  const t = totals(state.entries, now)

  if (!issues.length) {
    return (
      <div className="p-5">
        <p className="text-sm text-muted">Nothing left to fix.</p>
        <Button variant="secondary" className="mt-4" onClick={() => setPanel('summary')}>
          Back to summary
        </Button>
      </div>
    )
  }

  return (
    <div className="flex flex-1 flex-col overflow-y-auto p-5">
      <h2 className="text-lg font-semibold">Review yesterday’s logged time</h2>
      <p className="mt-2 text-sm leading-relaxed text-muted">
        You tracked <span className="font-medium text-ink">{fmtDur(t.minutes)}</span> against {fmtDur(plannedMinutes)} planned for {CLIENT}.
      </p>

      <ul className="mt-5">
        {issues.map((i) => {
          const Icon = ICONS[i.type]
          return (
            <li key={i.key} className="flex gap-3 py-3 text-sm leading-relaxed first:pt-0 [&+&]:border-t [&+&]:border-line">
              <Icon size={16} className="mt-1 shrink-0 text-warn-ink" aria-hidden />
              <span>{describe(i, state.entries, now)}</span>
            </li>
          )
        })}
      </ul>

      <div className="mt-auto pt-6">
        <p className="text-base font-semibold">Let’s resolve this quickly.</p>
        <div className="mt-4 flex gap-2">
          <Button size="lg" onClick={onStart}>Fix it with me</Button>
          <Button size="lg" variant="ghost" onClick={() => setPanel('summary')}>
            Not now
          </Button>
        </div>
      </div>
    </div>
  )
}

/* ---------------- steps ---------------- */

function Step({ device, steps, idx, setIdx, setPanel, choices, setChoices, resolvedElsewhere }) {
  const { state, now } = useStore()
  const step = steps[idx]
  if (!step) return null
  const choice = choices[step.key]
  const setChoice = (patch) => setChoices((c) => ({ ...c, [step.key]: { ...c[step.key], ...patch } }))
  const valid = isValid(step, choice, state.entries)

  return (
    <div className="flex flex-1 flex-col overflow-y-auto p-5">
      <div className="flex items-center justify-between text-[13px] text-muted">
        <span>
          Step {idx + 1} of {steps.length}
        </span>
        <div className="flex gap-1" aria-hidden>
          {steps.map((s, i) => (
            <span key={s.key} className={cx('h-1 w-6 rounded-full', i <= idx ? 'bg-accent' : 'bg-line')} />
          ))}
        </div>
      </div>

      {resolvedElsewhere.length > 0 && (
        <p className="mt-4 flex items-center gap-2 rounded-md bg-accent-tint px-3 py-2 text-[13px] text-accent">
          {device === 'web' ? <Smartphone size={14} aria-hidden /> : <Monitor size={14} aria-hidden />}
          {resolvedElsewhere.length === 1 ? 'One step was' : 'Some steps were'} already fixed on your {device === 'web' ? 'phone' : 'computer'}.
        </p>
      )}

      {step.type === 'overlap' && <OverlapStep id={device} step={step} choice={choice} setChoice={setChoice} entries={state.entries} now={now} />}
      {step.type === 'gap' && <GapStep id={device} step={step} choice={choice} setChoice={setChoice} />}
      {step.type === 'long' && <LongStep id={device} step={step} choice={choice} setChoice={setChoice} entries={state.entries} now={now} />}

      <div className="mt-auto flex justify-between pt-6">
        <Button variant="ghost" onClick={() => (idx === 0 ? setPanel('explain') : setIdx(idx - 1))}>
          <ArrowLeft size={16} aria-hidden />
          Back
        </Button>
        <Button disabled={!valid} onClick={() => (idx === steps.length - 1 ? setPanel('review') : setIdx(idx + 1))}>
          {idx === steps.length - 1 ? 'Review changes' : 'Next'}
        </Button>
      </div>
    </div>
  )
}

function isValid(step, c, entries) {
  if (step.type === 'gap' && c.mode === 'custom') return !!resolveGapRange(c)
  if (step.type === 'long' && c.mode === 'custom') {
    const e = entries.find((x) => x.id === step.id)
    return e && resolveLongEnd(e, c) != null
  }
  return true
}

const money = (pairs) => fmtMoney(pairs.reduce((s, [task, m]) => s + (m / 60) * TASKS[task].rate, 0))

/** How a fix changes billable time, compared with what's recorded now. */
function billableChange(minutes) {
  const d = Math.round(minutes)
  if (d === 0) return 'No change to billable time'
  return `${d < 0 ? '−' : '+'}${fmtDur(Math.abs(d))} billable`
}

function OverlapStep({ id, step, choice, setChoice, entries, now }) {
  const [a, b] = step.ids.map((x) => entries.find((e) => e.id === x))
  const [first, second] = a.start <= b.start ? [a, b] : [b, a]
  const taskA = choice.tasks[a.id] ?? a.task
  const taskB = choice.tasks[b.id] ?? b.task
  const clockTask = choice.clockTask ?? a.task
  const ma = entryEnd(a, now) - a.start
  const mb = entryEnd(b, now) - b.start
  const recorded = ma + mb
  const start = Math.min(a.start, b.start)
  const end = Math.max(entryEnd(a, now), entryEnd(b, now))
  const span = end - start
  const firstTrimmed = second.start - first.start
  const secondMinutes = entryEnd(second, now) - second.start
  const trimmed = firstTrimmed + secondMinutes
  const setTask = (eid, task) => setChoice({ tasks: { ...choice.tasks, [eid]: task } })

  return (
    <>
      <h2 className="mt-5 text-lg font-semibold">Two entries overlap by {fmtDur(step.to - step.from)}</h2>
      <p className="mt-2 text-sm leading-relaxed text-muted">
        Both were running from {fmtClock(step.from)} to {fmtClock(step.to)}. How should that time be billed?
      </p>
      <RadioGroup.Root value={choice.mode} onValueChange={(mode) => setChoice({ mode })} className="mt-5 space-y-2" aria-label="How to bill the overlap">
        <OptionCard
          id={`${id}-ov-clock`}
          value="clock"
          selected={choice.mode === 'clock'}
          title="Count the time once"
          detail={`One block from ${fmtClock(start)} to ${fmtClock(end)}, billed to one task.`}
          meta={`${fmtDur(span)} · ${money([[clockTask, span]])} · ${billableChange(span - recorded)}`}
        >
          <TaskSelect value={clockTask} onChange={(t) => setChoice({ clockTask: t })} label="Task for combined block" />
        </OptionCard>
        <OptionCard
          id={`${id}-ov-trim`}
          value="trim"
          selected={choice.mode === 'trim'}
          title={`Trim at ${fmtClock(second.start)}`}
          detail={`${first.description} ends when ${second.description} started. Each keeps its own task.`}
          meta={`${fmtDur(trimmed)} · ${money([[first.task, firstTrimmed], [second.task, secondMinutes]])} · ${billableChange(trimmed - recorded)}`}
        />
        <OptionCard
          id={`${id}-ov-both`}
          value="both"
          selected={choice.mode === 'both'}
          title="Bill each task for its own time"
          detail="You were working on two things at once."
          meta={`${fmtDur(recorded)} · ${money([[taskA, ma], [taskB, mb]])} · ${billableChange(0)}`}
        >
          <div className="space-y-2">
            {[
              [a, ma, taskA],
              [b, mb, taskB],
            ].map(([e, m, task]) => (
              <div key={e.id} className="flex flex-wrap items-center gap-2">
                <div className="min-w-0 flex-1 text-[13px]">
                  <div className="truncate text-ink">{e.description}</div>
                  <div className="text-muted tabular-nums">{fmtDur(m)}</div>
                </div>
                <TaskSelect value={task} onChange={(t) => setTask(e.id, t)} label={`Task for ${e.description}`} />
              </div>
            ))}
          </div>
        </OptionCard>
      </RadioGroup.Root>
    </>
  )
}

function GapStep({ id, step, choice, setChoice }) {
  const fill = planFill(step)
  const range = resolveGapRange(choice)
  const customInvalid = choice.mode === 'custom' && !range

  return (
    <>
      <h2 className="mt-5 text-lg font-semibold">
        Nothing tracked from {fmtClock(step.from)} to {fmtClock(step.to)}
      </h2>
      <p className="mt-2 text-sm leading-relaxed text-muted">Were you working then?</p>
      <RadioGroup.Root value={choice.mode} onValueChange={(mode) => setChoice({ mode })} className="mt-5 space-y-2" aria-label="What happened in the gap">
        <OptionCard
          id={`${id}-gap-plan`}
          value="plan"
          selected={choice.mode === 'plan'}
          title="Yes, as planned"
          detail={fill.map((s) => `${fmtClock(s.start)}–${fmtClock(s.end)} ${TASKS[s.task].name}`).join(', ')}
          meta={`${fmtDur(step.to - step.from)} · ${money(fill.map((s) => [s.task, s.end - s.start]))}`}
        />
        <OptionCard
          id={`${id}-gap-custom`}
          value="custom"
          selected={choice.mode === 'custom'}
          title="Yes, but different hours"
          meta={range ? `${fmtDur(range.to - range.from)} · ${money([[choice.task, range.to - range.from]])}` : undefined}
        >
          <div className="grid grid-cols-2 gap-2">
            <TimeField label="From" value={choice.from} onChange={(from) => setChoice({ from })} invalid={customInvalid} />
            <TimeField label="To" value={choice.to} onChange={(to) => setChoice({ to })} invalid={customInvalid} />
          </div>
          {customInvalid && <p className="mt-2 text-[13px] text-warn-ink">The end time needs to be after the start.</p>}
          <div className="mt-2">
            <TaskSelect value={choice.task} onChange={(task) => setChoice({ task })} label="Task" />
          </div>
        </OptionCard>
        <OptionCard id={`${id}-gap-none`} value="none" selected={choice.mode === 'none'} title="No, I wasn’t working" />
      </RadioGroup.Root>
    </>
  )
}

function LongStep({ id, step, choice, setChoice, entries, now }) {
  const e = entries.find((x) => x.id === step.id)
  const planEnd = suggestedEnd(e)
  const customEnd = resolveLongEnd(e, { mode: 'custom', custom: choice.custom })
  const customInvalid = choice.mode === 'custom' && customEnd == null

  return (
    <>
      <h2 className="mt-5 text-lg font-semibold">A timer has been running for {fmtDur(now - e.start)}</h2>
      <p className="mt-2 text-sm leading-relaxed text-muted">
        {e.description} was started on your phone at {fmtClock(e.start)} yesterday. When did you actually stop?
      </p>
      <RadioGroup.Root value={choice.mode} onValueChange={(mode) => setChoice({ mode })} className="mt-5 space-y-2" aria-label="When the timer should end">
        <OptionCard
          id={`${id}-long-plan`}
          value="plan"
          selected={choice.mode === 'plan'}
          title={`At ${fmtClock(planEnd)}`}
          detail="When your planned block ended."
          meta={`${fmtDur(planEnd - e.start)} · ${money([[e.task, planEnd - e.start]])}`}
        />
        <OptionCard
          id={`${id}-long-custom`}
          value="custom"
          selected={choice.mode === 'custom'}
          title="At another time"
          meta={customEnd ? `${fmtDur(customEnd - e.start)} · ${money([[e.task, customEnd - e.start]])}` : undefined}
        >
          <div className="w-36">
            <TimeField label="Stopped at" value={choice.custom} onChange={(custom) => setChoice({ custom })} invalid={customInvalid} />
          </div>
          {customInvalid && <p className="mt-2 text-[13px] text-warn-ink">Pick a time after {fmtClock(e.start)}.</p>}
        </OptionCard>
        <OptionCard
          id={`${id}-long-discard`}
          value="discard"
          selected={choice.mode === 'discard'}
          title="Discard it"
        />
      </RadioGroup.Root>
    </>
  )
}

/* ---------------- review ---------------- */

function Review({ device, draft, steps, setIdx, setPanel, onSave }) {
  const { state, now } = useStore()
  const after = totals(draft, now)

  return (
    <div className="flex flex-1 flex-col overflow-y-auto p-5">
      <h2 className="text-lg font-semibold">Here’s yesterday, fixed</h2>
      <p className="mt-2 text-sm leading-relaxed text-muted">{device === 'web' ? 'Changes are outlined in the calendar. Nothing is saved yet.' : 'Nothing is saved yet.'}</p>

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
                <span className="min-w-0 flex-1 truncate">{TASKS[p.task].name}</span>
                {e.split && <span className="shrink-0 tabular-nums">{fmtDur(p.minutes)}</span>}
                <span className="w-16 shrink-0 text-right tabular-nums">{fmtMoney((p.minutes / 60) * TASKS[p.task].rate)}</span>
              </div>
            ))}
          </li>
        ))}
      </ul>

      <div className="mt-2 border-t border-line-strong pt-3">
        <div className="flex items-baseline justify-between text-sm font-semibold">
          <span>Total</span>
          <span className="tabular-nums">
            {fmtDur(after.minutes)} · {fmtMoney(after.amount)}
          </span>
        </div>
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
