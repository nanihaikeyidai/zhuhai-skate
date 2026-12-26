import { T,V,C,PI,TAU,cos,sin,pow,sqrt,mix,abs,max,min,clamp,exp,smooth,profile,grid,mesh,mat,loft,texture,canvas,Forge,seamNormals,group,rng,curvePow } from './geo.js';

const bump=(t,c,w)=>exp(-((t-c)**2)/(w*w));
function sample(rows,t,j){
  let i=0;
  while(i<rows.length-2&&rows[i+1][0]<t)i++;
  return mix(rows[i][j],rows[i+1][j],clamp((t-rows[i][0])/(rows[i+1][0]-rows[i][0])));
}
function knit(variant){
  const c=canvas(1536,768,(g,w,h)=>{
    const r=rng(921);
    g.fillStyle=['#e7ded0','#b95637','#617471'][variant];g.fillRect(0,0,w,h);
    g.translate(w/2,291);g.scale(.94,.94);
    // Original three ascending shell contours, letterpressed coast club mark.
    const navy=variant?'#f6dbc0':'#20434b',gold=variant?'#e6a35d':'#b84227';
    g.fillStyle=navy;g.textAlign='center';g.font='italic 900 68px Arial';
    g.fillText('ZHUHAI',0,-62,333);
    g.fillRect(-145,-45,290,4);
    g.beginPath();g.arc(70,63,78,PI,TAU);g.fillStyle=gold;g.fill();
    for(let j=0;j<4;j++){
      g.beginPath();g.moveTo(-146,80+j*16);
      g.bezierCurveTo(-48,111+j*16,-39,-133+j*37,74,7+j*10);
      g.bezierCurveTo(41,-15+j*21,26,62+j*15,145,74+j*13);
      g.lineTo(145,86+j*13);
      g.bezierCurveTo(36,78+j*14,25,1+j*23,8,13+j*28);
      g.bezierCurveTo(-18,27+j*23,-58,123+j*15,-146,91+j*16);
      g.fillStyle=navy;g.fill();
    }
    g.font='bold 19px Arial';g.fillText('S O U T H   C O A S T    /    2 2 ° N',0,184,291);
    g.translate(-w/.94*.5,-291/.94);
    g.fillStyle=gold;g.fillRect(22,245,47,10);g.fillStyle=navy;g.fillRect(22,261,47,10);
    for(let i=0;i<26000;i++){
      g.fillStyle=r()<.5?'rgba(30,26,21,.07)':'rgba(255,248,217,.12)';
      g.fillRect(r(0,w),r(0,h),r(.6,2.1),r(.6,2.3));
    }
    for(let y=742;y<752;y+=7){
      g.fillStyle='rgba(52,47,39,.24)';g.fillRect(0,y,w,1.5);
    }
  });
  return texture(c);
}
const shirtShape=[
  [0,.191,.145], [.022,.194,.154], [.054,.19,.148],[.086,.183,.147],
  [.18,.175,.151],[.32,.17,.142],[.45,.179,.139],[.59,.197,.139],[.68,.212,.137],
  [.76,.221,.135],[.824,.222,.129],[.86,.218,.122],[.886,.209,.117],
  [.925,.183,.099],[.962,.135,.084],[.98,.103,.078],[1,.083,.072]
];
export function jersey(variant,m,detail=true){
  const material=mat('#ffffff',.94,{map:knit(variant),vertexColors:true,normalMap:m.cloth.normalMap,normalScale:new T.Vector2(.28,.28),side:T.DoubleSide});
  material.normalMap=material.normalMap.clone();material.normalMap.repeat.set(6,3);material.normalMap.needsUpdate=true;
  const baseColor=variant===1?'#b95637':variant===2?'#617471':'#e7ded0';
  const seam=variant===0?'#24444b':'#e8d6b0';
  const sx=detail?76:36,sy=detail?57:27;
  const geo=grid(sx,sy,(u,t)=>{
    const a=(u-.5)*TAU,sa=sin(a),ca=cos(a);
    const rx=sample(shirtShape,t,1),rz=sample(shirtShape,t,2);
    const drape=sin(9*a+1.2*t)+.48*sin(16*a-4*t)+.26*sin(25*a+8*t);
    const diagonal=t+.073*sa+.034*sin(a*3+1.7);
    const fold=(bump(diagonal,.128,.027)*.019-bump(diagonal,.162,.021)*.011
      +bump(diagonal,.209,.038)*.012-bump(diagonal,.25,.024)*.009
      +bump(diagonal,.325,.017)*.008-bump(diagonal,.35,.027)*.007);
    const wrinkle=fold*(.76+sin(a*3)*.46)+.0059*drape*(1-smooth(.18,.95,t))
      +.009*sin(26*t+8*a)*bump(t,.722,.111)*sa*sa+.003*sin(16*a+8*t)*bump(t,.845,.116)
      +.0057*sin(46*t+3.4*sa+1.4*sin(3*a))*bump(t,.316,.177)
      +.0046*sin(41*t-4*sa+1.4*cos(2*a))*bump(t,.61,.239)*abs(sa);
    const y=mix(-.074,.575,t)-.027*abs(sa)*smooth(.81,1,t)
      +(.012*sin(3*a)+.014*cos(2*a))*(1-t)-.022*max(0,-ca)*smooth(.8,1,t);
    return V((rx+wrinkle)*curvePow(sa,.91),y,(rz+wrinkle)*curvePow(ca,.97)+.026*sin(t*PI)-.011*smooth(.55,.8,t));
  },{seam:true,color:(u,v)=>{
    const a=(u-.5)*TAU,crease=v+.073*sin(a)+.034*sin(a*3+1.7);
    const hem=1-.18*(1-smooth(.002,.045,v))-.23*bump(crease,.16,.017)-.184*bump(crease,.25,.024)
      -.137*bump(crease,.351,.024)+.073*sin(46*v+3.4*sin(a)+1.4*sin(3*a))*bump(v,.316,.177);
    const under=1-.34*bump(v,.698,.12)*pow(abs(sin(a)),6)-.187*bump(v,.923,.076)*pow(max(0,cos(a)),5);
    return C(0xffffff).multiplyScalar(hem*under*(.92+.08*smooth(0,.51,v)));
  }});
  const seamMesh=new Forge();
  seamMesh.add(loft([[.518,.104,.084],[.542,.096,.083],[.555,.094,.082],[.569,.088,.074],[.572,.071,.061]],34,
    (p,a)=>{p.y-=.019*max(0,-cos(a))+.018*abs(sin(a));p.z-=.009;return p}),seam);
  const neck=loft([[.511,.08,.075,0,-.009],[.571,.072,.072,0,-.019],[.63,.06,.064,0,-.035],
    [.673,.068,.065,0,-.041],[.712,.069,.062,0,-.044]],31);
  seamMesh.add(neck,'#b27856');
  const jeansMat=mat('#ffffff',.94,{vertexColors:true,normalMap:m.denim.normalMap,normalScale:new T.Vector2(.58,.58),map:m.denim.map});
  const sleeveMat=mat(baseColor,.93,{vertexColors:true,normalMap:m.cloth.normalMap,normalScale:new T.Vector2(.46,.46)});
  const skinMat=mat('#bd805b',.68,{vertexColors:true});
  return {geo,material,neck:seamMesh.build(),baseColor,seam,jeansMat,sleeveMat,skinMat};
}

