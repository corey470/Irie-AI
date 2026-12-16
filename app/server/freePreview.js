// Count accounts once, regardless of how many drafts, edits or reloads they make.
export function recordReturn(user, save, now=Date.now()) {
  if (user.returnedToProjects || !(now-Date.parse(user.createdAt) >= 86400000)) return;
  user.returnedToProjects=true;
  save();
}

export function previewCounts({users, events, projects}, since) {
  const accounts=new Map(users.filter(u=>Date.parse(u.createdAt)>=since &&
    !u.email?.toLowerCase().endsWith('.invalid')).map(u=>[u.id,u]));
  const built=new Set(events.filter(e=>e.kind==='build' && ['website','both'].includes(e.detail?.kind)).map(e=>e.userId));
  const links=new Set(projects.filter(p=>p.shareToken && p.site && !p.site.example).map(p=>p.userId));
  const counted=ids=>({
    signups:ids.length,
    builtWebsite:ids.filter(id=>built.has(id)).length,
    activePreviewLink:ids.filter(id=>links.has(id)).length,
    reopenedWorkspaceAfter24h:ids.filter(id=>accounts.get(id).returnedToProjects).length
  });
  const quick=new Set(events.filter(e=>e.kind==='signup' && e.detail?.entry==='quick').map(e=>e.userId));
  const ids=[...accounts.keys()];
  return {all:counted(ids),startFree:counted(ids.filter(id=>quick.has(id)))};
}
