import { useEffect, useRef, useState } from 'react'
import { Button } from '@/components/ui/button'
import { STATUSES, formatDeadline } from '@/features/projects/projectModel'
import { workItemService } from '@/features/work-items/workItemService'
import { projectService } from '@/features/projects/projectService'
import ClientReviewActions from './ClientReviewActions'
import AssigneeSelect from './AssigneeSelect'
import WorkItemDialog from './WorkItemDialog'
import WorkloadWarning from './WorkloadWarning'
import { transitionNeedsReason } from '@/features/work-items/workflowModel'

const control = 'mt-1.5 w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus-visible:outline-2 focus-visible:outline-ring'

export default function WorkstreamEditDialog({ stream, item, mode, projectName, onSaved, onClose }) {
  const dialog = useRef(null)
  const errorMessage = useRef(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [warning, setWarning] = useState(null)
  const [acknowledged, setAcknowledged] = useState(false)
  const [initial] = useState(() => ({ status: item.status, assignee_id: item.assignee_id ?? item.assignee?.id ?? '', required: item.required, priority_level: item.priority_level, revision: item.revision ?? '', notes: item.notes, due_date: item.due_date ?? '', queue_position: item.queue_position ?? '', clear_schedule: false, change_note: '' }))
  const [draft, setDraft] = useState(initial)
  const [fixSchedule, setFixSchedule] = useState(false)
  const [latest, setLatest] = useState(null)
  const progress = mode === 'progress'
  const settings = mode === 'settings'
  const changed = Object.keys(initial).some(key => draft[key] !== initial[key])
  const title = progress ? 'Update' : settings ? 'Details' : 'Schedule'
  const reopening = transitionNeedsReason(stream.type, item.status, draft.status)
  const clearingSchedule = (!draft.assignee_id && Boolean(item.due_date || item.queue_position)) || (!draft.due_date && Boolean(item.queue_position))
  const fieldId = (name) => `work-${name}-${stream.type}`
  useEffect(() => {
    if (error && !busy) errorMessage.current?.focus()
  }, [error, busy])

  function update(name, value) {
    if (['status', 'assignee_id', 'due_date', 'queue_position'].includes(name)) {
      setWarning(null)
      setAcknowledged(false)
      setError('')
    }
    if (name === 'status') setFixSchedule(false)
    setDraft((current) => ({ ...current, [name]: value,
      ...(name === 'status' && progress && !transitionNeedsReason(stream.type, item.status, value)
        ? { assignee_id: initial.assignee_id, due_date: initial.due_date, queue_position: initial.queue_position, priority_level: initial.priority_level, clear_schedule: false }
        : {}),
      ...(name === 'status' ? { required: value === 'Not Needed' ? false : item.status === 'Not Needed' ? true : item.required } : {}),
      ...(['assignee_id', 'due_date'].includes(name) ? { clear_schedule: false } : {}),
      ...(name === 'assignee_id' && !value && !item.due_date && !item.queue_position ? { due_date: '', queue_position: '' } : {}),
      ...(name === 'due_date' && !value && !item.queue_position ? { queue_position: '' } : {}),
    }))
  }
  async function save(event) {
    event.preventDefault()
    setBusy(true)
    setError('')
    try {
      const saved = await workItemService.updateWorkItem(item, { ...draft, workload_acknowledged: acknowledged, workload_token: warning?.token })
      dialog.current.close()
      onSaved(saved)
    } catch (error) {
      setAcknowledged(false)
      if (error.code === '40001' || error.code === 'NETWORK') {
        setWarning(null)
        try {
          const project = await projectService.getProject(item.project_id)
          const saved = project?.work_items.find(row => row.id === item.id)
          if (saved) {
            setLatest(saved)
            setError(error.code === '40001' ? 'Someone updated this workstream. Compare the saved values below with your draft.' : 'The save could not be confirmed. Check the saved values below before making another change.')
            return
          }
        } catch { /* Keep the draft and original recovery message. */ }
      }
      if (['23505','WORKLOAD_WARNING'].includes(error.code)) setFixSchedule(true)
      if (error.code === 'WORKLOAD_WARNING') setWarning(error.workload)
      else { setWarning(null); setError(error.message) }
    }
    finally { setBusy(false) }
  }
  return (
    <WorkItemDialog dialogRef={dialog} dirty={changed} title={`${title} · ${stream.label}`} description={projectName} busy={busy} onClose={onClose}>
      <form onSubmit={save} className="px-5 pt-4">
        <fieldset disabled={busy} className="min-w-0 space-y-3">
          {progress && <>
            <p className="text-sm text-muted-foreground">Current status · <strong className="text-foreground">{item.status}</strong></p>
            <ClientReviewActions stream={stream} item={item} selected={draft.status} onSelect={status => update('status', status)} />
            <div><label htmlFor={fieldId('status')} className="text-sm font-medium">Choose another status</label>
              <select id={fieldId('status')} className={control} value={draft.status} onChange={event => update('status', event.target.value)}>
                {STATUSES.filter(status => status !== 'Not Needed' || item.status === status).map(status => <option key={status}>{status}</option>)}
              </select>
            </div>
            {item.status !== draft.status && <p role="status" className="rounded-md bg-muted p-3 text-sm">
              {item.status} → {draft.status}
              {draft.status === 'For Client Review' && '. Record this after sending the drawings elsewhere. Drafting alerts pause. No email will be sent.'}
              {reopening && '. Explain why work is resuming and check the schedule below.'}
            </p>}
          </>}
          {(settings || (progress && item.status === 'Not Needed' && draft.status !== item.status)) && <>
            <div><label htmlFor={fieldId('scope')} className="text-sm font-medium">Scope</label><select id={fieldId('scope')} className={control} disabled={draft.status === 'Not Needed'} value={draft.required === null ? 'undecided' : draft.required ? 'required' : 'optional'} onChange={(event) => update('required', event.target.value === 'undecided' ? null : event.target.value === 'required')}><option value="required">Required</option><option value="optional">Not required</option>{stream.type === 'quotation' && <option value="undecided">To confirm</option>}</select></div>
            {settings && item.status !== 'Not Needed' && <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={draft.status === 'Not Needed'} onChange={event => update('status', event.target.checked ? 'Not Needed' : item.status)} />
              Not needed for this project
            </label>}
            {draft.status === 'Not Needed' && <p className="text-sm">Excluded from completion and BP checks. Reopen this workstream to include it again.</p>}
          </>}
          {settings && <>
            <div><label htmlFor={fieldId('revision')} className="text-sm font-medium">Working revision</label><input id={fieldId('revision')} className={control} value={draft.revision} maxLength={40} onChange={(event) => update('revision', event.target.value)} /></div>
          <p className="text-xs text-muted-foreground">Changing this label does not issue drawings or change other workstreams.</p>
          <div><label htmlFor={fieldId('notes')} className="text-sm font-medium">Workstream remarks</label><textarea id={fieldId('notes')} className={control} rows={2} maxLength={2000} value={draft.notes ?? ''} onChange={(event) => update('notes', event.target.value)} /></div>
          </>}
          {(mode === 'schedule' || reopening || fixSchedule) && <>
          <AssigneeSelect streamType={stream.type} value={draft.assignee_id} currentAssignee={item.assignee} onChange={(value) => update('assignee_id', value)} disabled={busy} />
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="min-w-0">
              <label htmlFor={fieldId('deadline')} className="text-sm font-medium">Deadline (Tennessee CT)</label>
              <input id={fieldId('deadline')} type="date" min="0001-01-01" max="9999-12-31" className={control} value={draft.due_date}
                disabled={!draft.assignee_id} onChange={(event) => update('due_date', event.target.value)} />
              <p className="mt-1 text-xs text-muted-foreground">{draft.assignee_id ? 'Due through the end of the day.' : 'Choose an assignee to set a date.'}</p>
            </div>
            <div>
              <label htmlFor={fieldId('queue')} className="text-sm font-medium">Order for the day (optional)</label>
              <input id={fieldId('queue')} type="number" min="1" max="2147483647" step="1" inputMode="numeric" className={control} value={draft.queue_position}
                disabled={!draft.assignee_id || !draft.due_date} onChange={(event) => update('queue_position', event.target.value)} />
              <p className="mt-1 text-xs text-muted-foreground">1 means first. Leave blank if order doesn’t matter.</p>
            </div>
          </div>
          {(item.due_date || item.queue_position) && (
            <p className="text-xs text-muted-foreground">Saved schedule · {formatDeadline(item.due_date)} (CT) · Order {item.queue_position ?? 'not set'}</p>
          )}
          {clearingSchedule && <label className="flex items-start gap-2 rounded-md border p-3 text-sm"><input className="mt-1 size-4 shrink-0 accent-primary" type="checkbox" required checked={draft.clear_schedule} onChange={(event) => update('clear_schedule', event.target.checked)} />{!draft.assignee_id ? 'Clear the existing deadline and queue position when unassigning this workstream.' : 'Clear the existing queue position when removing this deadline.'}</label>}
            <div><label htmlFor={fieldId('priority')} className="text-sm font-medium">Priority</label><select id={fieldId('priority')} className={control} value={draft.priority_level} onChange={(event) => update('priority_level', event.target.value)}>{['High','Medium','Low'].map((priority) => <option key={priority}>{priority}</option>)}</select></div>
          </>}
          {(progress || settings) && <>
          <div><label htmlFor={fieldId('reason')} className="text-sm font-medium">Reason / change note {reopening ? '(required to reopen)' : '(optional)'}</label><textarea id={fieldId('reason')} className={control} rows={2} maxLength={2000} required={reopening} value={draft.change_note} onChange={(event) => update('change_note', event.target.value)} /></div>
          </>}
          {error && <p ref={errorMessage} tabIndex={-1} role="alert" className="rounded-md border border-destructive/30 bg-destructive/5 p-3 text-sm wrap-anywhere text-destructive">{error}</p>}
          {latest && <div className="space-y-2 rounded-md border p-3 text-sm wrap-anywhere">
            <strong>Currently saved</strong>
            <p>{latest.status} · {latest.assignee?.display_name ?? 'Unassigned'} · {formatDeadline(latest.due_date)} · Order {latest.queue_position ?? 'not set'} · {latest.priority_level}</p>
            <p>Revision {latest.revision ?? 'not set'} · {latest.required === null ? 'To confirm' : latest.required ? 'Required' : 'Not required'}</p>
            {latest.notes && <p>{latest.notes}</p>}
            <Button variant="outline" onClick={() => { if (window.confirm('Discard the draft and load the saved project?')) onSaved(latest, true) }}>Reload saved project</Button>
          </div>}
          {warning && <WorkloadWarning warning={warning} acknowledged={acknowledged} onAcknowledge={setAcknowledged} />}
          <div className="sticky bottom-0 -mx-5 flex flex-wrap justify-end gap-2 border-t bg-card px-5 py-3">
            <Button variant="outline" onClick={() => dialog.current.requestClose()}>Cancel</Button>
            <Button type="submit" disabled={Boolean(latest) || !changed || (progress && draft.status === item.status) || (Boolean(warning) && !acknowledged)}>{busy ? 'Saving…' : warning ? 'Confirm and save' : progress ? 'Save progress' : settings ? 'Save details' : 'Save schedule'}</Button>
          </div>
        </fieldset>
      </form>
    </WorkItemDialog>
  )
}
