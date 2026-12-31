import { useState } from 'react'
import { Archive, ArrowLeft, ChevronDown, Pencil, RefreshCw } from 'lucide-react'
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
  return <ProjectDetail key={projectId} projectId={projectId} />
}

function ProjectDetail({ projectId }) {
  const { search, state } = useLocation()
  const { roles } = useAuth()
  const [showWorkstreams, setShowWorkstreams] = useState(() => !hasAdminRole(roles))
  const back = returnLink(state, search, roles)
  const { data: project, loading, error, reload, companyToday, clockError, refreshCompanyDate } = useProjectData(projectId)
  const [dialog, setDialog] = useState(null)
  const [lastEdited, setLastEdited] = useState(null)
  const [notice, setNotice] = useState(null)
  const [activityRevision, setActivityRevision] = useState(0)
  const revisions = useRevisionData(projectId)
  const conceptApproved = project?.work_items.some(item => item.workstream_type === 'cp' && ['Done', 'Not Needed'].includes(item.status))

  function saved(result) {
    const message = dialog === 'edit' ? 'Project updated.' : result.archived_at ? 'Project archived.' : 'Project restored.'
    setDialog(null)
    setNotice({ message })
    reload()
  }

  function revisionSaved(stream) {
    setLastEdited(stream.type)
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
                <span>Updated {formatUpdatedAt(project.last_activity_at ?? project.updated_at)}</span>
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
          {project.needsWorkflowUpgrade
            ? <p role="alert" className="mt-4 text-sm text-amber-800 dark:text-amber-300">Database update 015 is pending. BP follow-ups may be incomplete and archived jobs still reserve their schedules. Check with your project manager before closing or archiving work.</p>
            : <ProjectWorkflowSummary workflow={project.workflow} />}

          <h2 className="mt-6">
            <button type="button" aria-expanded={showWorkstreams} aria-controls="project-workstreams"
              onClick={() => setShowWorkstreams(visible => !visible)}
              className="flex min-h-11 w-full items-center justify-between gap-3 rounded-md text-left focus-visible:outline-2 focus-visible:outline-ring">
              <span className="text-lg font-semibold tracking-tight">Workstreams</span>
              <span className="inline-flex items-center gap-1 text-sm font-medium text-primary">
                {showWorkstreams ? 'Hide' : 'Show'}
                <ChevronDown aria-hidden="true" className={`size-4 ${showWorkstreams ? 'rotate-180' : ''}`} />
              </span>
            </button>
          </h2>
          <div id="project-workstreams" hidden={!showWorkstreams}>
            <p className="mb-3 text-xs text-muted-foreground">Deadlines in Tennessee time (CT)</p>
            {revisions.loading && <p role="status" className="mb-4 text-sm text-muted-foreground">Loading revision history…</p>}
            {revisions.error && <div role="alert" className="mb-4 rounded-md border p-3 text-sm">{revisions.error}<Button variant="outline" className="mt-2 block" onClick={revisions.reload}>Retry revision history</Button></div>}
            <div className="@container divide-y rounded-xl border bg-card">
              <div aria-hidden="true" className="hidden grid-cols-[1.2fr_1fr_1fr_1fr_0.64fr_15rem] gap-3 bg-muted/60 px-4 py-3 text-xs font-medium text-muted-foreground @min-[58rem]:grid">
                <span>Workstream</span><span>Status</span><span>Assigned to</span><span>Deadline (CT)</span><span>Priority</span><span className="text-right">Actions</span>
              </div>
              {WORKSTREAMS.map(stream => (
                <WorkstreamPanel key={stream.type} stream={stream} item={project.work_items.find(item => item.workstream_type === stream.type)}
                  selected={(lastEdited ?? state?.workstream) === stream.type} conceptApproved={conceptApproved} projectName={project.client_name}
                  revisions={revisions} onRevisionSaved={() => revisionSaved(stream)} onWorknoteAdded={worknoteAdded}
                  onUpdated={refreshed => { setLastEdited(stream.type); setNotice({ message: refreshed ? 'Saved project reloaded.' : `${stream.label} updated.` }); reload(); revisions.reload() }} />
              ))}
            </div>
          </div>
          <ActivityTimeline key={project.id} projectId={project.id} revision={activityRevision} />
          {dialog === 'edit' && <ProjectFormDialog project={project} onSaved={saved} onClose={() => setDialog(null)} />}
          {dialog === 'archive' && <ArchiveProjectDialog project={project} onSaved={saved} onClose={() => setDialog(null)} />}
        </>
      )}
    </section>
  )
}
