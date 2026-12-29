import {drawLogo} from './logo.js';
import {bands} from './motion.js';

// Fixed radii. Each object has a start and end centre, orientation and ring travel.
export const scenes = [
  ['Шестиугольники',63,0,'#efa0ce','#a32781','hex',[[188,140,83,91,100,98,.05,-20,12],[322,115,337,92,125,131,-.07,18,-12],[218,353,112,321,149,157,.07,-10,20]]],
  ['Зелёные диски',59,2,'#abc600','#399600','disc',[[242,147,241,147,204,115,0,0,-38],[143,237,135,252,151,84,0,28,-19],[367,259,362,239,146,84,0,-17,-26]]],
  ['Янтарь',59,4,'#ffdb32','#ffa500','disc',[[120,107,125,127,91,58,.38,-12,9],[264,59,260,70,67,43,.26,6,-6],[438,73,424,80,73,49,-.18,7,9],[359,124,359,135,83,64,.28,-11,10],[428,196,425,191,65,43,.04,5,8],[240,218,237,221,94,81,-.44,-17,-3],[115,261,132,279,88,56,.04,-14,8],[350,296,363,293,86,57,-.03,8,-9],[164,374,143,366,151,69,-.22,10,3]]],
  ['Оранжевые квадраты',34,5,'#ffda0a','#ff9300','box',[[92,78,74,79,107,68,0,13,6],[192,78,213,86,103,84,0,12,10],[371,68,357,65,58,39,0,-8,3],[180,209,187,209,159,121,-.02,-15,21],[391,280,401,271,89,101,0,12,-9]]],
  ['Синие капли',59,6,'#62b4f8','#0063db','drop',[[94,214,84,167,137,129,0,-18,8],[385,118,378,276,-172,173,0,21,5],[129,43,142,-20,78,76,.15,9,10]]],
  ['Лайм',59,8,'#e1f335','#77de49','disc',[[240,148,239,149,201,112,0,-6,-37],[140,233,138,257,148,84,0,22,-18],[364,255,360,232,146,85,0,-14,-21]]],
  ['Жёлтые квадраты',55,9,'#ffed05','#ffad00','box',[[234,169,229,166,210,239,0,-4,18],[113,85,66,84,88,69,0,8,-5],[181,76,208,84,89,82,0,6,9],[366,63,350,68,57,38,0,8,2],[146,250,169,242,104,89,0,-9,12],[402,280,422,287,125,109,0,16,6]]]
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

function background(c,scene,t,masked=false) {
  const [,,,light,dark,shape,objects]=scenes[scene];
  c.fillStyle='#fffef9'; c.fillRect(0,0,480,360);
  c.save(); c.globalCompositeOperation='multiply';
  if(scene===0){
    c.save();c.translate(361-302*t,303-29*t);c.rotate(.06);c.scale(215,230);
    layer(c,'hex',light,.82,1);layer(c,'hex',dark,.45,.72);layer(c,'hex',light,.7,.54);c.restore();
  }
  objects.forEach(([x,y,endX,endY,w,h,angle,dx,dy],i)=>{
    c.save();
    c.translate(x+(endX-x)*t,y+(endY-y)*t);
    c.rotate(angle);c.scale(w,h);
    layer(c,shape,light,scene===0?.73:.95,1);
    const slide=t*2-1;
    c.translate(dx*slide/w,dy*(.7+.3*slide)/h);
    layer(c,shape,dark,[.58,.65,.24,.31,.64,.65,.23][scene],.76);
    c.globalCompositeOperation='source-over';
    c.translate(-dx*slide*.6/w,dy*slide*.5/h);
    layer(c,shape,light,.83,.5);
    if(shape==='hex'||shape==='drop'){
      c.translate(i%2?-.08:.08,.05);
      layer(c,shape,'#fff',shape==='hex'?.44:.26,.19);
    }
    c.restore();
  });
  c.restore();
  if(masked&&(scene===1||scene===4)){
    c.save();c.globalCompositeOperation='multiply';c.globalAlpha=.32;c.fillStyle=dark;
    c.fillRect(0,0,480,360);c.restore();
  }
}

// Small and large title centres, widths and vertical offsets in the recording.
const titles=[
  [[244,183,116],[222,178,201]],[[244,176,160],[231,186,215]],
  [[241,179,150],[232,195,215]],[[241,172,140],[240,176,180]],
  [[226,190,152],[232,186,215]],[[229,151,150],[201,161,211]],
  [[190,150,149],[182,147,180]]
];
function title(c,{text,font,scene},large,t) {
  if(!text.trim()) return;
  c.save();
  const [x,y,target]=titles[scene][+large];
  c.translate(x,y);
  if(scene===3)c.globalAlpha=Math.max(0,Math.min(1,(t*33-4)/8));
  c.font=font;
  c.textAlign='center'; c.textBaseline='alphabetic';
  const metrics=c.measureText(text);
  const width=metrics.width+6;
  const fit=Math.min(1,(scene>=5?330:390)/(width*target/(c.measureText('реклама').width+6)));
  c.scale(fit*target/(c.measureText('реклама').width+6),fit*(large?1.26:.91));
  const left=-width/2,right=width/2;
  const baseline=(metrics.actualBoundingBoxAscent-metrics.actualBoundingBoxDescent)/2;
  c.fillStyle='#19181c';c.beginPath(); c.moveTo(left,-15);
  if(scene===3||scene===6){c.lineTo(right,-15);c.lineTo(right+8,18);c.lineTo(left,large?30:18);}
  else if(large){c.lineTo(right+18,-32);c.lineTo(right,16);c.lineTo(left,19);}
  else{c.lineTo(right,-15);c.lineTo(right,16);c.lineTo(left,scene===0||scene===4?17:36);}
  c.fill();
  c.lineJoin='round'; c.lineWidth=4; c.strokeStyle='#19181c'; c.strokeText(text,0,baseline);
  c.fillStyle='white'; c.fillText(text,0,baseline);
  c.restore();
}

function band(c,scene,t){
  const track=bands[scene],frame=t*(track.length-1),i=Math.floor(frame);
  const [a,b,s]=track[i].map((x,j)=>x+((track[i+1]?.[j]??x)-x)*(frame-i));
  const y=[180,180,180,174,180,151,150][scene];
  const curve=[0,-.00068,0,0,.00115,0,0][scene];
  c.beginPath();
  if(scene===2){
    c.moveTo(0,a-240*s);c.lineTo(480,a+240*s);c.lineTo(480,b+240*s);c.lineTo(0,b-240*s);
  }else{
    const edge=(x,d)=>x+s*d+curve*d*d;
    c.moveTo(edge(a,-y),0);c.lineTo(edge(b,-y),0);
    c.quadraticCurveTo(b+s*(180-y)-curve*y*(360-y),180,edge(b,360-y),360);
    c.lineTo(edge(a,360-y),360);
    c.quadraticCurveTo(a+s*(180-y)-curve*y*(360-y),180,edge(a,-y),0);
  }
  c.closePath();c.clip();
}

function station(c,frame,region){
  c.save();c.translate(361,270);
  const panel=c.createLinearGradient(-55,0,59,0);
  [[0,'#1d3762'],[.12,'#151c2d'],[.4,'#0c0909'],[.75,'#102038'],[1,'#340b06']].forEach(([p,color])=>panel.addColorStop(p,color));
  c.fillStyle=panel;c.beginPath();c.moveTo(-55,5);c.lineTo(-17,-42);
  c.lineTo(59,-14);c.lineTo(40,43);c.lineTo(-55,43);c.closePath();c.fill();
  c.beginPath();c.moveTo(-55,43);c.lineTo(-55,5);c.lineTo(-17,-42);
  c.strokeStyle='#c0e8ff';c.lineWidth=1.8;c.stroke();
  if(frame>=0){
    const size=Math.min(1,.09+frame*.32);
    const base=Math.min(1,Math.max(0,(frame-4)/4));
    if(base){
      c.save();c.translate(-1,20);c.scale(base,base);
      const gold=c.createLinearGradient(-28,0,28,0);
      ['#563e2b','#bf9566','#997553','#ccae8f','#604530'].forEach((v,i)=>gold.addColorStop(i/4,v));
      for(let j=9;j>=0;j--){
        c.fillStyle=j?'#271f1a':gold;c.beginPath();c.ellipse(0,j,27,6.3,0,0,tau);c.fill();
      }
      const letters=Array.from(region.trim().toUpperCase());
      c.font='11px CityEurostile';c.textAlign='center';c.fillStyle='#fff';
      const span=Math.min(2.62,letters.length*.4),step=span/letters.length;
      const turn=2.78*Math.max(0,1-(frame-8)/33)**1.55;
      letters.forEach((letter,i)=>{
        const a=turn+(i+.5)*step-span/2,depth=Math.cos(a);
        if(depth<=0)return;
        c.save();c.translate(28.5*Math.sin(a),8.8+7.8*depth);
        c.transform(depth,-.27*Math.sin(a),0,1,0,0);
        c.fillText(letter,0,0,step*25);
        c.restore();
      });
      c.restore();
    }
    c.translate(-2,-5.5);c.rotate(.085);c.scale(size*.86,size*.9);drawLogo(c,frame);
  }
  c.restore();
}

export function draw(canvas,t,options) {
  const c=canvas.getContext('2d',{alpha:false});
  c.setTransform(canvas.width/480,0,0,canvas.height/360,0,0);
  const scene=options.scene,insideLarge=scene!==0&&scene!==1&&scene!==3;
  background(c,scene,t);title(c,options,!insideLarge,t);
  c.save();
  band(c,scene,t);
  c.save();c.translate(240,180);c.scale(1.25,1.25);c.translate(-240,-180);
  background(c,scene,t,true);c.restore();
  title(c,options,insideLarge,t);
  c.restore();
  if(options.regional)station(c,t*(scenes[scene][1]-1)-(scene===5?3:0),options.region);
}
