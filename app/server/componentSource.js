import {walkLayout} from '../shared/layoutTree.js';
import { columnClass, componentNames, componentCss } from '../shared/components.js';

// Generate individual, editable React modules from validated content bindings.
// The only dynamic tokens in source expressions are JSON string literals.
export function componentFiles(pieces={}) {
  const files = {};
  const imports = [];
  const exports = [];
  for (const [key,spec] of Object.entries(pieces)) {
    if (!Object.hasOwn(componentNames,key)) throw Error('Unknown component');
    const name = componentNames[key];
    const cols = (spec.groups||[]).map((group,i)=>{
      const attrs = JSON.stringify({className:columnClass(group),key:i});
      const children = group.map(slot=>'slots['+JSON.stringify(slot)+']').join(', ');
      return '    h("div", '+attrs+', '+children+')';
    });
    const body=spec.tree ? walkLayout(spec.tree,(tag,attrs,children)=>
      'h('+JSON.stringify(tag)+', '+JSON.stringify(attrs)+',\n    '+children.join(',\n    ')+')',
      slot=>'slots['+JSON.stringify(slot)+']') : 'h("div", { className: "ir-grid" },\n'+cols.join(',\n')+'\n  )';
    files['src/components/'+name+'.js'] = [
      'import { createElement as h } from "react";','',
      'export function '+name+'({ slots }) {',
      '  return '+body+';','}','',
    ].join('\n');
    files['src/components/'+name+'.css'] = componentCss(key,spec);
    imports.push('import { '+name+' } from "./'+name+'.js";');
    exports.push(key+':'+name);
  }
  files['src/components/index.js'] = [...imports,'export const components = {'+exports.join(', ')+'};',''].join('\n');
  return files;
}
