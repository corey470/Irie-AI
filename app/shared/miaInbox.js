import { validReplyContact, visitorRequestTypes } from './visitorRequests.js';

export const inboxStatuses = Object.freeze({ new:'New', contacted:'Contacted', closed:'Closed' });

export function validInboxStatus(value) {
  return typeof value === 'string' && Object.hasOwn(inboxStatuses,value);
}

export function inboxStatus(message) {
  return validInboxStatus(message.status) ? message.status : 'new';
}

export function validMiaRequestId(value) {
  return typeof value === 'string' && /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/.test(value);
}

export function miaInboxPath(projectId, requestId) {
  return '/projects/'+projectId+'?view=agent'+(validMiaRequestId(requestId) ? '&request='+requestId : '');
}

export function inboxReplyContact(callback) {
  if (typeof callback !== 'string' || callback.length>120 || !validReplyContact(callback)) return null;
  if (callback.includes('@')) {
    // Accept one mailbox. Keep URI headers and additional recipients out of the address.
    return /^[\p{L}\p{N}!#$%&'*+\/=?^_`{|}~.-]+@[\p{L}\p{N}][\p{L}\p{N}.-]*$/u.test(callback)
      ? { channel:'email', address:callback } : null;
  }
  return { channel:'text', address:callback.replace(/[ .()-]/g,'') };
}

export function inboxReplySubject(message) {
  const type = Object.hasOwn(visitorRequestTypes,message.type) ? visitorRequestTypes[message.type].label : 'Your message';
  return 'Re: '+type;
}

export function inboxReplyLink(contact, subject, body) {
  if (!contact) return undefined;
  const encode = value => new URLSearchParams([['',value]]).toString().slice(1).replace(/\+/g,'%20');
  if (contact.channel==='text') return 'sms:'+contact.address+'?body='+encode(body);
  const address = contact.address.split('@').map(encode).join('@');
  return 'mailto:'+address+'?subject='+encode(subject)+'&body='+encode(body.replace(/\r\n?|\n/g,'\r\n'));
}
