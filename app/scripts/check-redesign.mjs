import { directionOptions } from '../shared/artDirection.js';
import { withCover } from '../server/visualReview.js';
import { visibleSite } from '../shared/siteEdits.js';
import { exportSiteHtml } from '../shared/exportSite.js';
import { verifySource } from '../server/verifySource.js';
// Exercise the complete local pipeline without an account or a paid provider.
import { SITE_STARTERS, starterExample } from '../shared/websiteStudio.js';
import { createReviewBrowser, inspectHtml, reviewDesign } from '../server/designReview.js';
import { planDirection,compose } from '../server/redesign.js';

const browser = await createReviewBrowser();
const prepare = site => withCover(visibleSite(site));
const inspect = site => inspectHtml(exportSiteHtml(prepare(site)),undefined,browser);
try {
  let index = 0;
  for (const {id} of SITE_STARTERS.filter(s=>s.design.catalog)) {
    const site = starterExample(id);
    const brief = [
      site.design.business.photo ? ['Photo left','Photo right','Full cover'][index%3] : 'Centered text',
      ['Midnight','Terracotta','Evergreen','Monochrome'][index%4],
      index%2 ? 'Serif' : 'Sans serif',
      directionOptions(site).services.accordion ? 'Accordion' : index%2 ? 'List' : 'Cards',
    ].join(', ');
    index++;
    const {direction} = await planDirection(site,{brief});
    const review = await reviewDesign(compose(site,{direction}),{inspect});
    const prepared = prepare(review.candidate);
    await verifySource(prepared,exportSiteHtml(prepared));
    const screens = review.passes.at(-1);
    const passed = review.passed && screens.every(r=>r.visual?.verified.length===4 && r.visual.contrast>=3);
    if (!passed) process.exitCode = 1;
    console.log(id,passed?'PASS':'FAIL',brief,JSON.stringify(review.repairs),JSON.stringify(screens));
  }
  // Force a white-on-white cover to prove the pixel check and second render work.
  const site = starterExample('stillness');
  site.design.direction = {hero:'cover',palette:'forest'};
  const corrected = await reviewDesign(site,{inspect:async candidate=>{
    let html = exportSiteHtml(prepare(candidate));
    if (!candidate.design.direction.shade) {
      html = html.replace('</head>','<style>.designed-hero-media::after{background:white!important}</style></head>');
    }
    return inspectHtml(html,undefined,browser);
  }});
  if (!corrected.passed || !corrected.candidate.design.direction.shade || corrected.passes.length !== 2) {
    throw Error('Cover contrast regression');
  }
  console.log('Cover correction',corrected.passes.map(pass=>pass.map(screen=>screen.visual.contrast)));
} finally { await browser.close(); }
