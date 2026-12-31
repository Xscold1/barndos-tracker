# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Barndos project managers and employees who handle quotations, concept plans, blueprints, kitchen plans, or takeoffs. PMs coordinate team workload and handoffs. Staff track their assignments, update work across departments, and record changes for teammates. Employees can cover more than one workstream.

## Product Purpose

Barndos Project Tracker replaces spreadsheet-like coordination with a shared record of each client project. The team can see who owns the next action, what is due on the Tennessee calendar, which work is awaiting a client, and which downstream deliverables need review after a blueprint revision.

## Positioning

One client project can carry several independent work items at once. Each workstream has its own status, assignee, deadline, priority, and revision. Kitchen Plan and Takeoffs also track the Blueprint revision they used and the latest one they reviewed, so staff can assess impact while keeping independent work moving.

## Operating Context

- The Dashboard summarizes team drafting work by workstream. Role preferences shape the default view. Projects is the shared record for search, filtering, edits, and history. My Work brings an employee’s assignments together across all five workstreams and is available to drafting and quotation staff in the current app.
- Quotation and Concept Plan are part of intake. Concept Plan and Blueprint can cycle through drafting, client review, and revisions. Blueprint, Kitchen Plan, and Takeoffs can progress in parallel after Concept Plan approval.
- Employees may work outside Tennessee. Drafting deadlines are date-only and follow `America/Chicago` through daylight saving changes. Client review is unfinished work and is excluded from drafting overdue counts.

## Capabilities and Constraints

- Access requires an active employee account. Authenticated employees can edit projects, assign work, and update any department. Roles shape dashboard and navigation preferences while editing rights are shared.
- An unassigned item has no deadline. High priority can be shared. A database rule blocks duplicate active queue positions for the same employee and Tennessee deadline and identifies the conflicting work. Other active work due that day prompts a confirmable workload warning.
- Project completion is derived from current workstream status and confirmed scope. All required workstreams must be Done. Optional work and work marked Not Needed do not block completion. Reopening required work changes the derived result.
- Issuing a Blueprint revision records history and flags applicable Kitchen Plan and Takeoffs work for review. Each keeps its own revision, BP reference, and drafting status until staff make an explicit update.
- Worknotes can be added independently of assignment edits. Activity records preserve who changed important fields, when, and what changed. Archived projects retain their history.
- Notification delivery, reminders, and AI features are outside the MVP.
- Open PM decisions include Quotation’s required scope, final sign-off for Done, what operational action constitutes formal BP issuance, whether same-day workload acknowledgement must include a note, whether any deadlines require a precise time, and future account-management restrictions.

## Brand Commitments

Barndos Project Tracker is the internal product name. Use the team’s workstream terms consistently, including Concept Plan (CP), Blueprint (BP), Kitchen Plan (KP), and Takeoffs. Label deadlines as Tennessee time (CT).

## Evidence on Hand

- [Project context](docs/PROJECT_CONTEXT.md) records the operating workflow and PM decisions.
- [MVP requirements](docs/MVP_REQUIREMENTS.md) define acceptance criteria and the client walkthrough.
- [Development progress](docs/PROGRESS.md) records implementation and verification status.

## Product Principles

1. Make ownership, status, and the next deadline easy to find during daily coordination.
2. Keep independent workstreams visible so staff can continue parallel work and assess upstream changes.
3. Use the same Tennessee deadline rules for every employee and distinguish client waiting from drafting urgency.
4. Support shared editing with clear scheduling feedback and a traceable record of changes.
