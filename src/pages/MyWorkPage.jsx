import { useEffect, useRef } from 'react'
import { RefreshCw } from 'lucide-react'
import { useLocation, useSearchParams } from 'react-router'
import { Button } from '@/components/ui/button'
import { ListPagination, ListRange } from '@/components/ui/list-controls'
import ProjectState from '@/components/projects/ProjectState'
import CompanyDateStatus from '@/components/projects/CompanyDateStatus'
import MyWorkFilters from '@/components/my-work/MyWorkFilters'
import MyWorkList from '@/components/my-work/MyWorkList'
import { useMyWorkData } from '@/features/my-work/useMyWorkData'
import { myWorkParamsAfter, myWorkQueryFromParams } from '@/features/my-work/myWorkQuery'
import { cn } from '@/lib/utils'

const metrics = [
  { key: 'pending', label: 'Pending', filters: {} },
  { key: 'due_today', label: 'Due today (CT)', filters: { deadline: 'due_today' }, tone: 'text-amber-800 dark:text-amber-300' },
  { key: 'overdue', label: 'Overdue (CT)', filters: { deadline: 'overdue' }, tone: 'text-rose-700 dark:text-rose-300' },
  { key: 'awaiting_client', label: 'Awaiting client', filters: { status: 'For Client Review' } },
]

export default function MyWorkPage() {
  const location = useLocation()
  const [params, setParams] = useSearchParams()
  const listStart = useRef(null)
  const query = myWorkQueryFromParams(params)
  const { data, summary, companyToday, loading, error, refreshError, reload, refresh } = useMyWorkData(query)
  const returnedPage = data?.page
  function change(key, value) {
    if (key === 'page') listStart.current?.focus()
    setParams((current) => myWorkParamsAfter(current, key, value), { replace: true })
  }

  // Overview counts always cover the employee's full workload.
  function showOverview(filters = {}) {
    const next = new URLSearchParams(filters)
    if (query.pageSize !== 10) next.set('size', query.pageSize)
    setParams(next, { replace: true })
  }

  useEffect(() => {
    if (returnedPage && returnedPage !== query.page) {
      setParams((current) => myWorkParamsAfter(current, 'page', returnedPage), { replace: true })
    }
  }, [returnedPage, query.page, setParams])

  return (
    <section aria-labelledby="my-work-title">
      <div className="flex items-center justify-between gap-3">
        <h1 id="my-work-title" className="text-2xl font-semibold tracking-tight sm:text-3xl">My Work</h1>
        <Button variant="outline" className="bg-card" onClick={reload} disabled={loading} aria-label="Reload assignments">
          <RefreshCw className="size-4" aria-hidden="true" />Refresh
        </Button>
      </div>
      <CompanyDateStatus companyToday={companyToday} />
      {refreshError && (
        <div role="alert" className="mt-4 flex flex-wrap items-center gap-3 rounded-lg border p-3 text-sm">
          <p>Assignments could not be refreshed. Counts and deadlines reflect the last successful update. {refreshError}</p>
          <Button variant="outline" onClick={refresh}>Retry refresh</Button>
        </div>
      )}
      <div role="group" aria-label="Your unfinished work overview" aria-busy={loading} className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-4 sm:gap-3">
        {metrics.map(({ key, label, filters, tone }) => {
          const selected = !query.search && !query.workstream && !query.priority
            && query.deadline === (filters.deadline ?? 'all') && query.status === (filters.status ?? 'pending')
          const value = summary?.[key]
          return (
            <button
              key={key} type="button" aria-pressed={selected} aria-describedby="overview-help" onClick={() => showOverview(filters)}
              className={cn('flex flex-col items-start gap-1.5 rounded-xl border bg-card px-4 py-3 text-left transition-colors hover:border-primary/60 focus-visible:outline-2 focus-visible:outline-ring sm:px-5 sm:py-4', selected && 'border-primary bg-primary/5')}
            >
              <span className={cn('text-xs font-medium text-muted-foreground sm:text-sm', selected && 'text-primary')}>{label}</span>
              <span data-my-work-count={key} className={cn('text-2xl font-semibold tabular-nums', value > 0 && tone)}>{value ?? '—'}</span>
            </button>
          )
        })}
      </div>
      <p id="overview-help" className="mt-2 text-xs leading-relaxed text-muted-foreground">
        Select a total to see those assignments across all workstreams and clear other filters.
      </p>
      <MyWorkFilters query={query} onChange={change} onClear={() => showOverview()} />
      <div ref={listStart} tabIndex={-1} className="outline-none">
        <ListRange pagination={data} name="assignments" sizeId="my-work-page-size" size={query.pageSize} onChange={change} />
      </div>
      {loading && <ProjectState loading title="Loading your assignments…" />}
      {error && (
        <ProjectState error title="Unable to load My Work">
          {error}
          <div className="mt-4"><Button variant="outline" onClick={reload}>Try again</Button></div>
        </ProjectState>
      )}
      {data?.items.length === 0 && (
        <ProjectState title="No matching assignments">
          Try a different filter, or open Projects to see unassigned work and team assignments.
        </ProjectState>
      )}
      {data?.items.length > 0 && (
        <>
          <MyWorkList items={data.items} returnPath={location.pathname + location.search} />
          <ListPagination label="My Work pages" pagination={data} onChange={change} />
        </>
      )}
    </section>
  )
}
