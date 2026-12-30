import { useState } from 'react'
import { ChevronDown, MessageSquarePlus, Pencil } from 'lucide-react'
import { formatDeadline } from '@/features/projects/projectModel'
import { cn } from '@/lib/utils'
import StatusChip from './StatusChip'
import { Button } from '@/components/ui/button'
import WorkstreamEditDialog from '@/components/work-items/WorkstreamEditDialog'
import WorknoteDialog from '@/components/work-items/WorknoteDialog'
import DeadlineBadge from '@/components/work-items/DeadlineBadge'
import ClientReviewActions from '@/components/work-items/ClientReviewActions'
import RevisionWorkflow from '@/components/work-items/RevisionWorkflow'

function Field({ label, children }) {
  return <div><dt className="text-xs text-muted-foreground">{label}</dt><dd className="mt-1 text-sm font-medium wrap-anywhere">{children}</dd></div>
}

export default function WorkstreamPanel({ stream, item, open, onToggle, onUpdated, onWorknoteAdded, revisions, onRevisionSaved }) {
  const [dialog, setDialog] = useState(null)
  const [initialStatus, setInitialStatus] = useState(null)
  function edit(status) {
    setInitialStatus(status)
    setDialog('edit')
  }
  const tracksBlueprint = ['kitchen', 'takeoffs'].includes(stream.type)
  const needsReview = item?.bp_review_state === 'Needs Review'
  if (!item) return (
    <div className="p-5">
      <h3 className="font-semibold">{stream.label}</h3>
      <p className="mt-1 text-sm text-muted-foreground">This workstream has not been initialized.</p>
    </div>
  )
  return (
    <section aria-labelledby={`heading-${stream.type}`}>
      <h3>
        <button type="button" onClick={onToggle} aria-expanded={open} aria-controls={`work-${stream.type}`}
          className={cn('grid w-full grid-cols-[1fr_1fr_1rem] items-center gap-x-3 gap-y-2 px-4 py-4 text-left text-sm hover:bg-muted/50 focus-visible:-outline-offset-2 sm:px-5 @min-[44rem]:grid-cols-[1.2fr_1.3fr_1.2fr_1.2fr_0.8fr_1rem]', open && 'bg-primary/5')}>
          <span id={`heading-${stream.type}`} className="font-semibold">
            {stream.label}
            {needsReview && <span className="mt-1 block text-xs font-medium text-amber-800 dark:text-amber-300">Needs BP review</span>}
          </span>
          <span><StatusChip status={item.status} /></span>
          <span className="wrap-anywhere"><span className="sr-only">Assigned to </span>{item.assignee?.display_name ?? (item.assignee_id ? 'Employee unavailable' : 'Unassigned')}</span>
          <span className="tabular-nums"><span className="sr-only">Deadline (CT) </span>{formatDeadline(item.due_date)}<DeadlineBadge state={item.deadline_state} /></span>
          <span className="col-span-2 text-xs wrap-anywhere text-muted-foreground @min-[44rem]:col-span-1 @min-[44rem]:text-sm @min-[44rem]:text-foreground">
            <span className="@min-[44rem]:sr-only">Revision </span>{item.revision ?? 'Not issued'}
          </span>
          <ChevronDown className={cn('col-start-3 row-start-1 size-4 text-muted-foreground transition-transform @min-[44rem]:col-start-6', open && 'rotate-180 text-primary')} aria-hidden="true" />
        </button>
      </h3>
      <div id={`work-${stream.type}`} hidden={!open} className="px-4 pt-4 pb-5 sm:px-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <dl className="grid min-w-0 flex-1 basis-80 grid-cols-3 gap-4">
            <Field label="Priority">{item.priority_level ?? 'Not set'}</Field>
            <Field label="Queue position">{item.queue_position ?? 'Not set'}</Field>
            <Field label="Scope">{item.required === null ? 'To confirm' : item.required ? 'Required' : 'Not required'}</Field>
            {tracksBlueprint && (
              <>
                <Field label="BP reference revision">{item.bp_reference_revision ?? 'Not set'}</Field>
                <Field label="BP reviewed revision">{item.bp_reviewed_revision ?? 'Not checked'}</Field>
                <Field label="BP review state">{item.bp_review_state}</Field>
              </>
            )}
          </dl>
          <div className="flex flex-wrap gap-2">
            <Button onClick={() => edit(item.status)} aria-label={`Edit ${stream.label}`}>
              <Pencil className="size-4" aria-hidden="true" /><span>Edit<span className="hidden sm:inline"> {stream.label}</span></span>
            </Button>
            <Button variant="outline" onClick={() => setDialog('note')} aria-label={`Add worknote for ${stream.label}`}>
              <MessageSquarePlus className="size-4" aria-hidden="true" />Add worknote
            </Button>
          </div>
        </div>
        {item.notes && <p className="mt-4 border-t pt-4 text-sm leading-6 wrap-anywhere whitespace-pre-wrap text-muted-foreground">{item.notes}</p>}
        <ClientReviewActions stream={stream} item={item} onSelect={edit} />
        <RevisionWorkflow stream={stream} item={item} revisions={revisions} onSaved={onRevisionSaved} />
        {dialog === 'edit' && <WorkstreamEditDialog stream={stream} item={item} initialStatus={initialStatus} onClose={() => setDialog(null)} onSaved={() => { setDialog(null); onUpdated(stream) }} />}
        {dialog === 'note' && <WorknoteDialog stream={stream} item={item} onClose={() => setDialog(null)} onSaved={() => { setDialog(null); onWorknoteAdded(stream) }} />}
      </div>
    </section>
  )
}
