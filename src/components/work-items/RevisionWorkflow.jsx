import { Button } from '@/components/ui/button'
import { formatUpdatedAt } from '@/features/projects/projectModel'

export default function RevisionWorkflow({ stream, item, revisions, impacts, onSelect }) {
  if (!['bp','kitchen','takeoffs'].includes(stream.type)) return null
  if (revisions.loading) return <p role="status">Loading revision history…</p>
  if (revisions.error) return <Button variant="outline" onClick={revisions.reload}>Retry revision history</Button>
  const events = revisions.data?.events ?? []
  const own = events.filter(event => event.work_item_id === item.id)
  const open = impacts.filter(i => !i.resolved_by_revision_id && ['Needs Review','Changes Required'].includes(i.review_state))
  return (
    <section className="space-y-4 border-t pt-4" aria-label="Revisions">
      {item.status !== 'Not Needed' && open.map(impact => (
        <div key={impact.id} className="space-y-2 rounded-lg border p-3">
          <p className="font-semibold wrap-anywhere">BP {impact.bp_revision_label} · {impact.review_state}</p>
          <p className="wrap-anywhere whitespace-pre-wrap text-muted-foreground">{impact.notes}</p>
          <Button variant="outline" onClick={() => onSelect({ impact })}>{impact.review_state === 'Needs Review' ? 'Review drawings' : 'Review decision'}</Button>
        </div>
      ))}
      {item.status !== 'Not Needed' && <Button onClick={() => onSelect({})}>Record issued revision</Button>}
      <details>
        <summary className="cursor-pointer font-medium">Revision history ({own.length + impacts.length})</summary>
        <ul className="mt-2 divide-y text-sm wrap-anywhere">
          {own.map(event => <li key={event.id} className="py-3">
            <strong>{event.revision_label}</strong>{event.based_on_bp_revision_label && ` · Based on BP ${event.based_on_bp_revision_label}`}
            <p>{event.issued_by_name} · {formatUpdatedAt(event.issued_at)}</p>
            <p className="whitespace-pre-wrap text-muted-foreground">{event.notes}</p>
          </li>)}
          {impacts.map(i => <li key={i.id} className="py-3">
            <strong>BP {i.bp_revision_label} · {i.review_state}</strong>
            {i.reviewed_at && <p>{i.reviewed_by_name} · {formatUpdatedAt(i.reviewed_at)}</p>}
            <p className="whitespace-pre-wrap text-muted-foreground">{i.notes}</p>
            {i.resolved_by_revision_id && <p className="font-medium text-primary">Addressed by {own.find(event => event.id === i.resolved_by_revision_id)?.revision_label} · {formatUpdatedAt(i.resolved_at)}</p>}
            {!i.resolved_by_revision_id && !open.includes(i) && item.status !== 'Not Needed' && <Button variant="ghost" onClick={() => onSelect({ impact: i })}>Review decision</Button>}
          </li>)}
        </ul>
        {!own.length && !impacts.length && <p>No revisions recorded yet.</p>}
      </details>
    </section>
  )
}
