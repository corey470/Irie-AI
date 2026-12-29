# Mia production build notes

## December 29, 2026 · Business-specific owner teaching

Production runs 7625de3 on codex/irie-ai-production-billing. Use this branch for live repairs. Staging runs 4ce326d on codex/irie-ai-coolify-stage. The two histories differ. Production includes 9ba4d0c for reviewed visitor replies, alternate wording and practice, then cee6e80 and 7625de3 for interruptible interviews and narrow-screen practice. Fall back to 9ba4d0c for the previous interview if necessary.

Owners can dictate, type, repeat a question, go back, skip and review before submitting. The operator controls the visitor wording per website. See [the walkthrough](docs/OWNER_TEACHING.md).

The encrypted production backup service succeeded before deployment. The production build and all 208 server tests passed. Coolify completed the deployment and the new container passed health checks. The public interview served the matching application bundle. Prior isolated tests at 390 and 1440 pixels used simulated speech. Real phone transcription and a new approved visitor response still need operator confirmation.
