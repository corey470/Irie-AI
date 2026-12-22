import {styledDocument} from '../../shared/specialDesign.js';
import React, { useEffect, useRef } from 'react';
import { insertRiseCalendar } from '../../shared/riseCalendar.js';
import { showcaseQuestion } from '../../shared/projectShowcase.js';

const questionType = 'irie-showcase-question';
const bridge = `<script>document.addEventListener('click',event=>{
  const control=event.target.closest('button[data-mia-topic],button[data-mia-shortlist]');
  const question=(${showcaseQuestion.toString()})(control);
  if(!question)return;
  control.closest('[popover]:popover-open')?.hidePopover();
  parent.postMessage({type:'${questionType}',question},'*');
});</script>`;

export default function AuthoredSite({ site, template, mia, onAsk }) {
  const frame = useRef(null);
  useEffect(() => {
    if (!onAsk) return;
    function ask(event) {
      if (event.source !== frame.current?.contentWindow || event.data?.type !== questionType) return;
      const { question } = event.data;
      if (typeof question === 'string' && question.length <= 250) onAsk(question);
    }
    window.addEventListener('message', ask);
    return () => window.removeEventListener('message', ask);
  }, [onAsk]);
  const html = insertRiseCalendar(styledDocument(template.render(site, { frame: true, mia }),site.design), site);
  return <iframe ref={frame} title={site.meta?.title || site.brand?.name || 'Website'}
    sandbox="allow-scripts allow-popups allow-popups-to-escape-sandbox"
    srcDoc={onAsk ? html.replace('</body>', () => bridge + '</body>') : html}
    style={{ display: 'block', width: '100%', height: '100dvh', border: 0, background: template.background }} />;
}
