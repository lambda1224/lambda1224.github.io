import {drawLogo} from './logo.js';

// Name, reference length (30 fps), sound cue, palette, shape and [x,y,rx,ry].
export const scenes = [
  ['Шестиугольники',63,0,'#ef8ac8','#b62a93','hex',[[120,92,122,114],[354,108,148,150],[236,314,162,200]]],
  ['Зелёные диски',59,2,'#b2e000','#4cb500','disc',[[206,135,210,119],[134,248,161,87],[345,216,156,94]]],
  ['Янтарь',59,4,'#ffdb28','#ff9c00','disc',[[88,95,134,68],[373,82,125,98],[239,220,110,93],[105,265,90,54],[351,296,88,54],[419,200,62,47],[151,363,175,60]]],
  ['Оранжевые квадраты',34,5,'#ffcf05','#ff9100','box',[[76,94,105,90],[211,95,106,119],[369,72,65,56],[139,242,141,102],[349,288,133,106]]],
  ['Синие капли',59,6,'#47bce9','#075bd7','drop',[[97,189,145,116],[361,166,159,165],[164,52,83,115]]],
  ['Лайм',59,8,'#ebff17','#81ed6f','disc',[[175,135,179,93],[320,139,168,113],[131,240,153,86],[344,238,156,86]]],
  ['Жёлтые квадраты',55,9,'#fff114','#ffb005','box',[[226,185,211,239],[156,261,90,74],[185,66,87,81],[361,49,60,55],[378,294,141,126]]]
];

const tau = 2*Math.PI;
function layer(c, shape, color, alpha, scale) {
  c.save();
  c.scale(scale,scale);
  c.beginPath();
  if (shape==='hex') {
    for(let i=0;i<6;i++) c.lineTo(Math.sin(i*tau/6),Math.cos(i*tau/6));
  } else if (shape==='box') c.roundRect(-1,-1,2,2,.19);
  else if (shape==='drop') {
    c.moveTo(1,1); c.bezierCurveTo(.8,.32,1.35,-1,-.05,-1);
    c.bezierCurveTo(-1.49,-1,-1.45,.82,-.04,.92); c.closePath();
  } else c.ellipse(0,0,1,1,0,0,tau);
  c.fillStyle=color; c.globalAlpha=alpha; c.fill(); c.restore();
}

function background(c,scene,t) {
  const [,,,light,dark,shape,objects]=scenes[scene];
  c.fillStyle='#fffef9'; c.fillRect(0,0,480,360);
  c.save(); c.globalCompositeOperation='multiply';
  objects.forEach(([x,y,w,h],i)=>{
    const phase=t*tau+i*2.35;
    const turn=Math.cos(phase)*.72;
    c.save();
    c.translate(x+28*Math.sin(phase), y+26*Math.cos(phase));
    c.rotate(shape==='disc'? .32*turn : shape==='box' ? .07*turn : .43*turn+i*Math.PI);
    c.scale(w*(1+.15*Math.sin(phase)),h*(1+.2*Math.cos(phase)));
    layer(c,shape,light,.76,1);
    c.translate(.19*turn,-.05);
    layer(c,shape,dark,.38,.76);
    c.globalCompositeOperation='source-over';
    layer(c,shape,light,.66,.54);
    c.translate(.08,.02);
    layer(c,shape,'#fff',shape==='disc' ? .1 : .38,.23);
    c.restore();
  });
  c.restore();
}

function title(c,text,font,t,regional) {
  if(!text.trim()) return;
  c.save();
  c.translate(regional?211:240,regional?148:177);
  c.font=font;
  c.textAlign='center'; c.textBaseline='alphabetic';
  const metrics=c.measureText(text);
  const width=metrics.width+9;
  const zoom=Math.min(1,t*9,(1-t)*10)*(1+.09*Math.sin(t*tau*2));
  const fit=Math.min(1,390/width);
  if(zoom<=0){c.restore();return;}
  c.scale(zoom*fit,zoom*fit);
  const left=-width/2,right=width/2;
  const fold=(t*2.5%1)*1.6-.3;
  const baseline=(metrics.actualBoundingBoxAscent-metrics.actualBoundingBoxDescent)/2;
  for(const [a,b,side] of [[0,fold,1],[fold,1,-1]]) {
    if(a>=1||b<=0) continue;
    c.save();
    const x=left+width*Math.max(0,a),end=left+width*Math.min(1,b);
    const skew=.17*Math.sin(Math.PI*Math.min(1,Math.max(0,fold)))*side;
    c.translate(x,0); c.transform(1,0,skew,1+skew,0,0); c.translate(-x,0);
    c.beginPath();c.rect(x-.35,-80,end-x+.7,160);c.clip();
    c.fillStyle='#19181c';c.beginPath(); c.moveTo(left,-15); c.lineTo(right,-17);
    c.lineTo(right,16); c.lineTo(left,Math.min(35,17+width*.12)); c.fill();
    c.lineJoin='round'; c.lineWidth=4; c.strokeStyle='#19181c'; c.strokeText(text,0,baseline);
    c.fillStyle='white'; c.fillText(text,0,baseline); c.restore();
  }
  c.restore();
}

function station(c,t,region){
  c.save();c.translate(361,270);
  c.fillStyle='#171622';c.beginPath();c.moveTo(-55,0);c.lineTo(-18,-41);
  c.lineTo(59,-17);c.lineTo(40,43);c.lineTo(-55,43);c.fill();
  const f=Math.min(1,t*3),size=1-(1-f)**3;
  if(size>0){
    c.translate(-2,-5);c.scale(size,size);
    drawLogo(c,t);
    c.textAlign='center';c.font='900 12px Arial,sans-serif';
    c.translate(0,37);c.scale(1,Math.min(1,f*1.6));
    for(let i=3;i>=0;i--){c.fillStyle=i?'#ac6919':'#fff';c.fillText(region.toUpperCase(),0,-i,78)}
  }
  c.restore();
}

export function draw(canvas,t,options) {
  const c=canvas.getContext('2d',{alpha:false});
  c.setTransform(canvas.width/480,0,0,canvas.height/360,0,0);
  background(c,options.scene,t);
  title(c,options.text,options.font,t,options.regional);
  if(options.regional)station(c,t,options.region);
}
