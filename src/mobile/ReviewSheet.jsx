import { useEffect, useRef } from 'react'
import { Dialog } from 'radix-ui'
import { X } from 'lucide-react'
import { useStore } from '../store.jsx'
import { ReconcilePanel } from '../reconcile/ReconcilePanel.jsx'
import { Celebration } from '../summary/Celebration.jsx'
import { InvoiceBreakdown } from '../summary/InvoiceBreakdown.jsx'
import { Button } from '../ui/Button.jsx'
import { focusPanelHeading } from '../ui/PanelHeading.jsx'
import { PhoneSheet } from './PhoneSheet.jsx'

/** Full-screen fix for yesterday on the phone, using the same steps and rules as the web. */
export function ReviewSheet({ container, open, flow, celebrating, onSave, onClose, returnFocus }) {
  const { state, issues } = useStore()
  const doneRef = useRef(null)

  // The save swaps the steps for the result; take focus with it.
  useEffect(() => {
    if (celebrating) focusPanelHeading(doneRef.current)
  }, [celebrating])

  return (
    <PhoneSheet
      container={container}
      open={open}
      onOpenChange={(o) => !o && onClose()}
      scrim={false}
      returnFocus={returnFocus}
      className="absolute inset-x-0 bottom-0 top-11 z-20 flex flex-col bg-surface outline-none motion-safe:animate-rise"
    >
      <div className="flex h-12 shrink-0 items-center justify-between border-b border-line pl-5 pr-2">
        <Dialog.Title className="text-sm font-semibold">Yesterday</Dialog.Title>
        <Dialog.Close aria-label="Close" className="grid size-11 place-items-center rounded-full text-muted hover:bg-subtle">
          <X size={18} />
        </Dialog.Close>
      </div>
      {celebrating ? (
        <div ref={doneRef} className="flex min-h-0 flex-1 flex-col overflow-y-auto p-5 motion-safe:animate-enter">
          {state.lastFix && <Celebration fix={state.lastFix} />}
          <InvoiceBreakdown className="mt-6" />
          <div className="mt-auto space-y-2 pt-6">
            <Button size="lg" className="w-full">
              Create invoice
            </Button>
            <Button size="lg" variant="ghost" className="w-full" onClick={onClose}>
              Done
            </Button>
          </div>
        </div>
      ) : (
        <ReconcilePanel {...flow} issues={issues} onSave={onSave} />
      )}
    </PhoneSheet>
  )
}
