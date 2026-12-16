import React from 'react';
import { buildLink, productById } from '../../../shared/products.js';
import {
  ProductHero,
  HowItWorks,
  CompareTable,
  Artefacts,
  SampleCall,
  ClosingCta,
} from '../../components/Product.jsx';

const ACCENT = '#31c8df';

export default function ReceptionistBuilder() {
  return (
    <>
      <ProductHero
        accent={ACCENT}
        badge="No-code AI receptionist builder"
        title={
          <>
            Build an AI receptionist
            <br />
            <span className="text-muted-foreground">without writing a single line of code.</span>
          </>
        }
        sub="Irie AI turns your description into a live voice agent — with the right voice, a tuned prompt, optional Cal.com scheduling, and deployment straight into your Retell AI account."
        primary={{ to: buildLink(productById('receptionist'), 'agent=dental'), label: 'Start your build' }}
        secondary={{ to: '#how-it-works', label: 'See how it works' }}
      />

      <SampleCall accent={ACCENT} />

      <HowItWorks
        accent={ACCENT}
        title="How it works"
        sub="From a sentence to a receptionist your client can call."
        steps={[
          {
            title: 'Describe the receptionist',
            body: "One sentence about the business and what callers need — for your own line or a client's. Sign up with an email and a code and it opens in the builder — free until you publish.",
          },
          {
            title: 'Shape it in the chat',
            body: 'Irie AI writes the prompt from the website or a few facts. Pick the voice, what it handles and the software it uses — in the chat or the panel.',
          },
          {
            title: 'Publish — it’s built in your Retell account',
            body: 'Press Build and the agent is ready. Connect a Retell API key and press Deploy to Retell to create it inside your own account — or talk to it in the browser straight away.',
          },
          {
            title: 'Connect tools and go live',
            body: 'Test Mia against the practice calendar, then connect a Cal.com event for live appointments. Manage your phone number in Retell.',
          },
        ]}
      />

      <Artefacts
        accent={ACCENT}
        title="What a build hands back"
        sub="Four artefacts, all editable afterwards. Nothing is locked inside a tool you do not own."
        items={[
          { mark: '1', name: 'A tuned prompt', body: 'Role, rules, tone and escalation, written for spoken conversations rather than a chat window.' },
          { mark: '2', name: 'A chosen voice', body: 'Five voices with different pace and warmth, matched to the business you described.' },
          { mark: '3', name: 'Wired functions', body: 'Booking, transfers, message taking and call logging, attached to the agent itself.' },
          { mark: '4', name: 'Your agent', body: 'Built in your own Retell account, with your numbers and your call history.' },
        ]}
      />

      <CompareTable
        accent={ACCENT}
        title="DIY vs Irie AI"
        sub="Why builders switch from stitching Retell, n8n, and ElevenLabs by hand."
        rows={[
          { label: 'Setup time', diy: 'Days to weeks', tender: 'Under 5 minutes' },
          { label: 'Tools required', diy: 'Retell + n8n + prompt engineering', tender: 'IRiE AI and your provider accounts' },
          { label: 'Integrations', diy: 'Manual API wiring per client', tender: 'Retell voice and Cal.com booking' },
          { label: 'Voice & prompts', diy: 'Trial and error', tender: 'Curated voices + tuned prompts' },
          { label: 'Agent ownership', diy: 'Your Retell account', tender: 'Your Retell account' },
        ]}
      />

      <ClosingCta
        accent={ACCENT}
        title="Ready for your client"
        body="Build your first receptionist in a few minutes. Free to build, and you only need a plan when the agent goes live."
        primary={{ to: buildLink(productById('receptionist'), 'agent=dental'), label: 'Start your build' }}
        secondary={{ to: '/talking-websites', label: 'Attach it to a website' }}
      />
    </>
  );
}
