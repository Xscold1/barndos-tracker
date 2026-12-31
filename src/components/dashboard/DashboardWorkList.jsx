import { ChevronRight, X } from 'lucide-react'
import { Link } from 'react-router'
import { Button } from '@/components/ui/button'
import { ListPagination } from '@/components/ui/list-controls'
import StatusChip from '@/components/projects/StatusChip'
import DeadlineBadge from '@/components/work-items/DeadlineBadge'
import { formatDeadline } from '@/features/projects/projectModel'
import { cn } from '@/lib/utils'

const filters = [
  ['pending', 'All pending'], ['due_today', 'Due today'], ['overdue', 'Overdue'], ['unassigned', 'Unassigned'],
]

function ProjectLink({ item, returnPath }) {
  return (
    <Link to={`/projects/${item.project_id}`} state={{ dashboardReturn: returnPath, workstream: item.workstream_type }}
      className="block min-w-0 rounded-sm wrap-anywhere after:absolute after:inset-0 group-hover:text-primary">
      <span className="block font-semibold">{item.client_name}</span>
      <span className="mt-0.5 block text-xs text-muted-foreground">{item.project_no}</span>
    </Link>
  )
}

function Deadline({ item }) {
  return (
    <>
      <span className="block tabular-nums">{item.due_date ? <time dateTime={item.due_date}>{formatDeadline(item.due_date)}</time> : 'No deadline'}</span>
      <DeadlineBadge state={item.deadline_state} />
    </>
  )
}

function Priority({ item }) {
  return (
    <>
      <span className={item.priority_level === 'High' ? 'font-medium text-rose-700 dark:text-rose-300' : ''}>{item.priority_level ?? 'Not set'}</span>
      {item.queue_position && <span className="mt-1 block text-xs text-muted-foreground">Queue #{item.queue_position}</span>}
    </>
  )
}

const assignee = item => item.assignee_name ?? (item.assignee_id ? 'Employee unavailable' : 'Unassigned')

function Results({ list, stream, returnPath }) {
  return (
    <>
      <table className="hidden w-full table-fixed text-left text-sm @min-[46rem]:table">
        <caption className="sr-only">{stream.label} work by Tennessee deadline</caption>
        <thead className="border-y bg-muted/60 text-xs text-muted-foreground">
          <tr>
            <th scope="col" className="w-[25%] px-5 py-3 font-medium">Project / client</th>
            <th scope="col" className="w-[19%] px-2 py-3 font-medium">Deadline (CT)</th>
            <th scope="col" className="w-[20%] px-2 py-3 font-medium">Assigned to</th>
            <th scope="col" className="w-[15%] px-2 py-3 font-medium">Priority / queue</th>
            <th scope="col" className="px-2 py-3 font-medium">Status</th>
          </tr>
        </thead>
        <tbody className="divide-y">
          {list.items.map(item => (
            <tr key={item.id} className="group relative hover:bg-muted/50 focus-within:bg-muted/50">
              <th scope="row" className="px-5 py-3 font-normal"><ProjectLink item={item} returnPath={returnPath} /></th>
              <td className="px-2 py-3"><Deadline item={item} /></td>
              <td className="px-2 py-3 wrap-anywhere">{assignee(item)}</td>
              <td className="px-2 py-3"><Priority item={item} /></td>
              <td className="py-3 pr-4 pl-2"><StatusChip status={item.status} /></td>
            </tr>
          ))}
        </tbody>
      </table>
      <ul className="divide-y border-t @min-[46rem]:hidden" aria-label={`${stream.label} unfinished work`}>
        {list.items.map(item => (
          <li key={item.id} className="group relative space-y-3 p-4 text-sm hover:bg-muted/50 focus-within:bg-muted/50">
            <div className="flex items-center justify-between gap-3">
              <ProjectLink item={item} returnPath={returnPath} />
              <ChevronRight className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <StatusChip status={item.status} />
              <span className="wrap-anywhere">{assignee(item)}</span>
            </div>
            <dl className="grid grid-cols-2 gap-3">
              <div><dt className="mb-1 text-xs text-muted-foreground">Deadline (CT)</dt><dd><Deadline item={item} /></dd></div>
              <div><dt className="mb-1 text-xs text-muted-foreground">Priority / queue</dt><dd><Priority item={item} /></dd></div>
            </dl>
          </li>
        ))}
      </ul>
    </>
  )
}

export default function DashboardWorkList({ stream, list, summary, filter, scope, returnPath, onFilter, onPage, onClose }) {
  return (
    <section aria-labelledby="dashboard-list-title" className="@container mt-5 rounded-xl border bg-card">
      <div className="flex items-center justify-between gap-3 px-4 pt-4 sm:px-5">
        <h2 id="dashboard-list-title" className="text-lg font-semibold tracking-tight">{stream.label} work</h2>
        <Button variant="ghost" size="icon" onClick={onClose} aria-label="Close work list"><X className="size-4" aria-hidden="true" /></Button>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-5">
        <div role="group" aria-label="Filter work" className="flex flex-wrap gap-1">
          {filters.filter(([key]) => scope === 'team' || key !== 'unassigned' || key === filter).map(([key, label]) => (
            <button key={key} type="button" aria-pressed={filter === key} onClick={() => onFilter(key)}
              className={cn('flex min-h-9 items-center gap-2 rounded-lg px-2.5 text-sm font-medium',
                filter === key ? 'bg-primary/10 text-primary' : 'text-muted-foreground hover:bg-muted')}>
              {label}<span className="text-xs tabular-nums">{summary[key]}</span>
            </button>
          ))}
        </div>
        <p className="text-xs text-muted-foreground tabular-nums" role="status">
          {!list ? 'Loading work…' : list.total > 1 ? `${(list.page - 1) * 5 + 1}–${Math.min(list.page * 5, list.total)} of ${list.total} items` : list.total ? '1 item' : '0 items'}
        </p>
      </div>
      {!list && <div className="h-44 border-t bg-muted/30 motion-safe:animate-pulse" />}
      {list?.total === 0 && (
        <div className="border-t px-4 py-8 text-center">
          <h3 className="font-medium">No matching work</h3>
          <p className="mt-1 text-sm text-muted-foreground">{scope === 'mine' && filter === 'unassigned' ? 'Switch to All Team to see unassigned work.' :
            filter !== 'pending' ? 'Choose All pending to see other work in this stream.' :
            scope === 'mine' ? 'Switch to All Team to see other assignments.' : 'There are no pending items for this workstream.'}</p>
        </div>
      )}
      {list?.total > 0 && <Results list={list} stream={stream} returnPath={returnPath} />}
      {list?.page_count > 1 && (
        <div className="border-t px-4 pb-4">
          <ListPagination label={`${stream.label} work pages`} pagination={list} onChange={(_, page) => onPage(page)} />
        </div>
      )}
    </section>
  )
}
