import * as T from './vendor/three.module.min.js';
export { T };
export const { sin, cos, pow, exp, atan2, sqrt, PI, abs, min, max }=Math;
export const TAU=PI*2, V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z), C=c=>new T.Color(c);
export const X=V(1),Y=V(0,1),Z=V(0,0,1), clamp=(x,a=0,b=1)=>max(a,min(b,x)), mix=(a,b,t)=>a+(b-a)*t;
export const smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a)); return t*t*(3-2*t)};
export const damp=(a,b,k,dt)=>mix(a,b,1-exp(-k*dt));
export function rng(seed){
  function random(a=0,b=1){
    seed=(Math.imul(1664525,seed)+1013904223)>>>0;
    return a+(b-a)*seed/4294967296;
  }
  random.pick=list=>list[Math.floor(random(0,list.length))];
  random.int=(a,b)=>Math.floor(random(a,b+1));
  return random;
}
export function canvas(w,h,draw){
  const el=document.createElement('canvas');el.width=w;el.height=h;
  draw(el.getContext('2d',{willReadFrequently:true}),w,h);return el;
}
export function texture(el,srgb=true,repeat=false){
  const t=new T.CanvasTexture(el);
  if(srgb)t.colorSpace=T.SRGBColorSpace;
  if(repeat)t.wrapS=t.wrapT=T.RepeatWrapping;
  t.anisotropy=8;return t;
}
export const mat=(color='#ffffff',roughness=.85,extra={})=>new T.MeshStandardMaterial({color,roughness,...extra});
export const basic=(color,extra={})=>new T.MeshBasicMaterial({color,...extra});
export function group(parent,pos=V(),yaw=0){
  const g=new T.Group();g.position.copy(pos);g.rotation.y=yaw;parent?.add(g);return g;
}
export function mesh(parent,geo,material,pos=V(),shadow=true,receive=true){
  const m=new T.Mesh(geo,material);m.position.copy(pos);m.castShadow=shadow;m.receiveShadow=receive;parent?.add(m);return m;
}
export function geometry(position,uv,index,color,normal){
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(position,3));
  if(uv)g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  if(color)g.setAttribute('color',new T.Float32BufferAttribute(color,3));
  if(index)g.setIndex(index);
  if(normal)g.setAttribute('normal',new T.Float32BufferAttribute(normal,3));
  else g.computeVertexNormals();
  return g;
}
// Row-major parametric grids. Positive face normal = dU × dV, optionally flip.
// All smooth closed tubes share normals across the UV seam.
export function grid(n,m,point,{reverse=false,seam=false,color=null,uv=null}={}){
  const p=[],u=[],ix=[],c=color?[]:null;
  for(let j=0;j<=m;j++)for(let i=0;i<=n;i++){
    const x=i/n,y=j/m,a=point(x,y,i,j);
    p.push(a.x,a.y,a.z);
    if(uv)u.push(...uv(x,y,i,j,a));else u.push(x,y);
    if(c){const rgb=color(x,y,i,j,a);c.push(rgb.r,rgb.g,rgb.b)}
    if(i<n&&j<m){
      const k=j*(n+1)+i,l=k+n+1;
      if(reverse)ix.push(k,l,k+1,l,l+1,k+1);else ix.push(k,k+1,l,l,k+1,l+1);
    }
  }
  const g=geometry(p,u,ix,c);
  if(seam)seamNormals(g,n,m);
  return g;
}
export function seamNormals(g,n,m){
  const norm=g.attributes.normal;
  const a=V(),b=V();
  for(let j=0;j<=m;j++){
    const k=j*(n+1);
    a.fromBufferAttribute(norm,k).add(b.fromBufferAttribute(norm,k+n)).normalize();
    norm.setXYZ(k,a.x,a.y,a.z);norm.setXYZ(k+n,a.x,a.y,a.z);
  }
}
export function profile(rows,t){
  const k=clamp(t)*(rows.length-1),i=min(rows.length-2,Math.floor(k));
  return rows[i].map((v,j)=>mix(v,rows[i+1][j],k-i));
}
export const curvePow=(x,p)=>Math.sign(x)*pow(abs(x),p);
// Sections from base to top: height, radii X/Z, center X/Z, superellipse exponent.
export function loft(rows,n=32,warp=null){
  return grid(n,rows.length-1,(u,v,i,j)=>{
    const [h,x,z,ox=0,oz=0,e=1]=rows[j],a=u*TAU;
    const p=V(ox+x*curvePow(sin(a),e),h,oz+z*curvePow(cos(a),e));
    return warp?warp(p,a,v,j):p;
  },{seam:true});
}
export function pipe(points,r=.02,sides=8,steps=0,closed=false){
  const curve=new T.CatmullRomCurve3(points,closed,'centripetal');
  return new T.TubeGeometry(curve,steps||max(3,points.length*2),r,sides,closed);
}
export function beveled(x,y,z,r=.01,n=3){
  const g=new T.BoxGeometry(x,y,z,n*2+1,n*2+1,n*2+1);
  const pos=g.attributes.position,norm=g.attributes.normal;
  const m=V(x*.5-r,y*.5-r,z*.5-r),q=m.clone().negate(),v=V(),w=V();
  for(let i=0;i<pos.count;i++){
    v.fromBufferAttribute(pos,i);
    const edge=(value,size)=>Math.sign(value)*(size+r-(size+r-abs(value))*r/(size+r)*((2*n+1)/(2*n)));
    v.set(edge(v.x,m.x),edge(v.y,m.y),edge(v.z,m.z));
    w.copy(v).clamp(q,m);
    v.sub(w).normalize();norm.setXYZ(i,v.x,v.y,v.z);
    w.addScaledVector(v,r);pos.setXYZ(i,w.x,w.y,w.z);
  }
  return g;
}
export const box=new T.BoxGeometry(),cyl=new T.CylinderGeometry(1,1,1,10),ball=new T.SphereGeometry(1,16,12);
const helper=new T.Object3D(),ones=V(1,1,1);
export function transform(p,sc=ones,rot=0){
  helper.position.copy(p);helper.scale.copy(sc);
  if(typeof rot==='number')helper.rotation.set(0,rot,0);
  else if(rot.isQuaternion)helper.quaternion.copy(rot);
  else helper.rotation.set(rot.x,rot.y,rot.z,'YXZ');
  helper.updateMatrix();return helper.matrix;
}
export const align=(a,b,axis=Y)=>new T.Quaternion().setFromUnitVectors(axis,b.clone().sub(a).normalize());
export const mid=(a,b,t=.5)=>a.clone().lerp(b,t);
// Bake static pieces into one geometry per material. Vertex tints stay in linear light.
export class Forge{
  constructor(){this.p=[];this.n=[];this.u=[];this.c=[];this.ix=[]}
  add(geo,tint=0xffffff,p=V(),sc=ones,rot=0){
    return this.bake(geo,tint,transform(p,sc,rot));
  }
  bake(g,tint,matrix){
    const {position:P,normal:N,uv:U,color:A}=g.attributes;
    const base=this.p.length/3, t=tint?.isColor?tint:C(tint);
    const normalMatrix=new T.Matrix3().getNormalMatrix(matrix),v=V();
    for(let i=0;i<P.count;i++){
      v.fromBufferAttribute(P,i).applyMatrix4(matrix);this.p.push(v.x,v.y,v.z);
      v.fromBufferAttribute(N,i).applyNormalMatrix(normalMatrix);this.n.push(v.x,v.y,v.z);
      this.u.push(U?U.getX(i):0,U?U.getY(i):0);
      if(A)this.c.push(t.r*A.getX(i),t.g*A.getY(i),t.b*A.getZ(i));else this.c.push(t.r,t.g,t.b);
    }
    if(g.index){for(const i of g.index.array)this.ix.push(base+i)}
    else for(let i=0;i<P.count;i++)this.ix.push(base+i);
    return this;
  }
  block(p,sc,tint,rot=0){return this.add(box,tint,p,sc,rot)}
  oval(p,sc,tint,rot=0){return this.add(ball,tint,p,sc,rot)}
  rod(a,b,r,tint,geo=cyl){return this.add(geo,tint,mid(a,b),V(r,a.distanceTo(b),r),align(a,b))}
  curve(points,r,tint,sides=7,steps=0,closed=false){return this.add(pipe(points,r,sides,steps,closed),tint)}
  build(){return geometry(this.p,this.u,this.ix,this.c,this.n)}
  mount(parent,material=mat(0xffffff,.83,{vertexColors:true}),...args){
    return mesh(parent,this.build(),material,...args);
  }
}
// Repeat one prototype at many transforms, culling in groups along the road.
export class District{
  constructor(parent){this.parent=parent;this.blocks=new Map();this.pool=new Map();this.items=[];this.last=null;this.n=0}
  add(g,m,p,sc=ones,rot=0,tint=0xffffff,shadow=true,range=430,cell=85){
    const key=[g.id,m.id,shadow,range].join('/');
    if(!this.blocks.has(key))this.blocks.set(key,{g,m,shadow,range,cells:new Map(),count:0});
    const spec=this.blocks.get(key);
    const unit=range>800?248:range>206?116:64;
    const i=Math.floor(p.x/unit),j=Math.floor(p.z/unit),id=i*65536+j;
    let group=spec.cells.get(id);
    if(!group){
      group={x:(i+.5)*unit,z:(j+.5)*unit,limit:(range+unit*.73+12)**2,matrix:[],tint:[],count:0,id};
      spec.cells.set(id,group);
    }
    const col=tint?.isColor?tint:C(tint);
    group.matrix.push(...transform(p,sc,rot).elements);
    group.tint.push(col.r,col.g,col.b);group.count++;spec.count++;
    this.n++;
  }
  rod(a,b,r,m,tint,shadow=true,range=360,g=cyl){
    this.add(g,m,mid(a,b),V(r,a.distanceTo(b),r),align(a,b),tint,shadow,range);
  }
  flush(){
    // Preserve cells on the CPU. Two compact prefixes in one GPU buffer:
    // nearby shadow casters first, then visible instances at longer range.
    for(const spec of this.blocks.values()){
      for(const c of spec.cells.values()){
        c.matrix=new Float32Array(c.matrix);c.tint=new Float32Array(c.tint);
      }
      const {g,m,range}=spec;
      if(!g.boundingSphere)g.computeBoundingSphere();
      const long=g.userData.far;
      const base={spec,object:null,capacity:0,parts:[],size:0,casters:0,checksum:0};
      this.items.push({...base,parts:[],g,near:0,far:long?.from||range});
      if(long&&long.from<range)this.items.push({...base,parts:[],g:long.mesh,near:long.from,far:range});
    }
    this.blocks.clear();
    this.dir=V();this.lastDirection=V();
  }
  cull(camera){
    const p=camera.position,dir=camera.getWorldDirection(this.dir);
    if(this.last&&this.last.distanceToSquared(p)<8*8&&dir.dot(this.lastDirection)>.978)return;
    this.last=p.clone();this.lastDirection.copy(dir);
    const wide=Math.atan(Math.tan(camera.fov*PI/360)*Math.max(1,camera.aspect));
    const cone=Math.cos(Math.min(1.605,wide+.37));
    for(const bucket of this.items){
      const {spec,g,near,far}=bucket,{m,shadow}=spec;
      const reflective=m.userData.mirror;
      const near2=near*near,far2=far*far,limit=shadow?(spec.range>440?169:120)**2:0;
      const pad=(spec.range>440?58:21)+Math.min(49,spec.g.boundingSphere.radius);
      const parts=bucket.parts;
      let count=0,casters=0,hash=13;
      for(const c of spec.cells.values()){
        if((p.x-c.x)**2+(p.z-c.z)**2>c.limit)continue;
        const a=c.matrix;
        for(let i=0;i<c.count;i++){
          const j=i*16,x=a[j+12]-p.x,z=a[j+14]-p.z,d=x*x+z*z;
          if(d>far2||d<near2)continue;
          const cast=d<limit;
          if(!cast&&!reflective&&x*dir.x+z*dir.z+pad<Math.sqrt(d)*cone)continue;
          hash=Math.imul(hash^(i+Math.imul(c.id,82483)),16777619)^(cast?511:0);
          const f=parts[count]||(parts[count]={});
          f.c=c;f.i=i;f.shadow=cast;
          if(cast)casters++;count++;
        }
      }
      if(hash===bucket.checksum&&count===bucket.size&&casters===bucket.casters)continue;
      bucket.size=count;bucket.casters=casters;bucket.checksum=hash;
      if(!count){if(bucket.object)bucket.object.visible=false;continue}
      if(!bucket.object||bucket.capacity<count){
        if(bucket.object){this.parent.remove(bucket.object);bucket.object.dispose()}
        const capacity=Math.min(spec.count,Math.ceil(Math.max(count*1.72,32)));
        bucket.capacity=capacity;
        const item=new T.InstancedMesh(g,m,capacity);
        item.instanceMatrix.setUsage(T.DynamicDrawUsage);
        item.instanceColor=new T.InstancedBufferAttribute(new Float32Array(capacity*3),3).setUsage(T.DynamicDrawUsage);
        item.receiveShadow=true;
        if(shadow){
          item.onBeforeShadow=()=>{item.count=bucket.casters};
          item.onAfterShadow=()=>{item.count=bucket.size};
        }
        if(m.userData.depth)item.customDepthMaterial=m.userData.depth;
        if(reflective)item.layers.enable(3);
        this.parent.add(item);bucket.object=item;
      }
      const o=bucket.object;
      let n=0,v=casters;
      for(let k=0;k<count;k++){
        const f=parts[k],i=f.i,{matrix:a,tint:b}=f.c,j=f.shadow?n++:v++;
        for(let h=0;h<16;h++)o.instanceMatrix.array[j*16+h]=a[i*16+h];
        for(let h=0;h<3;h++)o.instanceColor.array[j*3+h]=b[i*3+h];
      }
      o.castShadow=casters>0;
      o.count=count;o.visible=true;
      for(const [a,stride] of [[o.instanceMatrix,16],[o.instanceColor,3]]){
        a.clearUpdateRanges();a.addUpdateRange(0,stride*count);a.needsUpdate=true;
      }
      o.computeBoundingSphere();
    }
  }
}
