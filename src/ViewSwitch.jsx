import { ToggleGroup } from 'radix-ui'
import { Monitor, Smartphone, SquareSplitHorizontal } from 'lucide-react'

const OPTIONS = [
  ['both', 'Both', SquareSplitHorizontal],
  ['web', 'Web', Monitor],
  ['phone', 'Phone', Smartphone],
]

/** Prototype control: show the web and phone views side by side, or one on its own. */
export function ViewSwitch({ value, onChange }) {
  return (
    <ToggleGroup.Root
      type="single"
      value={value}
      // A segmented control always has one option on; ignore attempts to turn the current one off.
      onValueChange={(v) => v && onChange(v)}
      aria-label="Show"
      className="flex rounded-lg border border-line-strong bg-surface p-0.5"
    >
      {OPTIONS.map(([key, label, Icon]) => (
        <ToggleGroup.Item
          key={key}
          value={key}
          className="inline-flex h-7 items-center gap-1.5 rounded-md px-2.5 text-[13px] text-muted transition-colors hover:text-ink data-[state=on]:bg-subtle data-[state=on]:font-medium data-[state=on]:text-ink"
        >
          <Icon size={14} aria-hidden />
          {label}
        </ToggleGroup.Item>
      ))}
    </ToggleGroup.Root>
  )
}
