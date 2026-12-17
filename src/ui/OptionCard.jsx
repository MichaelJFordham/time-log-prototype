import { RadioGroup } from 'radix-ui'
import { cx } from './cx.js'

/**
 * A selectable option card. The whole text area selects it; screen readers hear the title as the name
 * and the detail and cost as its description. Extra controls render below, outside the radio itself.
 */
export function OptionCard({ id, value, selected, title, detail, meta, children }) {
  const hasInfo = detail || meta
  return (
    <div
      className={cx(
        'rounded-lg border px-3.5 py-3 transition-colors',
        selected ? 'border-accent bg-accent-tint/60' : 'border-line hover:border-line-strong',
      )}
    >
      <div className="flex items-start gap-3">
        <RadioGroup.Item
          id={id}
          value={value}
          aria-labelledby={`${id}-title`}
          aria-describedby={hasInfo ? `${id}-info` : undefined}
          className="mt-0.5 grid size-[18px] shrink-0 place-items-center rounded-full border border-control bg-surface data-[state=checked]:border-accent"
        >
          <RadioGroup.Indicator className="size-2 rounded-full bg-accent" />
        </RadioGroup.Item>
        <label htmlFor={id} className="min-w-0 flex-1 cursor-pointer">
          <span id={`${id}-title`} className="block text-sm font-medium text-ink">
            {title}
          </span>
          {hasInfo && (
            <span id={`${id}-info`} className="block">
              {detail && <span className="mt-0.5 block text-[13px] leading-normal text-muted">{detail}</span>}
              {meta && <span className="mt-1.5 block text-[13px] font-medium text-ink tabular-nums">{meta}</span>}
            </span>
          )}
        </label>
      </div>
      {selected && children && <div className="mt-3 pl-[30px]">{children}</div>}
    </div>
  )
}
