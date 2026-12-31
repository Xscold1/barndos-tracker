# Workstreams on Project Details

Approved design · 31 December 2026 · Implemented locally, awaiting user verification

See the [workflow and database review](WORKFLOW_DATABASE_REVIEW.md) for the approved closeout, BP follow-up, archive and concurrent editing rules. The implementation uses a single side panel for each task and a full-width view on phones.

**Keep the whole job in view while someone updates one piece of it.** A project manager should be able to set an owner and a deadline together. An architect should be able to record what happened without answering scheduling questions. Both tasks start on the same row, and every signed-in employee can do either.

## What changes

Today, the row opens a section. Edit opens another window with status, scope, scheduling, revision and several places to type notes. Even “Send for client review” opens that editor. The label can imply that the tracker sends files. The team sends drawings elsewhere and records the handoff here.

Replace the expanding sections with a stable list. Give each row two clear ways in. **Update** records progress. **Schedule** manages who, when and in what order. Show the current status and schedule beside their actions. The workstream name opens details for notes, revisions, scope and history. Keep the current project identity, completion summary and return link.

### Example at desktop width

Fictional project · Cedar Ridge 1042 · Deadlines in Tennessee time (CT)

| Workstream and revision | Progress | Assigned to | Deadline and order | Priority | Actions |
|---|---|---|---|---|---|
| Quotation | Done | Lee | — | — | Details |
| Concept Plan · C2 | Done | Ana | — | — | Details |
| Blueprint · B | Waiting for client | Sam | Drafting alerts paused | Medium | Record response · Schedule |
| Kitchen Plan · K-3 | In progress · **Review BP B** | Ana | Jan 6 · 2nd | High | Update · Schedule |
| Takeoffs · T-2 | Waiting · **Review BP B** | Unassigned | No deadline | Medium | Update · Assign |

“Assign” opens Schedule with the person field focused. “Record response” opens Update at the client decision. Closed rows offer Reopen in Details. Names look like links, actions have visible labels, and the review prompt is a direct link. Keep rows in the same order after every save. Show saved dates for waiting and closed work in Details.

On a phone, stack the name and revision, status and any review prompt, then the owner, date, order and priority. Keep the two actions together. Use one full-screen task view with the project and workstream in the heading and Save reachable above the keyboard. No sideways scrolling.

## Two everyday tasks

### 1. A project manager schedules Kitchen Plan

1. Choose **Assign**. Search by name or choose **Assign to me**. Anyone on the team can be selected. Show **Assign someone first** beside the unavailable date field.
2. Pick a Tennessee date or leave it open. Keep priority visible. Once a date is set, offer **Order for that day (optional)** with the hint “1 means first.” Several jobs can be High priority.
3. Review a single sentence, for example “Ana · Jan 6 CT · 2nd · High priority.” Choose **Save schedule** once. The same view handles reassignment and rescheduling.

| What happens | What the person sees and can do |
|---|---|
| Another job is due that day | “Ana also has Pine Hill · Blueprint due Jan 6.” List the other work. Offer **Change schedule** or **Confirm and save**. Recheck if details change. |
| The same position is taken | “Ana’s 2nd spot on Jan 6 CT is taken by #1038 Pine Hill · Blueprint.” Keep the draft. Focus the order field and allow changing the order, date or person. No override. |
| Someone removes the owner | “Unassigning Ana will also remove Jan 6 and the 2nd spot.” Require confirmation. Removing only the date also requires confirming removal of an existing position. |

Use the existing server checks on every applicable save, including a return to active drafting. Show any affected scheduling fields in the current task so the user can fix a conflict without starting over.

### 2. An architect records progress

Choose **Update**. Show the current state and the likely next actions in everyday language. Selecting one previews the result. One explicit save records it. A secondary **Other status** path keeps legitimate exceptions available. Never advance another row automatically.

| Current situation | Suggested choice | Result |
|---|---|---|
| Waiting | Start work | In progress |
| In progress | Ready for team review | Internal review |
| Concept Plan or Blueprint sent externally | Record sent to client | Waiting for client |
| Waiting for client | Client requested changes | Revision requested. Capture the reason and show the existing schedule before drafting alerts resume. |
| Waiting for client | Client approved | Preview **Mark done** and save explicitly. |
| Revision requested | Resume work | In progress |
| Work is finished under the team’s existing rules | Mark done | Recalculate project completion. |
| Done or Not Needed | Reopen | Ask why, check scope and the saved schedule, then return to the chosen active state. |

