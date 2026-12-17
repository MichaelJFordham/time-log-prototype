import { Toast } from 'radix-ui'
import { BellRing, RotateCcw } from 'lucide-react'
import { StoreProvider, useStore } from './store.jsx'
import { Desktop } from './desktop/Desktop.jsx'
import { Phone } from './mobile/Phone.jsx'
import { Button } from './ui/Button.jsx'
import { plannedBlockAt } from './domain/entries.js'
import { fmtClock } from './domain/format.js'

export default function App() {
  return (
    <StoreProvider>
      <Toast.Provider swipeDirection="down">
        <div className="flex h-full min-h-[800px] flex-col bg-page text-ink">
          <PrototypeBar />
          <main className="grid min-h-0 flex-1 grid-cols-[7fr_3fr] gap-6 px-6 pb-6">
            <section aria-label="Web app" data-device="web" className="flex min-h-0 min-w-0 flex-col">
              <div className="min-h-0 flex-1">
                <Desktop />
              </div>
            </section>
            <section aria-label="Phone app" data-device="phone" className="flex min-w-0 flex-col items-center justify-center">
              <Phone />
            </section>
          </main>
        </div>
        <Toast.Viewport className="fixed bottom-6 left-6 z-50 flex max-w-[480px] flex-col gap-2 outline-none" />
      </Toast.Provider>
    </StoreProvider>
  )
}

function PrototypeBar() {
  const { state, dispatch } = useStore()
  const running = state.entries.find((e) => e.end == null)
  const block = running && plannedBlockAt(running.start)
  const fromPlan = state.planReminderOn && !!block
  const label = fromPlan ? `Replay ${fmtClock(block.end)} reminder` : `Replay ${state.reminderHours}-hour reminder`
  const canReplay = running && (fromPlan || state.reminderOn)
  return (
    <div className="flex h-14 shrink-0 items-center justify-between px-6">
      <p className="text-sm">
        <span className="font-semibold">Prototype</span>
        <span className="text-muted"> · Day two: fixing yesterday</span>
      </p>
      <div className="flex gap-2">
        <Button size="sm" variant="secondary" disabled={!canReplay} onClick={() => dispatch({ type: 'SHOW_NOTIFICATION' })}>
          <BellRing size={14} aria-hidden />
          {label}
        </Button>
        <Button size="sm" variant="ghost" onClick={() => dispatch({ type: 'RESET' })}>
          <RotateCcw size={14} aria-hidden />
          Reset
        </Button>
      </div>
    </div>
  )
}
