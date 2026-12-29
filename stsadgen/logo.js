// Software depth buffer for the six meshes in LP228's STS GLB. Works without WebGL.
const size=360;
const surface=document.createElement('canvas');
surface.width=surface.height=size;
const ctx=surface.getContext('2d');
const pixels=ctx.createImageData(size,size),depth=new Float32Array(size*size);
let meshes;

export async function loadLogo(){
  const file=await (await fetch('media/sts.glb')).arrayBuffer();
  const header=new DataView(file);
  if(header.getUint32(0,true)!==0x46546c67)throw Error('GLB');
  const length=header.getUint32(12,true);
  const gltf=JSON.parse(new TextDecoder().decode(new Uint8Array(file,20,length)));
  function read(index){
    const a=gltf.accessors[index],view=gltf.bufferViews[a.bufferView];
    const offset=28+length+(view.byteOffset||0)+(a.byteOffset||0);
    return a.componentType===5125?new Uint32Array(file,offset,a.count):new Float32Array(file,offset,3*a.count);
  }
  const result=[];
  function visit(index,parent){
    const node=gltf.nodes[index],matrix=node.matrix?parent.multiply(new DOMMatrix(node.matrix)):parent;
    if(node.mesh!==undefined){
      const primitive=gltf.meshes[node.mesh].primitives[0];
      const vertices=read(primitive.attributes.POSITION);
      for(let i=0;i<vertices.length;i+=3){
        const p=matrix.transformPoint({x:vertices[i],y:vertices[i+1],z:vertices[i+2]});
        vertices.set([p.x-.655,p.y-.35,p.z+.065],i);
      }
      const gold=!!gltf.materials[primitive.material].pbrMetallicRoughness.baseColorFactor;
      result.push({vertices,indices:read(primitive.indices),points:new Float32Array(vertices.length),gold});
    }
    for(const child of node.children||[])visit(child,matrix);
  }
  visit(0,new DOMMatrix());meshes=result;
}

function triangle(p,a,b,c,gold){
  const x=p[a],y=p[a+1],z=p[a+2];
  const dx=p[b]-x,dy=p[b+1]-y,dz=p[b+2]-z;
  const ex=p[c]-x,ey=p[c+1]-y,ez=p[c+2]-z;
  const det=dx*ey-dy*ex;
  if(Math.abs(det)<.00001)return;
  const nx=dy*ez-dz*ey,ny=dz*ex-dx*ez;
  const light=.74+.26*Math.abs((det*.88+nx*.25+ny*.4)/Math.hypot(det,nx,ny));
  const r=255*light,g=(gold?205:250)*light,bv=(gold?28:239)*light;
  const left=Math.max(0,Math.ceil(Math.min(x,p[b],p[c]))),right=Math.min(size-1,Math.max(x,p[b],p[c]));
  const top=Math.max(0,Math.ceil(Math.min(y,p[b+1],p[c+1]))),bottom=Math.min(size-1,Math.max(y,p[b+1],p[c+1]));
  for(let j=top;j<=bottom;j++)for(let i=left;i<=right;i++){
    const u=((i-x)*ey-(j-y)*ex)/det,v=((j-y)*dx-(i-x)*dy)/det;
    if(u<0||v<0||u+v>1)continue;
    const k=j*size+i,h=z+u*dz+v*ez;
    if(depth[k]>h)continue;
    depth[k]=h;
    const shine=gold?Math.max(0,1-Math.abs(j-161)/42):0;
    const data=pixels.data;data[k*4]=r+shine*65;data[k*4+1]=g+shine*72;data[k*4+2]=bv+shine*71;data[k*4+3]=255;
  }
}

export function drawLogo(c,frame){
  if(!meshes)return;
  pixels.data.fill(0);depth.fill(-Infinity);
  const turns=[-5.8,-5.19,-4.65,-4.1,-3.65,-3.19,-2.76,-2.34,-1.92,-1.5,-1.08,-.7,-.39,-.18,-.07,0];
  const i=Math.min(Math.floor(frame),turns.length-1);
  const yaw=turns[i]+((turns[i+1]??0)-turns[i])*(frame-i)-.12,pitch=.52;
  const cos=Math.cos(yaw),sin=Math.sin(yaw),cp=Math.cos(pitch),sp=Math.sin(pitch);
  for(const {vertices,points,indices,gold} of meshes){
    for(let i=0;i<vertices.length;i+=3){
      const x=vertices[i],y=vertices[i+1],z=vertices[i+2];
      const d=z*cos-x*sin;
      points[i]=180+196*(x*cos+z*sin);
      points[i+1]=180-196*(y*cp-d*sp);
      points[i+2]=196*(d*cp+y*sp);
    }
    for(let i=0;i<indices.length;i+=3)triangle(points,3*indices[i],3*indices[i+1],3*indices[i+2],gold);
  }
  ctx.putImageData(pixels,0,0);
  c.drawImage(surface,-46,-46,92,92);
}
