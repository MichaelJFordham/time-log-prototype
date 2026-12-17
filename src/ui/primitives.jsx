import { useEffect, useRef, useState } from 'react'
import { RadioGroup, Select } from 'radix-ui'
import { Check, ChevronDown, Circle, Diamond, Hexagon, Pentagon, Plus, Square, Star, Triangle } from 'lucide-react'
import { DEFAULT_RATE, TASKS, addTask } from '../data.js'

const cx = (...c) => c.filter(Boolean).join(' ')
export { cx }

export function Button({ variant = 'primary', size = 'md', className, ...props }) {
  return (
    <button
      type="button"
      className={cx(
        'inline-flex items-center justify-center gap-2 rounded-lg font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-50',
        size === 'md' && 'h-10 px-4 text-sm',
        size === 'lg' && 'h-12 px-5 text-[15px]',
        size === 'sm' && 'h-8 px-3 text-[13px]',
        variant === 'primary' && 'bg-accent text-white hover:bg-accent-hover',
        variant === 'secondary' && 'border border-line-strong bg-surface text-ink hover:bg-subtle',
        variant === 'ghost' && 'text-muted hover:bg-subtle hover:text-ink',
        className,
      )}
      {...props}
    />
  )
}

const SHAPES = { circle: Circle, square: Square, triangle: Triangle, diamond: Diamond, hexagon: Hexagon, star: Star, pentagon: Pentagon }

/** Colour plus shape marker for a type of work. Decorative: the task name is always given in text nearby. */
export function TaskMark({ task, size = 11, className }) {
  const t = TASKS[task]
  const Icon = SHAPES[t.shape] ?? Circle
  return <Icon aria-hidden size={size} strokeWidth={2.5} color={t.color} fill={t.color} className={cx('shrink-0', className)} />
}

const OTHER = '__other'
const itemClass = 'flex h-9 cursor-default items-center gap-2 rounded-md px-2 text-[13px] text-ink outline-none data-[highlighted]:bg-subtle'

export function TaskSelect({ value, onChange, label }) {
  const [naming, setNaming] = useState(false)
  const [name, setName] = useState('')
  const [rate, setRate] = useState(String(DEFAULT_RATE))
  const nameRef = useRef(null)
  const rateNum = Number(rate)
  const canAdd = name.trim().length > 0 && rateNum > 0

  useEffect(() => {
    if (naming) nameRef.current?.focus()
  }, [naming])

  const add = () => {
    if (!canAdd) return
    onChange(addTask(name.trim(), rateNum))
    setNaming(false)
    setName('')
  }

  if (naming) {
    return (
      <form
        onSubmit={(e) => {
          e.preventDefault()
          add()
        }}
        onKeyDown={(e) => e.key === 'Escape' && setNaming(false)}
        className="w-full space-y-2 rounded-md border border-line-strong bg-surface p-2.5"
      >
        <label className="block text-[13px] text-muted">
          Type of work
          <input
            ref={nameRef}
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Admin, Research"
            className="mt-1 h-10 w-full rounded-md border border-line-strong bg-surface px-2.5 text-base text-ink outline-none placeholder:text-muted focus:border-accent focus:ring-1 focus:ring-accent"
          />
        </label>
        <div className="flex items-end gap-2">
          <label className="block w-24 whitespace-nowrap text-[13px] text-muted">
            Hourly rate
            <span className="mt-1 flex h-10 items-center rounded-md border border-line-strong bg-surface px-2.5 text-base text-ink focus-within:border-accent focus-within:ring-1 focus-within:ring-accent">
              £
              <input
                inputMode="decimal"
                value={rate}
                onChange={(e) => setRate(e.target.value.replace(/[^\d.]/g, ''))}
                className="w-full min-w-0 bg-transparent pl-0.5 tabular-nums outline-none"
              />
            </span>
          </label>
          <Button size="md" variant="ghost" className="ml-auto" onClick={() => setNaming(false)}>
            Cancel
          </Button>
          <Button type="submit" size="md" disabled={!canAdd}>
            Add
          </Button>
        </div>
      </form>
    )
  }

  return (
    <Select.Root value={value} onValueChange={(v) => (v === OTHER ? setNaming(true) : onChange(v))}>
      <Select.Trigger
        aria-label={label}
        className="inline-flex h-9 min-w-0 items-center gap-2 rounded-md border border-line-strong bg-surface px-2.5 text-[13px] text-ink outline-none hover:bg-subtle focus-visible:border-accent"
      >
        <TaskMark task={value} />
        <span className="truncate">
          <Select.Value />
        </span>
        <Select.Icon className="ml-auto text-muted">
          <ChevronDown size={14} />
        </Select.Icon>
      </Select.Trigger>
      <Select.Portal>
        <Select.Content
          position="popper"
          sideOffset={4}
          className="z-50 min-w-[var(--radix-select-trigger-width)] rounded-lg border border-line bg-surface p-1 shadow-[0_1px_2px_rgb(0_0_0/0.06),0_4px_12px_rgb(0_0_0/0.06)] outline-none"
        >
          <Select.Viewport>
            {Object.entries(TASKS).map(([key, t]) => (
              <Select.Item key={key} value={key} className={itemClass}>
                <TaskMark task={key} />
                <Select.ItemText>{t.name}</Select.ItemText>
                <span className="ml-auto pl-3 text-muted tabular-nums">£{t.rate}/h</span>
                <span className="w-3.5">
                  <Select.ItemIndicator>
                    <Check size={14} />
                  </Select.ItemIndicator>
                </span>
              </Select.Item>
            ))}
            <Select.Separator className="mx-1 my-1 h-px bg-line" />
            <Select.Item value={OTHER} className={itemClass}>
              <Plus size={14} className="text-muted" aria-hidden />
              <Select.ItemText>Other…</Select.ItemText>
            </Select.Item>
          </Select.Viewport>
        </Select.Content>
      </Select.Portal>
    </Select.Root>
  )
}

/** A selectable option card. Extra controls render below, outside the radio button itself. */
export function OptionCard({ id, value, selected, title, detail, meta, children }) {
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
          className="mt-0.5 grid size-[18px] shrink-0 place-items-center rounded-full border border-line-strong bg-surface data-[state=checked]:border-accent"
        >
          <RadioGroup.Indicator className="size-2 rounded-full bg-accent" />
        </RadioGroup.Item>
        <label htmlFor={id} className="min-w-0 flex-1 cursor-pointer">
          <span className="block text-sm font-medium text-ink">{title}</span>
          {detail && <span className="mt-0.5 block text-[13px] leading-normal text-muted">{detail}</span>}
          {meta && <span className="mt-1.5 block text-[13px] font-medium text-ink tabular-nums">{meta}</span>}
        </label>
      </div>
      {selected && children && <div className="mt-3 pl-[30px]">{children}</div>}
    </div>
  )
}

export function TimeField({ label, value, onChange, invalid }) {
  return (
    <label className="flex flex-col gap-1 text-[13px] text-muted">
      {label}
      <input
        type="time"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        aria-invalid={invalid || undefined}
        className={cx(
          'h-10 rounded-md border bg-surface px-2.5 text-base text-ink tabular-nums',
          invalid ? 'border-warn' : 'border-line-strong',
        )}
      />
    </label>
  )
}
