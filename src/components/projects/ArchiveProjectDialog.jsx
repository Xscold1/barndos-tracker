import { useEffect, useRef, useState } from 'react'
import { Button } from '@/components/ui/button'
import { projectService } from '@/features/projects/projectService'
import { WORKSTREAMS, formatDeadline } from '@/features/projects/projectModel'

export default function ArchiveProjectDialog({ project, onSaved, onClose }) {
  const dialog = useRef(null)
  const cancelButton = useRef(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const restoring = Boolean(project.archived_at)
  const [checks, setChecks] = useState(null)
  const blocked = checks?.some(check => check.blocked)
  useEffect(() => {
    if (!restoring || project.needsWorkflowUpgrade) return
    let active = true
    projectService.restoreWorkload(project.id).then(rows => { if (active) setChecks(rows) })
      .catch(error => { if (active) setError(error.message) })
    return () => { active = false }
  }, [project.id, project.needsWorkflowUpgrade, restoring])
  useEffect(() => {
    if (!dialog.current.open) dialog.current.showModal()
    cancelButton.current.focus()
  }, [])

  async function confirm() {
    setBusy(true)
    setError('')
    try {
      const saved = await projectService.setArchived(project.id, project.row_version, !restoring, checks)
      dialog.current.close()
      onSaved(saved)
    } catch (error) { setError(error.message) }
    finally { setBusy(false) }
  }

  return (
    <dialog ref={dialog} onClose={onClose} onCancel={(event) => { if (busy) event.preventDefault() }} aria-labelledby="archive-title" aria-describedby="archive-description" className="fixed inset-0 m-auto max-h-[calc(100svh_-_2rem)] w-[calc(100%_-_2rem)] max-w-md overflow-y-auto rounded-xl border bg-card p-6 text-card-foreground shadow-xl backdrop:bg-slate-950/40">
      <h2 id="archive-title" className="text-lg font-semibold">{restoring ? 'Restore project?' : 'Archive project?'}</h2>
      <p className="mt-2 break-words text-sm font-medium">{project.project_no} · {project.client_name}</p>
      <p id="archive-description" className="mt-3 text-sm leading-6 text-muted-foreground">{restoring ? 'This project will reappear in the active list.' : 'This project will be hidden from the active list. Its workstreams, revisions, and history will be kept.'}</p>
      {project.needsWorkflowUpgrade && <p role="alert" className="mt-3 text-sm">Update the database to 015 before archiving or restoring this project.</p>}
      {!restoring && !project.needsWorkflowUpgrade && <p className="mt-2 text-sm leading-6 text-muted-foreground">Dates and assignments are kept. Reserved positions become available.</p>}
      {restoring && !project.needsWorkflowUpgrade && !checks && !error && <p role="status">Checking schedules…</p>}
      {checks?.map(row => <p className="mt-3 rounded-md bg-muted p-3 text-sm" key={row.item + row.other}>
        <strong>{WORKSTREAMS.find(s => s.type === row.stream)?.label} · {row.person} · {formatDeadline(row.date)} CT</strong><br />
        {row.blocked ? `Position ${row.position} is taken by` : 'Also due that day ·'} {row.project} · {row.client} · {WORKSTREAMS.find(s => s.type === row.other_stream)?.label}
      </p>)}
      {blocked && <p role="alert" className="mt-3 text-sm text-destructive">Close this window and change the conflicting schedule before restoring.</p>}
      {error && <p role="alert" className="mt-4 text-sm text-destructive">{error}</p>}
      <div className="mt-6 flex flex-wrap justify-end gap-2">
        <Button ref={cancelButton} variant="outline" disabled={busy} onClick={() => dialog.current.close()}>Cancel</Button>
        <Button disabled={busy || project.needsWorkflowUpgrade || (restoring && (!checks || blocked))} onClick={confirm}>{busy ? 'Saving…' : restoring ? checks?.length ? 'Confirm and restore' : 'Restore project' : 'Archive project'}</Button>
      </div>
    </dialog>
  )
}