// Two-link analytic IK with a pole vector in character space. End points
// are locked to the soles and hand targets, shared by all cloth sections.
export function joint(a,b,la,lb,pole){
  const d=b.clone().sub(a),l=max(.0001,d.length());d.divideScalar(l);
  const along=clamp((l*l+la*la-lb*lb)/(2*l),.08,l-.035);
  const projection=pole.clone().addScaledVector(d,-pole.dot(d)).normalize();
  const height=sqrt(max(.00027,la*la-along*along));
  return a.clone().addScaledVector(d,along).addScaledVector(projection,height);
}
const legShape=[[0,.081,.09],[.05,.096,.097],[.173,.099,.101],[.32,.093,.089],
  [.423,.081,.075],[.47,.079,.073],[.505,.085,.074],[.556,.076,.072],
  [.631,.077,.072],[.692,.076,.07],[.78,.066,.064],[.862,.062,.058],
  [.901,.066,.065],[.917,.057,.055],[.932,.064,.062],[.943,.064,.06],[.953,.039,.036],[.983,.039,.036],[1,.037,.036]];
const armShape=[[0,.053,.053],[.144,.068,.065],[.298,.065,.062],[.414,.051,.051],
  [.5,.044,.043],[.595,.05,.049],[.705,.046,.044],[.81,.037,.036],[.938,.029,.029],[1,.031,.03]];
