# Schedule changes to carry into Rally

This is the ongoing handoff ledger requested by John on October 26, 2026. Rally is being developed separately. Every subsequent Schedule change in this chat must add an entry here before completion, including documentation-only changes and fixes. Link this ledger from CURRENT_STATUS.md. Do not claim a change is implemented in Rally until its owner verifies it there.

## How to use this ledger

For each change record behavior, source commit/files, data/API impact, verification, deployment status, and Rally adoption status. Preserve custom input, read-only and permission boundaries, cancellation, print output, and saved data. Port deliberately against Rally's current code; do not blindly overwrite its newer work. Timing experiments remain separate and are not approved for release by this ledger.

## SCH-005 — Production release and verification — December 8, 2026

**Deployed to Roseland Schedule. Rally adoption is pending.** John authorized release of SCH-003, SCH-004 and both database migrations. The production branch `codex/migration-editor-catchup` advanced from `5fb8c8e` to `fdef4bd`. The live workspace served deployment `dpl_8HKnJ3oKwBvSaw597kTr3NoFJ4zw`. [Vercel deployment](https://vercel.com/roseland-pictures/roseland-schedule/8HKnJ3oKwBvSaw597kTr3NoFJ4zw) · [Release CI](https://github.com/Jovestar33/roseland-schedule/actions/runs/48163009792)

- **Release CI.** Both Application and Database and RLS passed for `fdef4bd`, including migration replay, account workflows, schedule saves and recovery. The pull-request-only dependency and secret review job was skipped for the branch push.
- **Database.** Supabase recorded `20261208211425_library_group_drag.sql` and `20261208211433_privileged_step_up.sql`. The live schema had already retired two trial-sync read functions in November. Compatibility commit `85a9774` adds the step-up guard to those functions only on installations where they still exist. Required administration functions remain mandatory. The 835 local database checks passed, followed by 92 targeted checks on a fresh database matching the retired-API layout.
- **Live verification.** Chrome loaded the production sign-in screen. All 30 referenced JavaScript and CSS assets returned successfully. The served client contained the contact, duration, library and step-up changes. On the live database, a transaction exercised an enrolled fictional owner at password assurance. Library reorder, contact save, and schedule save/readback with a 23-minute duration and row contact succeeded. A settings write was denied at password assurance and accepted at second-factor assurance. The fixture rolled back. The end-to-end browser sign-in and authenticator challenge were tested locally with a real test factor, as recorded in SCH-004.
- **Production data.** Counts before and after verification matched at 77 schedules, 23 total templates, and 22 templates in the dedicated Rally hub. The hub held zero schedules. The owner account's existing authenticator remained enrolled, and legacy trial sync remained disabled.
- **Carry into Rally.** Port SCH-003 and SCH-004 using the listed migrations and source commits. Preserve the retired-sync compatibility behavior and run the permission checks against Rally's actual schema. This release changed Roseland Schedule only.

## SCH-004 — Schedule entry, Library ordering and privileged verification — December 8, 2026

**Deployed in SCH-005.** Implementation commit `37c21b6` on `codex/schedule-dec08`. The branch starts at verified production commit `5fb8c8e` and includes the previously pending SCH-003 work in its own commit, `23fd770`. Rally adoption is pending.

- **Contacts.** Row contacts retain a draft across row refreshes. A backdrop tap keeps the editor open. In the shared and schedule contact forms, pressing Enter in a text field leaves the draft in place. The Save or Apply button still uses native form validation. Background workspace access checks refresh the current scope without reopening the current schedule. Preserve these behaviors together with the SCH-003 phone, role, and contact-sheet changes.
- **Duration.** The existing Custom option is first in the shared Duration selector. It uses the existing parser, timing rules and undo operation.
- **Library.** The hosted and classic Library trees use drag handles in place of ordering arrows. Preserve pointer, touch and keyboard controls, editing permissions, and existing schedule ordering. Hosted production and phase drops spanning multiple siblings use the new transactional RPC in `20261208211425_library_group_drag.sql`. It checks the existing permission and version rules on every move and rolls back the entire drop on conflict.
- **Template collection.** The Schedule Library omits Roseland's dedicated template production by its saved ID while it contains no accessible schedules. The separate Templates workflow still owns the collection, template sharing and access. A production with visible schedules stays reachable. When carrying this into Rally, identify the corresponding template collection in its own data.
- **Two-factor verification.** A Platform Super Admin or an owner working in their own organization can sign in and use Library, schedules and contacts at password assurance, including with an existing verified factor. Other users retain their enrollment and organization-role policies. Keep MFA for people, permissions, platform administration and organization settings. Enforce sensitive changes at the database or service boundary, including direct organization updates. Existing recent-code requirements apply to critical operations. Carry `20261208211433_privileged_step_up.sql` together with the workspace and authenticator UI changes so protected actions can prompt for a code and return to the draft.
- **Verification.** The production build, 373 editor tests, 408 platform tests and 835 database checks passed. Browser checks used fictional data at 1280 and 390 pixels. An enrolled owner signed in, saved a contact and a schedule at password assurance, kept a draft on returning from a verification prompt, and successfully used a fresh authenticator code to enter Permissions. Contact drafts survived Enter, backdrop interaction and background refresh. Mouse and emulated touch drops persisted on reload. Keyboard drag also passed.
- **Release scope.** Both migrations were exercised in a disposable local database. On December 8, both migrations were applied to the live Schedule database. The release uses the versions assigned in hosted migration history. The step-up migration also supports the November retirement of the legacy sync APIs. This work made no hosted account, factor, schedule or template changes.

## SCH-003 — Contact and call-sheet data entry — October 26, 2026

Deployed in SCH-005 at `fdef4bd`. Source commit `23fd770` preserves the original working-tree refinements. Rally adoption is pending.

- Add Google Places lookup to schedule-contact Report to / location and Pickup / transport, retaining free-text instructions. Existing call-sheet reporting, basecamp, parking, hospital, and meal fields already use Places; make their search prompt clearer.
- Add customizable role and department suggestions to schedule contacts and the central contact directory; role suggestions also appear in row contacts.
- Add suggestions from the current schedule's contacts for on-set contact, catering contact, prepared by, and on-set phone. Selecting a name does not silently replace phone details.
- Format unambiguous North American phone numbers on blur/save; preserve international numbers, multiple-number strings, short emergency numbers, and descriptive entries. Do not rewrite saved data merely on opening.
- Expected headcount uses a nonnegative whole-number input with validity checked before commit.
- Files: components/local/ProductionContacts.tsx, CentralContacts.tsx; components/modals/CallSheetModal.tsx, ContactModal.tsx; lib/contact-entry.ts; associated tests/editor tests.
- No schema migration, new contact fields, or API permissions. Address lookup uses the existing authenticated document provider and preserves the manual-entry fallback. Central shared contacts currently have no address field; this pass does not invent one or change their schema.
- Verification: final full editor regression run passed all 372 tests; focused run passed 23 tests. Lint and a clean isolated production build passed; the later empty-location display correction passed focused tests. Local browser check confirmed address suggestion selection, full-address retention and phone formatting with fictional data. Hosted Google credentials/network and foreground Safari have not been reverified for this pass. No changes made to Rally.
- Read-only empty call-sheet locations remain an em dash; search instructions appear only while editing.
- Evidence: /private/tmp/contact-complete-tests.log, /private/tmp/contact-last-tests.log, /private/tmp/contact-clean-build.log, /private/tmp/roseland-contact-refinement.png. These local temporary evidence files are not permanent repository artifacts.

## SCH-002 — Expired invitation setup-link recovery — October 26, 2026

Status: deployed at 5fb8c8e36b1defc5ef4030d6fe3225e681694a37; live recovery screen verified. Rally adoption: pending.

- A still-valid organization invitation can outlast its one-time authentication link. The expired-link screen now offers an email field and Send a new setup link, with a clear Back action and confirmation.
- Retain the invitation ID from the callback; send through the existing account-mail endpoint. The server must match the email and pending, unexpired invitation and retain rate limits. Do not bypass email verification or extend access based on a URL parameter.
- This enables renewal; it does NOT extend authentication-token lifetime to 14 days. The organization invitation keeps its original expiry.
- Files: components/local/LocalAccountAccess.tsx; tests/editor/account-link-recovery.test.cjs.
- No schema/config changes. Focused success, failure, missing-ID, session isolation and MFA checks passed; broader local editor/platform checks passed. Hosted live screen checked using a synthetic invalid token without creating a user.

## SCH-001 — Mobile trailing row controls — October 26, 2026

Status: deployed at 07419295290f07add3deedb1d317781e65a4456e. Rally adoption: pending.

- At widths up to 760px, Done, Contact and Delete scroll horizontally with the schedule grid. They must not cover other cells or stay pinned to the phone viewport.
- Preserve desktop behavior and vertical header sticking. No timing or data changes.
- File: styles/readable-controls.css. Scope: .sched.has-contact-column, columns 10–12. Reset right offsets for header/body and make body controls position:static.
- Verified using actual CSS at 320, 390, 760px and desktop 1024px, plus the production stylesheet.

## Earlier baseline

Use CURRENT_STATUS.md, ROADMAP.md, and existing release notes for earlier approved work. This ledger starts with the recent fixes above, not an assertion that every historical change is already present in Rally.
