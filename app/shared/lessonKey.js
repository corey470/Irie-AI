// Match polite rephrasings, not different policies. Keep qualifiers, negation,
// place names and numbers. No fuzzy substring matching or transcript storage.
export function lessonKey(question) {
  const words = question.normalize('NFKC').toLowerCase()
    .replace(/[’']/g, '').replace(/[^\p{L}\p{N}%$€£]+/gu, ' ').trim();
  return words.replace(/^(?:(?:hey|hi|hello|please|thanks|could you tell me|can you tell me|i was wondering if|id like to know if) )+/, '')
    .replace(/ please$/, '')
    .replace(/^(?:could you|would you|can you|do you) (?:please )?(fix|repair|service|install|replace|offer|provide|accept|take|allow|handle|deliver)\b/, '$1')
    .replace(/^repair /, 'fix ')
    .replace(/^(?:what are your|what are the|tell me your) (?:business )?hours$/, 'hours')
    .replace(/^(?:when do you close|what time do you close)\b/, 'closing time')
    .replace(/^(?:when do you open|what time do you open)\b/, 'opening time')
    .replace(/^(?:is it possible to|could i|can i) (?:schedule|book)\b/, 'book')
    .replace(/^(?:is there|do you offer|do you have|can i get) (?:a )?free estimate$/, 'free estimate')
    .trim();
}
