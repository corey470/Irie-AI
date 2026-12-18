// The server annotates the app shell at runtime. This only controls presentation.
export const freeBeta = typeof document !== 'undefined' && document.documentElement.hasAttribute('data-free-beta');

// The customer workflow is independent of the launch holds. The beta marker
// remains a back-compatible way to select it on older deployments.
export const customerWorkspace = freeBeta || (typeof document !== 'undefined' &&
  document.documentElement.hasAttribute('data-customer-workspace'));
