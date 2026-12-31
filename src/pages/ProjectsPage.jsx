import { useEffect, useRef, useState } from 'react'
import { Plus, RefreshCw } from 'lucide-react'
import { useLocation, useSearchParams } from 'react-router'
import { Button } from '@/components/ui/button'
import { ListPagination, ListRange } from '@/components/ui/list-controls'
import ProjectFormDialog from '@/components/projects/ProjectFormDialog'
import ProjectFeedback from '@/components/projects/ProjectFeedback'
import CompanyDateStatus from '@/components/projects/CompanyDateStatus'
import ProjectsTable from '@/components/projects/ProjectsTable'
import ProjectFilters from '@/components/projects/ProjectFilters'
import ProjectState from '@/components/projects/ProjectState'
import { projectQueryFromParams } from '@/features/projects/projectQuery'
import { useProjectData } from '@/features/projects/useProjectData'

export default function ProjectsPage() {
  const [showCreate, setShowCreate] = useState(false)
  const [notice, setNotice] = useState(null)
  const [params, setParams] = useSearchParams()
  const location = useLocation()
  const listStart = useRef(null)
  const query = projectQueryFromParams(params)
  const { data, pagination, loading, error, reload, companyToday, clockError, refreshCompanyDate } = useProjectData(null, { query })
  const returnedPage = !loading && !error ? pagination?.page : null
  useEffect(() => {
    if (returnedPage && returnedPage !== query.page) setParams((current) => {
      const next = new URLSearchParams(current)
      if (returnedPage === 1) next.delete('page')
      else next.set('page', returnedPage)
      return next
    }, { replace: true })
  }, [returnedPage, query.page, setParams])

  function updateFilter(key, value) {
    if (key === 'page') listStart.current?.focus()
    setParams((current) => {
      const next = new URLSearchParams(current)
      if (value) next.set(key, value)
      else next.delete(key)
      if (key !== 'page') next.delete('page')
      if (key === 'assignee' && value) next.delete('unassigned')
      if (key === 'unassigned' && value) next.delete('assignee')
      return next
    }, { replace: true })
  }

  function clearFilters() {
    const next = new URLSearchParams()
    if (query.archive !== 'active') next.set('view', query.archive)
    if (query.pageSize !== 20) next.set('size', query.pageSize)
    setParams(next, { replace: true })
  }

  function created(project) {
    setShowCreate(false)
    setParams({}, { replace: true })
    setNotice({ message: `Project ${project.project_no} created.`, projectId: project.id })
    reload()
  }

  return (
    <section aria-labelledby="projects-title">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 id="projects-title" className="text-2xl font-semibold tracking-tight sm:text-3xl">Projects</h1>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="icon" className="bg-card" onClick={reload} aria-label="Reload projects" title="Reload projects" disabled={loading}>
            <RefreshCw className="size-4" aria-hidden="true" />
          </Button>
          <Button className="px-3 sm:px-4" onClick={() => setShowCreate(true)}>
            <Plus className="size-4" aria-hidden="true" />New project
          </Button>
        </div>
      </div>
      <CompanyDateStatus companyToday={companyToday} error={clockError} onRetry={refreshCompanyDate} />
      <ProjectFeedback notice={notice} onDismiss={() => setNotice(null)} />
      <ProjectFilters query={query} onChange={updateFilter} onClear={clearFilters} />
      <div ref={listStart} tabIndex={-1} className="outline-none">
        <ListRange pagination={pagination} name="projects" sizeId="page-size" size={query.pageSize} onChange={updateFilter} />
      </div>
      {loading && <ProjectState loading title="Loading projects…" />}
      {error && (
        <ProjectState error title="Unable to load projects">
          {error}
          <div className="mt-4"><Button variant="outline" onClick={reload}>Try again</Button></div>
        </ProjectState>
      )}
      {data?.length === 0 && (
        <ProjectState title="No matching projects">
          Try a different search or filter. Use the project menu to include archived projects.
        </ProjectState>
      )}
      {data?.length > 0 && (
        <>
          <ProjectsTable projects={data} search={location.search} query={query} />
          <ListPagination label="Project pages" pagination={pagination} onChange={updateFilter} />
        </>
      )}
      {showCreate && <ProjectFormDialog onSaved={created} onClose={() => setShowCreate(false)} />}
    </section>
  )
}
