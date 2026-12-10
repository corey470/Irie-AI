import { openRoadExample, renderOpenRoad, OPEN_ROAD_ASSET_DIR, OPEN_ROAD_VERSION } from './openRoad.js';
import { renderSignalBloom, signalBloomExample, SIGNAL_BLOOM_ASSET_DIR, SIGNAL_BLOOM_VERSION } from './signalBloom.js';

const templates = [
  { version: OPEN_ROAD_VERSION, assetDir: OPEN_ROAD_ASSET_DIR, background: '#49fcd4', example: openRoadExample, render: renderOpenRoad },
  { version: SIGNAL_BLOOM_VERSION, assetDir: SIGNAL_BLOOM_ASSET_DIR, background: '#050505', example: signalBloomExample, render: renderSignalBloom },
];

export const authoredTemplateFor = (design) => templates.find(({ version }) => version === design?.sourceTemplate);
export const AUTHORED_ASSET_DIRS = templates.map(({ assetDir }) => assetDir);
