import {drawLogo} from './logo.js';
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

export async function loadScene(scene){
  const response=await fetch(`media/${scene}.json`);
  if(!response.ok)throw Error('Missing contours');
  return {scene,frames:await response.json()};
}

function paint(c,paths,color,radius){
  c.beginPath();
  for(const p of paths){
    const n=p.length;
    c.moveTo((p[n-2]+p[0])/2,(p[n-1]+p[1])/2);
    for(let i=0;i<n;i+=2){
      const x=p[i],y=p[i+1],a=p[(i+n-2)%n]-x,b=p[(i+n-1)%n]-y;
      const u=p[(i+2)%n]-x,v=p[(i+3)%n]-y;
      const r=Math.min(.5,radius/Math.max(1,Math.hypot(a,b)));
      const s=Math.min(.5,radius/Math.max(1,Math.hypot(u,v)));
      c.lineTo(x+a*r,y+b*r);c.quadraticCurveTo(x,y,x+u*s,y+v*s);
    }
    c.closePath();
  }
  c.fillStyle=color;c.fill('evenodd');
  if(radius>=5){c.strokeStyle=color;c.lineWidth=.85;c.lineJoin='round';c.stroke()}
}

function station(c,t,region){
  c.save();c.translate(361,270);
  paint(c,[[-55,0,-18,-41,59,-17,40,43,-55,43]],'#171622',1);
  const f=Math.min(1,t*3);
  const size=1-(1-f)**3;
  if(size>0){
    c.save();c.translate(-2,-5);c.scale(size,size);
    drawLogo(c,t);
    c.textAlign='center';c.font='900 12px Arial,sans-serif';
    c.translate(0,37);c.scale(1,Math.min(1,f*1.6));
    for(let i=3;i>=0;i--){c.fillStyle=i?'#ac6919':'#fff';c.fillText(region.toUpperCase(),0,-i,78)}
    c.restore();
  }
  c.restore();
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
      const y=-95*Math.cos(t*2*Math.PI);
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
    c.save();const y=-95*Math.cos(t*2*Math.PI);c.beginPath();
    c.moveTo(-1000,y+170);c.lineTo(1000,y-170);c.lineTo(1000,600);c.lineTo(-1000,600);c.clip();
    layer(c,text,width,1,0,0,false);c.restore();
  }
  c.restore();
}

export function draw(canvas,t,settings){
  const {scene,frames,text,regional,region}=settings;
  if(!frames)return;
  const c=canvas.getContext('2d',{alpha:false});
  c.setTransform(canvas.width/480,0,0,canvas.height/360,0,0);
  const [layers,plate,letters]=frames[Math.round(t*(frames.length-1))];
  c.fillStyle='#fff';c.fillRect(0,0,480,360);
  for(const [color,paths] of layers)paint(c,paths,'#'+color,scene<2?5:18);
  if(text==='реклама'&&!settings.editedFont&&plate.length){
    c.save();c.translate(60,105);paint(c,plate,'#161519',2);paint(c,letters,'white',2.2);c.restore();
  }else title(c,t,settings);
  if(regional)station(c,t,region);
}
