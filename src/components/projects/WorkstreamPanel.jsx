import { useEffect, useRef, useState } from 'react'
import { ChevronRight, MessageSquarePlus } from 'lucide-react'
import { followups, formatDeadline, planningLabel } from '@/features/projects/projectModel'
import { Button } from '@/components/ui/button'
import StatusChip from './StatusChip'
import DeadlineBadge from '@/components/work-items/DeadlineBadge'
import WorkItemDialog from '@/components/work-items/WorkItemDialog'
import WorkstreamEditDialog from '@/components/work-items/WorkstreamEditDialog'
import WorknoteDialog from '@/components/work-items/WorknoteDialog'
import RevisionWorkflow from '@/components/work-items/RevisionWorkflow'
import RevisionDialog from '@/components/work-items/RevisionDialog'

export default function WorkstreamPanel({ stream, item, conceptApproved, selected, projectName, onUpdated, onWorknoteAdded, revisions, onRevisionSaved }) {
  const [task, setTask] = useState(null)
  const details = useRef(null)
  const name = useRef(null)
  useEffect(() => {
    if (selected) name.current?.focus()
  }, [selected])
  if (!item) return <p className="p-4">{stream.label} has not been initialized.</p>

  const closed = ['Done', 'Not Needed'].includes(item.status)
  const waiting = item.status === 'For Client Review'
  const progress = closed ? 'Reopen' : waiting ? 'Record response' : 'Update'
  const schedule = item.assignee_id ? 'Schedule' : 'Assign'
  const status = planningLabel(item, conceptApproved) ?? (waiting ? 'Waiting for client' : item.status === 'For Review' ? 'Internal review' : item.status)
  const events = revisions.data?.events ?? []
  const impacts = (revisions.data?.impacts ?? []).filter(i => i.target_work_item_id === item.id)
  const pending = impacts.find(i => i.review_state === 'Needs Review')
  const { reviews, changes } = followups(item)
  const issued = events.find(event => event.work_item_id === item.id)
  function close() {
    setTask(null)
    name.current?.focus({ preventScroll: true })
  }
  const showDetails = () => setTask('details')
  return (
    <section aria-label={stream.label} className={selected ? 'bg-primary/5' : ''}>
      <div className="grid grid-cols-2 items-center gap-x-3 gap-y-3 p-4 text-sm @min-[58rem]:grid-cols-[1.2fr_1fr_1fr_1fr_0.64fr_15rem]">
        <div className="min-w-0">
          <button ref={name} type="button" onClick={showDetails} aria-label={`${stream.label} details`} className="inline-flex min-h-11 items-center gap-1 text-left font-semibold text-primary hover:underline">
            {stream.label}<ChevronRight className="size-4 shrink-0" aria-hidden="true" />
          </button>
          {item.revision && <p className="text-xs wrap-anywhere text-muted-foreground">Rev {item.revision}{item.bp_reference_revision && ` · BP ${item.bp_reference_revision}`}</p>}
        </div>
        <div className="space-y-1">
          <StatusChip status={item.status} label={status} />
          {reviews > 0 && <button type="button" className="block min-h-8 text-left text-xs font-semibold wrap-anywhere text-amber-800 underline underline-offset-2 dark:text-amber-300"
            onClick={() => setTask(pending && !revisions.error ? { impact: pending } : 'details')}>
            Review BP {pending?.bp_revision_label}{reviews > 1 && ` (+${reviews - 1})`}
          </button>}
          {changes > 0 && <button type="button" onClick={showDetails} className="block min-h-8 text-left text-xs font-semibold text-rose-700 underline dark:text-rose-300">Changes required · {changes}</button>}
        </div>
        <div className="wrap-anywhere"><span className="block text-xs text-muted-foreground @min-[58rem]:sr-only">Assigned to</span>
          {item.assignee?.display_name ?? (item.assignee_id ? 'Employee unavailable' : 'Unassigned')}
        </div>
        <div className="tabular-nums"><span className="block text-xs text-muted-foreground @min-[58rem]:sr-only">Deadline (CT)</span>
          {waiting ? 'Alerts paused' : closed ? '—' : <>
            {item.due_date ? formatDeadline(item.due_date) : 'No deadline'}
            {item.queue_position && <span className="block text-xs text-muted-foreground">Order #{item.queue_position}</span>}
            <DeadlineBadge state={item.deadline_state} />
          </>}
        </div>
        <div className="col-span-2 text-xs @min-[58rem]:col-span-1 @min-[58rem]:text-sm">
          <span className="text-muted-foreground @min-[58rem]:sr-only">Priority · </span>
          <span className={item.priority_level === 'High' && !closed ? 'font-semibold text-rose-700 dark:text-rose-300' : ''}>{closed ? '—' : item.priority_level}</span>
        </div>
        <div className="col-span-2 flex flex-wrap justify-end gap-2 @min-[58rem]:col-span-1">
          {closed ? <Button variant="outline" className="min-h-11 flex-1 @min-[58rem]:flex-none" onClick={showDetails}>Details</Button> : <>
            <Button className="min-h-11 flex-1 px-3 @min-[58rem]:flex-none" onClick={() => setTask('progress')} aria-label={`${progress} · ${stream.label}`}>{progress}</Button>
            <Button variant="outline" className="min-h-11 flex-1 px-3 @min-[58rem]:flex-none" onClick={() => setTask('schedule')} aria-label={`${schedule} · ${stream.label}`}>
              {schedule}
            </Button>
          </>}
        </div>
      </div>
      {task === 'details' && <WorkItemDialog dialogRef={details} title={stream.label} description={projectName} onClose={close}>
        <div className="space-y-5 p-5 text-sm">
          <div className="flex flex-wrap gap-2">
            <Button onClick={() => setTask('progress')}>{progress}</Button>
            <Button variant="outline" onClick={() => setTask('schedule')}>{schedule}</Button>
            <Button variant="outline" onClick={() => setTask('note')}><MessageSquarePlus aria-hidden="true" />Add worknote</Button>
          </div>
          <dl className="grid grid-cols-2 gap-3 wrap-anywhere">
            {Object.entries({
              Status: status, 'Assigned to': item.assignee?.display_name ?? 'Unassigned',
              'Saved deadline (CT)': item.due_date ? formatDeadline(item.due_date) : 'No deadline',
              'Priority and order': item.priority_level + (item.queue_position ? ` · #${item.queue_position}` : ''),
              Scope: item.required === null ? 'To confirm' : item.required ? 'Required' : 'Not required',
              'Working revision': item.revision ?? 'None',
              'Last issued': issued?.revision_label ?? 'None recorded',
              ...(['kitchen','takeoffs'].includes(stream.type) ? { 'Based on BP': item.bp_reference_revision ?? 'Not set', 'Last BP checked': item.bp_reviewed_revision ?? 'Not checked' } : {}),
            }).map(([label,value]) => <div key={label}><dt className="text-xs text-muted-foreground">{label}</dt><dd className="mt-1 font-medium">{value}</dd></div>)}
          </dl>
          {item.notes && <p className="wrap-anywhere whitespace-pre-wrap">{item.notes}</p>}
          <Button variant="outline" onClick={() => setTask('settings')}>Edit scope, revision and remarks</Button>
          <RevisionWorkflow stream={stream} item={item} revisions={revisions} impacts={impacts} onSelect={setTask} />
        </div>
      </WorkItemDialog>}
      {['progress','schedule','settings'].includes(task) && <WorkstreamEditDialog stream={stream} item={item} mode={task} projectName={projectName}
        onClose={close} onSaved={(_, refreshed) => { close(); onUpdated(refreshed) }} />}
      {task === 'note' && <WorknoteDialog stream={stream} item={item} onClose={close} onSaved={() => { close(); onWorknoteAdded(stream) }} />}
      {task && typeof task === 'object' && <RevisionDialog stream={stream} item={item} events={events} impacts={impacts} impact={task.impact}
        onClose={close} onSaved={() => { close(); onRevisionSaved(stream) }} />}
    </section>
  )
}
