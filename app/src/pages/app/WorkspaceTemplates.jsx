import React, { useState } from 'react';
import { Link, useRouter } from '../../lib/router.jsx';
import { post } from '../../lib/api.js';
import Workspace from '../../components/Workspace.jsx';
import ShowcaseTile from '../../components/ShowcaseTile.jsx';
import AudioDemo from '../../components/AudioDemo.jsx';
import {
  SHOWCASE,
  WEBSITE_SHOWCASE,
  TALKING_SHOWCASE,
  AGENT_SHOWCASE,
  demoHref,
} from '../../../shared/showcase.js';
import { AGENT_TEMPLATES, TEMPLATES, templateById } from '../../../shared/templates.js';

export default function WorkspaceTemplates() {
  const { navigate } = useRouter();
  const [error, setError] = useState('');

  const create = async (payload) => {
    try {
      const data = await post('/api/projects', payload);
      navigate(`/projects/${data.project.id}`);
    } catch (e) {
      setError(e.message);
    }
  };

  const useDemo = (item) =>
    create({
      kind: item.kind === 'talking' ? 'both' : 'website',
      templateId: item.templateId,
      business: item.business,
    });

  const useAgent = (item) =>
    create({
      kind: 'agent',
      templateId: item.templateId,
      business: { name: item.business, industry: item.templateId === 'business' ? 'consultant' : item.templateId },
    });

  const useTemplate = (template) =>
    create({ kind: 'website', templateId: template.id, business: {} });

  const item = (s) => ({ ...s, templateLabel: templateById(s.templateId)?.label || s.templateId });

  return (
    <Workspace active="templates">
      <header className="app-head">
        <div>
          <h1 className="app-title">Templates</h1>
          <p className="app-sub">
            Finished sites and recorded agent calls. Pick one and it becomes a project you can edit.
          </p>
        </div>
        <div className="app-head-actions">
          <Link to="/templates" className="app-demos-link">
            Public gallery
          </Link>
          <Link to="/templates/new" className="app-new-btn">
            Design a template
          </Link>
        </div>
      </header>

      {error ? <p className="app-error">{error}</p> : null}

      <section className="app-demos" aria-labelledby="ws-agent-demos">
        <div className="app-demos-head">
          <div>
            <h2 id="ws-agent-demos">Agent templates</h2>
            <p>{AGENT_TEMPLATES.length} receptionists with their prompt, voice and functions written.</p>
          </div>
        </div>
        <div className="app-demos-row">
          <div className="au-grid">
            {AGENT_SHOWCASE.map((a) => (
              <AudioDemo key={a.id} item={a} onUse={useAgent} />
            ))}
          </div>
        </div>
      </section>

      <section className="app-demos" aria-labelledby="ws-site-demos">
        <div className="app-demos-head">
          <div>
            <h2 id="ws-site-demos">Website templates</h2>
            <p>Open the real page, then start a project from it.</p>
          </div>
          <span className="tpl-count">{WEBSITE_SHOWCASE.length} templates</span>
        </div>
        <div className="app-demos-row">
          <div className="sc-grid-5">
            {WEBSITE_SHOWCASE.map((s) => (
              <ShowcaseTile key={s.id} item={item(s)} to={demoHref(s.id)} onUse={useDemo} useLabel="Use" />
            ))}
          </div>
        </div>
      </section>

      <section className="app-demos" aria-labelledby="ws-talking-demos">
        <div className="app-demos-head">
          <div>
            <h2 id="ws-talking-demos">Talking website templates</h2>
            <p>A site with the receptionist already attached, wired for one trade.</p>
          </div>
          <span className="tpl-count">{TALKING_SHOWCASE.length} templates</span>
        </div>
        <div className="app-demos-row">
          <div className="sc-grid-5">
            {TALKING_SHOWCASE.map((s) => (
              <ShowcaseTile key={s.id} item={item(s)} to={demoHref(s.id)} onUse={useDemo} useLabel="Use" />
            ))}
          </div>
        </div>
      </section>

      <section className="app-shelf">
        <div className="app-demos-head">
          <div>
            <h2>Blank templates</h2>
            <p>The full set, including the ones with no public demo yet.</p>
          </div>
          <span className="tpl-count">{TEMPLATES.length} designs</span>
        </div>
        <div className="app-shelf-grid">
          {TEMPLATES.map((t) => (
            <button
              key={t.id}
              type="button"
              className="app-shelf-item"
              onClick={() => useTemplate(t)}
            >
              <span className="app-shelf-dot" style={{ background: t.theme.accent }} />
              <span className="min-w-0">
                <span className="block truncate text-sm font-medium">{t.label}</span>
                <span className="block truncate text-micro text-muted-foreground">{t.tagline}</span>
              </span>
              {t.premium ? <span className="app-shelf-pro">Pro</span> : null}
            </button>
          ))}
        </div>
      </section>
    </Workspace>
  );
}
