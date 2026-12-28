import {profileFor} from '../shared/rehearsal.js';

// Call only after the server resolves a valid, owner-scoped link.
export function linkedAnswers(project, source, {ownerPreview=false}={}) {
  if (!source) return project;
  // Reuse facts without overwriting the website or copying notes and call history.
  const {business,description,services,location,hours}=profileFor(source);
  // The same persona can also be used as a template for an unrelated business.
  const sameBusiness=business && business.trim().toLowerCase()===project.business?.name?.trim().toLowerCase();
  const facts=sameBusiness
    ? {name:business,description,services:services.split('\n'),city:location,hoursText:hours}
    : project.business;
  const {name,role,tone,appointments,transferTarget,takeMessages} = source.rehearsal;
  const rehearsal={name,role,tone,appointments,transferTarget,takeMessages};
  if (ownerPreview && sameBusiness) rehearsal.greeting=source.rehearsal.greeting || '';
  return {...project, business:facts, rehearsal};
}
