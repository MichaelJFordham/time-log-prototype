import { Select } from 'radix-ui'
import { useStore } from '../store.jsx'
import { SelectChevron, SelectMenu, selectItemClass, selectTriggerClass } from '../ui/Select.jsx'
import { Toggle } from '../ui/Toggle.jsx'
import { cx } from '../ui/cx.js'

const HOURS = [4, 6, 7, 8, 10]

/** When the phone should nudge about a running timer: at the end of a planned block, and/or after set hours. */
export function ReminderSettings() {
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
        <label htmlFor="reminder-hours" className="text-[13px] text-ink">
          When a timer runs too long
        </label>
        <Toggle id="reminder-hours" checked={state.reminderOn} onChange={(on) => dispatch({ type: 'SET_REMINDER', on })} />
      </div>
      {state.reminderOn && (
        <div className="mt-2 flex items-center gap-3 motion-safe:animate-enter">
          <span id="reminder-after" className="flex-1 text-balance text-[13px] leading-normal text-muted">
            Send notification when timer runs past
          </span>
          <Select.Root value={String(state.reminderHours)} onValueChange={(v) => dispatch({ type: 'SET_REMINDER', hours: Number(v) })}>
            <Select.Trigger aria-labelledby="reminder-after" className={cx(selectTriggerClass, 'h-9 w-32 shrink-0 justify-between')}>
              <Select.Value />
              <SelectChevron className="ml-0" />
            </Select.Trigger>
            <SelectMenu>
              {HOURS.map((h) => (
                <Select.Item key={h} value={String(h)} className={selectItemClass}>
                  <Select.ItemText>{h} hours</Select.ItemText>
                </Select.Item>
              ))}
            </SelectMenu>
          </Select.Root>
        </div>
      )}
    </div>
  )
}
