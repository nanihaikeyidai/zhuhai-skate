import {T,V,C,PI,TAU,min,max,sin,cos,smooth,clamp,mesh,group,mat,grid,rng,box,cyl,canvas,texture} from './geo.js';
import {P,F,R,walkP,marks,sMin,sMax,yaw,hWalk,tide,localStation,spurP,mainStart,onSpur,inPlaza,ground,area,island,urban} from './route.js';
const warm=C('#ffbf70'),sodium=C('#ffc976'),white=C('#eaf3ff'),red=C('#ff3e1d'),turquoise=C('#98f7eb');
const offset=V(),eye=V(),unit=V(0,1,0),temp=new T.Object3D();
const geo=new T.PlaneGeometry(1,1);
function optical(scene,compact){
  const maxCount=compact?750:1700,uniforms={amount:{value:0}};
  const material=new T.ShaderMaterial({
    uniforms,transparent:true,blending:T.AdditiveBlending,depthWrite:false,depthTest:true,
    vertexShader:`
    varying vec2 v;
    varying vec3 hue;
    void main(){
      vec4 mv=viewMatrix*modelMatrix*instanceMatrix*vec4(0.,0.,0.,1.);
      float l=length(mv.xyz);
      float size=instanceMatrix[0][0];
      float fade=clamp(1.11-l/2170.,.0,1.);
      // A tiny bias clears the lamp socket while walls and the underside
      // of the deck still block the image of the lamp.
      mv.xyz-=normalize(mv.xyz)*clamp(l*.003,.095,.34);
      mv.xy+=position.xy*(size+min(l*.023,size*4.25));
      v=uv*2.-1.;
      hue=instanceColor*instanceMatrix[1][1]*fade;
      gl_Position=projectionMatrix*mv;
    }`,
    fragmentShader:`
    uniform float amount;
    varying vec2 v;
    varying vec3 hue;
    void main(){
      float r=dot(v,v),d=sqrt(r);
      float halo=.225*exp(-7.3*d)+.057*exp(-3.2*r);
      float pin=2.57*exp(-r*620.)+.64*exp(-r*167.);
      float streak=.068*exp(-abs(v.y)*146.)*exp(-abs(v.x)*4.3);
      float k=1.-smoothstep(.66,1.,d);
      gl_FragColor=vec4(hue*(pin+halo+streak)*k*amount,1.);
    }`
  });
  const panels=new T.InstancedMesh(geo,material,maxCount);
  panels.instanceColor=new T.InstancedBufferAttribute(new Float32Array(maxCount*3),3);
  panels.instanceMatrix.setUsage(T.DynamicDrawUsage);panels.instanceColor.setUsage(T.DynamicDrawUsage);
  panels.frustumCulled=false;panels.renderOrder=12;panels.layers.enable(3);
  scene.add(panels);
  let count=0;
  return {start(){count=0},add(p,size,col,brightness=1){
    if(count>=maxCount)return;
    temp.position.copy(p);temp.scale.set(size,brightness,1);temp.updateMatrix();
    panels.setMatrixAt(count,temp.matrix);panels.setColorAt(count,col);count++;
  },end(strength){
    uniforms.amount.value=strength;panels.visible=strength>.001;
    panels.count=count;panels.instanceMatrix.needsUpdate=panels.instanceColor.needsUpdate=true;
    for(const [a,n] of [[panels.instanceColor,3],[panels.instanceMatrix,16]]){
      a.clearUpdateRanges();a.addUpdateRange(0,n*count);
    }
    return count;
  }};
}
export function nightLighting(scene,batch,m,compact){
  const halo=optical(scene,compact),r=rng(276),residents=[],trim=new T.MeshStandardMaterial({
    color:0x9b947d,emissive:0xffbb60,emissiveIntensity:0,roughness:.43});
  const marker=new T.CylinderGeometry(.062,.069,.061,10);
  const lights=[];
  const attach=(p,size,hue,gain,range=720)=>residents.push({p,size,hue,gain,d2:range*range});
  for(let s=sMin;s<sMax;s+=42){
    attach(P(s,9.615,hWalk+5.52),3.73,warm,1.48,912);
    attach(P(s,5.72,hWalk+6.78),4.09,white,1.22,955);
    const opposite=P(s+16,-5.64,hWalk+6.78);
    if(urban(s)>.42||s%84===12)attach(opposite,3.54,sodium,1.23,905);
  }
  for(let s=sMin;s<sMax-4;s+=12){
    if(inPlaza(s)||Math.abs(s-marks.yeli.s)<16||Math.abs(s-marks.balcony.s)<11||Math.abs(s-marks.haitian.s)<11)continue;
    const a=P(s,18.884,hWalk+1.153);
    batch.add(marker,trim,a,V(1,1,1),yaw(s),0xffffff,false,497);
    attach(a,1.196,sodium,.76,443);
  }
  for(let j=3;j<40;j+=5){
    for(const x of [-3.153,3.153])attach(spurP(3.59+1.79*j,x,hWalk+.55),1.81,sodium,1.42,437);
  }
  for(let d=78;d<151;d+=23)for(const x of [-4.62,4.62])attach(spurP(d,x,hWalk+4.05),3.33,warm,1.53,520);
  for(let k=0;k<110;k++){
    const a=k*TAU/110;
    const loc=V(163*cos(a),3.83,93*sin(a)).applyAxisAngle(unit,-.822).add(island);
    attach(loc,4.3,k%4===0?white:sodium,1.86,2650);
  }
  // Guide lights along Haiyan Bridge and the seaward facade of the opera.
  const west=P(marks.yeli.s,18.3,-1.47),east=V(-694,1.92,-2055);
  for(let i=0;i<60;i++){
    const p=west.clone().lerp(east,i/60);p.y+=1.34;p.z+=5.76;
    attach(p,2.4,i%6===0?white:turquoise,1.31,2060);
  }
  for(let k=0;k<100;k++){
    const p=V(-94+1.878*k,9.43,38).applyAxisAngle(unit,-.822).add(island);
    attach(p,3.17,k%6===0?white:warm,1.38,2385);
  }
  // Matching point fixtures supplement the moving pair on the path side.
  const verge=new T.PointLight('#ffb666',0,22,1.95);
  scene.add(verge);
  // Fixed count avoids changing the shader variant as vehicles pass. Keep
  // a forward-facing physical light near the viewer in each traffic direction.
  const beams=[-1,1].map(sign=>{
    const light=new T.SpotLight(0xffeed4,0,27,.413,.59,1.84);
    scene.add(light,light.target);
    return {sign,light};
  });
  const info={sprites:0,street:0,headlamps:0,litCars:0,walkShadows:!compact};
  return {info,update(q,camera,cars,light){
    const glow=light.lamps,station=localStation(q);
    halo.start();trim.emissiveIntensity=glow*3.48;verge.intensity=0;
    for(const v of beams)v.light.intensity=0;
    info.sprites=info.street=info.headlamps=info.litCars=0;
    if(glow<.0004){halo.end(0);return}
    const view=camera.position,p=walkP(q.travel,q.off,hWalk);
    if(!onSpur(q.travel)){
      const s=sMin+Math.round((station-sMin)/42)*42;
      verge.position.copy(P(s,5.677,hWalk+6.7));
      verge.intensity=66*glow*(1-smooth(15,21,Math.abs(s-station)));
    }
    for(const a of residents)if(a.p.distanceToSquared(view)<a.d2){
      halo.add(a.p,a.size,a.hue,a.gain);info.street++;
    }
    const nearest=[null,null],range=[85*85,85*85];
    for(const car of cars){
      if(!car.obj.visible)continue;
      const o=car.obj,position=o.position,dist=view.distanceToSquared(position);
      if(dist>321*321)continue;
      const k=car.dir>0?1:0;
      if(dist<range[k]){nearest[k]=car;range[k]=dist}
      eye.copy(view).sub(position).normalize();
      const f=offset.set(0,0,-1).applyQuaternion(o.quaternion).dot(eye);
      const front=f>0;
      const fade=front?smooth(-.21,.66,f):smooth(-.21,.54,-f);
      const x=car.bus?.86:.644,y=car.bus?.92:front?.695:.794;
      const z=car.extent*(front?-1:1);
      const gain=front?1.26:1.04;
      for(const side of [-1,1]){
        offset.set(side*x,y,z).applyQuaternion(o.quaternion).add(position);
        halo.add(offset,front?2.36:1.56,front?white:red,fade*gain);
      }
      info.litCars++;
    }
    for(let i=0;i<2;i++){
      const car=nearest[i];if(!car)continue;
      const o=car.obj,l=beams[i].light;
      l.position.set(0,car.bus?.9:.693,-car.extent-.063).applyQuaternion(o.quaternion).add(o.position);
      l.target.position.set(.03,-.33,-car.extent-8.26).applyQuaternion(o.quaternion).add(o.position);
      l.intensity=glow*273*(1-smooth(34,84,Math.sqrt(range[i])));
      if(l.intensity>0)info.headlamps++;
    }
    const c=V(0,14.67,0);
    if(c.distanceToSquared(view)<1400**2){
      c.addScaledVector(eye.copy(view).sub(c).normalize(),1.53);
      halo.add(c,9.58,warm,1.87+2.72*Math.pow(.5+.5*cos(q.elapsed*1.57),9));
    }
    info.sprites=halo.end(glow);
  }};
}
