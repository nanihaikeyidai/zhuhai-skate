import { T,V,C,Y,PI,TAU,cos,sin,max,min,abs,mix,clamp,smooth,rng,mesh,group,box,cyl,grid,beveled,Forge,mat,texture,canvas,mid,align } from './geo.js';
import { P,R,F,frame,yaw,ribbon,fascia,sMin,sMax,hWalk,tide,beach,surf,marks,places,ground,inPlaza,park,urban,area } from './route.js';

function paintMark(kind){
  const c=canvas(256,512,(c,w,h)=>{
    c.lineCap='round';c.lineJoin='round';c.lineWidth=11;c.strokeStyle=c.fillStyle='#ede7cc';
    if(kind==='arrow'){
      c.beginPath();c.moveTo(128,39);c.lineTo(224,211);c.lineTo(155,171);
      c.lineTo(155,450);c.lineTo(101,450);c.lineTo(101,171);c.lineTo(32,211);c.closePath();c.fill();
    }else{
      c.beginPath();c.moveTo(50,126);c.lineTo(128,55);c.lineTo(206,126);c.stroke();
      c.beginPath();c.moveTo(50,181);c.lineTo(128,110);c.lineTo(206,181);c.stroke();
      c.translate(0,150);c.scale(1,.95);
      for(const x of [57,197]){c.beginPath();c.arc(x,219,43,0,TAU);c.stroke()}
      c.beginPath();c.moveTo(57,219);c.lineTo(93,146);c.lineTo(127,219);c.closePath();
      c.lineTo(170,146);c.lineTo(95,146);c.moveTo(197,219);c.lineTo(154,120);c.lineTo(186,120);
      c.moveTo(95,146);c.lineTo(86,126);c.moveTo(64,126);c.lineTo(103,126);c.stroke();
    }
    const r=rng(993);c.globalCompositeOperation='destination-out';
    for(let i=0;i<11200;i++){c.fillStyle='rgba(0,0,0,'+r(.08,.73)+')';c.fillRect(r(0,w),r(0,h),r(.5,2.4),r(.5,4))}
  });
  return mat('#e4e3d8',.8,{map:texture(c),transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-3});
}
function propBench(){
  const f=new Forge(),slat=beveled(.072,.042,1.95,.009,1);
  for(let n=0;n<6;n++)f.add(slat,n%2?'#a45c36':'#935332',V((n-2.5)*.086,.465,0));
  for(let n=0;n<4;n++)f.add(slat,n%2?'#915035':'#9f5e39',V(.236+n*.017,.572+n*.09,0),V(1,1,1),V(0,0,1.39));
  const frame='#364749';
  for(const z of [-.71,.71]){
    f.block(V(0,.41,z),V(.515,.055,.073),frame);
    f.rod(V(.22,.399,z),V(.327,.895,z),.032,frame);
    for(const sign of [-1,1]){
      f.block(V(sign*.158,.227,z),V(.054,.442,.075),frame,V(0,0,sign*.1));
      f.block(V(sign*.18,.013,z),V(.126,.026,.124),frame);
    }
    f.curve([V(-.22,.42,z),V(-.175,.632,z),V(.02,.66,z),V(.25,.66,z)],.021,frame);
  }
  return f.build();
}
export function lightPost(){
  const a=new Forge(),steel='#596467',trim='#adb3ae',lamp='#e8d9a9';
  a.add(new T.CylinderGeometry(.068,.116,6.8,12),steel,V(0,3.4,0));
  a.add(new T.CylinderGeometry(.124,.199,.76,12),'#303d3e',V(0,.38,0));
  for(const h of [.08,.71,5.86,6.7])a.add(cyl,trim,V(0,h,0),V(h<1?.17:.09,.053,h<1?.17:.09));
  a.curve([V(0,5.65),V(-.29,6.24),V(-1.1,6.68),V(-2.15,6.89)],.058,steel,8);
  a.rod(V(0,6.78),V(-1.74,6.82),.027,steel);
  a.oval(V(-2.41,6.9),V(.56,.085,.21),steel,V(0,0,-.044));
  a.oval(V(-2.45,6.84),V(.42,.04,.16),lamp);
  a.curve([V(0,4.92),V(.37,5.4),V(1.32,5.64)],.042,steel);
  a.oval(V(1.43,5.64),V(.37,.061,.135),steel);
  a.oval(V(1.44,5.602),V(.32,.035,.125),lamp);
  return a.build();
}
function fence(){
  const a=new Forge(),stainless='#aeb8b5',blue='#536869';
  a.block(V(0,.51,0),V(.075,.99,.09),blue);
  a.block(V(0,.05,0),V(.19,.1,.2),blue);
  a.block(V(0,.112,0),V(.145,.044,.16),stainless);
  a.rod(V(0,.997,.015),V(0,.997,-3.018),.049,stainless);
  a.rod(V(0,.172,.015),V(0,.172,-3.018),.027,blue);
  for(let n=1;n<=4;n++)a.rod(V(0,.177+n*.16,0),V(0,.177+n*.16,-3.01),.009,blue);
  return a.build();
}
function cover(){
  const a=new Forge(),iron='#4a4841';
  a.add(new T.CylinderGeometry(.328,.345,.01,40),iron);
  a.add(new T.CylinderGeometry(.31,.31,.007,40),'#6a6559',V(0,.007,0));
  for(const r of [.287,.15,.166]){
    a.add(new T.TorusGeometry(r,.0055,4,40),iron,V(0,.013),V(1,1,1),V(PI/2,0,0));
  }
  for(let j=0;j<26;j++){
    const t=TAU*j/26;
    a.block(V(sin(t)*.227,.011,cos(t)*.227),V(.019,.006,.084),iron,t);
  }
  for(let n=-2;n<=2;n++)a.block(V(n*.039,.012,0),V(.008,.006,.203),iron,.047);
  return a.build();
}
function fallenLeaf(){
  // Creased blade, upturned tip and a thin stem, scattered along the gutter.
  const leaf=new Forge();
  leaf.add(grid(4,7,(u,v)=>{
    const w=powLeaf(v),across=(u-.5)*w;
    return V(across+.11*sin(4.68*v),.033+.13*abs(across)+.214*(v-.405)**2,v-.5);
  },{reverse:true,color:(u,v)=>C(0xffffff).multiplyScalar(mix(.56,1.,v)*(u===.5?1.36:.89))}));
  leaf.rod(V(0,.069,-.49),V(-.015,.13,-.66),.013,'#bc9262',new T.CylinderGeometry(1,.65,1,5));
  return leaf.build();
}
function powLeaf(v){return Math.pow(max(0,sin(PI*v)),.73)*(.854+.31*v)}
function wornPaint(m,color){
  const base=mat(color,.81,{normalMap:m.road.normalMap,normalScale:new T.Vector2(.4,.4),transparent:true,depthWrite:false});
  base.onBeforeCompile=s=>{
    s.uniforms.wear={value:m.field};
    s.vertexShader='varying vec3 markSite;\n'+s.vertexShader.replace('#include <project_vertex>',`
      vec4 mark=vec4(transformed,1.);
      #ifdef USE_INSTANCING
        mark=instanceMatrix*mark;
      #endif
      markSite=(modelMatrix*mark).xyz;
      #include <project_vertex>`);
    s.fragmentShader='varying vec3 markSite;uniform sampler2D wear;\n'+s.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      vec2 p=markSite.xz;
      float flakes=texture2D(wear,p*.75).g;
      float chips=texture2D(wear,p*vec2(1.327,1.852)).b;
      float stain=texture2D(wear,p*vec2(.19,.031)).r;
      float erosion=.34*chips+.45*flakes+.36*stain;
      diffuseColor.a*=mix(.033,.956,smoothstep(.254,.56,erosion));
      diffuseColor.rgb*=.79+.34*chips;`);
  };
  base.customProgramCacheKey=()=>'wornPaint';
  return base;
}
export function street(scene,batch,m){
  const r=rng(2046),base=group(scene),h=hWalk;
  const chalk=wornPaint(m,'#dbd6c2'),dashes=wornPaint(m,'#ffffff');
  const curb=mat('#928c80'),band=wornPaint(m,'#c69858'),shadowEdge=mat('#4c4941');
  ribbon(base,m.road,-7.5,7.5,0,{scale:6.7});
  ribbon(base,m.paver,-14.1,-7.4,h,{scale:4.2});
  fascia(base,curb,-7.4,0,h);
  ribbon(base,m.turf,-41,-14,(s,u)=>.029-.83*(1-u),{scale:6.6,step:3,across:3});
  ribbon(base,m.turf,7.4,9.87,h-.045,{scale:4.8});
  ribbon(base,m.kerb,7.25,7.54,h+.015,{us:3,vs:3});
  fascia(base,curb,7.25,0,h+.015,false);
  ribbon(base,m.kerb,9.68,9.99,h+.036,{us:4,vs:4});
  fascia(base,curb,9.68,h-.05,h+.035,false);
  fascia(base,curb,9.99,h-.005,h+.035);
  ribbon(base,m.lane,9.97,14.56,h,{scale:4.63,step:1});
  ribbon(base,m.paver,14.56,18.6,h,{scale:4.25,step:1});
  const coping=s=>inPlaza(s)?h-.02:h+.11;
  ribbon(base,m.kerb,18.59,19.1,coping,{scale:3.1});
  fascia(base,curb,18.59,h,coping,false);
  fascia(base,m.kerb,19.1,s=>tide-ground(s)-.6,coping,true,{scale:4.2});
  // Sea-facing gallery and line of shadow under the coping.
  ribbon(base,curb,19.04,19.19,s=>coping(s)-.046,{scale:2.6});
  fascia(base,curb,19.19,h-.028,s=>coping(s)-.046,true);
  for(const u of [-7.17,7.06,10.15,14.29])ribbon(base,chalk,u-.047,u+.047,u<9?.006:h+.005,{scale:2.3});
  for(const u of [-.111,.111])ribbon(base,band,u-.064,u+.064,.008,{scale:1.8});
  ribbon(base,shadowEdge,14.526,14.553,h+.002,{});
  ribbon(base,band,14.56,14.66,h+.002,{});
  for(const u of [7.14,10.008,18.53])ribbon(base,shadowEdge,u-.022,u+.022,u<9?.005:h+.003);
  const arrow=paintMark('arrow'),icon=paintMark('cycle'),decal=new T.PlaneGeometry(1,1).rotateX(-PI/2);
  const drain=new Forge();
  drain.block(V(),V(.325,.017,.724),'#343633');
  for(let j=-6;j<=6;j++)drain.block(V(0,.011,j*.053),V(.306,.007,.023),'#74716a');
  const grate=drain.build(),hole=cover(),lamp=lightPost(),bench=propBench(),rail=fence();
  const paint=m.plain;
  for(let s=sMin;s<sMax-8;s+=12){
    for(const x of [-3.65,3.55])batch.add(box,dashes,P(s,x,.006),V(.127,.006,5),yaw(s),'#d3d2c1',false,285);
    batch.add(box,dashes,P(s,12.25,h+.004),V(.055,.005,2.43),yaw(s),'#d2bf8d',false,160);
    if((s-sMin)%24===0){
      batch.add(grate,m.metal,P(s,10.1,h+.004),V(1,1,1),yaw(s),0xffffff,false,75);
      batch.add(grate,m.metal,P(s,7.063,.004),V(1,1,1),yaw(s),0xffffff,false,85);
      batch.add(box,paint,P(s+2.37,14.513,h+.003),V(.088,.005,1.15),yaw(s),'#544f48',false,80);
    }
    if((s-sMin)%72===0){
      batch.add(hole,m.metal,P(s+6,16.4,h+.001),V(1,1,1),yaw(s),0xffffff,false,85);
      batch.add(hole,m.metal,P(s+1.2,2.74,.002),V(1,1,1),yaw(s),0xffffff,false,88);
      for(const x of [-5.46,1.86])batch.add(decal,arrow,P(s+9,x,.016),V(.96,1,3.17),yaw(s)+(x<0?PI:0),0xffffff,false,156);
      for(const x of [11.18,13.31])batch.add(decal,icon,P(s+12,x,h+.013),V(1.08,1,2.07),yaw(s)+(x<12?PI:0),0xffffff,false,115);
    }
  }
  for(let s=sMin;s<sMax-3;s+=3){
    if(inPlaza(s)||abs(s-marks.yeli.s)<16||abs(s-marks.balcony.s)<11||abs(s-marks.haitian.s)<11)continue;
    const a=P(s,18.88,h+.109),b=P(s+3,18.88,h+.109);
    batch.add(rail,m.metal,a,V(1,1,a.distanceTo(b)/3),yaw(s+1.5),0xffffff,true,220);
  }
  for(let s=sMin;s<sMax;s+=42){
    batch.add(lamp,m.metal,P(s,8.17,h-.047),V(1,1,1),yaw(s));
    if(urban(s)>.42||s%84===12)batch.add(lamp,m.metal,P(s+16,-8.09,h),V(1,1,1),yaw(s+16)+PI);
    batch.add(bench,m.paint,P(s+12,-9.32,h),V(1,1,1),yaw(s+12)+PI,0xffffff,true,147);
  }
  const leaf=fallenLeaf(),pebble=new T.DodecahedronGeometry(1,0);
  const ochres=['#ba7739','#926039','#94672f','#c9a457','#766638','#a47838','#706238','#654832','#bda062'];
  for(let j=0;j<13600;j++){
    const base=r(sMin,sMax),side=r();
    const water=side>.62,road=side<.23;
    const count=r.int(1,6)+r.int(0,5)*(sin(base*.062)>.51);
    for(let i=0;i<count;i++){
      const s=base+r(-1.764,1.71);
      const edge=r()**3.1*(r()<.218?3.43:.68);
      const x=water?18.528-edge:road?7.194-edge:10.068+edge;
      const size=r(.047,.136),p=P(s,x,road?.004:h+.003);
      if(r()<.26){
        batch.add(pebble,paint,p,V(size*.179,size*.073,size*.144),r(0,TAU),r.pick(['#7e7570','#7f7362','#42413a','#a59883']),false,42,59);
      }else batch.add(leaf,m.flat,p,V(r(.278,.614)*size,r(.62,1.41)*size,size),r(-PI,PI),r.pick(ochres),false,51,71);
    }
  }
  // Slim steel expansion joints in the coping.
  for(let s=sMin;s<sMax;s+=1.8){
    for(const u of [7.39,9.84,18.83]){
      if(u>10&&inPlaza(s))continue;
      batch.add(box,paint,P(s,u,h+(u>10?.111:u>8?.037:.016)),V(u>10?.44:.29,.002,.014),yaw(s),'#68615c',false,56);
    }
  }
  const point=mat('#d7c5a1',.46,{emissive:'#ffce81',emissiveIntensity:0});
  const bulb=new T.SphereGeometry(1,9,5);
  for(let s=sMin;s<sMax;s+=42){
    for(const [dx,y] of [[1.45,5.55],[-2.46,6.795]]){
      batch.add(bulb,point,P(s,8.17+dx,h+y),V(.31,.065,.132),yaw(s),0xffffff,false,680);
    }
  }
  const pools=texture(canvas(128,128,(g,w,h)=>{
    const a=g.createRadialGradient(64,64,0,64,64,64);
    a.addColorStop(0,'rgba(255,244,181,.86)');a.addColorStop(.51,'rgba(253,217,154,.4)');a.addColorStop(1,'rgba(255,171,91,0)');
    g.fillStyle=a;g.fillRect(0,0,w,h);
  }));
  const amber=new T.MeshBasicMaterial({map:pools,transparent:true,opacity:0,depthWrite:false,blending:T.AdditiveBlending});
  for(let s=sMin;s<sMax;s+=42){
    for(const [x,y,w] of [[13.91,h+.014,8.2],[1.23,.019,13.2]]){
      const a=V(Math.atan2(ground(s+4)-ground(s-4),8),yaw(s),0);
      batch.add(decal,amber,P(s,x,y),V(w,1,18.3),a,0xffdba8,false,315);
    }
  }
  return night=>{point.emissiveIntensity=night*6.8;amber.opacity=night*.24};
}

export function wayfinding(scene,batch,m){
  const list=places.slice(1).map(p=>[p.s-66,p.name.replace('隔海望',''),p.english]);
  for(const [s,name,en] of list){
    const c=canvas(768,384,(g,w,h)=>{
      g.fillStyle='#165d5c';g.fillRect(0,0,w,h);
      g.strokeStyle='#d8e0d7';g.lineWidth=6;g.strokeRect(12,12,w-24,h-24);
      g.fillStyle='#fdfbf1';g.font='bold 84px Microsoft YaHei, sans-serif';g.fillText(name,47,140,494);
      g.font='500 36px Arial';g.fillText(en,49,207,510);
      g.fillStyle='#c8dcce';g.font='bold 45px Microsoft YaHei';g.fillText('珠海   ·   绿道',50,313);
      g.fillStyle='#f6c982';g.font='bold 158px Arial';g.fillText('↑',584,246);
    });
    const groupRoot=group(scene,P(s,9.09,hWalk),yaw(s)-.045);
    const board=mat('#ffffff',.58,{map:texture(c)});
    mesh(groupRoot,new T.PlaneGeometry(1.57,.785),board,V(0,2.065,.044));
    const post=new Forge();post.block(V(0,2.065,0),V(1.58,.799,.076),'#7d8887');
    post.rod(V(0,0,-.075),V(0,2.38,-.075),.048,'#777e79');
    post.block(V(.0,.06,-.075),V(.24,.12,.23),'#646b69');
    post.mount(groupRoot,m.metal);
  }
}
