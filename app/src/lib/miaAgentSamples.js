const audioDirectory = '/audio/hero/';

function recording(id, text) {
  return { text, audio: audioDirectory + id + '.mp3?v=mia-v1' };
}

export const miaAgentSamples = {
  salon: recording('salon', 'Thanks for calling Bloom Salon. This is Mia. I can help you book a haircut. What day works best for you?'),
  hvac: recording('hvac', 'Hi, this is Mia at Northside Heating and Air. I can help you request a repair. What seems to be the problem?'),
  law: recording('law', 'Thanks for calling Cedar Law. This is Mia. I can help you request a consultation. What kind of matter can we help you with?'),
};

export const sharedMiaSample = recording('mia', 'Hi, this is Mia. I can answer questions about the business, help you book a visit, or take a message. How can I help you today?');
