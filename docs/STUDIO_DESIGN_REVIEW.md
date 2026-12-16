# Studio design reviews

Open a website draft and select **Redesign → Auto improve**. The form lets you work on one section or the whole page. On new Mono, Terra, Forma, Farline Orbital, Stillness and Studio Wave pages, **Keep this opening** starts checked for the two-option review. Clear it to let the designer replace the opening. The previous catalog revision still uses its original renderer.

## Choose the review effort

| Method | Model calls | How Irie selects the preview |
| --- | --- | --- |
| Compare two designs locally | 0 | Irie compiles two layouts and compares browser measurements. |
| Design with fal, Explore | 1 | An author proposes two options from two screenshots. The browser checks both. |
| Design with fal, Verify | Up to 3 | An independent model sees the draft and strongest option twice in opposite orders. Both reviews must agree on each screen. |

For an editable starter, choose **Whole page → Compare two designs locally**. Clear **Keep this opening** to try a different composition. The six illustrated starters can rearrange the artwork while keeping its controls. Other editable starters use their typography, available photography and content to set the first layout. The second option changes the grouping. Open Road and Signal Bloom keep their authored structure. The preview stays private until you apply it.

The fal review requires a separate connection in **Projects → Keys**. The build model menu also offers eligible fal routes for website research and writing. These can use the connected account's credits independently of the Irie build charge. Account access depends on the chosen model. The public catalog can only confirm advertised capabilities and provider policies.

Auto suggests Astra for the whole site and Opus for a selected section when eligible. A previously selected fal build model takes precedence. The form shows the actual model names and routes before consent. Opus 5.5 reviews Astra designs by default. For Claude designs, Irie suggests Astra. You can change either choice. Model selection is independent of the receptionist and media settings.

## What leaves the app

Only choose fal if you can share the brief and rendered website with fal, OpenRouter and the selected providers. The worker masks form controls, common contact fields, phone numbers and email patterns on the model sheets. Other visible content can remain, including names and information in images. The private comparison retains unmasked captures. The server requests provider retention restrictions and disables fal payload history. These controls do not guarantee end-to-end zero retention.

The browser supplies desktop and phone screenshots. The author returns a validated set of choices. Trusted code compiles the layout using the existing isolated worker. Authored, cinematic, planned and 3D pages keep their existing structure and controls and accept styling changes only. The offline test uses still images for video and 3D.

Irie rejects broken actions, missing sections, excessive photo crop increases and incomplete screen evidence. It can repair each layout once locally. Recent saved reviews from the same account supply placement categories only. The verified path compares both screen sizes, permits a tie on one screen, and keeps the draft if the verdict changes. Every proposal must pass a source ZIP rebuild. Apply updates the private draft. Discard leaves the saved design untouched.

## Model compatibility

The fal routes for Claude Opus 5.5 and Sonnet 5.5 use Amazon Bedrock JSON mode. Irie sends the allowed choices in the prompt. Astra, Sol, Luna and Claude Opus 4.6 use strict structured outputs. Irie validates the returned choices and votes on both paths. Unknown fields invalidate a review.

The fal selector leaves Gemini Carbon, Gemini Neon and Claude Fable unavailable pending a verified route that meets the retention requirements. This restriction only applies to fal.

## Operational checks

Release the app and private review worker together. A worker without masked screenshot support cannot run a fal review. Models and provider pins live in `app/shared/studioModels.js`. The server checks the public capabilities and retention lists every five minutes on demand. It does not retry a paid request, switch providers on failure or resume a remote design job after restart.

Explore requests up to 2,400 output tokens. Verify requests up to 4,800 across three calls and ten image inputs. These limits do not set a dollar ceiling. The activity panel shows provider-reported usage and cost when available. If usage is missing, Irie blocks the next call in that review. Check the provider history before retrying an interrupted review.

Run these checks from `app/` with Node 22 and Chromium. They need no paid model.

```sh
node --test server/*.test.js
npm run test:studio
npm run test:catalog
npm run test:special -- --team
npm run build
```

Before using private customer material, test the selected account and provider pair with a fictional page. Confirm the actual provider, schema support, image ordering and billed usage. Browser checks cannot establish the visual quality of a hosted model.

## Autonomous redesign

Choose **Redesign → Autonomous** on an editable Studio draft with a composable opening. The designer can rebuild the opening and footer, reorder all visible body sections and arrange each section's existing content. It can set its own palette, spacing, typography, image framing and service layout. Text, destinations, media and functional controls stay bound to the draft. The original stays saved until you apply the proposal. Use **Auto improve** to lock an opening or target a single section. Native or video openings keep their existing review tools.

