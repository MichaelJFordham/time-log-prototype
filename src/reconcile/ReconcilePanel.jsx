import { useEffect, useRef } from 'react'
import { Summary } from '../summary/Summary.jsx'
import { focusPanelHeading } from '../ui/PanelHeading.jsx'
import { Explain } from './Explain.jsx'
import { Step } from './Step.jsx'
import { Review } from './Review.jsx'

/** The side panel (web) or full-screen sheet (phone) for one device's pass through the fix. */
export function ReconcilePanel(props) {
  const { panel, idx } = props
  const ref = useRef(null)
  const view = panel === 'step' ? `step-${idx}` : panel
  const mounted = useRef(false)

  // Move focus to the new view's heading, but only when focus is on this device (or was lost because the
  // button pressed has gone), so a change made on the other device never pulls focus away from the person.
  useEffect(() => {
    if (!mounted.current) {
      mounted.current = true
      return
    }
    const active = document.activeElement
    const deviceRoot = ref.current?.closest('[data-device]')
    if (!active || active === document.body || deviceRoot?.contains(active)) focusPanelHeading(ref.current)
  }, [view])

  return (
    <div ref={ref} key={view} className="flex min-h-0 flex-1 flex-col motion-safe:animate-enter">
      {panel === 'summary' && <Summary {...props} />}
      {panel === 'explain' && <Explain {...props} />}
      {panel === 'step' && <Step {...props} />}
      {panel === 'review' && <Review {...props} />}
    </div>
  )
}
