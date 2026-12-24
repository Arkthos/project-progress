# Dashboard roadmap

23 December 2026 · [Review procedure](UPDATE_GUIDE.md) · [Candidate data](data/progress.json)

**Decision for the publication owner.** Can someone tell what changed, what is still experimental and what to do next without opening a private link? The development branch is a candidate. Read the live revision separately before considering publication.

## What gets counted

| View | Current evidence | Next comparison |
| --- | --- | --- |
| CodexArcanum | Seven scoped phases, six v1.0 deliverables. C043 on main and C048 guidance in development have different roles. | Check whether readers spot changes in the evidence. Keep development results outside the release total. |
| SparkForge | The integration backlog has 50 packages. Two remain active and 22 have scoped completion. | The first restart exercise kept one charge. Next compare a missing reply with a recorded dispatch and no result. Keep the actual repair loop separate. |
| CaseMate | Main has 66 items. Fictional case exercises and two unmerged drafts add no completions. | Resolve the evidence requirements for case exceptions and check the upstream CM-047 and CM-055 dependency warning. |
| Mystra within CaseMate | Nine intake milestones use the offline producer. The editorial draft has a separate source. | Ask readers to trace a correction to the source. Report intake, candidate review and the brief separately. |
| Vecna | The owner confirmed the C058 package is ready. The ten milestones and 29 nested items retain their recorded status. | Compare how readers assess evidence. Report delivery, formal acceptance and implementation only when each has its own evidence. |

## Small checkpoints

Work on one claim or interaction at a time. Record the starting revision, change, test result and smallest remaining check. Keep failed examples alongside the successful control. On resuming, compare the current revision before repeating work. A checkpoint leaves the public review time and publication decision unchanged.

**24 December · Roadmap keyboard entry.** At `6b391aa`, the skip link was available while its destination was hidden during loading or after a failed render. The candidate enables the link after a successful render and makes the roadmap section a focusable destination outside the normal Tab sequence. The added regression failed on the original HTML. The corrected candidate passed all seven disclosure and keyboard-entry tests on Node.js 24 and all 15 snapshot tests on Python 3.12. The snapshot validation output matched the baseline, including the CaseMate dependency warning. Next confirm actual focus, visible outlines and horizontal scrolling in a browser at 320 and 360 CSS pixels.

**Next dashboard check.** Changing only the CM-070 link in a disposable copy added one warning and left all totals unchanged. The existing CaseMate dependency warning remained visible. A second reader can now try [the keyboard exercise](UPDATE_GUIDE.md#roadmap-interaction-checks) at narrow width. Open SparkForge P1 and WP-110, filter, clear both filters and switch projects. On return, check both selections, visible focus and horizontal scrolling.

## Work in order

1. **Editor.** Compare each reviewed revision with the prior snapshot. Match IDs, statuses, dependencies and count exclusions to the owning record. If an item differs, check whether the two sources describe different branches. Record any unresolved difference and keep the last verified values.
2. **Maintainer.** Run the [offline checks](UPDATE_GUIDE.md#local-checks) on the candidate. Compare the CM-070 link with the Vecna view, then change only that link in a disposable copy. Expect one additional warning, unchanged totals and unchanged input. The CM-069 link remains independent.
3. **Second reader.** Use the [keyboard and narrow-screen checks](UPDATE_GUIDE.md#roadmap-interaction-checks). Record browser, widths, focus, restored choices, overflow and failure behavior. Reject a view that announces freshness after a failed load or loses a selection after clearing filters. Keep the last working interaction available until this comparison passes.
4. **Publication owner.** Review wording, permissions, source movement and the current main snapshot again. Preserve a newer review if one has landed. For an approved publication, compare the saved file and the rendered counts after publication and record the observed result.

## Recovery

Record the candidate and prior revision, changed claims, unchanged totals, any warning and the independent outcome together. A failed review leaves the review time and live snapshot intact. After a bad publication, restore the last verified data through a reviewed follow-up commit, retain intervening changes and confirm the live result. Keep original failures available for the next regression test.
