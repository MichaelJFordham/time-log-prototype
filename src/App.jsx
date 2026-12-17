import { useEffect, useState } from 'react'
import { Toast } from 'radix-ui'
import { BellRing, RotateCcw } from 'lucide-react'
import { StoreProvider, useStore } from './store.jsx'
import { Desktop } from './desktop/Desktop.jsx'
import { Phone } from './mobile/Phone.jsx'
import { Button } from './ui/Button.jsx'
import { cx } from './ui/cx.js'
import { ViewSwitch } from './ViewSwitch.jsx'
import { plannedBlockAt } from './domain/entries.js'
import { fmtClock } from './domain/format.js'

const VIEW_KEY = 'prototype-view'

/** Which views are on screen; remembered across reloads so a presenter's choice sticks. */
function useView() {
  const [view, setView] = useState(() => localStorage.getItem(VIEW_KEY) ?? 'both')
  useEffect(() => localStorage.setItem(VIEW_KEY, view), [view])
  return [view, setView]
}

export default function App() {
  const [view, setView] = useView()
  return (
    <StoreProvider>
      <Toast.Provider swipeDirection="down">
        <div className="flex h-full min-h-[800px] flex-col bg-page text-ink">
          <PrototypeBar view={view} setView={setView} />
          {/* Hidden views stay mounted, so syncing and any half-finished fix carry on behind the scenes. */}
          <main className={cx('min-h-0 flex-1 gap-6 px-6 pb-6', view === 'both' ? 'grid grid-cols-[7fr_3fr]' : 'flex justify-center')}>
            <section
              aria-label="Web app"
              data-device="web"
              hidden={view === 'phone'}
              className={cx('flex min-h-0 min-w-0 flex-col', view === 'web' && 'w-full')}
            >
              <div className="min-h-0 flex-1">
                <Desktop />
              </div>
            </section>
            <section aria-label="Phone app" data-device="phone" hidden={view === 'web'} className="flex min-w-0 flex-col items-center justify-center">
              <Phone />
            </section>
          </main>
        </div>
        <Toast.Viewport className="fixed bottom-6 left-6 z-50 flex max-w-[480px] flex-col gap-2 outline-none" />
      </Toast.Provider>
    </StoreProvider>
  )
}

function PrototypeBar({ view, setView }) {
  const { state, dispatch } = useStore()
  const running = state.entries.find((e) => e.end == null)
  const block = running && plannedBlockAt(running.start)
  const fromPlan = state.planReminderOn && !!block
  const label = fromPlan ? `Replay ${fmtClock(block.end)} reminder` : `Replay ${state.reminderHours}-hour reminder`
  const canReplay = running && (fromPlan || state.reminderOn)

  const replay = () => {
    // The reminder appears on the phone, so bring the phone into view if it's hidden.
    if (view === 'web') setView('both')
    dispatch({ type: 'SHOW_NOTIFICATION' })
  }

  return (
    <div className="flex h-14 shrink-0 items-center justify-between gap-4 px-6">
      <p className="text-sm">
        <span className="font-semibold">Prototype</span>
        <span className="text-muted"> · Day two: fixing yesterday</span>
      </p>
      <div className="flex items-center gap-2">
        <ViewSwitch value={view} onChange={setView} />
        <Button size="sm" variant="secondary" disabled={!canReplay} onClick={replay}>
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
