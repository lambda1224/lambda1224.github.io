const get=id=>document.getElementById(id);
const cue=get('cue'),info=get('soundInfo');
const rate=48000;
let buffer,context,player,currentScene,seconds;
const cues=[
  ['Шестиугольники I',.13,2.22],['Шестиугольники II',2.22,4.2],
  ['Зелёные диски I',4.2,6.12],['Зелёные диски II',6.12,8.17],
  ['Янтарь',8.17,10.05],['Оранжевые квадраты',10.39,11.67],
  ['Синие капли',11.67,13.52],['Синие капли · Москва',15.49,17.42],
  ['Лайм · Москва',17.42,19.34],['Квадраты · Москва',19.34,21.2],
  ['Квадраты · без надписи',21.2,23.43],['Синие капли II',13.74,15.49],['Янтарь · короткий',10.06,10.36]
];

export function stopSound(){
  if(player){player.stop();player.disconnect();player=null;}
}
export function playSound(from){
  const clip=selection();
  if(!clip||clip.duration<=from)return;
  context??=new AudioContext();context.resume();
  player=context.createBufferSource();player.buffer=buffer;
  player.connect(context.destination);
  player.start(0,clip.start+from,clip.duration-from);
}
function selection(){
  if(!buffer||cue.value==='off')return null;
  const [name,start,end]=cues[cue.value==='auto'?currentScene():Number(cue.value)];
  return {name,start,duration:Math.min(end-start,seconds())};
}
export function updateSound(){
  const clip=selection();
  get('format').textContent='1440 × 1080 · 30 кадров/с · '+(clip?.duration?'Opus':'без звука');
  if(!buffer)return;
  info.textContent=clip?`${clip.name} · ${clip.duration.toFixed(2)} с из записи`:'Звук выключен.';
}
export async function initSound(refresh,getScene,getSeconds){
  currentScene=getScene;seconds=getSeconds;
  cues.forEach(([name],i)=>cue.add(new Option(name,String(i))));
  cue.onchange=refresh;
  info.textContent='Загрузка записи…';
  try{
    const response=await fetch('media/sound.mp3');
    buffer=await new OfflineAudioContext(2,1,rate).decodeAudioData(await response.arrayBuffer());
    updateSound();
  }catch{cue.disabled=true;info.textContent='Не удалось загрузить MP3. Обнови страницу для повтора.';}
}
export function audioTrack(){
  if(!selection()?.duration)return undefined;
  return {codec:'A_OPUS',sampleRate:rate,numberOfChannels:Math.min(2,buffer.numberOfChannels)};
}
export async function encodeSound(muxer,track,seconds){
  const channels=track.numberOfChannels;
  const config={codec:'opus',sampleRate:rate,numberOfChannels:channels,bitrate:96000};
  if(!window.AudioEncoder||!(await AudioEncoder.isConfigSupported(config)).supported)throw Error('Для экспорта со звуком нужен браузер с кодировщиком Opus, например Chrome.');
  const {start,duration}=selection();
  const first=Math.round(start*rate),end=first+Math.round(duration*rate);
  const size=960;
  let failure,packet=0;
  const encoder=new AudioEncoder({output:(chunk,meta)=>muxer.addAudioChunk(chunk,meta,packet++*20000),error:e=>{failure=e}});
  try{
    encoder.configure(config);
    for(let i=0;i<Math.round(seconds*rate);i+=size){
      const data=new Float32Array(size*channels);
      for(let ch=0;ch<channels;ch++){
        data.set(buffer.getChannelData(ch).subarray(first+i,Math.min(end,first+i+size)),ch*size);
      }
      const samples=new AudioData({format:'f32-planar',numberOfChannels:channels,numberOfFrames:size,sampleRate:rate,timestamp:i*1e6/rate,data});
      try{encoder.encode(samples)}finally{samples.close()}
    }
    await encoder.flush();if(failure)throw failure;
  }finally{if(encoder.state!=='closed')encoder.close()}
}
