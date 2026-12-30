import { FilterSelect, ListFilters } from '@/components/ui/list-controls'
import { STATUSES, WORKSTREAMS } from '@/features/projects/projectModel'
import { PRIORITIES } from '@/features/my-work/myWorkQuery'

const deadlineLabels = {
  all: 'Any deadline',
  due_today: 'Due today',
  overdue: 'Overdue',
  upcoming: 'Upcoming',
  undated: 'No deadline',
}

export default function MyWorkFilters({ query, onChange, onClear }) {
  const active = [
    ['stream', WORKSTREAMS.find(({ type }) => type === query.workstream)?.label],
    ['status', query.status === 'all' ? 'All statuses' : query.status !== 'pending' && query.status],
    ['priority', query.priority && `${query.priority} priority`],
    ['deadline', query.deadline !== 'all' && deadlineLabels[query.deadline]],
  ].filter(([, label]) => label)

  return (
    <ListFilters
      id="my-work-search" label="Search your assignments" search={query.search}
      activeFilters={active} onChange={onChange} onClear={onClear}
    >
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <FilterSelect id="my-work-stream" label="Workstream" value={query.workstream} onChange={(value) => onChange('stream', value)}>
          <option value="">All workstreams</option>
          {WORKSTREAMS.map(({ type, label }) => <option key={type} value={type}>{label}</option>)}
        </FilterSelect>
        <FilterSelect id="my-work-status" label="Status" value={query.status} onChange={(value) => onChange('status', value)}>
          <option value="pending">All unfinished</option>
          <option value="all">All statuses</option>
          {STATUSES.map((status) => <option key={status}>{status}</option>)}
        </FilterSelect>
        <FilterSelect id="my-work-priority" label="Priority" value={query.priority} onChange={(value) => onChange('priority', value)}>
          <option value="">All priorities</option>
          {PRIORITIES.map((priority) => <option key={priority}>{priority}</option>)}
        </FilterSelect>
        <FilterSelect id="my-work-deadline" label="Deadline (Tennessee CT)" value={query.deadline} onChange={(value) => onChange('deadline', value)}>
          {Object.entries(deadlineLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </FilterSelect>
      </div>
      <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
        Due today, overdue and upcoming apply only to active drafting work. Client review counts as pending.
      </p>
    </ListFilters>
  )
}
