// Calendar connections.
//
// The agent may only touch a calendar through the capabilities its project
// allows. The calendar is the authoritative record: a booking is only ever
// reported as confirmed when the calendar itself says so.
//
// Two kinds of connection exist:
//   - a sandbox, which records test bookings locally and is clearly marked
//   - a live provider, which needs an API key and a human approval

export const CALENDAR_PROVIDERS = [
  {
    id: 'sandbox',
    label: 'Test calendar',
    blurb:
      'Records bookings on this server so you can check the flow without touching a real calendar. Every event is marked as a test.',
    needsKey: false,
    live: false,
  },
  {
    id: 'calcom',
    label: 'Cal.com',
    blurb: 'A real calendar. Needs an API key and the event type to book into.',
    needsKey: true,
    live: true,
    baseUrl: 'https://api.cal.com/v2',
  },
];

export const CALENDAR_PROVIDER_IDS = CALENDAR_PROVIDERS.map((p) => p.id);

export const providerById = (id) => CALENDAR_PROVIDERS.find((p) => p.id === id) || null;

/**
 * The calendar tools the model may call.
 *
 * `risk: 'writes'` marks the ones that change someone's calendar. They are
 * only ever offered when the project's capability list includes them and the
 * connection has been approved.
 */
export const CALENDAR_TOOLS = {
  check_availability: {
    name: 'check_availability',
    description:
      'List the appointment times that are actually free on the business calendar. Always call this before offering a time.',
    risk: 'reads',
    capability: 'availability',
    parameters: {
      type: 'object',
      properties: {
        date: { type: 'string', description: 'The day to check, as YYYY-MM-DD.' },
      },
      required: ['date'],
    },
  },
  book_appointment: {
    name: 'book_appointment',
    description:
      'Book an appointment on the business calendar. Only call this after the visitor has chosen a specific time and given their name and contact details.',
    risk: 'writes',
    capability: 'book',
    parameters: {
      type: 'object',
      properties: {
        name: { type: 'string', description: "The visitor's full name." },
        email: { type: 'string', description: "The visitor's email address." },
        phone: { type: 'string', description: "The visitor's phone number." },
        start: { type: 'string', description: 'The appointment start, ISO 8601.' },
        notes: { type: 'string', description: 'What the visitor wants, in their words.' },
      },
      required: ['name', 'start'],
    },
  },
  lookup_appointment: {
    name: 'lookup_appointment',
    description: "Look up a visitor's existing appointments.",
    risk: 'reads',
    capability: 'lookup',
    parameters: {
      type: 'object',
      properties: {
        email: { type: 'string', description: "The visitor's email address." },
      },
      required: ['email'],
    },
  },
  reschedule_appointment: {
    name: 'reschedule_appointment',
    description: 'Move an existing appointment to a different time.',
    risk: 'writes',
    capability: 'reschedule',
    parameters: {
      type: 'object',
      properties: {
        id: { type: 'string', description: 'The booking to move.' },
        start: { type: 'string', description: 'The new start, ISO 8601.' },
      },
      required: ['id', 'start'],
    },
  },
  cancel_appointment: {
    name: 'cancel_appointment',
    description: 'Cancel an existing appointment.',
    risk: 'writes',
    capability: 'cancel',
    parameters: {
      type: 'object',
      properties: {
        id: { type: 'string', description: 'The booking to cancel.' },
        reason: { type: 'string', description: 'Why it is being cancelled.' },
      },
      required: ['id'],
    },
  },
};

/**
 * Which tools a project's agent may call.
 *
 * Read-only tools are offered when the calendar is connected at all. Write
 * tools need both the capability and an approved live connection, so a
 * misconfigured agent cannot quietly book people into a real calendar.
 */
export function allowedTools({ capabilities = [], connected = false, liveApproved = false } = {}) {
  const tools = [];
  for (const [id, tool] of Object.entries(CALENDAR_TOOLS)) {
    if (!capabilities.includes(tool.capability)) continue;
    if (tool.risk === 'writes' && !(connected && liveApproved)) continue;
    if (!tool.risk && !connected) continue;
    tools.push({
      type: 'function',
      function: {
        name: tool.name,
        description: tool.description,
        parameters: tool.parameters,
      },
    });
  }
  return tools;
}

/** Tools the model may call, including only ones the calendar supports. */
export function supportedToolNames() {
  return Object.keys(CALENDAR_TOOLS);
}
