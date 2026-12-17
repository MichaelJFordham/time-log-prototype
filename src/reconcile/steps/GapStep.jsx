import { useId } from 'react'
import { RadioGroup } from 'radix-ui'
import { priceOf } from '../../domain/entries.js'
import { planFill, resolveGapRange } from '../../domain/fixes.js'
import { fmtClock, fmtDur, fmtMoney } from '../../domain/format.js'
import { useTasks } from '../../store.jsx'
import { OptionCard } from '../../ui/OptionCard.jsx'
import { PanelHeading } from '../../ui/PanelHeading.jsx'
import { TaskSelect } from '../../ui/TaskSelect.jsx'
import { TimeField } from '../../ui/TimeField.jsx'

/** Planned time with nothing tracked: fill it from the plan, enter different hours, or leave it empty. */
export function GapStep({ device, step, choice, setChoice }) {
  const tasks = useTasks()
  const errorId = useId()
  const fill = planFill(step)
  const range = resolveGapRange(choice)
  const customInvalid = choice.mode === 'custom' && !range
  const price = (pairs) => fmtMoney(priceOf(tasks, pairs))

  return (
    <>
      <PanelHeading className="mt-5 text-lg font-semibold">
        Nothing tracked from {fmtClock(step.from)} to {fmtClock(step.to)}
      </PanelHeading>
      <p className="mt-2 text-sm leading-relaxed text-muted">Were you working then?</p>
      <RadioGroup.Root value={choice.mode} onValueChange={(mode) => setChoice({ mode })} className="mt-5 space-y-2" aria-label="What happened in the gap">
        <OptionCard
          id={`${device}-gap-plan`}
          value="plan"
          selected={choice.mode === 'plan'}
          title="Yes, as planned"
          detail={fill.map((s) => `${fmtClock(s.start)}–${fmtClock(s.end)} ${tasks[s.task].name}`).join(', ')}
          meta={`${fmtDur(step.to - step.from)} · ${price(fill.map((s) => [s.task, s.end - s.start]))}`}
        />
        <OptionCard
          id={`${device}-gap-custom`}
          value="custom"
          selected={choice.mode === 'custom'}
          title="Yes, but different hours"
          meta={range ? `${fmtDur(range.to - range.from)} · ${price([[choice.task, range.to - range.from]])}` : undefined}
        >
          <div className="grid grid-cols-2 gap-2">
            <TimeField label="From" value={choice.from} onChange={(from) => setChoice({ from })} invalid={customInvalid} describedBy={errorId} />
            <TimeField label="To" value={choice.to} onChange={(to) => setChoice({ to })} invalid={customInvalid} describedBy={errorId} />
          </div>
          {customInvalid && (
            <p id={errorId} className="mt-2 text-[13px] text-warn-ink">
              The end time needs to be after the start.
            </p>
          )}
          <div className="mt-2">
            <TaskSelect value={choice.task} onChange={(task) => setChoice({ task })} label="Task" size={device === 'phone' ? 'touch' : 'md'} />
          </div>
        </OptionCard>
        <OptionCard id={`${device}-gap-none`} value="none" selected={choice.mode === 'none'} title="No, I wasn’t working" />
      </RadioGroup.Root>
    </>
  )
}
