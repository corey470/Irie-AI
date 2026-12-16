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
