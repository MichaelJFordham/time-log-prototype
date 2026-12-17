import { cx } from './cx.js'

/** Native time input. Pass `describedBy` to link an error message rendered nearby. */
export function TimeField({ label, value, onChange, invalid, describedBy }) {
  return (
    <label className="flex flex-col gap-1 text-[13px] text-muted">
      {label}
      <input
        type="time"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        aria-invalid={invalid || undefined}
        aria-describedby={invalid ? describedBy : undefined}
        className={cx('h-10 rounded-md border bg-surface px-2.5 text-base text-ink tabular-nums', invalid ? 'border-warn' : 'border-control')}
      />
    </label>
  )
}
