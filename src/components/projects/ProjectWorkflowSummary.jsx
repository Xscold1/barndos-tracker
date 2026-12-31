import { cn } from '@/lib/utils'

export default function ProjectWorkflowSummary({ workflow, compact = false }) {
  if (!workflow) return null
  const { required_count: required, required_done_count: done, awaiting_client_count: waiting } = workflow
  const progress = `${done} of ${required} required ${compact ? '' : 'workstreams '}done`
  let label = progress
  if (!workflow.workstreams_complete) label = 'Workstreams incomplete'
  else if (workflow.all_required_done) label = 'All required work done'
  else if (workflow.scope_unknown_count && !workflow.required_open_count) label = 'Scope to confirm'
  else if (!required) label = 'No required work'

  return (
    <div aria-label="Project workflow" data-all-required-done={workflow.all_required_done}
      className={cn('flex flex-wrap items-center text-muted-foreground', compact ? 'mt-1 gap-x-2 text-xs' : 'mt-4 gap-x-4 gap-y-2 text-sm')}>
      {!compact && required > 0 && (
        <progress className="h-2 w-28 overflow-hidden rounded-full accent-primary [&::-webkit-progress-bar]:bg-border [&::-webkit-progress-value]:bg-primary"
          value={done} max={required} aria-label="Required workstreams done" />
      )}
      <span className={cn(workflow.all_required_done && 'font-medium text-primary')}>{label}</span>
      {workflow.review_count > 0 && <span className="font-medium text-amber-800 dark:text-amber-300">BP reviews pending · {workflow.review_count}</span>}
      {workflow.change_count > 0 && <span className="font-medium text-rose-700 dark:text-rose-300">Changes required · {workflow.change_count}</span>}
      {waiting > 0 && <span className="font-medium text-amber-800 dark:text-amber-300">{waiting} awaiting client</span>}
      {!compact && workflow.scope_unknown_count > 0 && <span>Confirm whether Quotation is required.</span>}
    </div>
  )
}
