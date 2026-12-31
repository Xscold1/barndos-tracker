import { ChevronRight } from 'lucide-react'
import { Link } from 'react-router'
import { followups, formatDeadline, formatUpdatedAt, nearestDraftingWorkItem, WORKSTREAMS } from '@/features/projects/projectModel'
import StatusChip from './StatusChip'
import DeadlineBadge from '@/components/work-items/DeadlineBadge'
import ProjectWorkflowSummary from './ProjectWorkflowSummary'

const tableStreams = WORKSTREAMS.filter(({ type }) => type !== 'quotation')

function ProjectLink({ project, search, query }) {
  const unassigned = query.unassigned ? project.work_items.filter(item =>
    !item.assignee_id && !item.assignee?.id &&
    (!query.workstream || item.workstream_type === query.workstream) &&
    (!query.status || item.status === query.status) &&
    (!query.priority || item.priority_level === query.priority) &&
    (!query.needsBpReview || (followups(item).reviews > 0 || followups(item).changes > 0))
  ) : []
  const labels = unassigned.map(item => {
    const stream = WORKSTREAMS.find(({ type }) => type === item.workstream_type)
    const closed = item.status === 'Done' || item.status === 'Not Needed'
    return closed ? `${stream.shortLabel} (${item.status})` : stream.shortLabel
  })
  const needsReview = query.needsBpReview && project.work_items.find(item => (followups(item).reviews > 0 || followups(item).changes > 0))
  const awaiting = query.workflow === 'awaiting_client' && project.work_items.find(item => item.status === 'For Client Review')
  const openItem = unassigned.find(item => item.status !== 'Done' && item.status !== 'Not Needed')
  const workstream = query.workstream || openItem?.workstream_type || needsReview?.workstream_type || awaiting?.workstream_type
  return (
    <Link
      to={`/projects/${project.id}${search}`}
      state={workstream ? { workstream } : null}
      className="block rounded-sm wrap-anywhere after:absolute after:inset-0 group-hover:text-primary focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring"
    >
      <span className="block font-semibold">{project.client_name}</span>
      <span className="mt-0.5 text-xs font-medium text-muted-foreground">{project.project_no}</span>
      {project.archived_at && <span className="ml-2 rounded-md bg-muted px-2 py-0.5 text-xs font-medium">Archived</span>}
      {labels.length > 0 && <span className="mt-1 block text-xs font-medium text-primary">Unassigned · {labels.join(', ')}</span>}
    </Link>
  )
}

function StreamStatus({ project, type }) {
  const item = project.work_items.find((work) => work.workstream_type === type)
  if (!item) return <span className="text-xs text-muted-foreground">Not initialized</span>
  return (
    <>
      <StatusChip status={item.status} />
      {(followups(item).reviews > 0 || followups(item).changes > 0) && (
        <span className="mt-1 block text-xs font-medium text-amber-800 dark:text-amber-300">{followups(item).reviews ? 'Needs BP review' : 'Changes required'}</span>
      )}
    </>
  )
}

function NextDeadline({ project }) {
  const nearest = nearestDraftingWorkItem(project.work_items)
  if (!nearest) return <span className="text-muted-foreground">No deadline</span>
  return (
    <>
      <time dateTime={nearest.due_date} className="block tabular-nums">{formatDeadline(nearest.due_date)}</time>
      <DeadlineBadge state={nearest.deadline_state} />
    </>
  )
}

export default function ProjectsTable({ projects, search, query }) {
  return (
    <div className="@container rounded-xl border bg-card">
      <table className="hidden w-full table-fixed text-left text-sm @min-[55rem]:table">
        <caption className="sr-only">Projects and independent drafting workstream statuses</caption>
        <thead className="border-b bg-muted/60 text-xs text-muted-foreground">
          <tr>
            <th scope="col" className="w-[21%] rounded-tl-xl px-4 py-3 font-medium">Project / client</th>
            {tableStreams.map(({ type, label, shortLabel }) => (
              <th key={type} scope="col" className="px-2 py-3 font-medium">
                <abbr title={label} className="cursor-help no-underline">{shortLabel}</abbr>
              </th>
            ))}
            <th scope="col" className="w-[13%] px-2 py-3 font-medium">Next deadline (CT)</th>
            <th scope="col" className="w-[12%] rounded-tr-xl py-3 pr-4 pl-2 font-medium">Updated (CT)</th>
          </tr>
        </thead>
        <tbody className="divide-y">
          {projects.map((project) => (
            <tr key={project.id} className="group relative transition-colors hover:bg-muted/50 focus-within:bg-muted/50">
              <th scope="row" className="px-4 py-3 font-normal">
                <ProjectLink project={project} search={search} query={query} />
                <ProjectWorkflowSummary compact workflow={project.workflow} />
              </th>
              {tableStreams.map(({ type }) => (
                <td key={type} className="px-2 py-3 [&_span]:whitespace-normal">
                  <StreamStatus project={project} type={type} />
                </td>
              ))}
              <td className="px-2 py-3"><NextDeadline project={project} /></td>
              <td className="py-3 pr-4 pl-2 text-xs leading-relaxed text-muted-foreground tabular-nums">
                <time dateTime={project.last_activity_at ?? project.updated_at}>{formatUpdatedAt(project.last_activity_at ?? project.updated_at)}</time>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <ul className="divide-y @min-[55rem]:hidden" aria-label="Projects">
        {projects.map((project) => (
          <li key={project.id} className="group relative p-4 text-sm transition-colors hover:bg-muted/50 focus-within:bg-muted/50">
            <div className="flex items-center justify-between gap-3">
              <ProjectLink project={project} search={search} query={query} />
              <ChevronRight className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
            </div>
            <ProjectWorkflowSummary compact workflow={project.workflow} />
            <dl className="mt-4 grid grid-cols-2 gap-3 @min-[37rem]:grid-cols-4">
              {tableStreams.map(({ type, label }) => (
                <div key={type}>
                  <dt className="mb-1 text-xs text-muted-foreground">{label}</dt>
                  <dd className="[&_span]:whitespace-normal"><StreamStatus project={project} type={type} /></dd>
                </div>
              ))}
            </dl>
            <dl className="mt-4 grid grid-cols-2 gap-3 text-xs">
              <div>
                <dt className="mb-1 text-muted-foreground">Next deadline (CT)</dt>
                <dd><NextDeadline project={project} /></dd>
              </div>
              <div>
                <dt className="mb-1 text-muted-foreground">Updated (CT)</dt>
                <dd><time dateTime={project.last_activity_at ?? project.updated_at}>{formatUpdatedAt(project.last_activity_at ?? project.updated_at)}</time></dd>
              </div>
            </dl>
          </li>
        ))}
      </ul>
    </div>
  )
}
