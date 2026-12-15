// The component program sees only section names and approved binding names.
export const pageProgram = [
  "if (key === 'hero') {",
  "  const copy = box({padding:52,gap:24}, 'title', 'intro', 'actions');",
  "  return slots.includes('photo') ? row(46,copy,'photo') : box({padding:72,align:'center'},copy);",
  "}",
  "if (key === 'services') return box({padding:44,gap:38},'title','items');",
  "if (key === 'footer') return box({padding:46,tone:'ink'},row(64,stack('identity','note'),stack('action','top')));",
  "if (['showcase','gallery','steps','pricing'].includes(key)) return box({padding:26,gap:32},...slots);",
  "return box({padding:44},row(36,...slots));",
].join('\n');
