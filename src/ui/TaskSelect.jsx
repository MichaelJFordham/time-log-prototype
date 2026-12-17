import { useEffect, useRef, useState } from 'react'
import { Select } from 'radix-ui'
import { Check, Plus } from 'lucide-react'
import { DEFAULT_RATE, createTask } from '../domain/tasks.js'
import { useStore } from '../store.jsx'
import { Button } from './Button.jsx'
import { TaskMark } from './TaskMark.jsx'
import { SelectChevron, SelectMenu, selectItemClass, selectTriggerClass } from './Select.jsx'
import { cx } from './cx.js'

const OTHER = '__other'
const inputClass =
  'mt-1 flex h-10 w-full items-center rounded-md border border-control bg-surface px-2.5 text-base text-ink focus-within:border-accent focus-within:ring-1 focus-within:ring-accent'

/**
 * Pick the type of work, or add one with "Other…" when it wasn't part of the plan.
 * `size="touch"` gives a 44px target for the phone.
 */
export function TaskSelect({ value, onChange, label, size = 'md' }) {
  const { state, dispatch } = useStore()
  const [naming, setNaming] = useState(false)
  const [name, setName] = useState('')
  const [rate, setRate] = useState(String(DEFAULT_RATE))
  const nameRef = useRef(null)
  const triggerRef = useRef(null)
  const wasNaming = useRef(false)
  const rateNum = Number(rate)
  const canAdd = name.trim().length > 0 && rateNum > 0

  // Focus the name field when the form opens, and return to the dropdown when it closes.
  useEffect(() => {
    if (naming) nameRef.current?.focus()
    else if (wasNaming.current) triggerRef.current?.focus()
    wasNaming.current = naming
  }, [naming])

  const add = () => {
    if (!canAdd) return
    const { key, task, isNew } = createTask(state.tasks, name.trim(), rateNum)
    if (isNew) dispatch({ type: 'ADD_TASK', key, task })
    onChange(key)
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
          <span className={inputClass}>
            <input
              ref={nameRef}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Admin, Research"
              className="w-full min-w-0 bg-transparent outline-none placeholder:text-muted"
            />
          </span>
        </label>
        <div className="flex items-end gap-2">
          <label className="block w-24 whitespace-nowrap text-[13px] text-muted">
            Hourly rate
            <span className={inputClass}>
              £
              <input
                inputMode="decimal"
                value={rate}
                onChange={(e) => setRate(e.target.value.replace(/[^\d.]/g, ''))}
                className="w-full min-w-0 bg-transparent pl-0.5 tabular-nums outline-none"
              />
            </span>
          </label>
          <Button variant="ghost" className="ml-auto" onClick={() => setNaming(false)}>
            Cancel
          </Button>
          <Button type="submit" disabled={!canAdd}>
            Add
          </Button>
        </div>
      </form>
    )
  }

  return (
    <Select.Root value={value} onValueChange={(v) => (v === OTHER ? setNaming(true) : onChange(v))}>
      <Select.Trigger ref={triggerRef} aria-label={label} className={cx(selectTriggerClass, 'min-w-0', size === 'touch' ? 'h-11' : 'h-9')}>
        <TaskMark task={value} />
        <span className="truncate">
          <Select.Value />
        </span>
        <SelectChevron />
      </Select.Trigger>
      <SelectMenu>
        {Object.entries(state.tasks).map(([key, t]) => (
          <Select.Item key={key} value={key} className={selectItemClass}>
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
        <Select.Item value={OTHER} className={selectItemClass}>
          <Plus size={14} className="text-muted" aria-hidden />
          <Select.ItemText>Other…</Select.ItemText>
        </Select.Item>
      </SelectMenu>
    </Select.Root>
  )
}
