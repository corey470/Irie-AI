# IRiE AI workspace audit · December 17, 2026

Compared the project path before the access restrictions (7401aa6), the change that introduced them (61881de) and the deployed baseline (e642988). The change touched 24 files. No source files under app/src or app/server were deleted between the pre-restriction revision and the deployed baseline. Switching off IRIE_FREE_BETA with IRIE_LAUNCH_HOLD still set would return the holding page. Keep both server controls in place. Staging uses the restored workflow. Production access stays unchanged.

## What customers lost and what this revision restores

| Area | Deployed baseline | Staging revision |
| --- | --- | --- |
| Home, search metadata and onboarding | Website template offer, single site entry, dental demo, hidden workflow and operator import | Start with a brief and four project choices. Carry the description through same-tab signup or login in memory. Offer the clinic demo and a three-step guide. A hard refresh clears the unsaved brief. |
| Product navigation and marketing | App.jsx sends most routes to a generic offer. Beta.jsx replaces the general header, footer and pricing pages. | Product choices on home and in the workspace, a guide on restricted routes, clear preview limits. Live pricing and promotional pages for unavailable services remain excluded. |
| Signup | Quick entry replaces plan selection and operator onboarding. | Preserve product, preset and layout choice. No plan enrollment or import. |
| Project creation | NewProject redirects all entries to FirstSite. FirstSite forces website. The API rejects combined and standalone projects. | Use the existing combined project type by default. Offer a website-only choice, AI receptionist and question-answering assistant. The latter two share the agent project type. Server accepts validated private agent profiles or a supported layout. |
| Workspace and projects | Website folder only. No agent filter, Keys, client tools or real New project menu. | Separate agents, websites and talking websites, four creation choices, searchable project list, saved drafts, duplication and status-only Connections. |
| Templates | Agent shelf and audio samples hidden. Talking shelf renamed More layouts. Dialog always created a plain website. | Restore agent shelf and available recordings. Public gallery offers eight agent presets and 23 layouts with or without Mia. The homepage lets visitors compare presets, hear recordings and try layouts. Presets supply a starting industry and optional sample services. |
| Website editor | No Agent tab, attachment action, settings or Mia entry. | Restore agent setup, attaching Mia or copying a private agent’s name, role and tone to a finished site, and testing inside the owner's preview. Site content supplies the business details. Private notes and greetings stay with their original project during attachment. |
| Agents and booking | Guided dental demo, existing sandbox calendar and separate website editor. No standalone agent creation. | Editable names, greetings, tone, services, hours, location and visitor instructions. Scripted replies, optional installed English speech, sample appointments in the existing per-project sandbox. Assistant mode answers questions only. A saved agent can prefill a new talking site. A device voice picker appears when several installed English voices are available. Older live agent configurations remain untouched. |
| Builder and design review | Template builds, manual edits, review and offline comparisons allowed. Model connections, external research and generated media hidden. | Preserve local tools, content editing and template costs. Chat supports explicit headline, intro, title, section visibility, agent name and greeting edits. Each requires confirmation. No new model or external service. A brief pre-fills setup. It does not invoke an autonomous designer. |
| Sharing and delivery | Private website links, revocation, HTML and ZIP. Publishing hidden. | Website links default to site only. A new link can include a scripted agent snapshot after the owner checks the fields. Standalone demos require the same opt-in. Custom greetings, notes and practice conversations stay private. Stop sharing to revoke the link. |
| Account, usage, policies | Plan and billing links replaced by a free offer. Provider status lookups suppressed. | Workspace credits, user guide, Connections overview and private practice disclosures. No subscription prompt or credential collection. |
| Billing, spending limits and admin | Entitlements force free access, provider guard blocks paid generation. Admin still manages member activity, suspensions and restrictions. | Unchanged. Preserve owner build and share blocks, account recovery, signed Stripe webhook handling and the billing lock. |

## Capabilities that still need separate work

The original source contains operator prospect management, GetDesign imports, exported client hosting, historical calls, live voice/phone controls, real calendar connections, custom template design, external website research, publishing and model configuration. These flows depend on routes or credentials that remain closed. The Connections screen is informational. Tendo’s general app builder is not a recovered IRiE feature. There is no evidence of an equivalent fourth project type in this baseline.

The previous visual audit of 23 unfamiliar businesses still applies. These changes do not improve the photo selection or fallback copy engine.

## Verification and cost

Run the server tests, build the app and run scripts/check-launch.mjs --beta and scripts/check-admin.mjs in an isolated environment. The launch test runs under the hold flags, blocks external provider requests and exercises both phone and desktop views. Check actual speech separately on a device with an English voice installed.

The historical model-review/visual-audit/fal-costs.csv records 69 Astra calls ($4.838766), 69 Opus calls ($2.590676) and two connection checks ($0.004112). Total for that recorded scope is $7.433554. The 138 files under astra-opus-review total $7.429442 and overlap those rows. Do not add them twice. Neither dataset covers the full lifetime of the project, Codex billing or other providers. This restoration uses no fal calls.

## Staging comparison with BuildTendo

Compared [Tendo's public product walkthrough](https://buildtendo.com/) with the saved signed-in investigation in [the workspace comparison](../artifacts/flip/buildtendo/reconstruction.md). The relevant paths are choosing a product, editing beside a preview, attaching a receptionist and handing the result to a client.

IRiE supports choosing an agent or layout on the homepage and a project brief through signup. A salon receptionist can become a site with the same name, style and reviewed services. A plain website can also take settings from an existing agent. The copies are independent. A demo link freezes the listed agent details. The website on the link still follows the latest draft. Visitor time selections are illustrative only. No appointment or contact request leaves the page.

Use ‘Headline: Brunch by the bay’, ‘Hide gallery’ or ‘Greeting: Welcome to our studio’ in a finished draft. Review and apply the edit, then reload to confirm. Other creative changes use the manual editor or the existing design tools. Model chat, real provider actions and public hosting remain outside this release.
