import { T,V,C,Y,PI,TAU,sin,cos,sqrt,pow,abs,exp,max,min,mix,smooth,clamp,rng,grid,loft,mesh,Forge,texture,canvas,mat,basic,box,cyl,mid,align,group } from './geo.js';
import { P,F,R,yaw,sMin,sMax,hWalk,beach,surf,tide,sunDir,park,urban,ground,inPlaza,marks,mapped } from './route.js';

const mul=(hex,gain)=>C(hex).multiplyScalar(gain);
function blade(c,x,y,a,l,w,colour,bend){
  c.save();c.translate(x,y);c.rotate(a);
  c.fillStyle=colour;c.beginPath();c.moveTo(0,0);
  c.bezierCurveTo(-w*.39,-l*.24,-w+bend,-l*.65,bend,-l);
  c.quadraticCurveTo(w+bend,-l*.68,.0,0);c.fill();
  c.fillStyle='rgba(255,255,193,.215)';c.beginPath();c.moveTo(0,0);
  c.quadraticCurveTo(w+bend,-l*.68,bend,-l);c.lineTo(bend*.34,-l*.67);c.fill();c.restore();
}
export function twigTexture(seed,flower=false){
  const r=rng(seed);
  return texture(canvas(512,512,(g)=>{
    g.lineCap='round';
    function twig(x,y,a,l,d){
      const x1=x+l*sin(a),y1=y-l*cos(a);
      g.strokeStyle=d>0?'#887149':'#b4a774';g.lineWidth=d*1.36+1.1;
      g.beginPath();g.moveTo(x,y);g.quadraticCurveTo((x+x1)*.5+r(-8,8),(y+y1)*.5+r(-7,7),x1,y1);g.stroke();
      if(d>0){
        for(let k=0;k<3;k++){
          const i=k-1,t=r(.59,.96);
          twig(mix(x,x1,k===1?1:t),mix(y,y1,k===1?1:t),a+i*r(.421,1.15)+r(-.29,.29),l*r(.52,.77),d-1);
        }
      }else{
        for(let i=0;i<7;i++){
          const t=.21+i*.129;
          const a0=a+(i%2?1:-1)*r(.36,1.22);
          const tint=r.pick(['#9aaf71','#d5d89b','#e9e9a2','#93aa6a','#c1ca83','#d7e29b','#b5c571']);
          blade(g,mix(x,x1,t),mix(y,y1,t),a0,r(16,31),r(6,12),tint,r(-5,5));
        }
        if(flower&&r()<.41){
          for(let i=0;i<7;i++){
            const b=r(0,TAU);
            blade(g,x1+sin(b)*9,y1+cos(b)*9,b,r(9,17),r(6,11),r.pick(['#ff6499','#b21a46','#f23369','#ef6686']),1);
          }
        }
      }
    }
    for(let i=-1;i<=1;i++)twig(253+r(-9,9),488+r(-15,15),i*.436,r(138,158),3);
  }));
}
function frondTexture(){
  const r=rng(482);
  return texture(canvas(512,1024,(g)=>{
    for(let i=0;i<66;i++){
      const t=(i+2)/70,y=1012-t*995;
      const length=(.24+.78*pow(sin(PI*t),.68))*(1.05-.23*t);
      for(const side of [-1,1]){
        const end=side*r(204,254)*length,offset=r(48,159)*(.59+t*.48),
          startY=y+r(-4,4),width=r(6,11.8);
        const x=256+sin(t*6)*6;
        const x1=x+end*.57,y1=startY-offset*.72;
        const x2=x+end,y2=startY-offset;
        g.fillStyle=r.pick(['#a3b563','#dce992','#b2c16a','#adbc5d','#d5cb6d','#beca6e','#9fac5e']);
        g.beginPath();g.moveTo(x,startY);
        g.quadraticCurveTo(x1,y1-width,x2,y2);
        g.quadraticCurveTo(x1,y1+width*1.44,x,startY+5);
        g.fill();
        g.strokeStyle='rgba(250,247,168,.4)';g.lineWidth=1.7;
        g.beginPath();g.moveTo(x,startY);g.quadraticCurveTo(x1,y1,x2,y2);g.stroke();
      }
    }
    g.fillStyle='#c9bb69';g.beginPath();g.moveTo(243,1024);g.quadraticCurveTo(256,640,256,4);
    g.quadraticCurveTo(268,547,270,1024);g.fill();
  }));
}
function grassTexture(){
  const r=rng(154);
  return texture(canvas(384,256,(g)=>{
    for(let i=0;i<173;i++){
      const x=r(27,357),h=r(63,237),dx=r(-43,43);
      const gradient=g.createLinearGradient(x,256,x+dx,256-h);
      gradient.addColorStop(0,'#413e24');gradient.addColorStop(.59,r.pick(['#a1ae61','#a8b863','#a59d5c','#95a450']));
      gradient.addColorStop(1,r.pick(['#cfd77c','#eee099','#bfc46e']));
      g.fillStyle=gradient;
      g.beginPath();g.moveTo(x,256);g.quadraticCurveTo(x+dx*.15,256-.7*h,x+dx,256-h);
      g.quadraticCurveTo(x+dx*.22,256-.7*h,x+r(3,7),256);g.fill();
    }
  }));
}
function leaves(map,clock,sway=.055,at=.36,coverage=false){
  const m=mat(0xffffff,.83,{map,side:T.DoubleSide,alphaTest:at,vertexColors:true,alphaToCoverage:coverage});
  // Animate the same offset in both colour and shadow passes, anchored
  // at the base of each small branch. Permanent leaf veins come from paths.
  const depth=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,map,side:T.DoubleSide,alphaTest:at});
  m.userData.depth=depth;
  for(const material of [m,depth]){
    material.customProgramCacheKey=()=>'flexibleLeaf';
    material.onBeforeCompile=shader=>{
      shader.uniforms.season=clock;shader.uniforms.windStrength={value:sway};
      shader.vertexShader='uniform float season; uniform float windStrength;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
        #include <begin_vertex>
        vec4 wp=vec4(position,1.);
        #ifdef USE_INSTANCING
          wp=instanceMatrix*wp;
        #endif
        float swing=sin(wp.z*.74+wp.x*.81+season*2.19)+.43*sin(wp.x+wp.z*2.82+season*3.44);
        transformed.xz += vec2(1.,.22)*swing*uv.y*windStrength;
        transformed.y += .24*swing*uv.y*windStrength;`);
      if(material===m)shader.fragmentShader=shader.fragmentShader.replace('#include <alphatest_fragment>',`
        // Keep close fronds from covering the lens during wide turns.
        // This changes visible coverage only, not the shadow silhouette.
        diffuseColor.a*=smoothstep(1.18,2.46,length(vViewPosition));
        #include <alphatest_fragment>
      `).replace('#include <opaque_fragment>',`
        vec3 lightView=normalize((viewMatrix*vec4(.384,.254,-1.,0.)).xyz);
        float transmission=pow(max(0.,dot(normalize(-vViewPosition),lightView)),4.1);
        outgoingLight+=diffuseColor.rgb*vec3(.228,.193,.091)*(.59+1.8*transmission);
        #include <opaque_fragment>`);
    };
  }
  return m;
}
function wood(seed){
  const g=new Forge(),r=rng(seed);
  const bend=r(-.552,.822);
  const rows=[];
  for(let j=0;j<=16;j++){
    const t=j/16,h=5.1*t,base=.185-.066*t+.052*exp(-t*12);
    rows.push([h,base,base,bend*t*t,-.17*sin(PI*t)]);
  }
  g.add(loft(rows,13,(p,a,v)=>{
    const w=.013*sin(a*7+v*3)+.009*sin(a*3-v*8);
    p.x+=sin(a)*w;p.z+=cos(a)*w;return p;
  }),'#998474');
  const distant=g.build();
  for(let k=0;k<47;k++){
    const t=r(.03,.935),h=5.1*t,w=.193-.066*t;
    g.add(new T.CylinderGeometry(w,w+.006,.028,12),r.pick(['#bdab91','#9e8e7d','#978673']),V(bend*t*t,h,-.17*sin(PI*t)));
  }
  for(let i=0;i<9;i++){
    const a=i*TAU/9;
    g.rod(V(bend,4.74,0),V(bend+sin(a)*.25,5.16,cos(a)*.25),.072,'#92744b',new T.CylinderGeometry(.49,1.27,1,7));
    g.oval(V(bend+.192*sin(a),4.96,.192*cos(a)),V(.081,.145,.084),'#706531');
  }
  const hi=g.build();hi.userData.far={mesh:distant,from:64};
  return {g:hi,bend};
}
function palmLeaves(seed,sparse=false,far=false){
  const f=new Forge(),r=rng(seed),n=sparse?14:24;
  for(let j=0;j<n;j++){
    const a=j*2.399963+r(-.153,.153),dir=V(sin(a),0,cos(a)),side=V(cos(a),0,-sin(a));
    const t=j/n,l=r(2.78,4.025)*mix(1,.71,t);
    const slope=mix(.425,1.39,t)+.136*sin(a*3.34+seed)+.045*cos(a*8.5);
    const sidecurl=r(-.678,.678);
    const frond=grid(far?2:4,far?4:sparse?6:10,(u,v)=>{
      const x=(u-.5)*2;
      const progress=l*v*(1.01-.53*t*t)+.088*sin(PI*v);
      const p=dir.clone().multiplyScalar(progress);
      p.addScaledVector(side,sidecurl*v*v+x*.91*(.68+.32*sin(v*PI)));
      p.y=l*v*(slope-(1.21-.58*t)*v)+.08*sin(v*6.2)-.44*abs(x)*(.21+.87*sin(v*PI))+.07*x*v;
      p.y+=.052*x*sin(v*8+seed+j)+.074*v*v*cos(11*v+seed+j);
      return p;
    },{color:(u,v)=>mul('#ffffff',.71+.28*v+.17*sin(v*PI))});
    const tint=t<.061?'#9d8052':r.pick(['#7b9851','#688747','#5d8448','#a39752','#679355']);
    f.add(frond,tint);
  }
  const leaves=f.build();
  if(!far)leaves.userData.far={mesh:palmLeaves(seed,sparse,true),from:78};
  return leaves;
}
function branchTree(seed,sparse=false){
  const r=rng(seed),bark=new Forge(),foliage=new Forge(),crown=[];
  const log=new T.CylinderGeometry(.75,1.04,1,7,1);
  const stems=new Forge(),cards=new Forge(),rod=new T.CylinderGeometry(.64,1.1,1,4,1,true);
  const colour=r.pick(['#77604d','#81674f','#67584b']);
  const span=r(1.05,1.31);
  function branch(from,direction,radius,depth){
    const to=from.clone().add(direction);
    const elbow=mid(from,to,.46).add(V(r(-.248,.246),r(-.235,.313),r(-.212,.183)));
    if(depth>0||radius>.033)stems.rod(from,to,radius,colour,rod);
    if(radius>.088){
      // Smooth the larger forks through the join and taper towards the tip.
      const curve=new T.CatmullRomCurve3([from,elbow,to]);
      const geo=new T.TubeGeometry(curve,7,radius,9,false),p=geo.attributes.position;
      const axis=V();
      for(let j=0;j<=7;j++){
        const t=j/7,c=curve.getPointAt(t);
        for(let i=0;i<=9;i++){
          const k=10*j+i;
          axis.fromBufferAttribute(p,k).sub(c).multiplyScalar(1.15-.51*t+.08*sin(i*2+t)).add(c);
          p.setXYZ(k,axis.x,axis.y,axis.z);
        }
      }
      geo.computeVertexNormals();
      bark.add(geo,colour);
    }else bark.rod(from,elbow,radius,colour,log).rod(elbow,to,radius*.8,colour,log);
    if(depth===0||depth===1)crown.push([to,direction]);
    if(depth===0)return;
    const n=depth>1?3:2;
    for(let i=0;i<n;i++){
      const a=atan(direction)+r(-1.03,.44)+i*1.12;
      const len=direction.length()*r(.48,.73);
      const d=V(sin(a)*span,r(.24,1.12),cos(a)*span).normalize().multiplyScalar(len);
      branch(to,d,radius*r(.42,.69),depth-1);
    }
  }
  function atan(v){return Math.atan2(v.x,v.z)}
  const fork=V(r(-.42,.446),r(2.17,3.194),r(-.41,.389));
  bark.add(loft([[-.05,.443,.426],[.22,.359,.305],[1.16,.229,.242,fork.x*.49,fork.z*.58],
    [fork.y*.87,.24,.247,fork.x*.84,fork.z*.91],[fork.y+.32,.161,.159,fork.x,fork.z]],14,
    (p,a,t)=>{p.x+=.029*sin(5*a)*(1-t);p.z+=.042*cos(6*a+t)*(1-t);return p}),
    colour);
  stems.rod(V(),fork,.309,colour,new T.CylinderGeometry(.67,1.22,1,7,1,true));
  const fan=5+((seed*53)%3);
  for(let k=0;k<fan;k++){
    const a=k*TAU/fan+r(-.347,.396),t=k===0?.243:r(.61,1.09);
    branch(mid(fork,V(),r(-.03,.217)),V(sin(a)*2.85*t,k===0?3.6:r(1.22,2.94),cos(a)*2.94*t),r(.108,.183),sparse?1:2);
    bark.rod(V(sin(a)*.7,-.046,cos(a)*.7),V(fork.x*.3,.78,fork.z*.3),.088,'#695a48',log);
  }
  const plane=grid(2,2,(u,v)=>V((u-.5),v-.32,.16*sin(u*PI)+.16*v*v));
  const card=new T.PlaneGeometry(1,1).translate(0,.18,.13);
  for(const [p,d] of crown){
    const count=sparse?6:5;
    for(let i=0;i<count;i++){
      const a=i*TAU/count+r(-.8,.8),w=r(1.18,1.92)*(sparse?1.62:1);
      const v=p.clone().add(V(sin(a)*w*.39,r(-.27,.54),cos(a)*w*.38));
      const shade=.61+.54*smooth(2.64,7.51,v.y);
      const tint=mul(r.pick(['#70943f','#789849','#61894c','#638a4b','#a6a354','#999444']),shade);
      const rot=V(r(-.23,1.72),a,r(-.89,.86));
      foliage.add(plane,tint,v,V(w,w*.93,w),rot);
      if(i%2===0)cards.add(card,tint,v,V(w*1.14,w*1.136,w),rot);
    }
  }
  const wood=bark.build(),leaves=foliage.build();
  wood.userData.far={mesh:stems.build(),from:sparse?73:98};
  leaves.userData.far={mesh:cards.build(),from:sparse?76:99};
  return {wood,leaves};
}
function groundCover(seed,flower){
  const r=rng(seed),b=new Forge();
  const card=grid(2,2,(u,v)=>V(u-.5,v,.24*v*v));
  for(let i=0;i<(flower?23:14);i++){
    const a=r(0,TAU),q=r(.05,.57);
    const pos=V(sin(a)*q,.01,cos(a)*q);
    const w=r(.63,1.14);
    const tint=flower?'#edeed9':r.pick(['#728d48','#879848','#83a34b','#4d7b32']);
    b.add(card,tint,pos,V(w,w*r(.67,.97),w),V(r(.0,.66),a,r(-.48,.48)));
  }
  return b.build();
}
function tufts(){
  const b=new Forge(),r=rng(209);
  const blade=grid(1,2,(u,v)=>V(u-.5,v,.3*v*v));
  for(let i=0;i<7;i++){
    const a=i*2.39;
    b.add(blade,r.pick(['#879445','#a6ac58','#c3b75a','#a19b51']),V(.34*sin(a),0,.34*cos(a)),V(1,r(.76,1.16),1),V(r(-.38,.37),a,r(-.15,.15)));
  }
  return b.build();
}
export function botany(scene,batch,m,compact){
  const r=rng(7797),time={value:0},shade=mat(0xffffff,.91,{map:m.bark.map,vertexColors:true,normalMap:m.bark.normalMap,normalScale:new T.Vector2(.63,.63)});
  const palmFrond=leaves(frondTexture(),time,.045,.334,!compact);
  const broad=leaves(twigTexture(255),time,.045,.344,!compact);
  const flowers=leaves(twigTexture(350,true),time,.028,.34,!compact);
  const grass=leaves(grassTexture(),time,.093,.322,!compact);
  const grassGeo=tufts(),hedge=groundCover(15,false),bougainvillea=groundCover(748,true);
  const trees=(compact?[83,35,434]:[83,35,434,303,104,52]).map(seed=>branchTree(seed,compact));
  const palms=[44,21,88,127,308,53].map(s=>({...wood(s),leaf:palmLeaves(s,compact)}));
  const contact=basic('#101810',{map:texture(canvas(64,64,c=>{
    const f=c.createRadialGradient(32,32,0,32,32,32);
    f.addColorStop(0,'rgba(255,255,255,.8)');f.addColorStop(.54,'rgba(255,255,255,.36)');f.addColorStop(1,'rgba(255,255,255,0)');
    c.fillStyle=f;c.fillRect(0,0,64,64);
  })),transparent:true,depthWrite:false,opacity:.76});
  const patch=new T.PlaneGeometry(1,1).rotateX(-PI*.5);
  const well=new T.CylinderGeometry(.97,1.13,1.29,15);
  const pit=new Forge();
  pit.add(cyl,'#52473a',V(0,.011,0),V(.809,.024,.809));
  for(const d of [.418,.512,.625,.753,.826]){
    pit.add(new T.TorusGeometry(d,d>.79?.044:.016,4,31),'#5d645b',V(0,.024),V(1,.55,1),V(PI/2,0,0));
  }
  for(let j=0;j<32;j++){
    const a=j*TAU/32;
    pit.block(V(.605*sin(a),.027,.605*cos(a)),V(.026,.016,.404),'#394844',a);
  }
  const pitGeo=pit.build();
  function plant(s,x,h,scale,isPalm,stone=false){
    const root=P(s,x,h),a=r(0,TAU);
    const tree=r.pick(isPalm?palms:trees);
    const sc=V(scale*r(.94,1.09),scale,scale*r(.94,1.09));
    if(x<0&&h>.1)batch.add(pitGeo,m.paint,root,V(1,1,1),a,0xffffff,false,125);
    if(stone){
      batch.add(well,m.kerb,root.clone().add(V(0,-.63,0)),V(1,1,1),a,'#c5b69e',true,217);
      batch.add(cyl,m.plain,root.clone().add(V(0,.012,0)),V(.88,.061,.88),a,'#534632',true,125);
    }
    const foliageTint=C(r.pick(['#fffcf6','#fff9e2','#f4ffee','#f4f3e1','#ede5da']));
    const centre=root.clone().add(isPalm?V(tree.bend,5.1,0).multiply(sc).applyAxisAngle(Y,a):V());
    batch.add(isPalm?tree.g:tree.wood,shade,root,sc,a,0xffffff,true,compact?175:290,83);
    batch.add(isPalm?tree.leaf:tree.leaves,isPalm?palmFrond:broad,centre,sc,a,foliageTint,true,compact?185:307,83);
    const size=(isPalm?1.73:2.71)*scale;
    batch.add(patch,contact,root.clone().add(V(0,.013,0)),V(size,1,size),a,0xffffff,false,85);
  }
  function shrubs(s,x,h,scale,flower=false){
    const pos=P(s,x,h-.026),a=r(-PI,PI);
    batch.add(flower?bougainvillea:hedge,flower?flowers:broad,pos,V(scale,scale*r(.62,1.28),scale),a,0xffffff,true,127,53);
    batch.add(patch,contact,P(s,x,h+.011),V(scale*1.93,1,scale*1.86),a,0xffffff,false,88);
  }
  for(let s=sMin;s<sMax;s+=r(11,17.1)){
    if(abs(s-marks.balcony.s-34)<10||abs(s-marks.museum.s-12)<24)continue;
    if((s-sMin)%42<1.6||(s-sMin)%42>40.7)continue;
    const palm=beach(s)>.49?r()<.77:r()<.46+.2*sin(s/415);
    plant(s,r(8.27,8.89),.125,r(.87,1.31),palm);
  }
  for(let s=sMin;s<sMax;s+=r(10.3,15.4)){
    if(abs(s-marks.balcony.s-43)<28||abs(s-marks.museum.s-15)<45)continue;
    plant(s,r(-12.15,-10.73),hWalk,r(.92,1.48),r()<.32);
    if(park(s)>.25||urban(s)<.48){
      plant(s+r(-5,5),r(-21,-15),-.11,r(.81,1.57),false);
      shrubs(s+3.1,-14.3,.04,1.63);
      if(r()<.73)plant(s+4,-28,-.43,r(.82,1.8),false);
    }
  }
  for(let s=sMin;s<sMax;s+=r(13,28)){
    if(inPlaza(s)||abs(s-marks.fisher.s)<92||abs(s-marks.balcony.s-26)<62||abs(s-marks.yeli.s)<26||abs(s-marks.opera.s)<78)continue;
    const shadeTree=park(s)>.32&&beach(s)<.52;
    const x=shadeTree?20.72:20.33;
    if(surf(s)<22&&r()<.47)continue;
    if(sin(s*.021)+sin(s*.041)<-.67)continue;
    plant(s,x,-.082,r(.87,1.23),!shadeTree||r()<.19,true);
    for(let j=-2;j<=2;j++)shrubs(s+j*.45,x-.31,-.03,r(.61,1.05),r()<.29);
  }
  for(let s=sMin;s<sMax;s+=r(.93,1.63)){
    if(sin(s*.108+1.7)+r(-.45,.58)>-.23){
      shrubs(s,r(8.04,9.11),.124,r(.56,1.22),sin(.062*s+.82)>.44);
      if(r()<.26)shrubs(s+.45,r(7.92,8.48),.124,r(.55,.87));
    }
    if(urban(s)<.4)shrubs(s,-14.2,.034,r(.81,1.46),r()<.21);
  }
  for(let s=sMin;s<sMax;s+=compact?.84:.56){
    const x=r(7.88,9.53),a=r(-PI,PI),h=r(.09,.29);
    batch.add(grassGeo,grass,P(s,x,.114),V(r(.27,.73),h,.53),a,0xffffff,false,59,38);
    if(r()<.42)batch.add(grassGeo,grass,P(s,9.55,.114),V(.34,h*.72,.37),a,0xffffff,false,62,43);
  }
  // Actual land behind the seawall varies from a narrow cliff to public lawns.
  for(let s=sMin;s<sMax;s+=r(7,15)){
    if(inPlaza(s)||beach(s)>.18||surf(s)<39||abs(s-marks.yeli.s)<32||abs(s-marks.balcony.s-26)<68||abs(s-marks.opera.s)<104||abs(s-marks.fisher.s)<100)continue;
    const x=r(22,Math.min(43,surf(s)-8));
    const a=P(s,x),base=mapped(a.x,a.z)-ground(s);
    if(base>tide+.73-ground(s))plant(s,x,Math.max(-.57,base-.12),r(.73,1.21),r()<.67);
  }
  return t=>{time.value=t};
}
