# IRiE AI V1 release

IRiE AI gives a business one workspace to build a website, set up its receptionist, and share the two together. Customers can also create either product on its own. The website owner reviews the business information and controls what visitors can see and do.

## Customer journey

1. Sign up, pick a template or describe the business, and generate the first draft. Edit content and images, check the design, and preview desktop and mobile.
2. Build a receptionist in the workspace or link an existing one. Rehearse business questions, appointment booking and cancellation, and message taking.
3. Share a revocable website preview. Select the scripted Mia demonstration separately after reviewing what the link will disclose. Download the website as HTML or a source ZIP.
4. When publishing is available, review the saved revision and choose website pages or website with Mia. Set up Retell for the project and choose the published website as the voice destination. Use a Cal.com event link for real booking. Without a calendar, Mia can answer questions and receive confirmed messages according to the owner's settings.
5. Review messages in the private project inbox. Confirmed records stay until the owner or project is removed. The inbox holds 250 records per website. If full, Mia directs callers to the business's listed contact details. Call transfer remains optional, with the private phone pilot separate from hosted browser voice.

## Release verification

Run from `app` with dependencies and a local Chromium installation.

```sh
npm run build
node --test server/*.test.js
node scripts/check-launch.mjs --beta
node scripts/check-launch.mjs --v1
```

The release fixture verifies hosted voice consent, message-only calls, and revocation with synthetic Retell responses. The browser rehearsal covers both workspace configurations at 390 and 1440 pixels. The held staging environment is for reviewing the customer journey, templates, and private Mia rehearsal without provider spend.

## Launch controls

- Keep the staging holds in place and stage the commit before a production release. Use the existing encrypted volume and verify a restore of its backup.
- `IRIE_V1_WORKSPACE=1` keeps the new workspace when leaving the held-preview configuration. `IRIE_PUBLIC_VOICE_ENABLED=1` separately authorizes the new hosted Mia browser route. Existing deployment flags govern the preview and commercial holds.
- Before opening voice, rehearse browser audio, a confirmed message, and an actual Cal.com booking and cancellation with a dedicated test business configured through the launch path. Check the inbox and take the test site offline. This requires Retell connectivity and an authorized provider test.
- Before opening payments, verify the current Stripe configuration under [launch checks](LAUNCH_CHECKS.md). Keep public billing and paid generation held until separately authorized.
- Website publishing freezes the site revision. An owner can unpublish from the project and bring it back from the draft. Disabling or saving new voice settings breaks the prior published voice binding. Publish again after reviewing the new setup.
