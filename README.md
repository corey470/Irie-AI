# Irie AI

[Production](https://ai.irielaunch.com) · [Staging](https://stage-irie-ai.coreysteward.com) · [Build notes](BUILD_NOTES.md) · [Operator walkthrough](docs/OWNER_TEACHING.md)

Build a website, connect Mia to the same business, and teach her what to tell visitors. A business contact can answer a private interview without getting a workspace login. The operator reviews the wording before it reaches the website.

**Release status.** GitHub `main` is the source of truth. Promote the same tested commit to `codex/irie-ai-coolify-stage` and `codex/irie-ai-production-billing`. Both deployment targets use explicit commit pins. Confirm the running revision and public bundle before calling a release complete.

**Active holds.** Live hosted voice, billing, paid model calls and fal generation remain disabled. Operators can build a template draft, set brand colors, practice with Mia and share a visitor preview. Browser speech for private interviews and practice depends on the browser and its permissions. See the [release controls](docs/V1_RELEASE.md) for the difference between private practice and live service.

### Reproduce the release checks

Run from `app/` with Node 22, dependencies installed from the lockfile and Chrome available. Use a clean environment and the synthetic provider fixtures.

```sh
npm ci
node --test --test-concurrency=3 server/*.test.js
npm run build
node scripts/check-release-media.mjs dist
node scripts/check-launch.mjs --beta
node scripts/check-launch.mjs --v1
node scripts/check-launch.mjs
```

The sections below describe the original workspace, optional provider integrations and product history. Use the current build notes and the runtime holds to determine which features customers can use today.

## What it is

| Product | What it does |
| --- | --- |
| **AI Receptionist** | A voice agent that answers calls, checks a calendar and books appointments. Deployed into **your own Retell AI account** — you keep the number, the agent and the call data. |
| **AI Website** | A one-page site written from the business's real details. Exports to a single self-contained HTML file. |
| **AI Talking Website** | The website *and* the receptionist, wired together — the visitor can talk and book without leaving the page. |
| **Template Designer** | Describe a template in a sentence, or set one by hand. Live preview of the real generator. Saved templates work like the built-in ones. |
| **Template showcase** | Explore 23 starter layouts and listen to three original sample conversations. |
| **Workspace** | Home, Templates, Usage and Keys as four real pages in one shell, with the project list in the rail and a separate page per project. |

Everything is real. There is no scripted fallback, no mocked provider, no
fake booking. If a service is not connected, the app says so plainly.

---

## Operator workspace

Open **Businesses** to save a prospect, import public website details, and track the contact, notes, stage, and follow-up. An operator can link an existing GetDesign project or choose a template and set up one Mia project from the business. Review the facts and hours before generating the private setup.

Copy the GetDesign build brief into an AI tool connected to GetDesign.md MCP. Build in the operator’s own account using a template licensed for the intended use. Export the finished site's static build with relative asset paths and an `index.html` at its root. Upload that folder or a self-contained HTML file to the business record. Irie AI hosts the build and adds Mia across its pages. Site authoring and export are performed in the connected tool.

The operator can review the private draft, create a revocable seven-day link, copy it for outreach, and mark it as sent. The prospect can open the link without signing in. Calls through it always use the business’s test calendar. To launch an approved build, verify the client’s Cal.com event from the same record and choose **Publish client website**. The published build and calendar run separately from the prospect preview.

The workspace uses the existing model connection for website import, Retell for voice, and an HTTPS `IRIE_PUBLIC_ORIGIN` for Mia’s call tools. Coolify must retain the existing `/app/data` volume, which stores both `db.json` and `operator-sites/`. Include both in backups. No additional service is required to serve the static site.

## Running it

First configure the required runtime key and verify or migrate existing data using the [storage guide](docs/PROTECTED_DATA.md). Keep a separate recovery copy of the key.

```bash
cd app
npm install          # once
npm run build        # build the client into app/dist
npm start            # serve the API + the built client on :4310
```

The app is then at <http://127.0.0.1:4310>.

For development with hot reload, run the API and Vite side by side:

```bash
npm start            # terminal 1 — API on :4310
npm run dev          # terminal 2 — Vite on :5173, proxying /api to :4310
```

### What you need

| To use | You need |
| --- | --- |
| The builder, the templates, the facts gate | The runtime storage key. Template editing works offline. |
| A talking agent | [Ollama](https://ollama.com) running locally, **or** an OpenRouter / OpenAI / Anthropic key. |
| Real bookings | Use a [Cal.com phone-booking link with Retell](docs/retell-cal-appointments/README.md). The workspace calendar connection also supports an API key and event type ID. |
| A spoken voice | Nothing — the browser's own speech API works out of the box. Or point it at a local open-source server (VoiceStudio, LocalAI, Piper's HTTP server). |
| Phone calls | A Retell AI API key. |

Everything is opt-in. The site works with no agent; the agent works with no
calendar; the voice works with no server.

---

## Architecture

```
Browser
  ├─ React app (Vite)          src/pages, src/components
  │    ├─ workspace shell      src/components/Workspace.jsx
  │    │    └─ /projects, /projects/templates, /projects/usage, /projects/keys
  │    └─ api()                src/lib/api.js  — one fetch wrapper
  ├─ Published site            /s/:slug  → SiteRenderer
  │    └─ motion runtime       shared/siteMotion.js
  └─ Demo and shared drafts    /demo/:id, /preview/:token  → SiteRenderer

Express API                    server/index.js
  ├─ store.js                  Encrypted account and project store (app/data/db.json)
  ├─ llm.js                    provider layer + streaming + tool calls
  ├─ calendar.js               test calendar + Cal.com
  ├─ tts.js                    local speech server / ElevenLabs
  ├─ research.js               fetch a business, propose facts
  ├─ templateDesign.js         a brief → a validated template
  ├─ chat.js                   the guided builder state machine
  └─ index.js                  projects, share tokens, previews, plans, auth

Shared                         shared/
  ├─ generate.js               buildSite() / buildAgent()
  ├─ templates.js              17 templates, 15 hero layouts
  ├─ templateSchema.js         the editable shape of a template
  ├─ siteMotion.js             the motion system + runtime
  ├─ exportSite.js             a site → one self-contained HTML file
  ├─ agentConfig.js            persona, outcome, capability allowlist
  ├─ calendarConfig.js         calendar tools + providers
  ├─ showcase.js               the ten demo sites + agent demo calls
  ├─ siteImages.js             vendored demo imagery per template
  ├─ industries.js             14 industry packs
  └─ products.js               the product family
```

**68 modules · 18,930 lines · 61 API routes · 176 exports.**

The full graph, the route table and every module's exports are in
**[docs/CODEGRAPH.md](docs/CODEGRAPH.md)** — generated from the source with
`node tools/codegraph.mjs`, so it cannot drift.

---

## Studio design reviews

[Compare two website layouts locally or with fal](docs/STUDIO_DESIGN_REVIEW.md). The guide covers screenshot sharing, independent visual checks, editable ZIP exports and the private browser worker.

## The talking-site layer

[Retell, Cal.com and fal integration guide](docs/retell-cal-appointments/README.md)

The product thesis: **a regular AI website is dead — sell AI talking
websites.** Four layers, and all four have to work together.

### 1. Business facts, reviewed before use

Paste a business website and Tender fetches it, reads it, and proposes a
**facts packet** — name, city, address, phone, hours, description, services.
Anything the model could not confirm is listed as unconfirmed rather than
guessed.

The packet is a proposal, not a fact. It cannot be approved until the
conflicts are resolved, and a conflict is two *authoritative* sources
disagreeing — the researched website against what the project already says.
Approving does not wave a conflict through; someone has to look at both values
and choose. That is the **"Fix Mia's hours"** action.

### 2. One outcome, one allowlist

The agent has a name (Mia by default), **one** outcome, and a capability list
it may not exceed:

| Outcome | May |
| --- | --- |
| Book visitors into appointments | check availability, book, look up, reschedule, cancel |
| Give them the phone number | check availability, look up, transfer |
| Take a message | check availability, look up, message |

The prompt states what it may do and that it may not do anything else. A
capability that writes outside Tender — booking, cancelling — stays behind a
human approval.

### 3. The invitation

The agent can offer to talk, but it is deliberately restrained:

- **off by default**, and blocked until the facts are approved
- the first invitation waits; the source looped every five seconds, which is
  an unvalidated setting and is not the default here
- three frequencies to choose from — gentle, balanced, persistent
- **a dismissal is remembered** and the invitation never comes back
- it never interrupts while the visitor is already talking
- the phone number and the booking link stay on the page either way
- the visitor is told when calls are recorded, if they are

### 4. The action

The agent gets real **tool-calling**. It can check availability, book, look
up, move and cancel appointments — but only the ones its capability list
allows, and only through a connection the business approved.

| Provider | What it is |
| --- | --- |
| **Test calendar** | Records bookings on the server. Every event is stamped as a test. This is how the flow is verified before a live calendar is touched. |
| **Cal.com** | The real API. Needs an API key and an event type id, and stays read-only until someone approves bookings on it. |

Times are handled in **UTC** end to end — the slots the agent offers and the
slots the calendar records are the same string.

The rule the brief insists on is enforced in code: `book_appointment` returns
`confirmed: true` only when the calendar accepted it. A conflict, an
unreachable calendar or a missing field produces an error, and the agent is
told to say it could not complete the booking rather than inventing one.

---

## Real models, not simulated ones

Four providers behind one interface:

| Provider | Notes |
| --- | --- |
| **Ollama** | Local, free, tool-capable. The default when it is running. |
| **OpenRouter** | Any model, paid or free. Free models are the `:free` suffix and `openrouter/free` — not "zero price", which can mean a model that cannot chat. |
| **OpenAI-compatible** | Any endpoint that speaks the protocol, including a local one. |
| **Anthropic** | Claude, with streaming and tool calls. |

A saved provider is **authoritative** — there is no silent fallback to
Ollama, because a silent fallback is how you end up shipping something
different from what you tested. A bad key is reported as a bad key.

Streaming is normalised across all four, and the abort is wired to the
**response** closing, not the request body being read — otherwise every
stream dies the instant it starts.

---

## Motion

Every template has a **motion profile** — part of its theme, so a template's
character is never just its colours.

| Profile | How it moves |
| --- | --- |
| Cinematic | Slow clip-path reveals, deep parallax, pinned media panels. |
| Crisp | Quick, confident fades. Clean and fast. |
| Calm | Long, soft fades and generous space. Nothing jumps. |
| Bold | Hard-edged reveals, skewed marquees, strong movement. |
| Editorial | Type-led reveals with columns moving at different speeds. |

The vocabulary is the scroll-film one — character-split hero reveals,
clip-path reveals, parallax, sticky split panels, counters, marquees and
velocity skew — rebuilt natively. **No library, no CDN.** The same module
ships in the app and in the static export, so a downloaded site moves exactly
like the published one.

The runtime costs almost nothing: one passive scroll listener, one
`requestAnimationFrame`, and **no layout reads inside the frame**. Element
positions are measured once and on resize; the per-frame maths uses
`scrollY` only.

The marketing homepage uses the same vocabulary as one pinned **scroll
film**: three beats — the brief, the build, the handover — share a single
sticky stage, with the camera moving through a real site, a live talk card
and a publish pill as you scroll. One passive listener, one rect read per
frame, transform and opacity only; the copy crossfades on the same progress
value that drives the camera.

With `prefers-reduced-motion` the site becomes a **static poster edition** —
every effect off, nothing hidden, the film turns into a plain three-step
section, and the reveals simply do not exist.

---

## Making templates

The seventeen built-in templates are a starting point, not the limit. The
**template designer** at `/templates/new` lets you make your own two ways.

**Describe it.** Write a brief — *"a dark, serious law firm site: deep
charcoal, warm off-white text, one muted gold accent, square corners,
high-contrast serif headings"* — and a model turns it into a theme, a motion
profile and a **section plan with per-section variants**.

The hero is chosen explicitly, never by habit: `cinematic`, `immersive`,
`poster`, `fullscreen`, `wide-photo`, `portrait`, `personal`, `booking`,
`centered`, `wordmark`, `minimal`, `bold`, `oversized`, `dreamy` or `split`.
Services choose between `cards`, `price`, `feature`, `tiles`, `numbered`,
`list` and `soft`. The built-in templates use **fifteen distinct hero layouts**
between them, because a template that always opens the same way is the
clearest sign nobody designed it.

**Or set it by hand.** Seven colour pickers, a heading-font picker, weight,
two radius sliders, an all-caps toggle, a motion picker, and a section list
you can reorder, add and remove.

The panel on the right is a **live preview of the real generator** — the same
`buildSite` that publishes — with four sample businesses to check the design
against.

Nothing generated can break the renderer: colours must be six-digit hex,
radii are clamped, font stacks come from a curated list, and section blocks
are checked against the catalogue. A bad value is repaired, not rendered.

---

## The workspace

Every sidebar option is a page of its own, inside one shell:

| Route | Page |
| --- | --- |
| `/projects` | **Home** — the project list, filters, previews and demo shelves |
| `/projects/templates` | **Templates** — agent demos, website demos, talking demos, blank designs |
| `/projects/usage` | **Usage** — credits, projects, builds, published count and recorded events |
| `/projects/keys` | **Keys** — the language-model provider, voice server and Retell account |
| `/projects/<id>` | A project: chat, facts, agent, website and publish |

The rail itself is the same component on each one: brand, New project, the
four nav items, grouped projects with their live dots, credits, Upgrade plan
and the account menu. Routing is client-side, so moving between them does not
reload the app; the active item is marked with `aria-current="page"`. On
phones the rail becomes a drawer with a scrim and a close button.

Billing and account settings stay on `/settings`, which is where Upgrade
plan, Billing in the account menu and the plan CTAs on the pricing page lead.

---

## Sharing a draft

A project does not have to be published to be shown to a client. **Share
preview…** in the project menu creates a token link at `/preview/<token>`.
That page renders the real site without the app shell, works without an
account, and is revoked from the same dialog. The token is the credential:
it is not the published slug, it carries no account data, and turning
sharing off makes the link return "not active" immediately.

The token is created once and reused, so a link already sent to a client
does not change when you press Share again.

## Plans and billing

Open **Settings → Plan and billing**. Free accounts can build, export and share private drafts. Starter supports one published project, Plus supports five, and Pro has no published project limit. A downgrade keeps the oldest publications within the new limit. Other projects return to drafts.

Stripe Checkout starts a subscription or sells extra credits. The Stripe customer portal manages existing subscriptions. The server requires a signed event and a paid, active subscription before enabling publication. Old preview plan switches do not confer paid access. Included credits reset on the first of each UTC month. Irie uses those first and carries extra credits forward.

## Accounts and password reset

A reset request emails a one-time link via Resend. It expires after one hour. A newer request invalidates the earlier link. A successful reset revokes all sessions. With no configured provider, the app reports recovery as unavailable.

See [launch configuration and checks](docs/LAUNCH_CHECKS.md) for environment settings, webhook events and isolated test commands.

---

## The showcase: templates you can open

The homepage and `/templates` do not show screenshots of templates. They show
the pages:

- **Posters** are real captures of each template, and the same page is served
  as a **hover loop** (muted, inline, five to nine seconds), so a tile moves
  only when a pointer asks it to.
- **Demo previews** live at `/demo/<id>` — the full one-page site, generated
  by the same `buildSite` that publishes, with a floating bar to go back or
  use the template. There is no iframe and no recording of a site that does
  not exist.
- **Recorded agent demos** sit beside the site tiles. Four trades, real
  audio, played in place with the waveform as the scrubber.
- **Project previews** in the workspace show the template's poster for a
  built site, or a composed card for an agent, so the list looks like the
  projects rather than a table of names.

The demo imagery is vendored under `public/site-images` (one hero and a
gallery per template) so the previews render offline and the export stays
self-contained. A project can supply its own `business.images` and replace
the whole set.

---

## A voice

The receptionist can speak in two ways.

**The browser's own voice** works with no key and no server, so the talking
site talks the moment it is published. The visitor turns it on themselves, the
reply is always on screen as well, and a browser that cannot speak loses
nothing.

**A server voice** is better quality and works in every browser. Two real
providers:

| Provider | Endpoint |
| --- | --- |
| **Local speech server** | Any open-source server on this machine that speaks the OpenAI audio protocol. VoiceStudio is one; so are LocalAI, Kokoro and Piper's HTTP server. **Nothing leaves the computer.** |
| ElevenLabs (cloud) | The hosted service. It works, but the text goes off the machine. |

The settings page **probes the usual ports** and offers whatever answers, so
an open-source server that is already running is one click away rather than a
URL to guess at. It lists that server's voices and has a test button.

A provider that fails reports **its own** error — a bad key returns
ElevenLabs' `401 Unauthorized`, and a voice profile that needs a reference
transcript returns the engine's own message. There is never a silent fallback
to fake audio.

---

## Checks

```bash
node tools/test-motion.mjs   http://127.0.0.1:4310   # 14  motion, variants, export
node tools/test-designer.mjs http://127.0.0.1:4310   # 24  brief → template → project
node tools/test-voice.mjs    http://127.0.0.1:4310   # 15  speech providers are real
node tools/test-calendar.mjs http://127.0.0.1:4310   # 16  calendar, allowlist, approvals
node tools/test-talking.mjs  http://127.0.0.1:4310   # 25  facts gate, scope, invitation
node tools/test-llm.mjs      http://127.0.0.1:4310   # 12  providers and streaming
node tools/test-providers.mjs http://127.0.0.1:4310  # 17  catalogue, free labelling
node tools/test-templates.mjs http://127.0.0.1:4310  # 17  every template builds
node tools/test-export.mjs   http://127.0.0.1:4310   #  3  self-contained export
node tools/test-links.mjs    9333 http://127.0.0.1:4310 # 481 links and anchors
node tools/test-product-connections.mjs 9333 http://127.0.0.1:4310
```

The browser harness drives headless Chrome over CDP:

```bash
node tools/probe.mjs 9333 plan.json     # run a scripted plan
node tools/flow.mjs  9333 http://127.0.0.1:4310
node tools/flow-site.mjs 9333 http://127.0.0.1:4310 hugo
node tools/codegraph.mjs                  # regenerate docs/CODEGRAPH.md
node tools/restart.sh                     # restart the API, freeing the port
```

The suite covers all seventeen template renders, fourteen motion assertions,
three exports, twenty-four designer assertions and the calendar sandbox, plus
a **481-link sweep across 24 routes** (every internal link and anchor), and a
product-connection check that every product page reaches the right builder.

---

## Build notes

### What this started as

A reconstruction of the public `buildtendo.com` product surface, rebuilt
until it was a working product rather than a screenshot. The blueprint behind
it was a talk about *"regular AI websites are dead — sell AI talking
websites"*, together with a written critique of that talk.

The critique is what shaped the build. It called the five-second prompt loop
unvalidated, the revenue and conversion figures unproven, and live calendars,
scraping and public deployment things that need human approval. So:

- the invitation waits, and a dismissal is permanent
- the agent's capabilities are an allowlist, not a description
- facts are reviewed and conflicts are resolved by a person before approval
- the test calendar exists so a live calendar never has to be the first one
- **no revenue or conversion claim appears anywhere in this product**,
  because there is no measured evidence for one

### Decisions worth knowing about

**The generator is deterministic.** Given the same business and template it
writes the same site. That is what makes a template a *template* rather than
a lottery, and it is what lets the preview show the real thing.

**Everything the model touches is validated.** Colours are checked as hex,
radii are clamped, font stacks come from a list, section blocks come from a
catalogue, and tool arguments are parsed before they reach a calendar. A
generated template can be wrong; it cannot be broken.

**Plans are accepted in more than one shape.** Models return a section plan
as `["hero:centered", ...]` or as `[{type: 'hero', variant: 'centered'}]`.
Both are accepted, because dropping a good plan over a formatting difference
would be silly. The same reasoning applies to tool arguments, which arrive as
a JSON string from one provider and an object from another.

**The motion system is native.** GSAP and Lenis are the obvious tools, but a
multi-tenant generator that ships static HTML would pay for them on every
site, and the export would need them too. The same effects, about four
kilobytes, no dependency.

**A sidebar item is a route.** Home, Templates, Usage and Keys are four
pages in one shell, not four anchors on one page. The rail is a single
component that each page passes its active id to; moving between them is a
client-side navigation, and the active item carries `aria-current`. A
workspace that only *looks* multi-page is the thing this avoids.

**A share link is a capability, not a login.** A draft preview at
`/preview/<token>` works without an account, carries no account data, is not
the published slug, and stops working the moment sharing is revoked. Sending
a client a link should never mean handing them a session.

**Billing follows payment confirmation.** Checkout redirects the customer back to Settings. Only server-side reconciliation updates the plan.

**Silence is better than a wrong answer.** A provider that fails reports its
own error. A calendar that is unreachable is reported as unreachable. A
booking that was not confirmed is not described as confirmed.

### Things that are not done

Stated plainly, so nobody has to guess:

- **No live calendar is connected by default.** The Cal.com write path is
  implemented and its endpoints are verified against the live API, but a
  successful booking has not been made against a real account — that needs
  your key and event type. The sandbox path is fully exercised.
- **No revenue claims.** No payment provider is wired up and no measured
  conversion data exists, so the marketing pages make no numbers up.
- **The legal pages need your entity.** The operator and jurisdiction are
  placeholders. They should not ship as they are.
- **The server binds to `127.0.0.1`.** Publishing to a domain needs a host
  and a reverse proxy.
- **One headless-Chrome quirk is unresolved.** Chrome's surface capture
  returns a blank image for published sites hosted inside the React app. The
  DOM, the computed styles and a real browser are all correct, and the static
  export renders in headless without trouble — so it is a capture-path
  artifact rather than a rendering fault, but it has not been fully isolated.
- **No referrals, engagement analytics or call reporting.** The original
  product has a referrals page and an engagement view built on call minutes;
  this build records builds, publishes and plan changes only, so those screens
  are absent rather than invented. The Usage page shows what is actually
  recorded.
- **Google sign-in is absent.** It needs OAuth credentials. Email and password
  work, including reset.
- **Provider setup.** Each deployment needs Stripe and Resend configuration. Verify delivery and payment reconciliation before onboarding paying customers.

### Demo media and attribution

The December 16 release replaces all 97 files under `app/public/site-images`, `app/public/showcase` and `app/public/audio/hero`. The examples use original generated scenes, illustration, browser captures of the app and scripted synthetic voices. See [media sources and verification](docs/MEDIA.md). The `Geist` fonts are SIL Open Font License. The
integration logos are third-party marks, present so the integrations page can
name what it connects to.

---

## Licence

No licence file is included yet. Add one before you distribute this — an
unlicensed public repository defaults to "all rights reserved".
