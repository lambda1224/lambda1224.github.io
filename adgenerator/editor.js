import {draw,scenes} from './scene.js';
import {initSound,updateSound,playSound,stopSound,audioTrack,encodeSound} from './sound.js';
import {Muxer,ArrayBufferTarget} from './webm.js';
import {loadLogo} from './logo.js';

const el=id=>document.getElementById(id);
const canvas=el('screen'), seek=el('seek'), play=el('play'), save=el('save');
const status=el('status'), type=el('type'), upload=el('upload');
const fps=30;
let scene=2, animation=0, customFont='', revision=0, resume=false;
let soundReady=false,fontReady=false,logoReady=false;
const total=()=>Number(el('seconds').value)*fps||scenes[scene][1];
function ready(){
  play.disabled=seek.disabled=!soundReady||(el('regional').checked&&!logoReady);
  save.disabled=play.disabled||!fontReady;
}
function options(){
  const font=type.value==='custom' && customFont ? `44px ${customFont}` :
    type.value==='Roboto Condensed' ? '800 48px "Roboto Condensed", sans-serif' : '600 44px Oswald, sans-serif';
  return {scene,font,text:el('caption').value,regional:el('regional').checked,region:el('region').value};
}
const reference=el('reference'), compare=el('compare');
let sheet;
function showReference(t){
  reference.hidden=!compare.checked;
  el('frameInfo').textContent='';
  if(!compare.checked)return;
  if(sheet?.scene!==scene){
    sheet=new Image();sheet.scene=scene;
    sheet.onload=()=>showReference(seek.value/(total()-1));
    sheet.src=`media/compare-${scene}.webp`;
  }
  const ctx=reference.getContext('2d');
  ctx.clearRect(0,0,320,240);
  if(!sheet.complete||!sheet.naturalWidth)return;
  const count=scenes[scene][1],f=Math.round(t*(count-1));
  ctx.drawImage(sheet,f%8*320,Math.floor(f/8)*240,320,240,0,0,320,240);
  el('frameInfo').textContent=`Кадр записи ${f+1} из ${count}`;
}
compare.onchange=()=>showReference(seek.value/(total()-1));
function preview(){
  const t=seek.value/(total()-1);
  draw(canvas,t,options());showReference(t);
  el('timer').value=`${(seek.value/fps).toFixed(2)} / ${(total()/fps).toFixed(2)} с`;
}
function pause(){
  stopSound();
  cancelAnimationFrame(animation); animation=0;
  play.textContent='▶';play.setAttribute('aria-label','Воспроизвести');
}
play.onclick=()=>{
  if(animation){resume=true;return pause();}
  const from=resume?Number(seek.value)/fps:0;
  playSound(from);
  const start=performance.now()-from*1000;
  resume=false;
  play.textContent='Ⅱ';play.setAttribute('aria-label','Пауза');
  function tick(now){
    const frame=Math.floor((now-start)*fps/1000);
    if(frame>=total()) return pause();
    if(frame!==Number(seek.value)){seek.value=frame;preview();}
    animation=requestAnimationFrame(tick);
  }
  tick(performance.now());
};
seek.oninput=()=>{pause();resume=true;preview()};
document.onvisibilitychange=()=>{if(document.hidden)pause()};
function refresh(){
  pause();resume=false;seek.max=total()-1;seek.value=Math.round(total()*.44);
  el('region').hidden=!el('regional').checked;
  ready();
  upload.hidden=type.value!=='custom';
  updateSound();
  preview();
}
function selectScene(index){
  el('templates').children[scene].setAttribute('aria-pressed','false');
  scene=index;
  el('regional').checked=index>=5;
  el('name').textContent=scenes[index][0];
  el('templates').children[index].setAttribute('aria-pressed','true');
  refresh();
}
for(const id of ['caption','region','regional','seconds']) el(id).oninput=refresh;
for(const [i,[name]] of scenes.entries()){
  const button=document.createElement('button');
  const thumb=document.createElement('canvas');thumb.width=168;thumb.height=126;
  draw(thumb,.44,{scene:i,text:''});
  button.title=name;button.setAttribute('aria-label',name);button.setAttribute('aria-pressed',scene===i);
  button.append(thumb);el('templates').append(button);
  button.onclick=()=>selectScene(i);
}
async function loadFont(){
  const id=++revision;
  status.textContent='';fontReady=false;ready();
  try{
    if(type.value==='custom'){
      const file=upload.files[0];
      if(!file){status.textContent='Выбери файл шрифта для надписи.';return;}
      const face=await new FontFace(`Local${id}`,await file.arrayBuffer()).load();
      if(id!==revision)return;
      document.fonts.add(face);customFont=face.family;
    }else{
      const fonts=await document.fonts.load(options().font,'реклама ABC');
      if(!fonts.length)throw Error();
    }
  }catch{
    if(id!==revision)return;
    if(type.value==='custom'){status.textContent='Файл не удалось прочитать. Выбери другой шрифт.';return;}
    status.textContent='Google Fonts недоступен. Используется системный шрифт.';
  }
  if(id===revision){fontReady=true;ready();preview();}
}
type.onchange=()=>{refresh();loadFont()};upload.onchange=loadFont;
initSound(refresh,()=>scenes[scene][2],()=>total()/fps).then(()=>{soundReady=true;ready()});
selectScene(scene);loadFont();
const cityFont=new FontFace('CityEurostile','url("media/eurostile.ttf")');
Promise.all([loadLogo(),cityFont.load()]).then(()=>{
  document.fonts.add(cityFont);logoReady=true;ready();preview();
}).catch(()=>{el('logoError').hidden=false});

