# Website Studio design reviews

Open a saved website and choose **Redesign**. Standard layouts offer **Auto improve** for a complete page or a single visible component. A custom layout function may arrange the approved bindings. Irie validates its result in QuickJS and writes React and CSS from the validated tree. Generated scripts never run in the visitor's browser. Apply changes the draft. Publishing is separate.

Planned, cinematic, 3D, Open Road and Signal Bloom pages preserve their native controls and markup. Review adjusts type, photo focus and spacing across the page or within a selected region. These packages include editable HTML and a region stylesheet. The offline browser cannot rotate models, play videos, load off-site photos, submit forms or prove that a booking completes.

The reviewer compares the full page at 1440 and 390 pixels. Local measurements require a browser. On a developer host the optional Ollama reviewer uses gemma3:4b. Hosted preview disables local model discovery. Owners can opt into sending screenshots to a compatible connected model for up to three calls. Provider fees may apply. A failed browser check blocks approval.

## Operations

Run one Node 22.13+ app process per data volume. It stores queued inputs, revision checks, run IDs and the credit ledger in the same JSON store. The active job limit is eight minutes. On restart, eligible local reviews can run a second time. Connected requests never replay automatically. Approved archives live in data/design-reviews and retain up to four per project. Back up the data volume privately, excluding the transient .review directory.

By default the app starts local sandboxed Chromium. For a private TCP worker, run npm run review:worker on a trusted host, set IRIE_REVIEW_KEY on both processes and IRIE_REVIEW_ORIGIN on the app. Use HTTPS beyond loopback. The worker accepts up to 8 MiB of rendered HTML.

Staging uses an isolated browser worker without a TCP listener. The service runs server/reviewWorker.js with the matching server modules, shared code, locked dependencies, Chromium and fonts in an isolated filesystem. Set IRIE_REVIEW_DIRECTORY to a private socket directory shared with the app. Docker autodetects /app/data/.review at startup. The worker owns the directory. Its setgid group gives the app read access to the rotating key and access to the Unix socket. Do not give the renderer access to project storage. Verify a review through the app after changing the worker. Keep the sandbox enabled.

## Checks

From app run node --test --test-concurrency=1 server/*.test.js, npm run test:page, npm run test:special, npm run test:creative, npm run test:redesign and npm run build. The page suite covers 21 examples, 17 client builds and eleven component targets. The specialized suite checks two authored layouts, a planned site, a film layout and a viewer shell. It uses a scene placeholder. Each proposed ZIP must regenerate the reviewed HTML byte for byte from a clean folder.
