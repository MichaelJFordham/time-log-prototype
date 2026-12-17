import { ShieldCheck } from 'lucide-react'
import { CLIENT } from '../domain/fixtures.js'
import { totals } from '../domain/entries.js'
import { fmtDur, fmtMoney } from '../domain/format.js'
import { useStore } from '../store.jsx'
import { PanelHeading } from '../ui/PanelHeading.jsx'
import { useCountUp } from './useCountUp.js'

/** Shown after a save: what Tick recovered (or the clean amount to bill), and any overcharge avoided. */
export function Celebration({ fix }) {
  const { state, now } = useStore()
  const hasRecovered = fix.total > 0
  // Lead with what Tick recovered; if nothing needed recovering, lead with the clean amount ready to bill.
  const headline = hasRecovered ? fix.total : totals(state.entries, now, state.tasks).amount
  const shown = useCountUp(headline)
  const label = hasRecovered ? 'Tick helped you recover' : `Ready to bill ${CLIENT}`

  return (
    <section className="rounded-xl bg-accent p-5 text-white">
      <PanelHeading className="sr-only">Yesterday reconciled</PanelHeading>
      <p className="text-sm text-white/85">{label}</p>
      {/* The animated figure is hidden from screen readers, which get the final amount once. */}
      <p className="mt-1 text-[40px] font-semibold leading-[1.1] tracking-[-0.02em] tabular-nums">
        <span aria-hidden>{fmtMoney(shown)}</span>
        <span className="sr-only">{fmtMoney(headline)}</span>
      </p>

      {hasRecovered && (
        <ul className="mt-4 border-t border-white/20 pt-3 text-sm">
          {fix.recovered.map((r) => (
            <li key={r.key} className="flex items-baseline gap-3 py-1">
              <span className="flex-1">
                {r.label}
                <span className="text-white/75"> · {fmtDur(r.minutes)}</span>
              </span>
              <span className="font-medium tabular-nums">{fmtMoney(r.amount)}</span>
            </li>
          ))}
        </ul>
      )}

      {fix.overcharge > 0 && (
        <div className={hasRecovered ? 'mt-3 flex gap-3 border-t border-white/20 pt-4 text-sm' : 'mt-4 flex gap-3 border-t border-white/20 pt-4 text-sm'}>
          <ShieldCheck size={18} className="mt-0.5 shrink-0" aria-hidden />
          <p className="leading-relaxed">
            <span className="font-semibold tabular-nums">{fmtMoney(fix.overcharge)}</span> overcharge avoided from timer left running.
          </p>
        </div>
      )}
    </section>
  )
}
