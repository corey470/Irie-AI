import React from 'react';
import { Link } from '../../lib/router.jsx';
import { ProductHero, SectionHead, ClosingCta } from '../../components/Product.jsx';
import { buildLink, productById } from '../../../shared/products.js';

const ACCENT = '#156d95';

const GROUPS = [
  {
    title: 'Scheduling & Payments',
    items: [
      { name: 'Square', logo: '/logos/square.png', desc: 'Appointments, catalog & payments' },
    ],
  },
  {
    title: 'Logging & CRM',
    items: [
      { name: 'Google Sheets', logo: '/logos/google-sheets.png', desc: 'Log call summaries and captured leads to a spreadsheet' },
      { name: 'Pipedrive', logo: '/logos/pipedrive.png', desc: 'Log calls and captured leads to the connected CRM' },
      { name: 'HubSpot', logo: '/logos/hubspot.png', desc: 'Recognize callers and log calls on Contacts' },
      { name: 'Salesforce', logo: '/logos/salesforce.svg', desc: 'Log calls and captured leads to the connected CRM' },
      { name: 'Zoho CRM', logo: '/logos/zoho.svg', desc: 'Log calls and captured leads to the connected CRM' },
      { name: 'Microsoft Dynamics 365', logo: '/logos/dynamics.svg', desc: 'Log calls and captured leads to the connected CRM' },
    ],
  },
  {
    title: 'Scheduling',
    items: [
      { name: 'Calendly', logo: '/logos/calendly.png', desc: 'Scheduling links and bookings' },
      { name: 'Acuity Scheduling', logo: '/logos/acuity.svg', desc: 'Appointment scheduling by Squarespace' },
      { name: 'Google Calendar', logo: '/logos/googlecalendar.png', desc: 'Availability and event booking on the business’s calendar' },
      { name: 'Cal.com', logo: '/logos/cal-com.png', desc: 'Open-source scheduling' },
      { name: 'Setmore', logo: '/logos/setmore.png', desc: 'Free appointment scheduling' },
      { name: 'SimplyBook.me', logo: '/logos/simplybook.png', desc: 'Online booking system' },
      { name: 'Housecall Pro', logo: '/logos/housecall-pro.svg', desc: 'Book jobs for home-service businesses' },
    ],
  },
  {
    title: 'Scheduling & CRM',
    items: [{ name: 'GoHighLevel', logo: '/logos/gohighlevel.svg', desc: 'Book calendars, recognize callers, and log calls in a sub-account' }],
  },
  {
    title: 'Support',
    items: [{ name: 'Zendesk', logo: '/logos/zendesk.svg', desc: 'Recognize callers and file tickets from the call' }],
  },
];

export default function Integrations() {
  return (
    <>
      <ProductHero
        accent={ACCENT}
        badge="15+ instant integrations"
        title={
          <>
            Every tool your AI product needs,
            <br />
            <span className="text-muted-foreground">connected automatically.</span>
          </>
        }
        sub="Pick the platforms your clients already use. Irie AI handles credentials, API wiring, and setup — so the product you build can book, log, and sync without manual workflows."
        primary={{ to: buildLink(productById('integrations'), 'agent=dental'), label: 'Start your build' }}
        secondary={{ to: '/ai-receptionist-builder', label: 'See how it wires up' }}
      />

      <section className="px-4 pb-24">
        <div className="mx-auto max-w-6xl space-y-14">
          {GROUPS.map((group) => (
            <div key={group.title}>
              <h2 className="mb-6 text-subtitle font-semibold">{group.title}</h2>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {group.items.map((item) => (
                  <div
                    key={item.name}
                    className="flex gap-4 rounded-2xl border border-border bg-card p-5 transition-colors hover:border-border-strong"
                  >
                    <div className="flex size-12 shrink-0 items-center justify-center rounded-2xl border border-border bg-background">
                      <img src={item.logo} alt="" className="size-7 object-contain" />
                    </div>
                    <div className="min-w-0">
                      <h3 className="font-semibold">{item.name}</h3>
                      <p className="mt-1 text-sm text-muted-foreground">{item.desc}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}

          <div className="rounded-2xl border border-border bg-card p-8 sm:p-10">
            <div className="flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
              <div className="max-w-xl">
                <h2 className="text-subtitle font-semibold">Custom integrations</h2>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                  Don’t see your platform? Describe any booking, CRM, or scheduling tool and Irie AI can
                  auto-build a custom connection — including Vagaro, Booksy, Fresha, and dozens more.
                </p>
              </div>
              <Link
                to="/signup?agent=dental"
                className="inline-flex h-10 shrink-0 items-center gap-2 rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
              >
                Request a connection
                <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" fill="currentColor" viewBox="0 0 256 256" className="size-3.5">
                  <path d="M204,64V168a12,12 0,0 1,-24 0V93L72.49,200.49a12,12 0,0 1,-17 -17L163,76H88a12,12 0,0 1,0 -24H192A12,12 0,0 1,204 64Z" />
                </svg>
              </Link>
            </div>
          </div>
        </div>
      </section>

      <ClosingCta
        accent={ACCENT}
        title="Connect the tools your clients already use"
        body="Every booking, lead and call log lands where your client expects it — without a webhook in sight."
        primary={{ to: buildLink(productById('integrations'), 'agent=dental'), label: 'Start your build' }}
        secondary={{ to: '/ai-receptionist-builder', label: 'See the receptionist' }}
      />
    </>
  );
}
