import { AlertTriangle, CheckCircle2 } from 'lucide-react'
import { CLIENT } from '../domain/fixtures.js'
import { totals } from '../domain/entries.js'
import { fmtDur } from '../domain/format.js'
import { useStore } from '../store.jsx'
import { Button } from '../ui/Button.jsx'
import { PanelHeading } from '../ui/PanelHeading.jsx'
import { Celebration } from './Celebration.jsx'
import { InvoiceBreakdown } from './InvoiceBreakdown.jsx'
import { ReminderSettings } from './ReminderSettings.jsx'

/** The web panel's resting state: a prompt while there are problems, then the result and invoice once fixed. */
export function Summary({ issues, setPanel }) {
  const { state, now } = useStore()
  const clean = issues.length === 0
  const fix = state.lastFix
  const showCelebration = clean && fix && (fix.total > 0 || fix.overcharge > 0)

  return (
    <div className="flex-1 overflow-y-auto p-5">
      {showCelebration ? (
        <Celebration fix={fix} />
      ) : clean ? (
        <div className="flex items-start gap-3">
          <CheckCircle2 size={20} className="mt-0.5 shrink-0 text-accent" aria-hidden />
          <div>
            <PanelHeading className="text-base font-semibold">Ready to invoice</PanelHeading>
            <p className="mt-1 text-sm leading-relaxed text-muted">
              {fmtDur(totals(state.entries, now, state.tasks).minutes)} for {CLIENT}, with nothing overlapping or left running.
            </p>
          </div>
        </div>
      ) : (
        <div className="rounded-lg border border-warn/60 bg-warn-tint p-4">
          <div className="flex items-start gap-3">
            <AlertTriangle size={18} className="mt-0.5 shrink-0 text-warn-ink" aria-hidden />
            <div>
              <PanelHeading className="text-sm font-semibold text-warn-ink">Yesterday afternoon needs a look</PanelHeading>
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
          <ReminderSettings />
        </>
      )}
    </div>
  )
}
