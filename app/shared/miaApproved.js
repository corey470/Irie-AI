// Private handbook prose never enters this format. The operator chooses each
// visitor-facing question, its alternate phrasings and the one spoken script.
export const maxReplies=64;
export const maxPhrases=5;
export const maxBatch=16;

export function formatReplies(rows){
  return rows.map(({question,aliases=[],text})=>
    ['### '+question,...aliases.map(q=>'> '+q),'',text].join('\n')
  ).join('\n\n');
}

export function readReplies(value){
  const lines=value.replace(/\r\n?/g,'\n').trim().split('\n').map(s=>s.trim()).filter(Boolean);
  const rows=[];
  for(const line of lines){
    const row=rows.at(-1);
    if (line.startsWith('### ')) rows.push({question:line.slice(4).trim(),aliases:[],text:''});
    else if(!row || row.text || line.startsWith('#')) throw Error('Use ### before each question, optional > lines for alternatives, then one answer on a single line.');
    else if(line.startsWith('> ')) row.aliases.push(line.slice(2).trim());
    else row.text=line;
  }
  if (!rows.length || rows.length>maxBatch || rows.some(row=>!row.text || !row.question || row.aliases.length>maxPhrases))
    throw Error('Review 1 to '+maxBatch+' complete answers with up to '+maxPhrases+' alternate questions each.');
  return rows;
}
