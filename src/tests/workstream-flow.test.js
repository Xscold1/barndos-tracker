import test from 'node:test'
import assert from 'node:assert/strict'
import { WORKSTREAMS, deriveProjectWorkflow, planningLabel } from '../features/projects/projectModel.js'
import { progressActions } from '../features/work-items/workflowModel.js'
import { createRevisionService } from '../features/revisions/createRevisionService.js'
import { createProjectService } from '../features/projects/createProjectService.js'

const id = '10000000-0000-4000-8000-000000000001'

test('a missing followups column permits a clearly marked legacy read during migration', async () => {
  const client = { from: () => ({ select: columns => ({ eq: () => ({
    maybeSingle: async () => columns.includes('followups')
      ? { error: { code: '42703', message: 'column followups does not exist' } }
      : { data: { id, work_items: [] } },
  }) }) }) }
  const project = await createProjectService(client).getProject(id)
  assert.equal(project.needsWorkflowUpgrade, true)
  assert.equal(project.id, id)
})

test('planning labels guide early work without changing actual status', () => {
  const item = { workstream_type: 'bp', status: 'Waiting' }
  assert.equal(planningLabel(item, false), 'Planned')
  assert.equal(planningLabel(item, true), 'Ready to schedule')
  for (const change of [{ assignee_id: id }, { status: 'In Progress' }, { workstream_type: 'cp' }]) {
    assert.equal(planningLabel({ ...item, ...change }, false), null)
  }
})

test('a required follow-up prevents closeout even on a finished drawing', () => {
  const items = WORKSTREAMS.map(({ type }) => ({ workstream_type: type, status: 'Done', required: true }))
  const kitchen = items.find(item => item.workstream_type === 'kitchen')
  kitchen.followups = { reviews: 1, changes: 2 }
  const state = deriveProjectWorkflow(items)
  assert.equal(state.all_required_done, false)
  assert.equal(state.review_count, 1)
  assert.equal(state.change_count, 2)
  assert.equal(state.required_done_count, 5)
  kitchen.required = false
  assert.equal(deriveProjectWorkflow(items).all_required_done, true)
  kitchen.status = 'Not Needed'
  assert.equal(deriveProjectWorkflow(items).change_count, 0)
})

test('progress actions record external handoffs and give a separate response choice', () => {
  assert.equal(progressActions('bp', 'For Review')[0].label, 'Record sent to client')
  assert.deepEqual(progressActions('cp', 'For Client Review').map(a => a.status), ['Revision Requested','Done'])
  assert.deepEqual(progressActions('kitchen','Waiting'), [{ label: 'Start work', status: 'In Progress' }])
  assert.ok(!progressActions('takeoffs','In Progress').some(a => a.status === 'For Client Review'))
})

test('restore sends the reviewed snapshot and only explicit corrections accompany an issue', async () => {
  const calls = []
  const client = { rpc(name, args) {
    calls.push({ name, args })
    return { single: async () => ({ data: { id } }) }
  } }
  const reviewed = [{ item: id, blocked: false }]
  await createProjectService(client).setArchived(id, 3, false, reviewed)
  assert.equal(calls[0].name, 'change_project_archive')
  assert.deepEqual(calls[0].args.p_reviewed, reviewed)
  await createRevisionService(client).issueRevision({ id, row_version: 3 }, {
    confirm_issued: true, revision_label: 'K3', notes: 'Revised counter', based_on_bp_revision_id: id,
    resolutions: [{ id, row_version: 5, notes: 'Do not resubmit' }],
  })
  assert.equal(calls[1].name, 'issue_and_resolve')
  assert.deepEqual(calls[1].args.p_resolutions, [{ id, version: 5 }])
})
