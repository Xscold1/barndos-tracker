# Project workflow and database review

31 December 2026 · Approved and implemented locally. The observations below describe the pre-migration baseline. See [current verification and rollout status](PROGRESS.md). Hosted migration and the optional direct-write cutover remain unapplied.

**Keep one project with five independent workstreams.** The biggest gap is knowing what still needs attention. A drafter can finish a drawing and later receive a Blueprint change. Both facts must remain visible. Today a manager can miss the second fact even when using the review filter.

## What the team would experience

| Point in the job | Proposed behavior |
|---|---|
| Inquiry | Start with Quotation and Concept Plan. Show later work as **Planned** when it is waiting on Concept Plan. Let the PM assign people early. |
| Concept Plan approved | Show **Ready to schedule** for waiting Blueprint, Kitchen and Takeoffs. Keep existing assignments and dates. Anyone on the team may start early. Reopening Concept Plan never resets downstream work. |
| Drawings emailed | **Record sent to client** pauses drafting alerts for that item. Record the client response separately. A handoff does not issue a revision. |
| Blueprint B issued | Keep Kitchen K-3 and Takeoffs T-2 intact. Show who needs to check B, including work already marked Done. Show unassigned checks to the PM. |
| Kitchen unaffected, Takeoffs affected | Kitchen stays K-3, based on A, checked against B. Takeoffs shows **Changes required** with a direct action to reopen and schedule. Require the current reopening reason. |
| Revised Takeoffs issued | Offer **This issue addresses BP B** with the relevant open request selected by the user. Link T-3 to that request. Preserve the original decision. Do not clear unrelated requests. |
| Closeout | Show **All required work done · 1 follow-up open** while a decision or correction is outstanding. Avoid an unqualified “Project complete” until the PM agrees on closeout rules. |

These are suggested labels and decisions. The existing statuses, shared employee access and Tennessee deadline rules remain in force.

## What the local database actually did

I built a fresh PostgreSQL 18 database from migrations 001–014 with the repository's fictional seed and local Auth stubs. The following cases used the application’s database functions in transactions that rolled back.

| Reproduction | Observed result | Consequence |
|---|---|---|
| Finish required work, mark Takeoffs Not Needed, then issue BP B | The project matched **All required work done** and **Needs BP review** simultaneously. Takeoffs also received a review. | A finished drawing can need attention. Excluded work can produce unnecessary prompts. |
| Record **Changes Required** on that finished Kitchen Plan | Kitchen remained Done. The project still matched all required done. Kitchen stopped matching the Needs Review filter. Issuing K-3 against B left Changes Required recorded. | The review decision is preserved, but there is no explicit record that a particular correction was delivered. |
| Archive a scheduled CP, then give another job the same person and day | My Work returned zero rows for the archived job. Its exact position still blocked the new job. A different position still generated a workload warning. | Work the PM cannot see in active lists still consumes capacity. This is an explicit existing index policy. |
| Open project remarks, update CP, then save the original remarks form | The project version advanced from 1 to 2. The remarks save was rejected as stale. | Two people doing unrelated jobs can force one another to reload. The stale-write protection itself is valuable. |
| Create a project using the defaults | Four new pending drafting items immediately appeared across the dashboard cards. Quotation scope was unconfirmed. | Pending means unfinished, including work awaiting prerequisites. It cannot tell a PM what is ready to start. |

The existing SQL suites passed because these cases are compatible with the current rules. They expose product decisions and gaps in what the team can see.

## Recommended design

### 1. Fix visibility first, with the existing tables

- Keep `projects` for the client job and `work_items` for each stream’s current owner, status, date, priority, position and working revision. Keep one row per project and type. Keep `revision_history` as the immutable issue record, `revision_impacts` for each BP check, and `activity_logs` for changes and notes.
- Give Project Details and Projects search one shared database summary for required work, unresolved scope, client waiting and open BP checks. Show **Needs review** separately from **Changes required**. Include outstanding older BP issues in Details even after a newer one arrives. Until resolution tracking exists, label past decisions as recorded decisions and avoid claiming a verified open-correction count.
- Use **Planned** and **Ready to schedule** as guidance on waiting, unscheduled downstream work. Give an actual assignment, due date or active status precedence. Keep the dashboard's existing pending definition and layout. If staff need to distinguish a deliberate hold from waiting for CP, confirm that need before adding a stored hold reason.
- Show **Working revision** from the editable item and **Last issued** from the latest issue by issue order. A typed label is never proof that drawings went out.
- Keep **Schedule** and **Update** as separate views. Today's editor submits the full record to `schedule_work_item`. In the first UI pass, merge only the intended changes into the original versioned snapshot. Preserve untouched values and never silently retry a stale save. Both views must handle scheduling warnings when work becomes active.

### 2. Make three targeted database changes after approval

