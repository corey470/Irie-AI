# Retell voice appointments with Cal.com

Mia can check openings, collect the caller’s name and phone number, and book through Cal.com after the caller says yes. Irie AI’s Juniper Studio draft is the reference implementation. Irie Transportation uses Book Rides for ride requests.

## Attach Mia to a GetDesign website

1. Set `IRIE_PUBLIC_ORIGIN` to the HTTPS origin serving Irie AI. Connect a Retell account and choose a voice in Irie AI settings.
2. Start a Talking Website project and approve its business details. Open **Voice embed** in the builder. You can do this before generating an Irie AI website.
3. Set the business time zone. Add a public Cal.com event URL if this business uses appointments. Create a voice link and try it with sample appointments first.
4. Set the GetDesign “Talk to Mia” button to the voice link. For private drafts, keep **Require Irie AI owner sign-in** checked and open the link in a new tab. For a site that supports microphone access in frames, turn off that setting, enter the site's exact HTTPS origin, and copy the iframe code.
5. Enable **Allow real appointments through this link** after reviewing the event. Mia reads the selected time back. The visitor confirms in a browser form, and the site displays the calendar's accepted or pending result.

The project supplies the reviewed facts, calendar and time zone to its own Retell agent. Public voice links let anyone who has the link start a call. Revoke the link in the builder when the preview ends. Save voice setup again after changing the business details. The current session store requires one Irie AI server process for the web call and its callbacks.

## Provider links

| Provider | Setup | API reference |
| --- | --- | --- |
| Retell AI | [Dashboard](https://dashboard.retellai.com/) · [API key settings](https://docs.retellai.com/accounts/manage-api-keys) | [Create a server-side web call](https://docs.retellai.com/api-references/create-web-call) · [Update a response engine](https://docs.retellai.com/api-references/update-retell-llm) |
| Cal.com | [Event links](https://app.cal.com/links) · [Availability settings](https://app.cal.com/availability) | [Available slots](https://cal.com/docs/api-reference/v2/slots/get-available-time-slots-for-an-event-type) · [Create a booking](https://cal.com/docs/api-reference/v2/bookings/create-a-booking) |
| fal | [Explore models](https://fal.ai/explore) · [API keys](https://fal.ai/dashboard/keys) | [Model APIs](https://docs.fal.ai/model-apis) |

## Set up another business

1. **Cal.com**. Create a dedicated event type and choose its schedule, duration, and meeting location. Under **Booking form**, select **Phone** for the attendee contact method. Give the app that event’s booking URL, such as `https://cal.com/your-business/project-intro`. The public event URL identifies the event to the availability and booking APIs. The Juniper flow uses those endpoints without a Cal.com key. [Cal.com phone-based booking](https://cal.com/blog/calcom-v5-5)
2. **Retell**. Connect a server-side API key and create a dedicated agent with the business’s voice and facts. Add the [custom tool definitions](retell-tools.example.json) to its Retell LLM. Replace `https://example.com/api/appointments` with the app’s HTTPS route prefix for that business. Start web calls on the app server, set `irie_today`, `irie_calendar_mode`, and the per-call `irie_test_tool_token`, then return the short-lived call options to the browser.
3. **Business Workspace**. Store the Retell agent ID, Cal.com URL, and time zone per business. Bind each call to that business and verify the call ID, agent ID, and bearer token on each Retell callback. Keep Retell’s full custom-function payload so the server can verify the caller has spoken again since the review. The server only needs the turn count for that check. Use the server’s booking result to display the appointment. Keep call sessions in shared storage if the app runs more than one server instance.
4. **fal**. If the project generates website media, store its fal API key on the server. Fetch the live model catalog and the selected model’s input schema before submitting a job. Store the finished image or video with the website project. fal is optional for the booking flow.

## Retell tool sequence

| Tool | Input | Expected result |
| --- | --- | --- |
| `check_appointment_times` | Optional local date in `YYYY-MM-DD` | Open times with an ISO `start` and a display time |
| `select_appointment_time` | Exact `start` from the availability result | A selected time and `needs_voice_confirmation` |
| `prepare_appointment_by_phone` | Selected `start`, `name`, and `phone` | Read-back time, last four digits, and a short-lived confirmation ID |
| `confirm_appointment_by_phone` | `confirmation_id` and `caller_confirmed: true` after a new caller turn | A Cal.com booking ID and confirmed or pending status |
| `check_booking_status` | No arguments | The current outcome from the server |

Tell the agent to speak the selected time and the last four phone digits back to the caller. Ask for an explicit yes before running the confirmation tool. Treat a slot conflict as a reason to check for another time. If the provider response is uncertain, check the calendar before attempting another booking. Report success only when Cal.com returns an accepted appointment.

The backend should validate the offered time, normalize the phone number, and return the same receipt if the booking tool repeats in the same call. Keep keys and caller contact details out of the browser status response and application logs. Use each business’s time zone for availability and display. Send UTC start times to Cal.com.

## Reference code

| Use | Irie AI source |
| --- | --- |
| Cal.com event parsing, availability, attendee validation and booking | [miaCal.js](../../app/server/miaCal.js) |
| Owner-scoped web calls, Retell callbacks and booking receipts | [transportationMia.js](../../app/server/transportationMia.js) |
| Juniper’s prompt, tool configuration and agent provisioning | [miaCalendarDemo.js](../../app/server/miaCalendarDemo.js) |
| Website voice panel and receipt polling | [MiaCallPanel.jsx](../../app/src/pages/site/MiaCallPanel.jsx) |
| fal model catalog and image/video jobs | [falRoutes.js](../../app/server/falRoutes.js) |

The Cal.com helper has no npm dependencies. For a standalone copy, use the included `miaCal.mjs` and set `miaTimeZone` for the first business. For a multi-business app, pass the configured zone per business. Use the sample tool definitions with the host app’s own routes, session store, and secrets. The download contains the helper. In GitHub, use the source file linked above.

## Test a connection

Call the agent, ask for an open time, give a name and phone number, and confirm aloud. Verify the appointment appears in the website and in [Cal.com Bookings](https://app.cal.com/bookings/upcoming). Also check that declining, repeating confirmation, or losing a time to another booking does not create an extra appointment.
