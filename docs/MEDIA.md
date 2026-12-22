# IRiE AI demo media

The production release replaces the 97 demo paths in revision `8bea9ea`. The names stay stable for saved projects. The [manifest](media-manifest.json) records each path, its previous and current SHA-256 digest and the production method.

| Files | Source |
| --- | --- |
| 58 site images | Original generated photography and architectural illustrations for demo businesses. Relay uses two original vector compositions. |
| 24 showcase stills | Template and demo page captures, original launch and dental scenes, and two clinic film posters. The transportation poster uses an illustrated route in place of a passenger photo. |
| 12 MP4 files | Ten browser recordings of IRiE AI pages and two silent edits of original clinic stills for wide and narrow screens. |
| 3 MP3 files | Original scripts rendered locally with VoiceStudio's Kokoro 82M runtime. Mia uses Heart and the fictional caller uses Michael. No customer calls or real bookings. |

## Source notes

The built-in image generator produced original series from text alone. Each photo sheet contained six scenes. Packaging split each sheet into individual files, trimmed the seams and encoded JPEG or WebP. The series cover food, citrus drinks, furniture, modern homes, forest restoration, spaceflight, meditation, dental interiors and business portraits of places and pets. The vector art uses offset rounded cards on contrasting backgrounds. No fal requests or reference-product images went into the generated artwork.

The showcase videos capture the first screen and a scroll through the rendered pages. The legacy names `gigi`, `speakwell`, `vibe-bistro` and `spacex` now show Pulse, Relay, Hot Plate and Farline Orbital. The two dental films use cuts with short dissolves. These scenes illustrate fictional practices. Keep demo content separate from customer-approved project materials.

## Release check

Run from `app` after building.

```sh
node scripts/check-release-media.mjs
node scripts/check-release-media.mjs dist
```

For future replacements, keep the earlier digest and update the current digest and source after reviewing the replacement. Verify media decoding and the desktop and mobile previews. The check covers those three directories only. Font notices, third-party marks and customer uploads have their own provenance.

## Support

Customers can write to irieai@irielaunch.com. Check Resend Receiving for that recipient and reply from the same address. This is a receiving route without a dedicated Resend Inbox or Gmail forwarding. Keep test threads free of customer information.

## Template photo matching · December 16, 2026

The free builder matches approved business details to a local image library. The selected layout controls the available image positions. The business and the section role control what appears there. Type and Nexus use typography or software graphics in their native examples. Without a match, leave the space to typography or use abstract art in a required frame. Uploaded images and approved project materials take priority.

The 24 new WebP files under `app/public/library` came from four original text-only photo sheets made with the built-in image generator. Each sheet supplied six 610 by 400 crops. They cover brunch, product design, hospitality, wellness, furniture, pets, diner food and creative work. These illustrative assets do not identify a real business or its inventory. The previous 97 files still use the existing manifest. The matcher sends no customer data to an image provider.

Run `node --test server/customerTemplates.test.js` and `node scripts/check-customer-sites.mjs` from `app`. Check the three dishes in the Bistro brief and the actual photos in both exports. Add future subjects to the local allowlist and the per-section rules, then add a regression case.

## Template subject review · December 17, 2026

The 72 additional local WebP images in `app/public/library` come from eight original nine-scene sheets made with the built-in image generator. Each tile was inset and packaged at 498 × 327. These are sample illustrations for drafts. Replace them with approved images before presenting real teams, clients, facilities or products. No customer data or fal calls were used.

The quick builder pairs local scenes with visitor questions in `shared/businessGuides.js`. Explicit offer lists take precedence over broad verbs. The selected template supplies the layout and controls. The server checks the finished section titles, image roles, gallery duplicates and primary actions before saving the new build. The checks are deterministic and cannot judge every unsupported industry or image crop.

Run `node --test server/customerTemplates.test.js server/templateQuality.test.js` from app. The second suite covers the 23 fictional production review inputs in `scripts/visualBriefs.json`, including source rebuilds. For each change also compare wide and narrow screenshots. Confirm approved uploads keep priority and unknown topics can still build.

## Reusable sample images · December 17, 2026

The builder now includes 81 more sample photos from nine original sheets and two standalone images for botanical tattoo work and bilingual museum captions. The family consultation photo already belonged to the library. These are illustrations for drafts. An artist should replace sample work with their own portfolio before publishing.

The allowlist in `app/shared/photoLibrary.js` names the 245 web images. The operator keeps a separate local SQLite collection under Creative Assets / IRiE AI with a browser index and original sheets. Refresh the collection with its local sync script after reviewing new images. Keep customer media and credentials out of the collection and the deployment.


## GetDesign production matrix · December 22, 2026

Five original illustrations came from the built-in ImageGen tool and were encoded as 1080 × 720 WebP. The subject matcher uses them only when the approved brief supports the subject. These scenes illustrate a type of business and do not identify an actual business, inventory or completed project.

| Path | Brief |
| --- | --- |
| `app/public/library/batWalk.webp` | Central Texas bat emergence at dusk under an urban bridge, with the river and bats in the central mobile-safe crop. |
| `app/public/library/radioBench.webp` | Unbranded midcentury valve radio on a repair bench with tubes and inspection tools. |
| `app/public/library/pierogiPlate.webp` | Pan-fried pierogi with pressed edges, caramelized onion and sour cream. |
| `app/public/library/guestRoom.webp` | Historic Southern guest room with a made linen bed, old window trim and daylight. |
| `app/public/library/fireplace.webp` | Honed stone fireplace surround and restored trim in a historic interior. |
