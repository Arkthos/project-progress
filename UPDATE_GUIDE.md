# Updating the public progress snapshot

Read `data/progress.json` and this guide before an update. Keep the current JSON schema and preserve the stable project, stage, package and experiment-milestone IDs.

The owner authorizes publishing curated summaries of roadmap state, work-package status, completed work and blockers from the CodexArcanum, CaseMate (including Mystra and Vecna), and SparkForge repositories. Public summaries exclude raw logs, private source code, credentials, personal information, host paths, process identifiers and internal organization or tenant details. Preserve evidence scope when summarizing validation. Keep the report recipient in the private scheduled task configuration.

## Sources

- SparkForge — discover the active development head through PR #1 and current coordination records. Read `docs/IMPLEMENTATION_BACKLOG.csv`, `docs/ROADMAP.md`, `docs/EXECUTIVE_STATUS.md` and the current checkpoint on that exact head. The backlog owns package status. A PR description may be stale.
- CaseMate — read the current default branch, `docs/IMPLEMENTATION_BACKLOG.csv`, `docs/ROADMAP.md` and `docs/experiments/cm067/state.json` or its generated roadmap/snapshot. Read relevant current open work before describing new progress. Main and unmerged branch work have different evidence scopes.

- CodexArcanum — exact current main; read canonical continuity/state.json, ROADMAP.md and FINISH-LINE.md. Preserve all seven CA-P phases, six release deliverables, scope of research/design completion and D5/D6 holds. Check consequential portfolio handoff updates; planning is not adoption.
- Vecna — discover current research/vecna or explicitly identified successor; read exact state.json, generated ROADMAP.md and implementation/WORK_PACKAGES.json under docs/experiments/vecna/. Preserve ten milestone statuses, PRE-A–H, H01–H08 and VWP-00–12 from their authoritative records; distinguish draft_partial, open and not_authorized_to_start. No inferred acceptance, transfer or implementation. Use the current authorized research branch, not an isolated adoption proposal.
- Mystra — inspect the current offline development draft or its explicitly identified successor for CM-067 milestones, and current editorial work separately; retain default-branch backlog counts and distinguish unmerged scope.

## Acropolis boundary

Preserve the owner-directed architecture section in `index.html`: Acropolis is a separate system within the intended CaseMate architecture, containing Savras, Malar, Azuth, Jergal, Oghma, Deneir, Tyr and Aureon, with Vecna planned as an additional component. Their functional descriptions are approved for this dashboard. Acropolis progress is tracked separately; do not infer status or publish Acropolis metrics, internal data or source links. Preserve Mystra’s and Vecna’s existing tracked views. Vecna is shown within Acropolis in the target architecture, but its current development roadmap remains sourced from the existing authorized research branch until an explicit tracking transition is established. TRAP Scout is a Mystra acquisition subfunction. The CaseMate repository backlog is not an Acropolis progress report. Preserve its existing count scope, and do not add the architecture-only components to counts. Keep the snapshot review timestamp unchanged for presentation-only edits.

## Rendering contract

`schema_version` is 1. Top-level fields include `updated_at` (ISO 8601 with timezone), `timezone`, `review_schedule`, `publication_scope` and `projects`.

Each project contains `id`, `name`, `short_name`, `subtitle`, `operating_status`, `unit`, `count_note`, `headline`, `description`, `scope`, `source_revision`, `source_url`, `package_source_url`, `stages`, `events`, `next` and `blockers`.

Each stage has `id`, `title`, `status`, `scope` and `packages`. Each package has `id`, `title`, `status`, `summary` and `depends_on` (array). CaseMate packages retain `recorded_status`. CM-067 also has `steps` with `id`, `title`, `status` and `depends_on`.

Allowed rendered statuses are `done`, `in_progress`, `blocked`, `not_started` and `deferred`. Map CaseMate `proposed` to `not_started`, `partial` to `in_progress` and explicitly validated implementation states to `done` with their fixture/replay/live scope retained in the summary. Experiment milestones and Vecna nested preparation/handoff/implementation items have their own statuses and are excluded from package counts. Keep four project views (codexarcanum, sparkforge, casemate, vecna) and the portfolio relationship descriptions. Projects may include role, relationship, parent_id and supplemental_sources. A package with counted:false is separately tracked and excluded from its project's total; keep CM-069/CM-070 draft items separate until actually merged into the main backlog. CodexArcanum counts scoped phases (including setup); explain six release deliverables separately. Vecna counts formal roadmap milestones, not draft preparation. Preserve recorded_status when mapping source states. Stage state is completed only when every package is complete, otherwise in progress for partial completion/active work, then blocked/deferred/planned as appropriate. Preserve more specific source evidence over these display defaults.

Counts are computed from package arrays in the browser. Reconcile descriptive counts in `scope` when packages change. The page marks the last successful snapshot stale after 30 hours. Update the review timestamp only after all four project-view source reviews succeed. If any required source is inaccessible, retain the last snapshot and report the failed review without inventing progress.

## Publication procedure

1. Resolve exact source revisions and read their current records. Distinguish implementation, scoped tests, combined acceptance and operational release.
2. Compare the prior snapshot. Update only factual changes, add concise dated progress events, and keep the most recent 20 events per project. Preserve reversals and failed/interrupted outcomes when relevant.
3. Review all text for public suitability, evidence support and source scope. Validate JSON, unique IDs, known statuses, dependency arrays, timestamp and package totals. Update exact-revision source links.
4. Replace `data/progress.json` on `main` using its fresh blob SHA. Handle a conflict by rereading and reconciling. Verify the commit and check the live Pages snapshot. The GitHub file history retains previous daily snapshots.
5. Send the privately configured report only after the outcome is known. State completed work, changes, current focus, blockers and next steps. Include the dashboard link and verification time. On a no-change day, say no material progress was recorded. On a publication failure, disclose that the live dashboard remains at its previous snapshot.

Read-only source review and dashboard publication are the authorized task. Preserve public-safe curated scope, never expose private implementation or source-record contents; no new data disclosure beyond the authorized summaries. Preserve the owner's pause on Mystra research execution. Keep product tests, paid inference, repository source changes and workflow activation outside this reporting task.

## Local checks

Run `python validate_snapshot.py` and `node --check app.js`. Serve the directory using `python -m http.server 8000` to inspect it in a browser. Check project switching, search, status filters, expand/collapse controls and narrow-screen layout.
