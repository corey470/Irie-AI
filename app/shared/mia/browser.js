// No API client, credentials, recordings or business data in the audio driver.
// A browser's own recognition service may use the network.
export function browserSpeech(win){
  const Recognition=win.SpeechRecognition || win.webkitSpeechRecognition;
  const synth=win.speechSynthesis;
  const Utterance=win.SpeechSynthesisUtterance;
  const lang=win.navigator.language || 'en-US';
  function listen({signal,transcript,done,fail}){
    const mic=new Recognition();
    mic.lang=lang;
    mic.continuous=true;
    mic.interimResults=true;
    let ended=false;
    mic.onresult=e=>{
      if(signal.aborted)return;
      // Web Speech returns a complete snapshot. Replayed final slots replace
      // earlier ones, while repeated words in different slots are intentional.
      const parts=[],draft=[];
      for(let i=0;i<e.results.length;i++){
        const row=e.results[i];
        const words=row[0]?.transcript?.trim();
        if(words)(row.isFinal?parts:draft).push(words);
      }
      transcript(parts.join(' '),draft.join(' '));
    };
    mic.onerror=e=>{
      const code={'not-allowed':'denied','service-not-allowed':'denied','audio-capture':'unavailable',
        'no-speech':'silent',network:'offline'}[e.error];
      fail(code || 'interrupted');
    };
    mic.onend=()=>{ended=true;done()};
    signal.addEventListener('abort',()=>{
      mic.onresult=mic.onend=mic.onerror=null;
      if(!ended)try{mic.abort()}catch{}
    },{once:true});
    mic.start();
    return ()=>mic.stop();
  }
  function speak(words,{signal,done,fail}){
    const line=new Utterance(words);
    line.lang=lang;
    let ended=false;
    line.onend=()=>{ended=true;done()};
    line.onerror=()=>{ended=true;fail()};
    signal.addEventListener('abort',()=>{
      line.onend=line.onerror=null;
      if(!ended)synth.cancel();
    },{once:true});
    synth.speak(line);
  }
  return {listen:Recognition?listen:null,speak:synth && Utterance?speak:null};
}
