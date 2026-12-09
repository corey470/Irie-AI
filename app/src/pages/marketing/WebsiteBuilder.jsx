import React from 'react';
import { buildLink, productById } from '../../../shared/products.js';
import {
  ProductHero,
  HowItWorks,
  Artefacts,
  ClosingCta,
} from '../../components/Product.jsx';

const ACCENT = '#167e6c';

export default function WebsiteBuilder() {
  return (
    <>
      <ProductHero
        accent={ACCENT}
        badge="No-code AI website builder"
        title={
          <>
            Build a client’s website
            <br />
            <span className="text-muted-foreground">from a name and a sentence.</span>
          </>
        }
        sub="Irie AI researches the business, writes a polished one-page site on a professional template, and hosts it. Attach a receptionist and the site talks to its visitors."
        primary={{ to: buildLink(productById('website'), 'template=auralink'), label: 'Start your build' }}
        secondary={{ to: '/#templates', label: 'Browse templates' }}
      />

      <HowItWorks
        accent={ACCENT}
        title="How it works"
        sub="From a business name to a site your client can share."
        steps={[
          {
            title: 'Name the business',
            body: "Give Irie AI the business’s name or website. It researches the real details — services, hours, address, phone — and never invents reviews, prices, or numbers.",
          },
          {
            title: 'It writes the whole site',
            body: 'Irie AI picks a professional template that suits the business, writes every section to fit the design, and shoots a matching set of photos where the design uses them. Change anything in the chat or the panel, or switch templates in a click.',
          },
          {
            title: 'Make it talk',
            body: 'Attach an AI receptionist and visitors can press Talk to ask questions and book, right on the page. Use one you’ve built, or start a new one from the site.',
          },
          {
            title: 'Publish and hand it over',
            body: 'Pick a plan (from $20 a month) and publish: Irie AI hosts the site on its own link. You can also download it and host it anywhere.',
          },
        ]}
      />

      <Artefacts
        accent={ACCENT}
        title="What a build hands back"
        sub="Real content from the business, not lorem ipsum — and every section editable afterwards."
        items={[
          { mark: '1', name: 'Researched details', body: 'Services, hours, address and phone read from the real business, never guessed.' },
          { mark: '2', name: 'Written copy', body: 'A hero, about, services, testimonials and FAQ — written to fit the business.' },
          { mark: '3', name: 'A chosen template', body: 'One of seventeen designs, each with its own palette, type and section plan.' },
          { mark: '4', name: 'A live link', body: 'Published on its own address, or downloadable as a project you can host anywhere.' },
        ]}
      />

      <ClosingCta
        accent={ACCENT}
        title="A site your client can open tonight"
        body="Start from a template or describe the business in a sentence. You can change every word before it goes live."
        primary={{ to: buildLink(productById('website'), 'template=auralink'), label: 'Start your build' }}
        secondary={{ to: '/ai-receptionist-builder', label: 'Build a receptionist too' }}
      />
    </>
  );
}
