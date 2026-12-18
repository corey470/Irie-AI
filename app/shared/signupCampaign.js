export const firstCustomerCampaign = {
  id: 'v1-first-customers',
  label: 'V1 first customers',
};

export function signupCampaign(value) {
  return value === firstCustomerCampaign.id ? value : '';
}
