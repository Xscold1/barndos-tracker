import { Button } from '@/components/ui/button'
import { FilterSelect, ListFilters } from '@/components/ui/list-controls'
import { STATUSES, WORKSTREAMS, WORKFLOW_FILTERS, formatDeadline } from '@/features/projects/projectModel'
import { useEmployees } from '@/features/work-items/useEmployees'
import { isCalendarDate } from '@/features/deadlines/deadlineModel'

function displayDate(value) {
  return isCalendarDate(value) ? formatDeadline(value) : 'Invalid date'
}

export default function ProjectFilters({ query, onChange, onClear }) {
  const employees = useEmployees({ includeInactive: true })
  const selectedEmployee = employees.data.find(({ id }) => id === query.assignee)
  const active = [
    ['stream', WORKSTREAMS.find(({ type }) => type === query.workstream)?.label],
    ['status', query.status],
    ['workflow', WORKFLOW_FILTERS.find(({ value }) => value === query.workflow)?.label],
    ['assignee', query.assignee && (selectedEmployee?.display_name ?? 'Selected employee')],
    ['priority', query.priority && `${query.priority} priority`],
    ['from', query.dueFrom && `From ${displayDate(query.dueFrom)} (CT)`],
    ['to', query.dueTo && `Through ${displayDate(query.dueTo)} (CT)`],
    ['unassigned', query.unassigned && (query.status ? 'Unassigned work' : 'Unassigned · All statuses')],
    ['bp_review', query.needsBpReview && 'BP reviews or changes'],
  ].filter(([, label]) => label)

  const archiveFilter = (
    <div className="min-w-0 grow sm:grow-0">
      <label htmlFor="archive-filter" className="sr-only">Show</label>
      <select
        id="archive-filter" value={query.archive} onChange={(event) => onChange('view', event.target.value)}
        className="h-10 w-full rounded-lg border border-input bg-card px-3 text-sm"
      >
        <option value="active">Active projects</option>
        <option value="archived">Archived projects</option>
        <option value="all">All projects</option>
      </select>
    </div>
  )

  return (
    <ListFilters
      id="project-search" label="Search projects" search={query.search} activeFilters={active}
      onChange={onChange} onClear={onClear} toolbar={archiveFilter}
    >
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <FilterSelect id="workstream-filter" label="Workstream" value={query.workstream} onChange={(value) => onChange('stream', value)}>
          <option value="">All workstreams</option>
          {WORKSTREAMS.map(({ type, label }) => <option key={type} value={type}>{label}</option>)}
        </FilterSelect>
        <FilterSelect id="status-filter" label="Workstream status" value={query.status} onChange={(value) => onChange('status', value)}>
          <option value="">All statuses</option>
          {STATUSES.map((status) => <option key={status}>{status}</option>)}
        </FilterSelect>
        <div className="min-w-0">
          <FilterSelect
            id="assignee-filter" label="Assigned employee" value={query.assignee}
            disabled={employees.loading || Boolean(employees.error)} onChange={(value) => onChange('assignee', value)}
          >
            <option value="">All employees</option>
            {query.assignee && !selectedEmployee && <option value={query.assignee}>Selected employee</option>}
            {employees.data.map((employee) => (
              <option key={employee.id} value={employee.id}>
                {employee.display_name}{!employee.is_active && ' (inactive)'}
              </option>
            ))}
          </FilterSelect>
          {employees.error && (
            <div role="alert" className="mt-2 flex flex-col items-start gap-2 text-xs">
              <p>{employees.error}</p>
              <Button variant="outline" onClick={employees.reload}>Retry employees</Button>
            </div>
          )}
        </div>
        <FilterSelect id="priority-filter" label="Priority" value={query.priority} onChange={(value) => onChange('priority', value)}>
          <option value="">All priorities</option>
          {['High', 'Medium', 'Low'].map((priority) => <option key={priority}>{priority}</option>)}
        </FilterSelect>
        <FilterSelect id="workflow-filter" label="Project workflow" value={query.workflow} onChange={(value) => onChange('workflow', value)}>
          <option value="">All workflows</option>
          {WORKFLOW_FILTERS.map(({ value, label }) => <option key={value} value={value}>{label}</option>)}
        </FilterSelect>
        {[['from', 'Deadline from', query.dueFrom], ['to', 'Deadline through', query.dueTo]].map(([key, label, date]) => (
          <div key={key} className="min-w-0">
            <label htmlFor={`due-${key}-filter`} className="mb-1.5 block text-xs font-medium">{label} (CT)</label>
            <input
              id={`due-${key}-filter`} type="date" min="0001-01-01" max="9999-12-31" value={date}
              className="h-10 w-full min-w-0 rounded-lg border border-input bg-card px-3 text-sm"
              onChange={(event) => onChange(key, event.target.value)}
            />
          </div>
        ))}
        <div className="flex flex-col justify-center text-sm">
          <label className="flex min-h-8 items-center gap-2">
            <input id="unassigned-filter" type="checkbox" className="size-4 accent-primary" checked={query.unassigned} onChange={(event) => onChange('unassigned', event.target.checked ? '1' : '')} />
            Unassigned work
          </label>
          <label className="flex min-h-8 items-center gap-2">
            <input id="bp-review-filter" type="checkbox" className="size-4 accent-primary" checked={query.needsBpReview} onChange={(event) => onChange('bp_review', event.target.checked ? '1' : '')} />
            BP reviews or changes
          </label>
        </div>
      </div>
      <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
        Workflow applies to the whole project. Other filters must match the same work item. BP review applies to Kitchen Plan and Takeoffs.
      </p>
    </ListFilters>
  )
}
