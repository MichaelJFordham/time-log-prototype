import { ArrowLeft, Monitor, Smartphone } from 'lucide-react'
import { isChoiceValid } from '../domain/fixes.js'
import { useStore } from '../store.jsx'
import { Button } from '../ui/Button.jsx'
import { cx } from '../ui/cx.js'
import { OverlapStep } from './steps/OverlapStep.jsx'
import { GapStep } from './steps/GapStep.jsx'
import { TimerStep } from './steps/TimerStep.jsx'

const STEPS = { overlap: OverlapStep, gap: GapStep, long: TimerStep }

/** One question at a time, with progress, a note if the other device already fixed something, and Back/Next. */
export function Step({ device, steps, idx, setIdx, setPanel, choices, setChoices, resolvedElsewhere }) {
  const { state } = useStore()
  const step = steps[idx]
  if (!step) return null
  const choice = choices[step.key]
  const setChoice = (patch) => setChoices((c) => ({ ...c, [step.key]: { ...c[step.key], ...patch } }))
  const StepBody = STEPS[step.type]
  const isLast = idx === steps.length - 1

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

      <div role="status">
        {resolvedElsewhere.length > 0 && (
          <p className="mt-4 flex items-center gap-2 rounded-md bg-accent-tint px-3 py-2 text-[13px] text-accent">
            {device === 'web' ? <Smartphone size={14} aria-hidden /> : <Monitor size={14} aria-hidden />}
            {resolvedElsewhere.length === 1 ? 'One step was' : 'Some steps were'} already fixed on your {device === 'web' ? 'phone' : 'computer'}.
          </p>
        )}
      </div>

      <StepBody device={device} step={step} choice={choice} setChoice={setChoice} />

      <div className="mt-auto flex justify-between pt-6">
        <Button variant="ghost" onClick={() => (idx === 0 ? setPanel('explain') : setIdx(idx - 1))}>
          <ArrowLeft size={16} aria-hidden />
          Back
        </Button>
        <Button disabled={!isChoiceValid(step, choice, state.entries)} onClick={() => (isLast ? setPanel('review') : setIdx(idx + 1))}>
          {isLast ? 'Review changes' : 'Next'}
        </Button>
      </div>
    </div>
  )
}
