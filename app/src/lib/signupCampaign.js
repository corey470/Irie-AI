import {signupCampaign} from '../../shared/signupCampaign.js';

const browserKey = 'irie-signup-campaign';

export function captureSignupCampaign(query) {
  const campaign = signupCampaign(query.get('campaign'));
  if (!campaign) return;
  try { sessionStorage.setItem(browserKey, campaign); } catch { /* Browser storage is optional. */ }
}

export function campaignForSignup(query) {
  const direct = signupCampaign(query.get('campaign'));
  if (direct) return direct;
  try { return signupCampaign(sessionStorage.getItem(browserKey)); } catch { return ''; }
}

export function clearSignupCampaign() {
  try { sessionStorage.removeItem(browserKey); } catch { /* Browser storage is optional. */ }
}
