(() => {
  const script = document.currentScript;
  const projectId = script?.dataset.miaProject || '';
  if (!script?.src || !/^prj_[A-Za-z0-9_-]{12}$/.test(projectId)) return;
  const origin = new URL(script.src);
  if (origin.protocol !== 'https:') return;

  function mount() {
    if (!script.isConnected || document.querySelector('irie-mia-assistant')) return;
    const host = document.createElement('irie-mia-assistant');
    const shadow = host.attachShadow({ mode: 'open' });
    shadow.innerHTML = TEMPLATE;
    const launcher = shadow.querySelector('.launcher');
    const panel = shadow.querySelector('.panel');
    const close = shadow.querySelector('.close');
    const call = document.createElement('a');
    call.className = 'call';
    call.textContent = 'Start a test call';
    call.href = new URL('/mia/private/' + projectId, origin).href;
    call.target = '_blank';
    call.rel = 'noopener noreferrer';

    function setOpen(open) {
      launcher.setAttribute('aria-expanded', String(open));
      panel.hidden = !open;
      if (open) {
        panel.append(call);
        close.focus();
      } else {
        call.remove();
        launcher.focus();
      }
    }

    launcher.addEventListener('click', () => setOpen(panel.hidden));
    close.addEventListener('click', () => setOpen(false));
    shadow.addEventListener('keydown', (event) => {
      if (event.key !== 'Escape' || panel.hidden) return;
      event.preventDefault();
      event.stopPropagation();
      setOpen(false);
    });

    // A layout-mounted script owns the adjacent element, so replacing that
    // layout's mount container also removes the launcher.
    if (script.closest('body')) script.after(host);
    else document.body.append(host);
  }

  const TEMPLATE = `
    <style>
      :host {
        all: initial;
        position: fixed;
        z-index: 1000;
        right: max(12px, env(safe-area-inset-right));
        bottom: max(12px, env(safe-area-inset-bottom));
        font: 15px/1.45 system-ui, sans-serif;
        color: #24312c;
        display: grid;
        justify-items: end;
        gap: 10px;
      }
      * { box-sizing: border-box; }
      [hidden] { display: none; }
      button, a { font: inherit; }
      .launcher, .call {
        border: 0;
        border-radius: 999px;
        background: #a33e26;
        color: #fff;
        font-weight: 700;
        cursor: pointer;
      }
      .launcher { min-height: 44px; padding: 0 18px; box-shadow: 0 8px 24px #18261d38; }
      .call { display: inline-flex; align-items: center; min-height: 44px; padding: 0 15px; text-decoration: none; }
      .launcher:hover, .call:hover { background: #8d321e; }
      .panel {
        position: relative;
        width: 280px;
        max-width: calc(100vw - max(12px, env(safe-area-inset-left)) - max(12px, env(safe-area-inset-right)));
        max-height: max(64px, calc(100dvh - max(12px, env(safe-area-inset-bottom)) - max(12px, env(safe-area-inset-top)) - 54px));
        overflow: auto;
        padding: 18px;
        border: 1px solid #dddcd8;
        border-radius: 24px;
        background: #fff;
        box-shadow: 0 14px 40px #18261d40;
      }
      h2 { margin: 0; padding-right: 44px; font-size: 19px; line-height: 1.35; }
      p { margin: 10px 0 14px; padding-right: 20px; }
      .close {
        position: absolute;
        top: 7px;
        right: 7px;
        width: 44px;
        height: 44px;
        border: 0;
        border-radius: 50%;
        background: transparent;
        color: inherit;
        font-size: 23px;
        cursor: pointer;
      }
      .close:hover { background: #f1ece8; }
      button:focus-visible, a:focus-visible { outline: 2px solid #174b43; outline-offset: 3px; }
    </style>
    <section class="panel" id="mia-test-panel" role="dialog" aria-labelledby="mia-title" hidden>
      <h2 id="mia-title">Mia</h2>
      <button type="button" class="close" aria-label="Close Mia panel">×</button>
      <p>Try a practice appointment. Sign in to Irie AI to start.</p>
    </section>
    <button type="button" class="launcher" aria-expanded="false" aria-controls="mia-test-panel">Talk to Mia</button>
  `;

  if (document.body) mount();
  else document.addEventListener('DOMContentLoaded', mount, { once: true });
})();
