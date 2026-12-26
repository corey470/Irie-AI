export function projectEntry(user, { kind = 'website', source, start, agent, calendar } = {}) {
  const params = new URLSearchParams({ kind });
  if (source) params.set('source', source);
  if (start) params.set('start', start);
  if (start && start !== 'original' && kind === 'website' && !calendar && !source && (!user || user.plan === 'free')) params.set('quick','1');
  if (agent) params.set('agent', agent);
  if (calendar) params.set('calendar', calendar);
  return `${user ? '/projects/new' : '/signup'}?${params}`;
}

export const GETDESIGN_SETUP_PATH = '/projects/getdesign';
export const MIA_CALL_HISTORY_PATH = '/projects/call-history';

export function miaCallHistoryPath(projectId) {
  return MIA_CALL_HISTORY_PATH + (projectId ? '?business=' + encodeURIComponent(projectId) : '');
}

export function projectPath(project) {
  return `/projects/${project.id}${project.getDesign ? '/getdesign' : ''}`;
}

export function projectQuery(query) {
  const params = new URLSearchParams();
  for (const name of ['kind', 'source', 'start', 'agent', 'calendar', 'prompt', 'quick', 'idea', 'fromAgent']) {
    if (query.get(name)) params.set(name, query.get(name));
  }
  return params.size ? `?${params}` : '';
}

export function operatorEntry(user, { source, business } = {}, authPath = '/signup') {
  const params = new URLSearchParams();
  if (!user) params.set('operator', '1');
  if (source) params.set('source', source);
  const record = /^biz_[\w-]{12}$/.test(business || '') ? business : '';
  if (!user && record) params.set('business', record);
  return (user ? '/businesses' + (record ? '/' + record : '') : authPath) + (params.size ? '?' + params : '');
}

export function getDesignBusinessPath(businessId) {
  return GETDESIGN_SETUP_PATH + '?business=' + encodeURIComponent(businessId);
}

// Open the website's existing rehearsal. A linked standalone agent already has its own row.
export function hasSiteAgent(p) {
  return p.kind==='both' && !!p.agent && !p.linkedAgent && !p.site?.example && !!p.site;
}

export function agentPath(p) {
  return p.kind==='both' ? '/projects/'+p.id+'?view=agent' : projectPath(p);
}
