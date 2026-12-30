import { useState } from 'react'
import { Archive, ArrowLeft, Pencil, RefreshCw } from 'lucide-react'
import { Link, useLocation, useParams } from 'react-router'
import { Button } from '@/components/ui/button'
import ProjectState from '@/components/projects/ProjectState'
import WorkstreamPanel from '@/components/projects/WorkstreamPanel'
import { formatUpdatedAt, WORKSTREAMS } from '@/features/projects/projectModel'
import { useProjectData } from '@/features/projects/useProjectData'
import ProjectFormDialog from '@/components/projects/ProjectFormDialog'
import ArchiveProjectDialog from '@/components/projects/ArchiveProjectDialog'
import ProjectFeedback from '@/components/projects/ProjectFeedback'
import CompanyDateStatus from '@/components/projects/CompanyDateStatus'
import ActivityTimeline from '@/components/projects/ActivityTimeline'
import ProjectWorkflowSummary from '@/components/projects/ProjectWorkflowSummary'
import { useRevisionData } from '@/features/revisions/useRevisionData'
import { myWorkReturnPath } from '@/features/my-work/myWorkQuery'
import { dashboardReturnPath } from '@/features/dashboard/dashboardView'
import { useAuth } from '@/features/auth/useAuth'
import { hasAdminRole } from '@/features/auth/dashboardPreference'

function returnLink(state, search, roles) {
  const dashboard = dashboardReturnPath(state?.dashboardReturn)
  if (dashboard) return { to: dashboard, label: 'Back to Dashboard', state: { showList: Boolean(state.workstream) } }
  const myWork = !hasAdminRole(roles) && myWorkReturnPath(state?.myWorkReturn)
  if (myWork) return { to: myWork, label: 'Back to My Work' }
  return { to: `/projects${search}`, label: 'Back to Projects' }
}

export default function ProjectDetailPage() {
  const { projectId } = useParams()
  const { search, state } = useLocation()
  const { roles } = useAuth()
  const back = returnLink(state, search, roles)
  const { data: project, loading, error, reload, companyToday, clockError, refreshCompanyDate } = useProjectData(projectId)
  const [dialog, setDialog] = useState(null)
  const [notice, setNotice] = useState(null)
  const [activityRevision, setActivityRevision] = useState(0)
  const revisions = useRevisionData(projectId)
  const [expanded, setExpanded] = useState(() => WORKSTREAMS.filter(stream => stream.type === state?.workstream).map(stream => stream.type))

  function toggleStream(type) {
    setExpanded(current => current.includes(type) ? current.filter(key => key !== type) : [...current, type])
  }

  function saved(result) {
    const message = dialog === 'edit' ? 'Project updated.' : result.archived_at ? 'Project archived.' : 'Project restored.'
    setDialog(null)
    setNotice({ message })
    reload()
  }

  function revisionSaved(stream) {
    setNotice({ message: `${stream.label} revision record saved.` })
    reload()
    revisions.reload()
  }

  function worknoteAdded(stream) {
    setNotice({ message: `Worknote added to ${stream.label}.` })
    setActivityRevision(value => value + 1)
  }

  return (
    <section aria-label="Project detail">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Button asChild variant="ghost" className="-ml-3 text-muted-foreground">
          <Link to={back.to} state={back.state}><ArrowLeft className="size-4" aria-hidden="true" />{back.label}</Link>
        </Button>
        <CompanyDateStatus companyToday={companyToday} error={clockError} onRetry={refreshCompanyDate} />
      </div>
      <ProjectFeedback notice={notice} onDismiss={() => setNotice(null)} />
      {loading && <ProjectState loading title="Loading project…" />}
      {error && (
        <ProjectState error title="Unable to load project">
          {error}<div className="mt-4"><Button variant="outline" onClick={reload}>Try again</Button></div>
        </ProjectState>
      )}
      {!loading && !error && !project && <ProjectState title="Project not found">Use the back link to choose another project.</ProjectState>}
      {project && (
        <>
          <div className="mt-4 flex flex-wrap items-start justify-between gap-4">
            <div className="min-w-0 flex-1 basis-72">
              <h1 id="project-detail-title" className="text-2xl font-semibold tracking-tight wrap-anywhere sm:text-3xl">{project.client_name}</h1>
              <p className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-sm text-muted-foreground">
                <span className="font-medium wrap-anywhere text-foreground">{project.project_no}</span>
                <span>Updated {formatUpdatedAt(project.updated_at)}</span>
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button variant="outline" size="icon" aria-label="Reload project" title="Reload project" onClick={() => { reload(); revisions.reload() }}>
                <RefreshCw className="size-4" aria-hidden="true" />
              </Button>
              <Button variant="outline" onClick={() => setDialog('archive')} className="px-3 sm:px-4">
                <Archive className="size-4" aria-hidden="true" /><span>{project.archived_at ? 'Restore' : 'Archive'}<span className="max-sm:sr-only"> project</span></span>
              </Button>
              <Button className="px-3 sm:px-4" onClick={() => setDialog('edit')}><Pencil className="size-4" aria-hidden="true" />Edit project</Button>
            </div>
          </div>
          {project.archived_at && <p className="mt-3 text-sm font-medium">Archived {formatUpdatedAt(project.archived_at)}. Workstreams and history are retained.</p>}
          {project.notes && <p className="mt-3 text-sm leading-6 wrap-anywhere whitespace-pre-wrap text-muted-foreground">{project.notes}</p>}
          <ProjectWorkflowSummary workflow={project.workflow} />

          <div className="mt-6 mb-3 flex items-center justify-between gap-3">
            <h2 className="text-lg font-semibold tracking-tight">Workstreams</h2>
            <Button variant="ghost" className="text-primary" onClick={() => setExpanded(expanded.length ? [] : WORKSTREAMS.map(stream => stream.type))}>
              {expanded.length ? 'Collapse all' : 'Expand all'}
            </Button>
          </div>
          {revisions.loading && <p role="status" className="mb-4 text-sm text-muted-foreground">Loading revision history…</p>}
          {revisions.error && <div role="alert" className="mb-4 rounded-md border p-3 text-sm">{revisions.error}<Button variant="outline" className="mt-2 block" onClick={revisions.reload}>Retry revision history</Button></div>}
          <div className="@container divide-y rounded-xl border bg-card">
            <div aria-hidden="true" className="hidden grid-cols-[1.2fr_1.3fr_1.2fr_1.2fr_0.8fr_1rem] gap-3 rounded-t-xl bg-muted/60 px-5 py-3 text-xs font-medium text-muted-foreground @min-[44rem]:grid">
              <span>Workstream</span><span>Status</span><span>Assigned to</span><span>Deadline (CT)</span><span>Revision</span>
            </div>
            {WORKSTREAMS.map(stream => (
              <WorkstreamPanel key={stream.type} stream={stream} item={project.work_items.find(item => item.workstream_type === stream.type)}
                open={expanded.includes(stream.type)} onToggle={() => toggleStream(stream.type)}
                revisions={revisions} onRevisionSaved={() => revisionSaved(stream)} onWorknoteAdded={worknoteAdded}
                onUpdated={() => { setNotice({ message: `${stream.label} updated.` }); reload() }} />
            ))}
          </div>
          <ActivityTimeline key={project.id} projectId={project.id} revision={activityRevision} />
          {dialog === 'edit' && <ProjectFormDialog project={project} onSaved={saved} onClose={() => setDialog(null)} />}
          {dialog === 'archive' && <ArchiveProjectDialog project={project} onSaved={saved} onClose={() => setDialog(null)} />}
        </>
      )}
    </section>
  )
}
