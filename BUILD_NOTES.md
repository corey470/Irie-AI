# Mia production build notes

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
