import { useEffect, useRef, useState } from 'react'
import { Plus, RefreshCw, Users } from 'lucide-react'
import { useLocation, useNavigate, useSearchParams } from 'react-router'
import { Button } from '@/components/ui/button'
import CompanyDateStatus from '@/components/projects/CompanyDateStatus'
import ProjectFormDialog from '@/components/projects/ProjectFormDialog'
import ProjectState from '@/components/projects/ProjectState'
import DashboardSummaryCard from '@/components/dashboard/DashboardSummaryCard'
import DashboardWorkList from '@/components/dashboard/DashboardWorkList'
import DashboardCharts from '@/components/dashboard/DashboardCharts'
import { useAuth } from '@/features/auth/useAuth'
import { hasAdminRole } from '@/features/auth/dashboardPreference'
import { useDashboardData } from '@/features/dashboard/useDashboardData'
import { DASHBOARD_WORKSTREAMS } from '@/features/dashboard/createDashboardService'
import { dashboardParamsAfter, dashboardViewFromParams } from '@/features/dashboard/dashboardView'
import { formatDeadline, WORKSTREAMS } from '@/features/projects/projectModel'
import { cn } from '@/lib/utils'

const streams = DASHBOARD_WORKSTREAMS.map(type => WORKSTREAMS.find(stream => stream.type === type))

export default function DashboardPage() {
  const { roles } = useAuth()
  const [params, setParams] = useSearchParams()
  const { pathname, search, state, key } = useLocation()
  const navigate = useNavigate()
  const [creating, setCreating] = useState(false)
  const listRegion = useRef(null)
  const revealList = useRef(state?.showList === true)
  const view = dashboardViewFromParams(params, roles)
  const { data, cards, companyToday, loading, error, refreshError, reload, refresh } = useDashboardData(view)
  const selected = streams.find(stream => stream.type === view.workstream)
  const returnedPage = data?.list?.page

  function change(action) {
    setParams(dashboardParamsAfter(params, view, action), { replace: true })
  }

  function drill(workstream, filter) {
    revealList.current = true
    change({ type: 'drill', workstream, filter })
  }

  function select(workstream) {
    revealList.current = view.workstream !== workstream && window.matchMedia('(max-width: 767px)').matches
    change({ type: 'select', workstream })
  }

  useEffect(() => {
    if (returnedPage && returnedPage !== view.page) {
      setParams(current => dashboardParamsAfter(current, dashboardViewFromParams(current, roles), {
        type: 'page', value: returnedPage,
      }), { replace: true })
    }
  }, [returnedPage, view.page, roles, setParams])

  useEffect(() => {
    if (revealList.current && selected && (cards || error)) {
      revealList.current = false
      listRegion.current.focus({ preventScroll: true })
      listRegion.current.scrollIntoView({ block: 'start' })
    }
  }, [selected, cards, error, key])

  return (
    <section aria-labelledby="dashboard-title">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 id="dashboard-title" className="text-2xl font-semibold tracking-tight sm:text-3xl">Dashboard</h1>
        <div className="flex items-center gap-2">
          <Button variant="outline" onClick={reload} disabled={loading} aria-label="Reload dashboard" title="Refresh dashboard" className="size-9 p-0">
            <RefreshCw className={cn('size-4', loading && 'motion-safe:animate-spin')} aria-hidden="true" />
          </Button>
          <Button onClick={() => setCreating(true)} className="px-3 sm:px-4"><Plus className="size-4" aria-hidden="true" />New project</Button>
        </div>
      </div>
      <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-3">
        <CompanyDateStatus companyToday={companyToday} />
        {hasAdminRole(roles) ? (
          <span className="mt-1.5 hidden items-center gap-2 border-l pl-4 text-sm text-muted-foreground sm:flex"><Users className="size-4" aria-hidden="true" />All Team</span>
        ) : (
          <div className="flex rounded-lg border bg-card p-1 sm:ml-auto" role="group" aria-label="Dashboard scope">
            {[['team', 'All Team'], ['mine', 'My Work']].map(([value, label]) => (
              <Button key={value} variant={view.scope === value ? 'default' : 'ghost'} className="h-8 px-3"
                aria-pressed={view.scope === value} onClick={() => change({ type: 'scope', value })}>{label}</Button>
            ))}
          </div>
        )}
      </div>
      {refreshError && (
        <div role="alert" className="mt-4 flex flex-wrap items-center gap-3 rounded-lg border bg-card p-3 text-sm">
          <p>Refresh failed. Showing the last verified counts for {formatDeadline(companyToday)}. {refreshError}</p>
          <Button variant="outline" onClick={refresh}>Retry refresh</Button>
        </div>
      )}
      <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4 xl:gap-4" role="group" aria-label="Workstream summaries" aria-busy={loading && !cards}>
        {streams.map(stream => (
          <DashboardSummaryCard key={stream.type} stream={stream} summary={cards?.find(card => card.workstream_type === stream.type)}
            selected={view.workstream === stream.type} onSelect={() => select(stream.type)} />
        ))}
      </div>
      <div id="dashboard-workstream-list" ref={listRegion} tabIndex={-1} className="scroll-mt-4 outline-none">
        {error && (
          <ProjectState error title="Unable to load dashboard">
            {error}<div className="mt-4"><Button variant="outline" onClick={reload}>Try again</Button></div>
          </ProjectState>
        )}
        {loading && !cards && <div role="status" className="mt-5 h-72 rounded-xl border bg-card p-5 text-sm text-muted-foreground motion-safe:animate-pulse">Loading dashboard…</div>}
        {selected && cards && (
          <DashboardWorkList stream={selected} list={data?.list} summary={cards.find(card => card.workstream_type === selected.type)}
            filter={view.filter} scope={view.scope} returnPath={pathname + search}
            onFilter={value => change({ type: 'filter', value })}
            onPage={value => { revealList.current = true; change({ type: 'page', value }) }}
            onClose={() => {
              document.querySelector(`[data-workstream-card="${selected.type}"]`)?.focus()
              select(selected.type)
            }} />
        )}
      </div>
      {cards && <DashboardCharts cards={cards} streams={streams} scope={view.scope} onDrill={drill} />}
      {creating && (
        <ProjectFormDialog onClose={() => setCreating(false)}
          onSaved={project => navigate(`/projects/${project.id}`, { state: { dashboardReturn: pathname + search } })} />
      )}
    </section>
  )
}
