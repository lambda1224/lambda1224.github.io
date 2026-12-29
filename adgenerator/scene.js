// Frame counts and sound boundaries were measured separately: the recording
// has a small offset between the channel cuts and the audio edits.
export const scenes = [
  ['Шестиугольники I',63,.13,2.22],['Шестиугольники II',58,2.22,4.2],
  ['Зелёные диски I',59,4.2,6.12],['Зелёные диски II',59,6.12,8.17],
  ['Янтарь',59,8.17,10.05],['Оранжевые квадраты',34,10.39,11.67],
  ['Синие капли',59,11.67,13.52],['Синие капли · Москва',57,15.49,17.42],
  ['Лайм · Москва',59,17.42,19.34],['Квадраты · Москва',55,19.34,21.2],
  ['Квадраты · без надписи',69,21.2,23.43]
];

async function image(file){
  const picture=new Image();picture.src=`media/${file}.webp`;
  await picture.decode();return picture;
}
export async function loadScene(scene){
  const [frames,patch]=await Promise.all([image(scene),scene===10?null:image(`${scene}-patch`)]);
  return {scene,frames,patch};
}

function layer(c,text,width,scale,dx,dy,large){
  c.save();c.translate(dx,dy);c.scale(scale,scale);
  const l=-width/2,r=-l;
  c.fillStyle='#19161b';c.beginPath();
  c.moveTo(l,-15);c.lineTo(r+(large?18:0),large?-21:-16);
  c.lineTo(r,15);c.lineTo(l,large?18:32);c.fill();
  const metrics=c.measureText(text);
  const y=(metrics.actualBoundingBoxAscent-metrics.actualBoundingBoxDescent)/2-1;
  c.lineJoin='round';c.lineWidth=4;c.strokeStyle='#19161b';c.strokeText(text,0,y);
  c.fillStyle='#fff';c.fillText(text,0,y);c.restore();
}

function title(c,t,{text,font,scene}){
  if(!text.trim())return;
  c.save();c.translate(scene>=7?201:240,scene>=7?150:177);
  c.font=font;c.textAlign='center';c.textBaseline='alphabetic';
  const width=Math.max(c.measureText(text).width+8,26);
  const fit=Math.min(1,(scene>=7?275:330)/width);
  c.scale(fit,fit);
  const p=[.55,.55,.06,.06,0,.24,.18,.38,.27,.15,.15][scene];
  const phase=(p+(scene===1||scene===3||scene===8?-t:t)+1)%1;
  const edge=(.5-.5*Math.cos(phase*Math.PI*2))*width*.84;
  const amber=scene===4;
  // Two independently scaled versions of the lettering meet at the moving wipe.
  for(const side of amber?[-1]:[-1,1]){
    c.save();c.beginPath();
    if(amber){
      const y=95*Math.cos(t*2*Math.PI);
      c.moveTo(-1000,y+170);c.lineTo(1000,y-170);
      c.lineTo(1000,side*1000);c.lineTo(-1000,side*1000);
    }else{
      const x=side*edge;
      c.moveTo(x,-500);c.lineTo(x,500);c.lineTo(side*1300,500);c.lineTo(side*1300,-500);
      c.clip();
      // Anchor both scales at the cut so a letter cannot appear twice.
      layer(c,text,width,1.31,-.31*x,1,true);c.restore();continue;
    }
    c.clip();
    layer(c,text,width,1.31,0,amber?11:1,true);c.restore();
  }
  if(!amber&&edge>0){
    c.save();c.beginPath();c.rect(-edge,-200,2*edge,400);c.clip();
    layer(c,text,width,1,0,0,false);c.restore();
  }
  if(amber){
    c.save();const y=95*Math.cos(t*2*Math.PI);c.beginPath();
    c.moveTo(-1000,y+170);c.lineTo(1000,y-170);c.lineTo(1000,600);c.lineTo(-1000,600);c.clip();
    layer(c,text,width,1,0,0,false);c.restore();
  }
  c.restore();
}

export function draw(canvas,t,settings){
  const {scene,frames,patch,text,regional,region}=settings;
  if(!frames)return;
  const c=canvas.getContext('2d',{alpha:false});
  c.setTransform(canvas.width/480,0,0,canvas.height/360,0,0);
  const frame=Math.round(t*(scenes[scene][1]-1)),col=frame%8,row=Math.floor(frame/8);
  c.drawImage(frames,col*480,row*360,480,360,0,0,480,360);
  if(text!==(scene===10?'':'реклама')||settings.editedFont){
    if(patch)c.drawImage(patch,col*340,row*125,340,125,60,105,340,125);
    title(c,t,settings);
  }
  if(regional&&scene<7){
    c.save();c.beginPath();c.moveTo(306,312);c.lineTo(306,270);c.lineTo(344,230);
    c.lineTo(419,253);c.lineTo(401,312);c.closePath();c.clip();
    c.drawImage(settings.logo,300,224,127,96,300,224,127,96);c.restore();
  }
  if((regional||scene>=7)&&region!=='Москва'){
    c.fillStyle='#19161b';c.fillRect(321,293,80,18);c.textAlign='center';
    c.font='bold 14px Arial,sans-serif';c.fillStyle='white';c.fillText(region,361,306,78);
  }
}