| Priority | Change | Proposed implementation and safeguard |
|---|---|---|
| 1 | Track the outcome of requested BP changes | Extend `revision_impacts` with nullable `resolved_by_revision_id`, `resolved_at` and `resolved_by`. Allow resolution only for Changes Required. Validate that the issue belongs to that exact target work item and project, and that its BP basis addresses the selected request. Require explicit confirmation, append an audit entry and save atomically. Keep the original review outcome. |
| 2 | Release capacity on archive | Retain the historical date, owner and order. Add a server-maintained archive indicator to each work item, synchronized with its parent in the archive transaction. Use it in the unique active-slot index and workload query. Prevent client edits to this indicator. On restore, preview conflicts and allow rescheduling before committing. Never silently move another job or partially restore a project. |
| 3 | Separate project edits from team activity | Add `last_activity_at` for list recency. Advance the project edit version only when its editable metadata or archive state changes. Adjust the metadata trigger and every parent update together. Keep work-item version checks and reject two conflicting remarks edits. Recheck current work and reservations at archive time. |

**Why extend impacts?** Each row already names the BP issue and the affected deliverable. One revised deliverable can address several selected requests. If partial deliveries become common, replace the single resolution link with a small linking table. Avoid introducing a general task system for the current five streams.

**If the PM prefers fewer database changes**, keep archive reservations and label archived blockers explicitly in the conflict and workload messages. Retain the current project version check and preserve draft remarks on reload. Those measures reduce confusion but leave the capacity and editing friction in place.

### 3. Keep the rules consistent across every save

The application already checks employee access, warns about same-day work, rejects duplicate active positions and records changes. Migration 004 also permits direct authenticated project and work-item writes. Later triggers provide fallback audit and some guards. A direct table update does not inherently run the scheduling function’s acknowledgement or expected-version checks.

Before rollout, inventory any import and maintenance clients. Route employee mutations through narrowly scoped functions that call the same scheduling and audit logic, then remove unnecessary direct write grants once those clients are covered. Keep row-level security, cross-department editing and the unique index. Preserve the ability to post a note independently.

### Optional only if the team needs it

The activity timeline records when an employee changed status. If drawings are often logged the next day and the actual handoff time matters, add a `client_review_cycles` record per round with work item, sent date, optional issued revision, response date, outcome and who recorded it. Keep the entry timestamp distinct from the actual event. Allow one open round per item and update status in the same transaction. For simple status tracking, the existing timeline is sufficient.

## Decisions for the PM

| Question | Recommended default |
|---|---|
| Can a job be closed while required corrections or reviews remain open? | Keep the work marked Done where appropriate. Show outstanding follow-ups and withhold an unconditional closeout label. Never auto-reopen drawings. |
| Should Not Needed receive BP checks? | Record Not Required automatically for excluded work, with the reason. When work returns to scope, prompt for the latest applicable BP. Keep unassigned work in scope visible. |
| Should archive free the schedule? | Yes. Review conflicts on restore. |
| Should a later BP replace older unanswered checks? | Keep them visible until someone explicitly resolves or supersedes them with a reason. |
| Should concept approval lock other streams? | No. Guide the normal sequence and allow early work. Keep Quotation scope, final sign-off and formal issue policy explicit PM decisions. |

## Rollout and evidence

1. Prototype the two actions and shared summary first. Compare existing Projects search and detail results against the same sample jobs. Keep dashboard totals unchanged.
2. Rehearse each approved migration separately on a disposable copy. Inventory historical Changes Required decisions and mark them for verification. Never infer completion from revision labels or rewrite existing history. Backfill archive state from the parent and check for mismatches. Preserve existing recency timestamps where historical activity is uncertain.
3. Add regression cases for all five reproductions, plus simultaneous restore and booking, stale responses, reactivating excluded work, two BP issues before a response, and multiple corrections addressed by one issue. Confirm active employees retain shared editing. Keep old reads available until the new summary agrees with verified data.

**Verification performed** — 12 SQL validation suites passed for schema, employee access, projects, work items, deadlines, activity, workflow, scheduling, revisions, project search, dashboard and My Work. All 53 focused JavaScript tests passed across nine related files. The disposable cluster was stopped and removed. Hosted schema, real project records, live Auth, browser usability and the proposed changes were not tested. The local seed contains fictional placeholders. Earlier CSV and account notes in PROGRESS do not establish the hosted database state.

**Source map** — [project context](PROJECT_CONTEXT.md), [MVP requirements](MVP_REQUIREMENTS.md), [UX proposal](WORKSTREAM_UX_PLAN.md), [schema and migrations](../supabase/migrations/), [SQL tests](../supabase/tests/), [project completion logic](../src/features/projects/projectModel.js), [work item saves](../src/features/work-items/createWorkItemService.js). The relevant migrations are 001–005 for structure, membership and creation, 008–010 for scheduling and audit, 011 for issues and reviews, and 012–014 for search and work lists.
