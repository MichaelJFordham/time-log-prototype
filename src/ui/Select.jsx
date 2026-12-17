import { Select } from 'radix-ui'
import { ChevronDown } from 'lucide-react'
import { cx } from './cx.js'

export const selectTriggerClass =
  'inline-flex items-center gap-2 rounded-md border border-control bg-surface px-2.5 text-[13px] text-ink outline-none hover:bg-subtle focus-visible:ring-2 focus-visible:ring-accent'

export const selectItemClass =
  'flex h-9 cursor-default items-center gap-2 rounded-md px-2 text-[13px] text-ink outline-none data-[highlighted]:bg-subtle'

/** The floating list for a Radix Select, styled once for the whole app. */
export function SelectMenu({ children }) {
  return (
    <Select.Portal>
      <Select.Content
        position="popper"
        sideOffset={4}
        className="z-50 min-w-[var(--radix-select-trigger-width)] rounded-lg border border-line bg-surface p-1 shadow-popover outline-none"
      >
        <Select.Viewport>{children}</Select.Viewport>
      </Select.Content>
    </Select.Portal>
  )
}

export function SelectChevron({ className }) {
  return (
    <Select.Icon className={cx('ml-auto text-muted', className)}>
      <ChevronDown size={14} />
    </Select.Icon>
  )
}
