import { Dialog } from 'radix-ui'

const FOCUSABLE = 'button:not([disabled]), input:not([disabled]), [href], select, textarea, [tabindex]:not([tabindex="-1"])'

/**
 * A pop-up confined to the phone screen. It behaves like a native modal sheet (focus moves in and is
 * trapped, Escape closes, focus returns afterwards), while the web half of the prototype stays usable.
 * The phone's own content behind it is made inert by the parent while any sheet is open.
 * Put a <Dialog.Title> inside; mark the element that should receive focus first with `data-autofocus`.
 * `returnFocus` is called after closing to place focus back on the phone screen.
 */
export function PhoneSheet({ container, open, onOpenChange, scrim = true, hasDescription = false, returnFocus, className, children }) {
  const trapTab = (e) => {
    if (e.key !== 'Tab') return
    const items = [...e.currentTarget.querySelectorAll(FOCUSABLE)]
    if (!items.length) return
    const first = items[0]
    const last = items[items.length - 1]
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault()
      last.focus()
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault()
      first.focus()
    }
  }

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange} modal={false}>
      <Dialog.Portal container={container}>
        {scrim && <div aria-hidden className="absolute inset-0 z-20 bg-ink/30" />}
        <Dialog.Content
          // Radix links a <Dialog.Description> automatically; without one, opt out explicitly.
          {...(hasDescription ? {} : { 'aria-describedby': undefined })}
          onKeyDown={trapTab}
          // The web view is outside the phone; using it shouldn't dismiss the sheet.
          onInteractOutside={(e) => e.preventDefault()}
          onOpenAutoFocus={(e) => {
            e.preventDefault()
            const el = e.currentTarget
            ;(el.querySelector('[data-autofocus]') ?? el.querySelector(FOCUSABLE))?.focus()
          }}
          onCloseAutoFocus={(e) => {
            if (!returnFocus) return
            // The screen behind is still inert at this point, so wait a frame for it to be focusable again.
            e.preventDefault()
            requestAnimationFrame(returnFocus)
          }}
          className={className}
        >
          {children}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
