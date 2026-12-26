import {T,V,C,Y,PI,TAU,sin,cos,sqrt,pow,abs,exp,max,min,mix,smooth,clamp,rng,grid,loft,mesh,group,Forge,texture,canvas,mat,basic,box,cyl,mid,align} from './geo.js';
import {P,F,R,yaw,sMin,sMax,hWalk,beach,surf,tide,sunDir,frame,urban,park,marks,area,mapped,ground} from './route.js';
import {reflect} from './landscape.js';
import {stock,frontage} from './frontage.js';

// Procedural facade modules. Structural columns, overhangs, recesses,
// balcony decks, rails and roof equipment remain physical geometry.
function evening(seed){
  const r=rng(seed);
  return texture(canvas(384,512,g=>{
    g.fillStyle='black';g.fillRect(0,0,384,512);
    for(let i=0;i<8;i++)for(let j=0;j<8;j++){
      if(r()<.59)continue;
      g.save();g.translate(i*48,j*64);
      g.fillStyle=r.pick(['#fecc84','#ffd899','#fee4bc','#b6d2d7','#dab595','#ffd585']);
      g.globalAlpha=r(.32,.94);g.fillRect(3,5,41,43);
      g.fillStyle='#15364b';g.globalAlpha=.73;
      g.fillRect(21,3,2,47);g.fillRect(3,39,41,2);
      if(r()<.53)g.fillRect(r()<.42?3:23,5,r(7,18),43);
      if(r()<.55){g.globalAlpha=.47;g.fillRect(3,4,42,r(6,23))}
      g.restore();
    }
  }),true,true);
}
function windows(seed,classic=false){
  const r=rng(seed);
  const tex=texture(canvas(768,1024,(g,w,h)=>{
    const cw=96,ch=128;
    for(let i=0;i<8;i++)for(let j=0;j<8;j++){
      g.save();g.translate(i*cw,j*ch);
      const l=classic?r.pick(['#384947','#4a656c','#485759','#567679','#394c53']):r.pick(['#38616e','#4e7780','#446c77','#365766','#577680']);
      const glass=g.createLinearGradient(0,0,0,ch);
      glass.addColorStop(0,'#192d34');glass.addColorStop(.11,'#253c44');glass.addColorStop(.38,l);glass.addColorStop(1,'#92acad');
      g.fillStyle=glass;g.fillRect(0,0,cw,ch);
      if(r()<.71){
        const a=r(14,70);
        g.fillStyle=r.pick(['#9fa69677','#b2b09d6a','#c6b99f80','#c1c6bd66']);
        g.fillRect(6,10,a,100);
        g.fillStyle='rgba(13,26,39,.18)';
        for(let i=0;i<a;i+=7)g.fillRect(6+i,10,3,99);
      }
      if(r()<.45){
        const a=r(16,76);
        g.fillStyle=r.pick(['#847c67','#9ba39e','#717e7b','#ccd1c2','#d1b592']);g.fillRect(6,7,84,a);
        g.fillStyle='#11273445';for(let k=8;k<a;k+=4)g.fillRect(6,k,84,1);
      }
      g.fillStyle='#9cafaa61';
      g.beginPath();g.moveTo(cw,29);g.lineTo(cw,52);g.lineTo(0,93);g.lineTo(0,71);g.fill();
      g.strokeStyle='#1f353a';g.lineWidth=6;g.strokeRect(0,0,cw,ch);
      g.fillStyle='#314449';g.fillRect(44,3,4,ch);g.fillRect(3,89,92,5);
      g.fillStyle='#bbc5b7';g.fillRect(1,0,1.6,ch);g.fillRect(43,3,1.6,ch);g.fillRect(1,88,93,1.3);
      g.fillStyle='#18282c78';g.fillRect(1,2,92,7);g.fillRect(4,4,7,120);
      if(classic){
        g.fillStyle='#cec5b3';g.fillRect(0,102,96,26);g.fillRect(0,0,7,128);g.fillRect(89,0,7,128);
        g.fillStyle='#928b7f';g.fillRect(0,120,96,7);
      }
      g.restore();
    }
  }),true,true);
  return tex;
}
function shopMap(seed,name,en,theme){
  const r=rng(seed);
  return texture(canvas(1024,512,(g,w,h)=>{
    const inside=g.createLinearGradient(0,0,0,h);
    inside.addColorStop(0,'#18242a');inside.addColorStop(.6,'#31464b');inside.addColorStop(1,'#776756');
    g.fillStyle=inside;g.fillRect(0,0,w,h);
    stock(g,r,seed-423);
    for(let j=0;j<4;j++){
      const x=j*246+134;
      g.fillStyle='#423c35';g.fillRect(x,85,4,96);g.fillStyle='#253432';g.beginPath();g.arc(x,180,27,PI,TAU);g.fill();
      g.fillStyle='#f8cc84';g.fillRect(x-21,179,42,5);
      const glow=g.createRadialGradient(x,183,1,x,183,74);
      glow.addColorStop(0,'rgba(248,210,134,.54)');glow.addColorStop(1,'rgba(248,210,134,0)');
      g.fillStyle=glow;g.fillRect(x-74,109,148,148);
    }
    g.fillStyle='#81c0d01f';g.fillRect(0,90,w,387);
    g.fillStyle='#14272d';for(let x=0;x<=1024;x+=128)g.fillRect(x-5,0,10,512);
    g.fillRect(0,469,w,45);g.fillRect(0,185,w,10);
    g.fillStyle=theme;g.fillRect(0,0,w,121);
    g.fillStyle='#f8ecd5';g.textAlign='center';g.font='700 58px Microsoft YaHei, sans-serif';g.fillText(name,514,71);
    g.font='600 22px Arial';g.fillText(en,514,103);
    g.fillRect(82,57,170,2);g.fillRect(772,57,170,2);
  }));
}
const shops=[
  ['湾 岸 书 屋','B A Y   B O O K S','#194843'],['晴 鹭 咖 啡','E G R E T   C O F F E E','#803f2d'],
  ['海 城 花 房','C O A S T   F L O R I S T','#375a4e'],['月 汐 面 包','M O O N    B A K E R Y','#715033'],
  ['冲 浪 社','C O A S T   C L U B','#245862'],['珠 海 绿 道','C Y C L I N G   S T A T I O N','#324948'],
  ['山 风 小 馆','H I L L   K I T C H E N','#794632'],['晨 光 报 刊','D A I L Y   P R E S S','#2a3d47']
];
function faces(width,height,depth,xRepeat,yRepeat){
  const g=new T.BoxGeometry(depth,height,width),a=g.attributes.uv;
  for(let i=0;i<a.count;i++){
    const side=i>=16;
    a.setXY(i,a.getX(i)*(side?depth/width:1)*xRepeat,a.getY(i)*yRepeat);
  }
  return g;
}
function districtBlock(seed,flats,span,depth,kind,close){
  const r=rng(seed),walls=new Forge(),glass=new Forge(),rails=new Forge();
  const pitch=kind===2?3.71:3.18,ground=close?4.55:2.9;
  const H=pitch*flats+ground;
  const w=span,d=depth,x=-depth*.5;
  const lime=r.pick(['#dfdbce','#dfc8ac','#cfc3b2','#e0ded2','#c5c5bc','#efebdd']);
  const trim=r.pick(['#b9b6ad','#b3a794','#748583','#a0a199']),dark='#485451',sill='#dbd8c9';
  const mullions=Math.ceil(span/(kind===1?3.04:2.59));
  const glazing=faces(w-.71,H-ground-.16,d-.52,mullions/8,flats/8);
  glass.add(glazing,0xffffff,V(x-.15,(H+ground)*.5,0));
  if(close){
    walls.block(V(x-.8,ground*.5,0),V(d-1.8,ground,w-.54),'#263839');
    for(const i of [-1,1]){
      walls.block(V(x,ground*.5,i*(w*.5-.25)),V(d+.12,ground,.58),lime);
      walls.block(V(x+.3,.14,i*w*.32),V(d+1.67,.26,w*.32),trim);
      // Service entrances and windows facing the side streets.
      const gz=i*(w*.5+.058);
      walls.block(V(x,.397,gz),V(d+.18,.38,.17),trim);
      walls.block(V(x,3.99,gz),V(d+.41,.273,.27),sill);
      for(let a=0;a<5;a++){
        const dx=-d*(a+.5)/5;
        walls.block(V(dx,2.04,gz),V(d*.135,2.81,.123),dark);
        walls.block(V(dx,2.035,gz+i*.064),V(d*.119,2.517,.029),'#31515a');
        rails.block(V(dx,2.035,gz+i*.111),V(.088,2.61,.04),'#86918a');
        rails.block(V(dx,2.86,gz+i*.112),V(d*.123,.081,.049),'#86918a');
        walls.block(V(dx,3.571,gz+i*.26),V(d*.164,.121,.69),a===0?trim:'#c2bdad');
        if(a===3)for(let b=0;b<9;b++)rails.block(V(dx,1.13+b*.18,gz+i*.14),V(d*.12,.081,.095),'#8f978e');
      }
    }
    walls.block(V(.56,.13,0),V(2.44,.22,w-.3),'#9d9687');
    walls.block(V(.39,.245,0),V(1.98,.21,w-.33),'#c6bead');
    walls.block(V(.25,.384,0),V(1.68,.143,w-.37),'#dfd5bc');
    walls.block(V(.61,3.925,0),V(2.77,.167,w-.14),dark);
    for(let j=0;j<=4;j++){
      const z=w*(j/4-.5);
      walls.block(V(.17,ground*.49,z),V(.8,ground,.537),lime);
      rails.block(V(.57,1.9,z),V(.069,3.2,.28),dark);
      rails.rod(V(1.925,4.01,z),V(.194,4.78,z),.038,'#6a766e');
    }
    for(let j=0;j<4;j++){
      rails.block(V(1.62,3.946,(j-1.5)*w/4),V(.34,.23,w/4-.287),r.pick(['#9b6f4b','#697e7f','#455a58']));
    }
  }else walls.block(V(x,ground*.5,0),V(d+.13,ground,w+.06),trim);
  for(let j=0;j<flats;j++){
    const y=ground+j*pitch,facade=kind===0?1.12:kind===1?.4:.19;
    walls.block(V(x,y+.051,0),V(d+.26,.219,w+.31),sill);
    if(kind===1)walls.block(V(x-.1,y+.46,0),V(d,.77,w+.06),lime);
    if(kind===0||close&&j%2===1){
      // Recessed balcony, parapet and a dark soffit in the shadow gap.
      walls.block(V(.547,y+.103,0),V(1.9,.224,w+.15),lime);
      walls.block(V(1.426,y+.421,0),V(.153,.447,w-.04),trim);
      rails.block(V(1.45,y+1.136,0),V(.069,.065,w+.038),dark);
      if(close){
        for(let n=0;n<mullions*2;n++)rails.block(V(1.438,y+.86,w*((n+.25)/(mullions*2)-.5)),V(.046,.51,.042),dark);
        for(let i=0;i<2;i++){
          const z=r(-w*.4,w*.4);
          walls.block(V(.44,y+.535,z),V(.78,.82,1.047),'#a9aaa2');
          rails.block(V(.825,y+.577,z),V(.049,.49,.838),'#657372');
          for(let l=0;l<4;l++)rails.block(V(.861,y+.439+l*.084,z),V(.021,.026,.717),'#a3aba7');
        }
      }
    }
  }
  for(let j=0;j<=mullions;j++){
    const z=w*(j/mullions-.5),end=j===0||j===mullions;
    const size=end?.63:kind===0&&j%3===0?.44:kind===1?.28:.116;
    walls.block(V(end?-.161:-.112,ground+(H-ground)*.5,z),V(end?.96:kind===0?.89:.59,H-ground+.19,size),j%2===0?lime:trim);
    if(kind===2&&j%4===1)walls.block(V(.117,ground+(H-ground)*.5,z),V(.72,H-ground+.67,.422),sill);
  }
  for(const i of [-1,1]){
    for(let n=0;n<5;n++){
      walls.block(V(-n*(d/5)-.134,ground+(H-ground)*.5,i*(w*.5-.189)),V(.582,H-ground+.15,.57),lime);
    }
  }
  walls.block(V(x,H-.086,0),V(d+.29,.561,w+.82),lime);
  walls.block(V(x,H+.536,0),V(d-.49,.85,w-.66),trim);
  walls.block(V(x-1.37,H+1.287,.5),V(d*.49,2.83,w*.48),lime);
  walls.block(V(x-1.37,H+2.82,.5),V(d*.525,.28,w*.49),sill);
  for(let j=0;j<3;j++)rails.block(V(x-1.37,H+2.13,(j-1)*3.8),V(d*.559,1.26,2.44),dark);
  if(seed%3===0)rails.rod(V(x,H+2,2),V(x,H+8.6,2),.102,'#6f7c7e');
  return {walls:walls.build(),rail:rails.build(),glass:glass.build(),H,w,d};
}
export function city(scene,batch,m){
  const r=rng(4502);
  const wall=mat('#ffffff',.84,{vertexColors:true,normalMap:m.paver.normalMap,normalScale:new T.Vector2(.095,.095)});
  const glass=[0,1,2].map(i=>mat(0xffffff,.173+(.086*i),{emissiveMap:evening(683+i),emissive:0xffffff,emissiveIntensity:0,map:windows(913+i,i===1),metalness:.33,vertexColors:true}));
  const signs=shops.map(([text,en,theme],i)=>mat('#f0f0e7',.46,{map:shopMap(423+i,text,en,theme),emissive:0xffe6c6,emissiveIntensity:0}));
  const shopGeo=new T.PlaneGeometry(1,1).rotateY(PI/2),labelGeo=shopGeo.clone();
  // Split the atlas at the window head. Lift lettering clear of the colonnade.
  for(let i=0;i<4;i++){
    const uv=shopGeo.attributes.uv,v=uv.getY(i);
    uv.setY(i,v*.749);labelGeo.attributes.uv.setY(i,.766+v*.234);
  }
  const towers=Array.from({length:11},(_,i)=>districtBlock(80+i,r.int(11,23),r(21,34),r(15,24),i%3,false));
  const arcades=Array.from({length:7},(_,i)=>districtBlock(134+i,r.int(3,7),r(21,28),r(14,19),i%3,true));
  for(const s of signs)s.emissiveMap=s.map;
  // StandardGeometry + instanceMatrix: base the pitch of windows on the
  // actual dimensions, keep the same pattern for its emissive mask.
  const skyline=mat('#d9d4c6',.63,{map:windows(867,true),emissiveMap:evening(93),emissive:0xffdfb8,emissiveIntensity:0});
  skyline.userData.mirror=true;
  skyline.onBeforeCompile=shader=>{
    shader.vertexShader=shader.vertexShader.replace('#include <uv_vertex>',`
      #include <uv_vertex>
      vec3 dims=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
      vec2 n=vec2(abs(normal.x)>.65?dims.z:dims.x,dims.y);
      vec2 facade=uv*max(vec2(1.),floor(n/vec2(2.78,3.23)+.5))*.125;
      facade+=floor(fract(instanceMatrix[3].xz*.1291)*8.)*.125;
      if(abs(normal.y)>.8)facade=vec2(.002,.0008);
      vMapUv=facade;vEmissiveMapUv=facade;`);
  };
  const skylineTones=['#fcf3db','#d4e4e6','#ced5cc','#ffeacf','#cededf','#fff8ed'];
  const roof=mat('#ece3d1',.84);
  const cityRange=2240;
  for(const [x,north,y,w,d,a,estimate,i] of area.buildings){
    // Wide, single-footprint facilities are not apartment towers. In
    // particular, keep the low park buildings on Yeli Island below the ridge.
    const island=x>-893&&x<58&&north>1690&&north<3290;
    const h=island?min(estimate,10.4):w*d>2950?min(estimate,29.3):min(estimate,185);
    const base=y+tide;
    const sc=V(w,h+min(28,max(4,y)),d),col=skylineTones[i%6];
    batch.add(box,skyline,V(x,base+h-sc.y*.5,-north),sc,a,col,false,cityRange);
    batch.add(box,roof,V(x,base+h+.21,-north),V(w+.45,.62,d+.46),a,col,false,1465);
    if(h>20){
      batch.add(box,roof,V(x-.41,base+h+1.5,-north),V(w*.62,3.4,d*.54),a,col,false,1050);
      if(i%4===0)batch.add(cyl,roof,V(x,base+h+5.4,-north),V(.137,6,.137),a,'#68594b',false,754);
    }
  }
  const frontageCache=new Map();
  function placeBuilding(proto,index,s,x,scale,close,angle=0){
    const p=P(s,x,-.013),a=yaw(s)+angle;
    const sc=V(scale,scale,scale);
    const shift=(x,y,z)=>V(x,y,z).multiplyScalar(scale).applyAxisAngle(Y,a).add(p);
    batch.add(proto.walls,wall,p,sc,a,0xffffff,true,close?445:984);
    batch.add(proto.glass,glass[index%3],p,sc,a,0xffffff,false,close?487:1074);
    batch.add(proto.rail,m.metal,p,sc,a,0xffffff,true,201);
    if(close){
      const types=[0,1].map(j=>(2*index+j)%signs.length);
      for(let j=0;j<2;j++){
        const sign=signs[types[j]],z=(j-.5)*proto.w*.5;
        batch.add(shopGeo,sign,shift(-.17,1.765,z),V(1,2.694,proto.w*.495).multiplyScalar(scale),a,0xffffff,false,224);
        batch.add(labelGeo,sign,shift(.671,3.423,z),V(1,.741,proto.w*.476).multiplyScalar(scale),a,0xffffff,false,237);
      }
      if(!frontageCache.has(index))frontageCache.set(index,frontage(proto.w,types,index));
      batch.add(frontageCache.get(index),m.paint,p,sc,a,0xffffff,true,155);
    }
    const foot=shift(-proto.d*.48,-1.31,0);
    batch.add(box,m.plain,foot,V(proto.d*scale+1,2.72,proto.w*scale+.07),a,'#787061',false,406);
  }
  for(let s=sMin+22;s<sMax;){
    const k=r.int(0,6),house=arcades[k],dist=r(3.76,13.43)+house.w;
    const turn=abs(yaw(s-16)-yaw(s+16));
    if(urban(s)>.32&&park(s)<.48&&turn<.26&&abs(s-marks.fisher.s)>54&&abs(s-marks.yeli.s)>36&&abs(s-marks.balcony.s-23)>78&&abs(s-marks.museum.s-45)>120)
      placeBuilding(house,k,s,r(-16.5,-15.31),1,true);
    s+=dist;
  }
  for(let s=sMin+34;s<sMax;s+=r(36,67)){
    if(urban(s)<.27||park(s)>.34||abs(yaw(s+23)-yaw(s-23))>.34||abs(s-marks.balcony.s-25)<92||abs(s-marks.museum.s-45)<128)continue;
    const k=r.int(0,10),tower=towers[k],x=r(-52,-39);
    const site=P(s,x);if(mapped(site.x,site.z)-ground(s)>7)continue;
    placeBuilding(tower,k,s,x,r(.76,1.13),false,r(-.138,.153));
  }
  return light=>{
    for(const g of glass)g.emissiveIntensity=light.lamps*1.17;
    for(const s of signs)s.emissiveIntensity=light.lamps*1.12;
    skyline.emissiveIntensity=light.lamps*1.14;
  };
}
