import { Dialog } from 'radix-ui'
import { plannedBlockAt, suggestedEnd } from '../domain/entries.js'
import { fmtClock } from '../domain/format.js'
import { useStore } from '../store.jsx'
import { Button } from '../ui/Button.jsx'
import { PhoneSheet } from './PhoneSheet.jsx'

/**
 * Preview of the push notification. With the plan reminder on, it fires when the planned block ends;
 * otherwise after the set number of hours.
 */
export function Notification({ container, running, onOtherTime }) {
  const { state, dispatch, now } = useStore()
  const open = state.notificationOpen && !!running
  const hide = () => dispatch({ type: 'HIDE_NOTIFICATION' })
  if (!running) return null

  const block = plannedBlockAt(running.start)
  const fromPlan = state.planReminderOn && !!block
  const firedAt = fromPlan ? block.end : running.start + state.reminderHours * 60
  const planEnd = suggestedEnd(running)

  return (
    <PhoneSheet
      container={container}
      open={open}
      onOpenChange={(o) => !o && hide()}
      scrim={false}
      hasDescription
      className="absolute inset-x-3 top-12 z-40 rounded-2xl border border-line bg-surface p-4 shadow-notification outline-none motion-safe:animate-drop"
    >
      <div className="flex items-center justify-between text-xs text-muted">
        <span className="font-semibold text-ink">Tick</span>
        <span>Yesterday {fmtClock(firedAt)}</span>
      </div>
      <Dialog.Title className="mt-1.5 text-sm font-medium">
        {fromPlan ? `Your ${state.tasks[block.task].name} block has ended` : 'Your timer is still running'}
      </Dialog.Title>
      <Dialog.Description className="mt-0.5 text-[13px] leading-normal text-muted">
        {fromPlan
          ? `${running.description} is still running. Still working?`
          : `${running.description} has been going for ${state.reminderHours} hours. Still on it?`}
      </Dialog.Description>
      <div className="mt-3 grid grid-cols-2 gap-2">
        <Button size="touch" onClick={() => dispatch({ type: 'STOP_TIMER', id: running.id, end: planEnd, now })}>
          Stop at {fmtClock(planEnd)}
        </Button>
        <Button
          size="touch"
          variant="secondary"
          onClick={() => {
            hide()
            onOtherTime()
          }}
        >
          Other time
        </Button>
      </div>
      <Button size="touch" variant="ghost" className="mt-2 w-full" onClick={hide}>
        Keep running
      </Button>
    </PhoneSheet>
  )
}
