import { useId } from 'react'
import { RadioGroup } from 'radix-ui'
import { priceOf, suggestedEnd } from '../../domain/entries.js'
import { resolveLongEnd } from '../../domain/fixes.js'
import { fmtClock, fmtDur, fmtMoney } from '../../domain/format.js'
import { useStore } from '../../store.jsx'
import { OptionCard } from '../../ui/OptionCard.jsx'
import { PanelHeading } from '../../ui/PanelHeading.jsx'
import { TimeField } from '../../ui/TimeField.jsx'

/** A timer left running: stop it when the plan ended (default), at a chosen time, or discard it. */
export function TimerStep({ device, step, choice, setChoice }) {
  const { state, now } = useStore()
  const errorId = useId()
  const e = state.entries.find((x) => x.id === step.id)
  const planEnd = suggestedEnd(e)
  const customEnd = resolveLongEnd(e, { mode: 'custom', custom: choice.custom })
  const customInvalid = choice.mode === 'custom' && customEnd == null
  const billed = (end) => `${fmtDur(end - e.start)} · ${fmtMoney(priceOf(state.tasks, [[e.task, end - e.start]]))}`

  return (
    <>
      <PanelHeading className="mt-5 text-lg font-semibold">A timer has been running for {fmtDur(now - e.start)}</PanelHeading>
      <p className="mt-2 text-sm leading-relaxed text-muted">
        {e.description} was started on your phone at {fmtClock(e.start)} yesterday. When did you actually stop?
      </p>
      <RadioGroup.Root value={choice.mode} onValueChange={(mode) => setChoice({ mode })} className="mt-5 space-y-2" aria-label="When the timer should end">
        <OptionCard
          id={`${device}-long-plan`}
          value="plan"
          selected={choice.mode === 'plan'}
          title={`At ${fmtClock(planEnd)}`}
          detail="When your planned block ended."
          meta={billed(planEnd)}
        />
        <OptionCard
          id={`${device}-long-custom`}
          value="custom"
          selected={choice.mode === 'custom'}
          title="At another time"
          meta={customEnd ? billed(customEnd) : undefined}
        >
          <div className="w-36">
            <TimeField label="Stopped at" value={choice.custom} onChange={(custom) => setChoice({ custom })} invalid={customInvalid} describedBy={errorId} />
          </div>
          {customInvalid && (
            <p id={errorId} className="mt-2 text-[13px] text-warn-ink">
              Pick a time after {fmtClock(e.start)}.
            </p>
          )}
        </OptionCard>
        <OptionCard id={`${device}-long-discard`} value="discard" selected={choice.mode === 'discard'} title="Discard it" />
      </RadioGroup.Root>
    </>
  )
}
