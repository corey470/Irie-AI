// This list is a selection policy, not an entitlement. The server checks the
// pinned route against the public capability and retention lists before use.
export const studioModels = [
  ['openai/gpt-6.3-astra', 'GPT-6.3 Astra', 'openai'],
  ['anthropic/claude-opus-5.5', 'Claude Opus 5.5', 'amazon-bedrock', 'json_object'],
  ['google/gemini-4-carbon', 'Gemini 4 Carbon', 'google-vertex/global', null],
  ['openai/gpt-6.2-sol', 'GPT-6.2 Sol', 'openai'],
  ['anthropic/claude-sonnet-5.5', 'Claude Sonnet 5.5', 'amazon-bedrock', 'json_object'],
  ['google/gemini-4-neon', 'Gemini 4 Neon', 'google-vertex/global', null],
  ['openai/gpt-6-luna', 'GPT-6 Luna', 'openai'],
  ['anthropic/claude-fable-5.2', 'Claude Fable 5.2', 'google-vertex/global', null],
  ['anthropic/claude-opus-4.6', 'Claude Opus 4.6', 'amazon-bedrock'],
// A null format keeps the direct model listing but disables the fal route.
].map(([id, label, tag, format = 'json_schema']) => ({id, label, tag, format, family: id.split('/')[0]}));

export const isFalModel = (id) => typeof id === 'string' && id.startsWith('fal:');
export const defaultAuthor = 'openai/gpt-6.3-astra';
export const defaultJudge = 'anthropic/claude-opus-5.5';
