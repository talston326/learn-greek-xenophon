# Follow-up release-review checklist

- [x] Verify original patch/source/artifact integrity and exact reconstruction.
- [x] Compare every guarded field and the wider production content inventories.
- [x] Compare all 48 public lesson responses and seven captured static assets.
- [x] Identify canonical checkout applicability issue; prepare and validate a separate canonical-based patch without altering the checkout.
- [x] Preserve existing canonical source additions, authoring commands and historical migration entry.
- [x] Apply the exact migrations only to an isolated Neon branch.
- [x] Verify all content values, archived versions, stable fields and learner-record fingerprints.
- [x] Test repeat application and late-conflict atomic rollback.
- [x] Run the database-dependent reading-translation API integration test on the isolated branch and verify cleanup.
- [x] Assemble all 48 actual branch-backed lesson responses; verify private reference stripping and correction fields.
- [x] Explain hand-built fixture differences and validate rendered pages against real branch output.
- [x] Verify production still has no new column or correction archives.
- [x] Remove temporary credentials; preserve original release evidence.
- [ ] Apply/commit/merge the canonical-based candidate after source integration approval.
- [ ] Finish open linguistic/audio review or record an explicit limited-release disposition.
- [ ] Obtain deployment/production-write approval; recheck drift immediately before the release.
- [ ] Perform the approved release and verify production afterward.
