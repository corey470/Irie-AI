# Mia production build notes

## 2026-12-30 · Moonkiln Pottery Demo and Mia on Voice Studio

The production pilot uses application code fd1df06 and [IRiE AI Voice Studio](https://irieaivoice.irielaunch.com/) 323b962 on the VPS. The earlier pilot 27b475a could serve the workshop apron reply but failed the script check for three saved narrations. Use fd1df06 or later. The previous release without the bridge was 2ba05e4.

**Operator check.** Sign in, select the Moonkiln Pottery Demo talking website, open the draft preview and choose Try Mia. Ask Hours, Location, Classes and prices, then “Can I borrow a cobalt apron for the raku workshop?” The approved policy tells the visitor to ask at the blue shelf and return the apron before leaving. Replay reply starts the audio after a browser playback restriction.

**Approval boundary.** The pilot runs in the signed-in owner draft for one site and its linked Mia. The server checks ownership and the reviewed answer version. It sends the matching standard question to a dedicated, action-free Studio website practice assistant. The browser keeps the visitor's wording local for this lookup. Studio signs speech lines only after an exact FAQ match in approved-only mode. The proxy compares the full reply against the current visitor text and keeps the credential in protected storage. The saved recording script takes precedence over the card text. A change requires a new review of the matching Studio FAQ and the pilot approval digest. Other sites, shared previews and real phone routing keep their prior paths.

**Failure and rollback.** A mismatch, missing approval, busy service or timeout keeps the existing answer on screen. The visitor can use a saved clip if available or read the text. To pause the demo, switch off the enabled flag through the protected store and reload the private preview. To retire it, revoke the dedicated demo application in Studio. Keep credentials, project IDs and interview links out of source control. Keep Studio and IRiE AI data separate.

**Evidence.** IRiE AI passed 212 server tests and the production build. Studio passed type checking, the practice scope test, existing FAQ routing checks and private dialogue checks. I tested the production owner draft in Chrome at 1686 × 819 and 390 × 844. All four replies matched the approved wording and showed Studio audio with replay at both sizes. The VPS returned nonempty 24 kHz mono WAV for each. With the pilot disabled, both sizes retained saved audio for hours and text for the apron. The next question used Studio after restoration without a page reload. The phone check used a mobile viewport. Physical handset speaker and microphone checks remain unverified. The visitor interaction uses typed questions and spoken replies.

## 2026-12-29 · Unified customer release

GitHub’s main, staging and production branches use the same release tree. The release tag is `workspace-2026-12-29`. Check the installed SHA against the tag, the last finished deployment and both application pins. The production host is [ai.irielaunch.com](https://ai.irielaunch.com) and the staging host is [stage-irie-ai.coreysteward.com](https://stage-irie-ai.coreysteward.com). Earlier revision numbers below describe earlier releases.

### What shipped in this build

- Reconciled the stage and production histories. Preserved production website onboarding, sharing state, saved setup guidance, the operator interview handoff and context-aware practice. The previous production code pinned before this release was `7625de3`, with two documentation commits on top. The previous staging tip was `7066510`.
- The business handbook shares verified operator notes between a matching website and linked agent. Visitors can receive only structured facts and separately approved public replies. Owner forms expire after 72 hours or one submission. The operator reviews dictated or typed answers. An interview never grants workspace access.
- Mia supports guided interviews, alternate wording and private practice. Each website can keep 64 approved replies with five alternative questions per reply. Approve up to 16 additions together. Pause, backgrounding and cancellation release the active turn. The owner reviews text before submission. A real microphone is still a separate device check. [Operator steps](docs/OWNER_TEACHING.md)
- Finished the operator checkout’s 20-file brand board and painting work against the current renderer, editor, history and archive. In a first build expand **Brand colors and direction**. Change colors later under **Look**. Enter six-digit hex colors. The private brief is limited to 450 characters. Website colors can be exported. The private brief is excluded from the public design. Template builds still use the on-hold path without a paid model.
- The separate Mac appointment rehearsal stays outside the public image. No new call route, payment action or model permission is included. Do not add private comparison notes, account data, speech-service credentials or generated build folders to GitHub.

### Evidence

The server suite passed 209 tests including 33 Moonkiln checks. The builder regression covers 23 template layouts and color edits, content edits, invalid colors and private brief exclusion. The release media check verified 114 demo assets. Held signup, site creation, editing, ZIP export, sharing, agent linking and recovery passed in a temporary local workspace. The browser checks use 390 and 1440 pixel views and exercise the brand board. The V1 and legacy checks use subscription fixtures. They do not charge a customer. Repaired the old legacy launch test so it follows the real talking-site link through signup.

### Deployment and rollback

Stage first. Verify application health, held provider routes, the current JS bundle, website setup and interview entry before promoting the exact same artifact revision. Run the protected production backup first. Keep staging and production storage separate. For rollback use the previous environment-specific commit from the release record. Roll back the code pin without deleting or replacing a customer volume. These changes add optional fields to existing drafts. Keep billing, public live voice, paid AI and fal paused. [Operational checks](docs/LAUNCH_CHECKS.md) · [Encrypted data recovery](docs/PROTECTED_DATA.md)

### Repository closeout

The website setup guide and latest Mia engine are on the same Git history. The owner interview branch and earlier experiments are ancestors of the release. Keep main as the source checkout and the two application branches as deployment targets. No separate feature branch is needed to reproduce this build.

Before promotion the existing encrypted backup and inventory checks passed. The off-host copy passed integrity and freshness checks. The scheduled copy runs on the operator Mac. Its last automated run had reported a freshness failure. The server snapshot timer was disabled at review time. Confirm the intended recurring schedule before relying on automatic recovery. This release does not alter backup retention or timer settings.

Read the sections below as dated records.

## December 29, 2026 · Downloads checkout review

Production 7625de3 and staging 4ce326d both passed the container health check. The public owner interview served the production bundle. The Mac checkout in Downloads follows GitHub main at 366f0d4. Use the production branch above for the live service.

The 113 local status entries contained 150 files because Git grouped new directories. The review compared full Git blob hashes and paths against production, staging and the four GitHub branch histories.

| Files | Decision |
| ---: | --- |
| 63 | Exact production matches. Removed redundant working changes. |
| 81 | Exact earlier GitHub versions. Current releases already supersede these snapshots. |
| 3 | The active local rehearsal service needed two appointment and voice modules and its speech adapter. Installed them with their dependencies in a separate Mac runtime. |
| 2 | Archived private research notes outside the repository. |
| 1 | Archived the old README. Current billing, account recovery and media guidance takes precedence. |

Verified the private archive byte for byte before restoring 41 tracked paths and removing 109 untracked copies. The Downloads checkout matched main with zero changes afterward. The local service passed source checks, module imports, appointment and speech guards, and authenticated sandbox readiness before and after cleanup. The production speech path retains encrypted settings and usage controls. No production code or database migration was required.

## December 29, 2026 · Business-specific owner teaching

Production runs 7625de3 on codex/irie-ai-production-billing. Use this branch for live repairs. Staging runs 4ce326d on codex/irie-ai-coolify-stage. The two histories differ. Production includes 9ba4d0c for reviewed visitor replies, alternate wording and practice, then cee6e80 and 7625de3 for interruptible interviews and narrow-screen practice. Fall back to 9ba4d0c for the previous interview if necessary.

Owners can dictate, type, repeat a question, go back, skip and review before submitting. The operator controls the visitor wording per website. See [the walkthrough](docs/OWNER_TEACHING.md).

The encrypted production backup service succeeded before deployment. The production build and all 208 server tests passed. Coolify completed the deployment and the new container passed health checks. The public interview served the matching application bundle. Prior isolated tests at 390 and 1440 pixels used simulated speech. Real phone transcription and a new approved visitor response still need operator confirmation.
