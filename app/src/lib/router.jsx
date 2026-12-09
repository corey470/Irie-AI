import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

const RouterContext = createContext({ path: '/', navigate: () => {} });

const normalize = (p) => (p.length > 1 ? p.replace(/\/+$/, '') : p);

// A link's target, split into the part the router cares about and a hash.
function splitTarget(to = '') {
  const hashAt = to.indexOf('#');
  if (hashAt < 0) return { base: to, hash: '' };
  return { base: to.slice(0, hashAt) || window.location.pathname, hash: to.slice(hashAt) };
}

// Scroll to an element by id, once the browser has laid it out. Falls back
// to the top of the page when the id is not on the current route.
function scrollToHash(hash) {
  if (!hash) return false;
  const id = decodeURIComponent(hash.slice(1));
  if (!id) return false;
  const el = document.getElementById(id);
  if (!el) return false;
  el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  return true;
}

export function RouterProvider({ children }) {
  const [path, setPath] = useState(() => normalize(window.location.pathname + window.location.search));

  useEffect(() => {
    const onPop = () => setPath(normalize(window.location.pathname + window.location.search));
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  const navigate = useCallback((to, { replace = false, scroll = true } = {}) => {
    const { hash } = splitTarget(to);

    if (replace) window.history.replaceState({}, '', to);
    else window.history.pushState({}, '', to);
    // Read the resolved location back — a relative target like "#faq" must
    // not replace the path with the fragment.
    setPath(normalize(window.location.pathname + window.location.search));

    if (!scroll) return;

    if (hash) {
      // Give the new view a frame to render before looking for the target.
      requestAnimationFrame(() => {
        if (!scrollToHash(hash)) window.scrollTo({ top: 0, behavior: 'auto' });
      });
      return;
    }

    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  const value = useMemo(() => ({ path, navigate }), [path, navigate]);
  return <RouterContext.Provider value={value}>{children}</RouterContext.Provider>;
}

export const useRouter = () => useContext(RouterContext);

export function Link({ to, children, onClick, ...rest }) {
  const { navigate } = useRouter();
  const isExternal = /^https?:|^mailto:|^tel:/.test(to || '');
  return (
    <a
      href={to}
      onClick={(e) => {
        if (isExternal) return;
        // Let the browser handle modified clicks (new tab, download, etc.).
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
        e.preventDefault();
        onClick?.(e);
        navigate(to);
      }}
      {...rest}
    >
      {children}
    </a>
  );
}

export function useQuery() {
  const { path } = useRouter();
  const idx = path.indexOf('?');
  const raw = idx >= 0 ? path.slice(idx + 1) : '';
  const hashAt = raw.indexOf('#');
  return useMemo(() => new URLSearchParams(hashAt >= 0 ? raw.slice(0, hashAt) : raw), [raw]);
}