async function render(settings,count){
  if(!window.VideoEncoder)throw Error('Для экспорта нужен браузер с WebCodecs. Открой страницу в актуальном Chrome через HTTPS или localhost.');
  const {width,height}=canvas;
  const config={codec:'vp8',width,height,bitrate:9500000,framerate:fps};
  if(!(await VideoEncoder.isConfigSupported(config)).supported)throw Error('Браузер не поддерживает кодирование VP8. Попробуй Chrome на компьютере.');
  const target=new ArrayBufferTarget();
  const audio=audioTrack();
  const muxer=new Muxer({target,audio,durationMs:1000*count/fps,video:{codec:'V_VP8',width,height,frameRate:fps}});
  if(audio)await encodeSound(muxer,audio,count/fps);
  let failure;
  const encoder=new VideoEncoder({
    output:(chunk,meta)=>muxer.addVideoChunk(chunk,meta),
    error:error=>{failure=error}
  });
  try{
    encoder.configure(config);
    for(let i=0;i<count;i++){
      if(failure) throw failure;
      draw(canvas,i/(count-1),settings);
      const frame=new VideoFrame(canvas,{timestamp:Math.round(i*1e6/fps),duration:Math.round((i+1)*1e6/fps)-Math.round(i*1e6/fps)});
      try{encoder.encode(frame,{keyFrame:i%fps===0});}finally{frame.close()}
      if(i%8===7){
        save.textContent=`Рендер · ${Math.round(100*i/count)}%`;
        await encoder.flush();
        await new Promise(resolve=>setTimeout(resolve,0));
      }
    }
    await encoder.flush();muxer.finalize();
    return new Blob([target.buffer],{type:'video/webm'});
  }finally{if(encoder.state!=='closed')encoder.close()}
}
save.onclick=async()=>{
  pause();status.textContent='';
  const panel=document.querySelector('.layout > fieldset');
  el('sound').disabled=panel.disabled=play.disabled=seek.disabled=true;
  save.textContent='Рендер…';
  try{
    const video=await render(options(),total());
    const a=document.createElement('a');a.download=`zastavka-${scene+1}.webm`;
    a.href=URL.createObjectURL(video);a.click();setTimeout(()=>URL.revokeObjectURL(a.href),60000);
  }catch(e){status.textContent=e.message;}
  finally{el('sound').disabled=panel.disabled=play.disabled=seek.disabled=false;save.textContent='Скачать WebM';preview()}
};