The designer and reviewer can exchange brief visual suggestions. Irie excludes this free text from saved activity and review reports. The default pairing for this mode is Opus 5.5 with Astra reviewing, subject to model selection and availability. Confirm both models and screenshot sharing before starting. The eight-minute job allows at most three design rounds, nine calls, 34 image inputs and 14,400 requested output tokens. These are usage limits. Actual fal charges vary. Stopping a job cannot undo provider charges for requests already sent.

1. The designer can retain a compatible opening, rearrange its artwork or replace it. It gets a starting composition that matches the available content. The designer and reviewer share criteria for the visible sections. Only the designer receives the suggested layout. It receives the content profile, goal, available bindings, measured layout and masked desktop and phone screenshots. Irie parses the returned layout expressions into validated trees without evaluating model text. Each binding must appear once. Unknown fields, invalid colors and repeated sections fail validation.
2. Chromium renders each valid plan. Irie checks it against the original and the best accepted version. Drawings keep their full frame. If the main action falls below the first screen, Irie tries a more compact layout locally before judging. If the designer repeats a section after a hierarchy or crowding complaint, Irie tries a different grouping before the next comparison. A repeated rendering or a failed check skips paid judging for that round.
3. A different model family compares the two versions. The reviewer names the affected screen for blocking issues and records optional refinements separately. A loss, two ties or a material issue rules out that version. A potential win requires a second vote with the images reversed and the same outcome for each screen. A tie on one screen is allowed.
4. The next round receives measurements, screenshots, earlier feedback and the current best plan. Irie stops early on two clean wins across both screens with no further suggestions. A weaker later round cannot replace an earlier winner. If fal explicitly refuses a later call for insufficient credits, an earlier winner can still reach private preview. Irie records the interruption and makes no further calls. Cancellation, timeouts and other provider errors stop the run without a proposal.
5. The selected version must pass the source ZIP rebuild. Review notes show each round and the winning round. If nothing wins, the activity log explains why.

From the app directory, run `node scripts/check-autonomous.mjs` to check all six editorial templates, rebuild each layout with and without its original opening, and exercise the gallery at multiple widths. The server test suite covers consent, spending limits, feedback, selection, cancellation and invalid layouts.


Run `node scripts/check-starter-designs.mjs` from the app directory for the whole starter catalog. This exercises the local comparison, source rebuild, text bounds, navigation, primary button and gallery controls at seven widths from 320 to 1440 pixels. Passing these checks establishes layout and interaction coverage. A visual preference still requires separate review.

## Reading review costs

Open the review activity summary to see Irie credits and fal charges separately. The report in `report.json` records the number of fal design calls, the sum of amounts returned in USD and how many costs are unknown under `falDesignCosts`. A missing amount keeps the total incomplete. A local Explore review with no remote calls shows zero fal charges. This covers a single design review. The provider dashboard also includes unrelated activity such as media generation and separate builds.

## Interactive showcases

Every starter opens as an editable example. Choose Content → showcase to change the chapter title, introduction, entry titles, captions and stories. Entries keep their images when you reorder them. Use Hide to exclude the whole chapter from the visible page and its export. The two calendar templates use one row per line with a time, event and room separated by vertical bars.

The starter catalog uses the seven local open-source profiles in `shared/openDesignProfiles.json`. The designer can place the showcase alongside its introduction or stack them. Open Road and Signal Bloom keep their authored pages. Portfolio cards open a larger view and a story. The calendar, product, itinerary and release panels switch locally. Checklists reset on reload. Sample answers come from the page itself. None of these controls call a model or send a form.

A new business build discards the fictional entries. Up to six named project images from approved source material can supply a portfolio. The builder skips the hero image, duplicates, non-HTTPS URLs, credentials in URLs and unrelated assets. External client images still need a live connection. Template assets are bundled in the standalone download.

From the app directory, run `node scripts/check-showcases.mjs` to exercise exported controls at 320, 390, 768 and 1440 pixels with scripts and networking disabled. Use `node scripts/check-starter-designs.mjs` for composition, source rebuilds and seven-width layout checks. The private review worker checks each showcase during normal design verification. Deploy it with the application.

## Edit a draft without running a build

Open **Edit page** (the sliders on phones) and choose **Content**. The outline follows the page order. Use the eye to hide or show a section. Expand it to edit the text, select a replacement photo or move a section. Open Road and Signal Bloom keep their authored sequence. Open Road keeps its attribution.

**Preview changes** opens the current edits locally. Select a section in the preview to return to its fields. Scripts are disabled in this editing view. Use the saved draft to test visitor interactions. **Save** updates the draft. **Look → Version history** restores previous content, including replaced pictures saved with this editor.

The editor accepts JPEG, PNG and WebP files up to 16 MB each. It resizes and converts each selection to JPEG on the device. Save between batches when the request reaches the size limit. Photos belong to this draft. A fresh build uses the approved business inputs. Approving changes in **Business** leaves the current page and deployed agent alone.
