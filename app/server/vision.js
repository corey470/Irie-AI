const localOrigin = 'http://127.0.0.1:11434';
const localModel = 'gemma3:4b';
const post = async (route,body,signal)=> {
  const response = await fetch(localOrigin+route,{method:'POST',redirect:'error',signal,
    headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
  if (!response.ok) throw Error('Local vision service unavailable');
  return response.json();
};

export async function hasLocalVision() {
  if (process.env.IRIE_HOSTED_PREVIEW === '1') return false;
  try {
    const data = await post('/api/show',{model:localModel},AbortSignal.timeout(2000));
    return data.capabilities?.includes('vision') === true;
  } catch { return false; }
}

export async function localVision({system,prompt,images,schema,signal,page}) {
  if (process.env.IRIE_HOSTED_PREVIEW === '1') throw Error('Local vision disabled');
  const timeout = AbortSignal.timeout(110000);
  const result = await post('/api/chat',{
    model:localModel,stream:false,format:schema,keep_alive:0,
    options:{temperature:0,num_ctx:page?6144:4096,num_predict:page?850:440},
    messages:[{role:'system',content:system},{role:'user',content:prompt,images}],
  },signal ? AbortSignal.any([signal,timeout]) : timeout);
  return JSON.parse(result.message.content);
}

export function visionMessage(provider,text,images) {
  if (!images?.length) return text;
  if (provider === 'anthropic') return [
    ...images.map(data=>({type:'image',source:{type:'base64',media_type:'image/jpeg',data}})),{type:'text',text},
  ];
  if (provider === 'openrouter') return [
    {type:'text',text},...images.map(data=>({type:'image_url',image_url:{url:'data:image/jpeg;base64,'+data}})),
  ];
  return [{role:'user',content:[{type:'input_text',text},
    ...images.map(data=>({type:'input_image',image_url:'data:image/jpeg;base64,'+data}))]}];
}
