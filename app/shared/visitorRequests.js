export const visitorRequestTypes = {
  inquiry: { action:'Send an inquiry', label:'Website inquiry', details:'What would you like to ask?' },
  estimate: { action:'Request an estimate', label:'Estimate request', details:'What would you like estimated?' },
};

export const visitorRequestLimits = { name:80, callback:120, text:500 };

export function visitorConfirmationText({ to, name, text, type, business }) {
  const estimate = type === 'estimate';
  const label = estimate ? 'estimate request' : 'inquiry';
  const next = estimate
    ? 'The business can follow up at '+to+' after reviewing your details. It can provide pricing and timing in its reply.'
    : 'The business can follow up at '+to+' after reviewing your inquiry.';
  return 'Hi '+name+',\n\nYour '+label+' for '+business+' was saved.\n\nWhat you sent\n'+text+
    '\n\nWhat happens next\n'+next;
}

export function validReplyContact(value) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value) ||
    /^\+?[\d .()-]{7,22}$/.test(value) && /^\+?\d{7,15}$/.test(value.replace(/[ .()-]/g,''));
}

export function visitorRequestIntent(question) {
  const input = question.trim().toLowerCase();
  if (/^(?:tell me about )?(?:send an inquiry|start an inquiry)$/.test(input) ||
      /^(?:i (?:want|would like) to |can i )?(?:send|make|submit) (?:an? )?(?:inquiry|enquiry)\b/.test(input)) return 'inquiry';
  if (/^(?:tell me about )?request an estimate$/.test(input) ||
      /^(?:can (?:i|you)|could (?:i|you)|how (?:can|do) i|i (?:need|want|would like)|please|request)\b.*\b(?:estimate|quote)\b/.test(input)) return 'estimate';
  return null;
}
