import { useState } from 'react'
import { Dialog, RadioGroup } from 'radix-ui'
import { suggestedEnd } from '../domain/entries.js'
import { fmtClock, fmtDur, parseTime } from '../domain/format.js'
import { useStore } from '../store.jsx'
import { Button } from '../ui/Button.jsx'
import { cx } from '../ui/cx.js'
import { PhoneSheet } from './PhoneSheet.jsx'

/** Stop a running timer on the phone, with stop points grounded in the plan. */
export function StopSheet({ container, open, onOpenChange, entry, returnFocus }) {
  const { dispatch, now } = useStore()
  const planEnd = suggestedEnd(entry)
  const [mode, setMode] = useState('plan')
  const [custom, setCustom] = useState(fmtClock(planEnd))
  const customEnd = parseTime(custom)
  const customValid = customEnd != null && customEnd > entry.start
  const end = mode === 'plan' ? planEnd : mode === 'now' ? now : customValid ? customEnd : null
  const discarding = mode === 'discard'

  const options = [
    ['plan', fmtClock(planEnd), 'End of your planned block', planEnd - entry.start],
    ['custom', 'Another time', null, customValid ? customEnd - entry.start : null],
    ['now', 'Now', null, now - entry.start],
    ['discard', 'Discard it', null, null],
  ]

  const confirm = () => {
    if (discarding) dispatch({ type: 'DISCARD_TIMER', id: entry.id, now })
    else dispatch({ type: 'STOP_TIMER', id: entry.id, end, now })
    onOpenChange(false)
  }

  return (
    <PhoneSheet
      container={container}
      open={open}
      onOpenChange={onOpenChange}
      hasDescription
      returnFocus={returnFocus}
      className="absolute inset-x-0 bottom-0 z-30 rounded-t-3xl bg-surface px-5 pb-6 pt-3 outline-none motion-safe:animate-rise"
    >
      <div className="mx-auto mb-4 h-1 w-9 rounded-full bg-line-strong" aria-hidden />
      <Dialog.Title data-autofocus tabIndex={-1} className="text-base font-semibold outline-none">
        When did you stop?
      </Dialog.Title>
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
                className="grid size-5 shrink-0 place-items-center rounded-full border border-control data-[state=checked]:border-accent"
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
                  aria-invalid={!customValid || undefined}
                  aria-describedby={customValid ? undefined : 'stop-custom-error'}
                  value={custom}
                  onChange={(e) => setCustom(e.target.value)}
                  className={cx('h-11 w-32 rounded-lg border px-3 text-base tabular-nums', customValid ? 'border-control' : 'border-warn')}
                />
                {!customValid && (
                  <p id="stop-custom-error" className="mt-1 text-[13px] text-warn-ink">
                    Pick a time after {fmtClock(entry.start)}.
                  </p>
                )}
              </div>
            )}
          </div>
        ))}
      </RadioGroup.Root>

      <Button size="lg" className="mt-4 w-full" disabled={!discarding && end == null} onClick={confirm}>
        {discarding ? 'Discard timer' : end == null ? 'Stop timer' : `Stop timer · ${fmtDur(end - entry.start)}`}
      </Button>
    </PhoneSheet>
  )
}