const sleeveShape=[[0,.028,.032],[.09,.061,.06],[.19,.077,.081],[.4,.087,.082],[.64,.088,.083],
 [.782,.083,.08],[.86,.084,.08],[.89,.087,.083],[.93,.086,.083],[.958,.086,.083],[1,.084,.082]];

export function flex(parent,style,material,sign,detail=true){
  const leg=style==='leg',sleeve=style==='sleeve',rows=leg?legShape:sleeve?sleeveShape:armShape;
  const n=detail?(leg?32:24):16,m=detail?(leg?48:sleeve?21:25):15;
  const side=V(),up=V(),ref=V(),p=V(),tangent=V(),delta=V();
  const xs=[],ys=[],bend=[],radii=[];
  const g=grid(n,m,(u,t,i,j)=>{
    const a=u*TAU;
    const v=t;
    const fe=pow(abs(sin(a)),1.8);
    let ripples=0;
    if(leg){
      const knee=bump(t,.506,.109),ankle=bump(t,.863,.087);
      const freq=101*t+3*sin(a+7*t)+.8*cos(4*a);
      ripples=(.0063*sin(freq)+.0027*sin(freq*2.083))*(knee+ankle)
        +.0034*sin(8*a+5*t)*(.5+knee)+.003*sin(19*t+3*a);
    }else if(sleeve)ripples=.0044*sin(8*a+5*t)*sin(t*PI)+.004*sin(23*t+5*a)*bump(t,.74,.22);
    const rx=sample(rows,v,1),ry=sample(rows,v,2);
    xs.push((rx+ripples)*cos(a));ys.push((ry+ripples)*sin(a));
    bend.push(ripples);
    if(!i)radii.push([rx,ry]);
    return V(rx*cos(a),-v,ry*sin(a));
  },{seam:true,color:(u,t,i,j)=>{
    const a=u*TAU,sa=sin(a),ca=cos(a);
    if(leg){
      const fade=bump(t,.45,.153)*max(0,ca)+.34*bump(t,.77,.19);
      let c=C('#41566a').lerp(C('#748996'),fade*.91);
      if(i===n/4||i===n*3/4)c.multiplyScalar(.63);
      if(i===n/4+1||i===n*3/4-1)c.lerp(C('#b3a079'),.21);
      const denimFold=.123*sin(111*t+2.85*sin(a+6.7*t))*(bump(t,.501,.105)+bump(t,.867,.091));
      c.multiplyScalar(1+denimFold);
      if(t>.901)c=C(t>.95?'#fbf8eb':'#748893');
      const ao=.62+.38*smooth(.02,.235,t);
      return c.multiplyScalar(ao*(1+.98*bend[j*(n+1)+i]*17)*(.86+.14*sa*sign));
    }
    if(sleeve){
      if(t>.856&&t<.936)return C('#375458');
      return C(0xffffff).multiplyScalar(.94-.17*bump(t,.8,.06));
    }
    return C(0xffffff).multiplyScalar(.80+.19*smooth(.25,.6,t)+.04*sin(8*a+2*t));
  }});
  const o=mesh(parent,g,material);
  o.frustumCulled=false;
  const pos=g.attributes.position,normal=g.attributes.normal;
  pos.setUsage(T.DynamicDrawUsage);normal.setUsage(T.DynamicDrawUsage);
  const d1=V(),d2=V(),a0=V(),a1=V(),b0=V(),b1=V();
  return function fit(a,k,b,plane){
    d1.copy(k).sub(a);d2.copy(b).sub(k);
    const smoothing=leg?.23:.21;
    a0.copy(k).addScaledVector(d1,-smoothing);
    a1.copy(k).addScaledVector(d2,smoothing);
    for(let j=0;j<=m;j++){
      const u=j/m, v=sleeve?u*.386:leg?u:u;
      const t=(v-.5)*2;
      if(t<-smoothing){p.copy(a).addScaledVector(d1,v*2);tangent.copy(d1)}
      else if(t>smoothing){p.copy(k).addScaledVector(d2,t);tangent.copy(d2)}
      else{
        const f=.5+t/(2*smoothing);
        b0.copy(a0).lerp(k,f);b1.copy(k).lerp(a1,f);
        p.copy(b0).lerp(b1,f);tangent.copy(b1).sub(b0);
      }
      tangent.normalize();
      side.copy(plane).addScaledVector(tangent,-plane.dot(tangent)).normalize();
      up.crossVectors(side,tangent).normalize();
      if(sleeve)p.addScaledVector(tangent,-.052*(1-u));
      for(let i=0;i<=n;i++){
        const ix=j*(n+1)+i;
        pos.setXYZ(ix,p.x+xs[ix]*up.x+ys[ix]*side.x,p.y+xs[ix]*up.y+ys[ix]*side.y,p.z+xs[ix]*up.z+ys[ix]*side.z);
      }
    }
    pos.needsUpdate=true;g.computeVertexNormals();seamNormals(g,n,m);normal.needsUpdate=true;
  };
}

