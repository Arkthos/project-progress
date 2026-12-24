# Updating the public progress snapshot

Read `data/progress.json` and this guide before an update. Keep the current JSON schema and preserve the stable project, stage, package and experiment-milestone IDs.

The owner authorizes publishing curated summaries of roadmap state, work-package status, completed work and blockers from the CodexArcanum, CaseMate (including Mystra and Vecna), and SparkForge repositories. Public summaries exclude raw logs, private source code, credentials, personal information, host paths, process identifiers and internal organization or tenant details. Preserve evidence scope when summarizing validation. Keep the report recipient in the private scheduled task configuration.

## Sources

Use the [roadmap](ROADMAP.md) to separate the editorial review, local checks and publication decision. On each review, resolve the current revision of every source afresh. The following starting points describe the December 23 development snapshot.

| Question | Compare |
| --- | --- |
| What counts as a release? | CodexArcanum main owns the release. Cite the development comparison guide separately. |
| Which work is active? | Use the SparkForge integration backlog and checkpoint together. Inspect the open draft separately before reporting any adoption. |
| Did the source or the story change? | Keep CaseMate main for totals, CM-067 for producer milestones and the editorial branch for CM-069 and fictional case exercises. A development correction does not remove a main-branch warning. |
| What does package readiness establish? | Attribute Vecna package readiness to the owner. Use the roadmap and work packages for formal counts. Independent review, delivery and acceptance each need separate evidence. |

### Authoritative records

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

Use Python 3.9 or newer. From the repository root, check the saved snapshot and
run the regression tests. The checks stay active when Python optimizations are on.

```sh
python -B validate_snapshot.py
python -B -O validate_snapshot.py
python -B -m unittest discover -p test_validate_snapshot.py
node --check app.js
node --test test_disclosures.js
```

Before replacing the saved snapshot, check a candidate on standard input.
In a shell with input redirection, use `python -B validate_snapshot.py - < candidate.json`.
Keep drafts outside the published tree. This command reads the candidate once.
It never edits the snapshot, contacts a source repository or publishes a change.

| Result | What to do |
| --- | --- |
| Nonzero exit | Keep the last verified snapshot. Inspect the reported field or scope and correct the candidate against the reviewed sources. |
| CM-070 and Vecna differ | Verify both revision links and their scope. Use the same roadmap for the same claim. Keep distinct evidence if justified and describe why. |
| Dependency cycle warning on standard error | Each arrow means the item on the left depends on the one on the right. Check the chain against the source and flag it for the source owner. Never remove an edge just to clear the warning. The validator reports one cycle per affected graph. |
| Successful exit | Reconcile the printed counts with the reviewed records. Check every summary for evidence and public suitability before publication. |

The two primary links must name the expected project files at
`source_revision`. Each draft needs its own exact file link and can use
an independently reviewed revision of CaseMate. CM-069 links to
`docs/MYSTRA_EDITORIAL_BRIEF.md` and CM-070 to
`docs/experiments/vecna/ROADMAP.md`. Supplemental links may cite other reviewed
revisions and repositories in this portfolio. All use exact GitHub file
links. The checker tests their form offline. Confirm the files exist and
support the summaries during source review.

The validator checks the current public identifiers and known CaseMate status
mappings. It counts packages using the browser's `counted` flag. It keeps
nested steps separate. Only CM-069 and CM-070 are excluded from package
totals, and both must explicitly set `counted` to `false`.
When a verified scope change adds or retires IDs, changes the
source layout or brings a draft into the main backlog, review the scope
definitions and their tests with the source change. A reporting edit by
itself cannot establish that transition.

### Roadmap interaction checks

The page remembers each project's open stages and packages while the page
is loaded. Changes made while searching or filtering affect only the visible
results. Clearing both filters brings back the full view as the reader left
it. Switching projects clears the filters. Reloading clears these choices.

Run `node --test test_disclosures.js` with Node.js 18 or newer for a local
check of the page's event handlers against the saved snapshot. It uses
in-memory elements and requires no browser or external packages.

For a separate browser check, serve the repository root with
`python -m http.server 8000 --bind 127.0.0.1` and open
`http://127.0.0.1:8000/`. Test at desktop width and at 320 and 360 CSS
pixels. For a fully local review, block off-site requests including web
fonts and leave source links unopened.

1. When the snapshot has loaded, use Tab and Enter on **Skip to roadmap**.
   Confirm focus reaches the roadmap, then Tab to the project controls. Choose
   SparkForge and check that the selected button and focus remain visible.
2. Activate **Collapse all**. Search for `WP-180`. Only its stage and package
   should open. Clear the search and confirm all stages are closed.
3. Activate **Expand all**, choose **Completed**, and search for a nonexistent
   ID. Check the empty message. Clear the search and choose **All statuses**.
   The nine stages and 50 packages should be open again.
4. Collapse everything, then open P1 and WP-110 using Space or Enter.
   Visit CaseMate, collapse its stages and return. Check that SparkForge
   still has P1 and WP-110 open. Search for `VWP-12` in Vecna and confirm
   its parent package opens.
5. Use Shift+Tab to revisit the controls. Check visible focus, readable
   titles and status labels, and absence of horizontal page scrolling
   with every project expanded. Record the browser and viewport tested.
6. In a disposable copy only, test an unavailable snapshot and one with an
   unrenderable project. Check that the page offers Reload, shows no freshness
   claim and keeps **Skip to roadmap** out of the tab order. Restore the original
   file before reloading.