**Record sent to client** shows “Use this after you’ve sent the drawings. This saves the status only.” Waiting for client stays unfinished and outside drafting overdue counts. Internal review still counts toward drafting deadlines. Returning Concept Plan or Blueprint from client review to active drafting requires a reason.

These are display labels over the existing statuses. Preserve Waiting, In Progress, For Review, For Client Review, Revision Requested, Done and Not Needed. Keep **Not Needed** in scope settings with its effect on completion explained. Optional work can still be active. Leave Quotation’s required status open when undecided.

## A Blueprint changes while other work continues

After Concept Plan approval, Blueprint, Kitchen Plan and Takeoffs can run in parallel. Keep the usual sequence as guidance. Avoid a project-wide stepper or new approval locks.

1. **Record issued revision** is a separate action under Blueprint details. Show the previous label, new label, required issue note and affected streams. Require confirmation that the drawing was issued. Explain that this creates a permanent record. Editing a working label or recording a client handoff never issues a revision.
2. Kitchen shows **K-3 · Based on BP A · Review BP B**. Keep its drafting status visible. Open the current issue note directly above “Does BP B change the Kitchen Plan?” Put earlier reviews under History. Show the prompt even when unassigned.
3. **No changes needed** records B as checked. Kitchen stays K-3 based on A. **Changes required** leaves a visible follow-up and offers **Update progress**. Keep **Review not required** as a distinct exception. Each decision requires observations.
4. Takeoffs can later record T-3 based on BP B with its own issue note and confirmation. Recording an issue and deciding a review are separate. An older review never clears a newer prompt.

## Interaction and safeguards

- On desktop, open one anchored task view for Update or Schedule and a side panel for Details. Keep the selected row recognizable. Replace the panel content for subordinate tasks, avoiding stacked dialogs. Keep **Add worknote** at the top of Details. Posting affects only the note history. Separate standing remarks from the dated log.
- From Dashboard or My Work, focus the linked workstream. Preserve the originating filters, page and scroll position on return. Keep project-wide activity and archive controls available.
- After saving, refresh the row, completion and relevant histories. Announce the result and restore focus. On Cancel, discard only after warning about unsaved edits. During save, prevent repeat submission. On a stale edit, show the latest values alongside the draft before reapplying. If a save result is uncertain, check the record before offering retry.
- Both task views start from the full saved workstream and preserve every untouched value. A progress update must never clear an owner, deadline, priority, working revision or remarks. Keep the current version check and record who changed what and when. Reopening required work removes the project’s finished indicator.
- While loading, reserve the list space. Distinguish missing setup from unassigned work. If history fails, offer **Retry history** and keep unrelated tasks usable. Keep the archive label visible. Use text alongside color, keyboard controls, visible focus, 44 px touch targets, and readable labels at 200% zoom.

## How to validate before rollout

Use the existing Barndos visual style. Start with a disposable prototype of the five rows and both task views. Test with at least one architect and one PM, then compare against the current screen using the same fictional project. These are proposed targets, not results.

| Give the participant this task | Pass condition |
|---|---|
| “Who is waiting on the client, and who needs to check BP B?” | Correct answer in 10 seconds without opening any row. |
| “Assign Kitchen to Ana for Jan 6, second in line.” | One task view and one save when clear. Resolve a taken spot and distinguish it from a busy day without coaching. |
| “You emailed the drawings. Record that. The client then asks for a change.” | No expectation of another email. Correct reason and deadline behavior on return to drafting. |
| “Check BP B. Kitchen stays as drawn. Takeoffs needs work.” | Both decisions recorded with the original revisions and bases intact. |
| “Leave a note from your phone and go back to your list.” | No assignment change, no lost filters and no horizontal scroll. |

Record hesitation, errors and time on each task. Revise labels or placement where someone needs help. Before shipping, verify keyboard and phone use, long names, failed saves, simultaneous edits, Tennessee date boundaries, role-independent editing and persistence after reload.

**Delivery order after approval** — first the list, Schedule and Update together, then Details and revision reviews, then the walkthrough and regression checks. Reuse the current work item, activity and revision services. Keep Dashboard, My Work, project search, database policy, notifications and file delivery outside this redesign. Confirm formal sign-off, the definition of an issued BP and any mandatory workload note with the PM before changing those rules.
