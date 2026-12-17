import { cx } from './cx.js'

/**
 * The heading of a panel view. It's where focus lands when the view changes, so keyboard and
 * screen-reader users always know where they are.
 */
export function PanelHeading({ as: Tag = 'h2', className, children }) {
  return (
    <Tag data-autofocus tabIndex={-1} className={cx('outline-none', className)}>
      {children}
    </Tag>
  )
}

/** Focus the heading of the view inside `root`. */
export const focusPanelHeading = (root) => root?.querySelector('[data-autofocus]')?.focus()
