// The public loader receives only an opaque project ID. Calls continue to
// authenticate on the same owner-only voice route as a direct Mia link.
export function getMiaWidgetSetup(privateLink) {
  let url;
  try { url = new URL(privateLink); } catch { return null; }
  const projectId = url.pathname.match(/^\/mia\/private\/(prj_[A-Za-z0-9_-]{12})$/)?.[1];
  if (url.protocol !== 'https:' || !projectId || url.username || url.password || url.search || url.hash) return null;

  const source = url.origin + '/mia-widget.js';
  const script = '<script src="' + source + '" data-mia-project="' + projectId + '" defer></script>';
  const instructions = [
    'Open the selected GetDesign template as a private draft. Keep General access set to Only people invited and leave the site unpublished.',
    'Install the floating Mia assistant once in the shared site layout so it appears on all existing and future pages. Preserve page content and navigation.',
    script,
    'In a React Canvas layout, render a dedicated mount element outside transformed containers. In a useEffect, create this script with document.createElement("script"), set its src and data-mia-project exactly as above, and append it to the mount. On unmount, clear that mount’s children. Save the shared layout and refresh the preview build.',
    'Verify that the bottom-right Talk to Mia button opens a panel on Home and a secondary page. Its Start a test call action must open ' + url.href + ' in a new tab. This is the sign-in-only link for the business’s test calendar.',
  ].join('\n\n');
  return { script, instructions };
}
