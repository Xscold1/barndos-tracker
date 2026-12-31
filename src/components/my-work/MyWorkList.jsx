import { ChevronRight } from 'lucide-react'
import { Link } from 'react-router'
import StatusChip from '@/components/projects/StatusChip'
import DeadlineBadge from '@/components/work-items/DeadlineBadge'
import { formatDeadline, WORKSTREAMS } from '@/features/projects/projectModel'

const streamName = (type) => WORKSTREAMS.find((stream) => stream.type === type)?.label ?? type

function ProjectLink({ item, returnPath }) {
  return (
    <Link
      to={`/projects/${item.project_id}`}
      state={{ myWorkReturn: returnPath, workstream: item.workstream_type }}
      className="block rounded-sm wrap-anywhere after:absolute after:inset-0 group-hover:text-primary focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring"
    >
      <span className="block font-semibold">{item.client_name}</span>
      <span className="mt-0.5 block text-xs text-muted-foreground">{item.project_no}</span>
      <span className="sr-only">{streamName(item.workstream_type)}</span>
    </Link>
  )
}

function Deadline({ item }) {
  return (
    <>
      <span className="block tabular-nums">
        {item.due_date ? <time dateTime={item.due_date}>{formatDeadline(item.due_date)}</time> : 'No deadline'}
      </span>
      <DeadlineBadge state={item.deadline_state} />
    </>
  )
}

function Priority({ item }) {
  return (
    <>
      <span className={item.priority_level === 'High' ? 'font-medium text-rose-700 dark:text-rose-300' : ''}>
        {item.priority_level}
      </span>
      <span className="mt-1 block text-xs text-muted-foreground">
        {item.queue_position ? `Queue #${item.queue_position}` : 'No queue position'}
      </span>
    </>
  )
}

export default function MyWorkList({ items, returnPath }) {
  return (
    <div className="@container rounded-xl border bg-card">
      <table className="hidden w-full table-fixed text-left text-sm @min-[46rem]:table">
        <caption className="sr-only">Your assignments, ordered by Tennessee deadline, queue position and project.</caption>
        <thead className="border-b bg-muted/60 text-xs text-muted-foreground">
          <tr>
            <th scope="col" className="w-[26%] rounded-tl-xl px-4 py-3 font-medium">Project / client</th>
            <th scope="col" className="w-[17%] px-2 py-3 font-medium">Workstream</th>
            <th scope="col" className="w-[19%] px-2 py-3 font-medium">Deadline (CT)</th>
            <th scope="col" className="w-[17%] px-2 py-3 font-medium">Priority / queue</th>
            <th scope="col" className="rounded-tr-xl py-3 pr-4 pl-2 font-medium">Status</th>
          </tr>
        </thead>
        <tbody className="divide-y">
          {items.map((item) => (
            <tr key={item.id} className="group relative transition-colors hover:bg-muted/50 focus-within:bg-muted/50">
              <th scope="row" className="px-4 py-3 font-normal"><ProjectLink item={item} returnPath={returnPath} /></th>
              <td className="px-2 py-3">{streamName(item.workstream_type)}</td>
              <td className="px-2 py-3"><Deadline item={item} /></td>
              <td className="px-2 py-3"><Priority item={item} /></td>
              <td className="py-3 pr-4 pl-2 [&_span]:whitespace-normal"><StatusChip status={item.status} /></td>
            </tr>
          ))}
        </tbody>
      </table>
      <ul className="divide-y @min-[46rem]:hidden" aria-label="Your assignments">
        {items.map((item) => (
          <li key={item.id} className="group relative p-4 text-sm transition-colors hover:bg-muted/50 focus-within:bg-muted/50">
            <div className="flex items-center justify-between gap-3">
              <ProjectLink item={item} returnPath={returnPath} />
              <ChevronRight className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
            </div>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <span>{streamName(item.workstream_type)}</span>
              <StatusChip status={item.status} />
            </div>
            <dl className="mt-4 grid grid-cols-2 gap-3">
              <div>
                <dt className="mb-1 text-xs text-muted-foreground">Deadline (CT)</dt>
                <dd><Deadline item={item} /></dd>
              </div>
              <div>
                <dt className="mb-1 text-xs text-muted-foreground">Priority / queue</dt>
                <dd><Priority item={item} /></dd>
              </div>
            </dl>
          </li>
        ))}
      </ul>
    </div>
  )
}
