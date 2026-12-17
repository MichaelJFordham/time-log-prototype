import { RadioGroup } from 'radix-ui'
import { entryEnd, priceOf } from '../../domain/entries.js'
import { fmtBillableChange, fmtClock, fmtDur, fmtMoney } from '../../domain/format.js'
import { useStore } from '../../store.jsx'
import { OptionCard } from '../../ui/OptionCard.jsx'
import { PanelHeading } from '../../ui/PanelHeading.jsx'
import { TaskSelect } from '../../ui/TaskSelect.jsx'

/** Two entries ran at once: count the time once (default), trim at the overlap, or bill each in full. */
export function OverlapStep({ device, step, choice, setChoice }) {
  const { state, now } = useStore()
  const { entries, tasks } = state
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
  const setTask = (id, task) => setChoice({ tasks: { ...choice.tasks, [id]: task } })
  const price = (pairs) => fmtMoney(priceOf(tasks, pairs))
  const selectSize = device === 'phone' ? 'touch' : 'md'

  return (
    <>
      <PanelHeading className="mt-5 text-lg font-semibold">Two entries overlap by {fmtDur(step.to - step.from)}</PanelHeading>
      <p className="mt-2 text-sm leading-relaxed text-muted">
        Both were running from {fmtClock(step.from)} to {fmtClock(step.to)}. How should that time be billed?
      </p>
      <RadioGroup.Root value={choice.mode} onValueChange={(mode) => setChoice({ mode })} className="mt-5 space-y-2" aria-label="How to bill the overlap">
        <OptionCard
          id={`${device}-ov-clock`}
          value="clock"
          selected={choice.mode === 'clock'}
          title="Count the time once"
          detail={`One block from ${fmtClock(start)} to ${fmtClock(end)}, billed to one task.`}
          meta={`${fmtDur(span)} · ${price([[clockTask, span]])} · ${fmtBillableChange(span - recorded)}`}
        >
          <TaskSelect value={clockTask} onChange={(t) => setChoice({ clockTask: t })} label="Task for combined block" size={selectSize} />
        </OptionCard>
        <OptionCard
          id={`${device}-ov-trim`}
          value="trim"
          selected={choice.mode === 'trim'}
          title={`Trim at ${fmtClock(second.start)}`}
          detail={`${first.description} ends when ${second.description} started. Each keeps its own task.`}
          meta={`${fmtDur(trimmed)} · ${price([[first.task, firstTrimmed], [second.task, secondMinutes]])} · ${fmtBillableChange(trimmed - recorded)}`}
        />
        <OptionCard
          id={`${device}-ov-both`}
          value="both"
          selected={choice.mode === 'both'}
          title="Bill each task for its own time"
          detail="You were working on two things at once."
          meta={`${fmtDur(recorded)} · ${price([[taskA, ma], [taskB, mb]])} · ${fmtBillableChange(0)}`}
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
                <TaskSelect value={task} onChange={(t) => setTask(e.id, t)} label={`Task for ${e.description}`} size={selectSize} />
              </div>
            ))}
          </div>
        </OptionCard>
      </RadioGroup.Root>
    </>
  )
}
