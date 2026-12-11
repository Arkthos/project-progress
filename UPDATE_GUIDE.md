# Updating the public progress snapshot

Read `data/progress.json` and this guide before an update. Keep the current JSON schema and preserve the stable project, stage, package and experiment-milestone IDs.

The owner authorizes publishing curated summaries of roadmap state, work-package status, completed work and blockers from the CaseMate and SparkForge repositories. Public summaries exclude raw logs, private source code, credentials, personal information, host paths, process identifiers and internal organization or tenant details. Preserve evidence scope when summarizing validation. Keep the report recipient in the private scheduled task configuration.

## Sources

- SparkForge — discover the active development head through PR #1 and current coordination records. Read `docs/IMPLEMENTATION_BACKLOG.csv`, `docs/ROADMAP.md`, `docs/EXECUTIVE_STATUS.md` and the current checkpoint on that exact head. The backlog owns package status. A PR description may be stale.
- CaseMate — read the current default branch, `docs/IMPLEMENTATION_BACKLOG.csv`, `docs/ROADMAP.md` and `docs/experiments/cm067/state.json` or its generated roadmap/snapshot. Read relevant current open work before describing new progress. Main and unmerged branch work have different evidence scopes.

## Rendering contract

`schema_version` is 1. Top-level fields include `updated_at` (ISO 8601 with timezone), `timezone`, `review_schedule`, `publication_scope` and `projects`.

Each project contains `id`, `name`, `short_name`, `subtitle`, `operating_status`, `unit`, `count_note`, `headline`, `description`, `scope`, `source_revision`, `source_url`, `package_source_url`, `stages`, `events`, `next` and `blockers`.

Each stage has `id`, `title`, `status`, `scope` and `packages`. Each package has `id`, `title`, `status`, `summary` and `depends_on` (array). CaseMate packages retain `recorded_status`. CM-067 also has `steps` with `id`, `title`, `status` and `depends_on`.

Allowed rendered statuses are `done`, `in_progress`, `blocked`, `not_started` and `deferred`. Map CaseMate `proposed` to `not_started`, `partial` to `in_progress` and explicitly validated implementation states to `done` with their fixture/replay/live scope retained in the summary. Experiment milestones have their own statuses and are excluded from package counts. Stage state is completed only when every package is complete, otherwise in progress for partial completion/active work, then blocked/deferred/planned as appropriate. Preserve more specific source evidence over these display defaults.

Counts are computed from package arrays in the browser. Reconcile descriptive counts in `scope` when packages change. The page marks the last successful snapshot stale after 30 hours. Update the review timestamp only after both source reviews succeed. If a source is inaccessible, retain the last snapshot and report the failed review without inventing progress.

## Publication procedure

1. Resolve exact source revisions and read their current records. Distinguish implementation, scoped tests, combined acceptance and operational release.
2. Compare the prior snapshot. Update only factual changes, add concise dated progress events, and keep the most recent 20 events per project. Preserve reversals and failed/interrupted outcomes when relevant.
3. Review all text for public suitability, evidence support and source scope. Validate JSON, unique IDs, known statuses, dependency arrays, timestamp and package totals. Update exact-revision source links.
4. Replace `data/progress.json` on `main` using its fresh blob SHA. Handle a conflict by rereading and reconciling. Verify the commit and check the live Pages snapshot. The GitHub file history retains previous daily snapshots.
5. Send the privately configured report only after the outcome is known. State completed work, changes, current focus, blockers and next steps. Include the dashboard link and verification time. On a no-change day, say no material progress was recorded. On a publication failure, disclose that the live dashboard remains at its previous snapshot.

Read-only source review and dashboard publication are the authorized task. Preserve the owner's pause on Mystra research execution. Keep product tests, paid inference, repository source changes and workflow activation outside this reporting task.

## Local checks

Run `python validate_snapshot.py` and `node --check app.js`. Serve the directory using `python -m http.server 8000` to inspect it in a browser. Check project switching, search, status filters, expand/collapse controls and narrow-screen layout.
