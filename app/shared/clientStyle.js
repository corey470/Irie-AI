// Read only presentation roles, never descriptions, markup, references or code.
// The original file stays in the operator's browser.
export function clientStyle(data) {
  const extract = (group, pattern, max) => Object.fromEntries(
    Object.entries(data?.[group] || {}).flatMap(([name, token]) => {
      if (!/^[a-z][a-z0-9-]{0,47}$/i.test(name)) return [];
      const raw = token?.$value;
      const value = group==='fontFamily' && Array.isArray(raw) ? raw[0] : raw;
      return typeof value==='string' && pattern.test(value) ? [[name,value]] : [];
    }).slice(0,max)
  );
  const colors=extract('color',/^#(?:[a-f0-9]{6}|[a-f0-9]{3})$/i,32);
  if(Object.keys(colors).length<2) throw new Error('Choose a GetDesign DTCG JSON export with at least two colors.');
  const length=/^(?:0|\d{1,3}(?:\.\d{1,3})?(?:px|rem))$/;
  return {colors,fonts:extract('fontFamily',/^[a-z0-9][a-z0-9 .-]{0,62}$/i,12),
    spacing:extract('spacing',length,12),corners:extract('rounded',length,10)};
}
