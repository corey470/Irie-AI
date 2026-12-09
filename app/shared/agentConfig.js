// The agent's operating configuration.
//
// A talking site is four layers: the business facts, the conversation, the
// action it may take, and the invitation that brings a visitor into the
// conversation. This file defines the last three.

/**
 * Agent names. The original build defaulted to "Mia"; these are the
 * alternatives a business can pick.
 */
export const AGENT_NAMES = [
  'Mia', 'Ava', 'Noah', 'Iris', 'Theo', 'Zoe', 'Hugo', 'Lena', 'Omar', 'Sofia',
];

/**
 * The one outcome the agent is trying to achieve. Deliberately narrow: an
 * agent that can do everything converts nobody, because it cannot be measured
 * and the business cannot approve it.
 */
export const OUTCOMES = [
  {
    id: 'book',
    label: 'Book visitors into appointments',
    blurb: 'Check availability and put them in the calendar.',
    capabilities: ['availability', 'book', 'lookup', 'reschedule', 'cancel'],
  },
  {
    id: 'call',
    label: 'Give them the phone number',
    blurb: 'Answer questions, then hand over the number.',
    capabilities: ['availability', 'lookup', 'transfer'],
  },
  {
    id: 'message',
    label: 'Take a message',
    blurb: 'Collect the caller’s details and pass them to the team.',
    capabilities: ['availability', 'lookup', 'message'],
  },
];

export const CAPABILITIES = {
  availability: { label: 'Check availability', risk: 'none' },
  book: { label: 'Book appointments', risk: 'writes-calendar' },
  lookup: { label: 'Look up appointments', risk: 'reads-calendar' },
  reschedule: { label: 'Reschedule appointments', risk: 'writes-calendar' },
  cancel: { label: 'Cancel appointments', risk: 'writes-calendar' },
  transfer: { label: 'Transfer to the business phone', risk: 'none' },
  message: { label: 'Take a message', risk: 'writes-leads' },
};

// Capabilities that change something outside Irie AI. They stay off until the
// business has approved the facts and a human has switched them on.
export const WRITE_CAPABILITIES = Object.entries(CAPABILITIES)
  .filter(([, c]) => c.risk !== 'none')
  .map(([id]) => id);

/**
 * How often the agent may invite a visitor into a conversation.
 *
 * The source video looped every five seconds. That is an unvalidated setting,
 * so it is not the default: the invitation waits, it is not repeated after a
 * dismissal, and it is capped.
 */
export const PROMPT_SCHEDULE = {
  firstDelayMs: 12_000,
  intervalMs: 60_000,
  maxPrompts: 3,
};

/**
 * How often the invitation may appear. The business chooses; the point is
 * that it is a decision, not a constant buried in the code.
 */
export const INVITATION_FREQUENCIES = [
  {
    id: 'gentle',
    label: 'Gentle',
    blurb: 'Once, well after the visitor has read the page.',
    firstDelayMs: 30_000,
    intervalMs: 120_000,
    maxPrompts: 1,
  },
  {
    id: 'balanced',
    label: 'Balanced',
    blurb: 'A few times, a minute apart, never after a dismissal.',
    firstDelayMs: 12_000,
    intervalMs: 60_000,
    maxPrompts: 3,
  },
  {
    id: 'persistent',
    label: 'Persistent',
    blurb: 'More often. Only sensible when the booking value is high.',
    firstDelayMs: 8_000,
    intervalMs: 30_000,
    maxPrompts: 5,
  },
];

export const DEFAULT_AGENT_CONFIG = {
  name: 'Mia',
  outcome: 'book',
  // Whether voice calls are recorded. If they are, the visitor is told so
  // before the conversation starts.
  recordsCalls: false,
  capabilities: OUTCOMES[0].capabilities,
  // The invitation is opt-in per project, and off until the facts are approved.
  invitation: {
    enabled: false,
    dismissed: false,
    promptsShown: 0,
    frequency: 'balanced',
  },
  // Nothing that writes outside Irie AI runs until a human approves it.
  activation: {
    factsApproved: false,
    liveActionsApproved: false,
    approvedAt: null,
  },
};

export function agentConfigFor(agent = {}) {
  return {
    ...DEFAULT_AGENT_CONFIG,
    ...agent,
    invitation: { ...DEFAULT_AGENT_CONFIG.invitation, ...(agent.invitation || {}) },
    activation: { ...DEFAULT_AGENT_CONFIG.activation, ...(agent.activation || {}) },
    capabilities: agent.capabilities?.length ? agent.capabilities : DEFAULT_AGENT_CONFIG.capabilities,
  };
}

/** What the agent is allowed to say it can do, given its capability list. */
export function capabilityLabels(capabilities = []) {
  return capabilities.map((id) => CAPABILITIES[id]?.label).filter(Boolean);
}

/**
 * Whether the agent may be switched on at all.
 *
 * The gate exists because the facts come from a scraped or typed source, and
 * an agent that books appointments from wrong hours causes real harm.
 */
export function activationGate(agent, facts) {
  const config = agentConfigFor(agent);
  const reasons = [];
  if (!facts || !facts.approved) {
    reasons.push('The business facts have not been reviewed.');
  }
  if ((facts?.conflicts || []).length) {
    reasons.push(`${facts.conflicts.length} conflict${facts.conflicts.length === 1 ? '' : 's'} in the facts need resolving.`);
  }
  if (!config.capabilities?.length) {
    reasons.push('No capabilities are allowed.');
  }
  return { allowed: reasons.length === 0, reasons };
}
