import { useEffect, useId } from 'react'
import { X } from 'lucide-react'
import { Button } from '@/components/ui/button'

export default function WorkItemDialog({ dialogRef, title, description, busy, onClose, children, dirty = false }) {
  const titleId = useId()
  const descriptionId = useId()
  useEffect(() => {
    if (!dialogRef.current.open) dialogRef.current.showModal()
    dialogRef.current.querySelector('[data-autofocus]')?.focus()
  }, [dialogRef])
  function cancel(event) {
    event.preventDefault()
    if (!busy && (!dirty || window.confirm('Discard your unsaved changes?'))) dialogRef.current.close()
  }
  return (
    <dialog ref={dialogRef} onClose={onClose} onCancel={cancel} aria-labelledby={titleId} aria-describedby={descriptionId} className="fixed inset-y-0 right-0 left-auto m-0 h-dvh max-h-dvh w-full max-w-lg scroll-pb-24 overflow-y-auto border bg-card p-0 text-card-foreground shadow-xl backdrop:bg-slate-950/40">
      <div className="sticky top-0 z-10 flex items-start justify-between bg-card gap-3 border-b p-5">
        <div><h2 id={titleId} className="text-lg font-semibold wrap-anywhere">{title}</h2><p id={descriptionId} className="mt-1 text-sm wrap-anywhere text-muted-foreground">{description}</p></div>
        <Button variant="ghost" size="icon" disabled={busy} aria-label="Close workstream dialog" onClick={cancel}><X className="size-4" aria-hidden="true" /></Button>
      </div>
      {children}
    </dialog>
  )
}