// Wrap the loose hem around the pelvis and proximal thighs. Blend out the
// torso twist near the waistband and resolve cloth penetration after posing.
export function hem(shirt,rest){
  const geo=shirt.geometry,src=rest.attributes.position,pos=geo.attributes.position;
  const inv=new T.Matrix4(),hipToTorso=new T.Matrix4(),p=V(),target=V(),axis=V(),v=V(),closest=V();
  const n=rest.parameters?.widthSegments||(src.count===77*58?76:36);
  const m=src.count/(n+1)-1;
  const worldToWaist=new T.Quaternion();
  pos.setUsage(T.DynamicDrawUsage);
  return function drape(torso,waist,legs,time,speed){
    inv.copy(torso.matrix).invert();
    worldToWaist.copy(waist.quaternion).invert();
    const last=Math.floor((n+1)*(m+1)*.43);
    for(let i=0;i<last;i++){
      const t=rest.attributes.uv.getY(i),a=rest.attributes.uv.getX(i)*TAU;
      const k=1-smooth(.035,.39,t);
      p.fromBufferAttribute(src,i);target.copy(p);
      target.x*=1.085;target.z=target.z*1.16+.009;
      target.y+=.006*sin(a*4.+time*3.2)*smooth(.0,10.,speed);
      target.applyQuaternion(waist.quaternion).add(waist.position);
      p.applyMatrix4(torso.matrix).lerp(target,k);
      v.copy(p).sub(waist.position).applyQuaternion(worldToWaist);
      const f=Math.max(.0001,Math.hypot(v.x/.184,(v.z-.014)/.159));
      if(f<1&&v.y<.133){
        v.x/=f;v.z=(v.z-.014)/f+.014;
        p.copy(v).applyQuaternion(waist.quaternion).add(waist.position);
      }
      for(const {hip,knee} of legs){
        axis.copy(knee).sub(hip);v.copy(p).sub(hip);
        const h=clamp(v.dot(axis)/axis.lengthSq(),0,.52);
        closest.copy(hip).addScaledVector(axis,h);v.copy(p).sub(closest);
        const rad=.121-.012*h;
        if(v.lengthSq()<rad*rad)p.copy(closest).addScaledVector(v.normalize(),rad);
      }
      p.applyMatrix4(inv);pos.setXYZ(i,p.x,p.y,p.z);
    }
    pos.needsUpdate=true;geo.computeVertexNormals();seamNormals(geo,n,m);
  };
}
