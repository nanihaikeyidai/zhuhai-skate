import {T,V,C,Y,PI,TAU,sin,cos,min,max,mix,smooth,clamp,group,mesh,grid,rng,loft,Forge,cyl,box,mat,canvas,texture,mid,align} from './geo.js';
import {P,R,F,marks,spurP,tide,hWalk,ground,yaw} from './route.js';
import {reflect} from './landscape.js';
const white='#ede8de',ink='#21303b',blue='#29475b',edge='#727b80',bronze='#967858';
const at=(r,y,a)=>V(r*sin(a),y,r*cos(a));
function drum(b,y1,r1,y2,r2,col,n=72){
  const g=new T.CylinderGeometry(r2,r1,y2-y1,n);
  b.add(g,col,V(0,(y1+y2)*.5));
}
function ring(b,r,h,rod,c){
  b.add(new T.TorusGeometry(r,rod,8,96),c,V(0,h,0),V(1,1,1),V(PI/2,0,0));
}
function rounded(b,a,r,base,h,w,trim,glass){
  const d=.214;
  const local=(u,y,v)=>V(u,base+y,r+v).applyAxisAngle(Y,a);
  const band=new T.CylinderGeometry(w/2,w/2,d,32,1,false,PI/2,PI);
  const q=new T.Quaternion().setFromAxisAngle(Y,a).multiply(new T.Quaternion().setFromAxisAngle(V(1,0,0),PI/2));
  b.block(local(0,h*.5,0),V(w,h+.017,d),trim,a);
  b.add(band,trim,local(0,h,.01),V(1,1,1),q);
  b.block(local(0,h*.5,.123),V(w*.744,h*.96,.097),glass,a);
  b.add(band,glass,local(0,h,.115),V(.744,.7,.744),q);
  b.block(local(0,h*.535,.184),V(.044,h*1.04,.04),trim,a);
  b.block(local(0,h*.83,.192),V(w*.81,.05,.044),trim,a);
  b.block(local(0,.01,.068),V(w+.165,.077,.29),trim,a);
}
function base(scene,m){
  const root=group(scene),b=new Forge(),rail=new Forge(),lens=new Forge();
  root.name='爱情灯塔 · 百岛广场';
  drum(b,-6.8,11.43,-.66,10.48,'#737775');
  drum(b,-.66,10.48,.088,10.82,'#afa699');
  const deck=new T.CircleGeometry(10.815,96).rotateX(-PI/2);
  const attr=deck.attributes.uv;
  for(let i=0;i<attr.count;i++)attr.setXY(i,attr.getX(i)*5.1,attr.getY(i)*5.1);
  mesh(root,deck,m.paver,V(0,hWalk-.016,0),false,true);
  drum(b,.063,3.54,.27,3.54,'#74736e');
  drum(b,.27,3.33,1.559,3.25,'#253443');
  drum(b,1.56,3.33,1.744,3.28,'#192a35');
  drum(b,1.744,3.177,9.71,2.38,white);
  drum(b,9.71,2.48,9.94,2.538,'#d4d3c9');
  drum(b,9.94,2.52,10.07,2.64,ink);
  drum(b,10.07,2.658,10.279,3.08,ink);
  drum(b,10.28,3.23,10.521,3.22,ink);
  for(let j=0;j<20;j++){
    const a=TAU*j/20;
    rail.rod(at(2.42,9.64,a),at(3.14,10.279,a),.078,ink);
    rail.rod(at(3.1,10.47,a),at(3.1,11.654,a),.043,ink);
  }
  for(const h of [10.736,11.036,11.36,11.65])ring(rail,3.1,h,.026,ink);
  drum(b,10.49,2.47,12.738,2.349,white);
  drum(b,12.728,2.51,12.917,2.51,ink);
  drum(b,12.916,2.37,13.07,2.19,white);
  drum(b,13.07,2.12,13.41,2.06,white);
  drum(b,13.416,2.156,13.613,2.14,ink);
  drum(b,13.61,1.628,14.01,1.61,'#ebdfce');
  for(let j=0;j<16;j++){
    const a=TAU*j/16;
    rail.rod(at(2.08,13.49,a),at(2.08,14.16,a),.027,ink);
    rail.rod(at(1.48,13.93,a),at(1.48,15.51,a),.041,blue);
  }
  ring(rail,2.08,13.91,.022,ink);ring(rail,2.08,14.17,.029,ink);
  drum(lens,13.94,1.443,15.43,1.443,'#f9e3b2',16);
  drum(b,15.42,2.09,15.596,2.105,white);
  drum(b,15.597,2.143,15.717,2.14,ink);
  drum(b,15.717,2.08,16.58,.26,ink);
  drum(b,16.58,.214,16.84,.113,bronze);
  rail.rod(V(0,16.6,0),V(0,17.74,0),.035,ink);
  for(let j=0;j<4;j++){
    const a=-PI*.5+j*PI*.5;
    rounded(b,a,2.956,5.057,1.642,.958,ink,'#486879');
    if(j!==0)rounded(b,a,3.195,2.01,.92,.72,ink,'#43586a');
    rail.block(at(3.11,4.97,a),V(1.217,.124,.34),blue,a);
    rail.rod(at(3.02,4.88,a),at(3.02,4.62,a),.039,bronze);
    lens.oval(at(3.06,4.55,a),V(.083,.142,.083),'#fcdaa2',a);
  }
  rounded(b,-PI/2,3.239,.29,1.84,1.57,ink,'#243340');
  for(let i=0;i<10;i++)rail.block(V(-3.432,1.12,-.518+i*.115),V(.017,1.58,.023),'#495258');
  rail.rod(V(-3.473,1.25,-.118),V(-3.473,.94,-.118),.034,bronze);
  for(let i=0;i<64;i++){
    const a=TAU*i/64,c=TAU*(i+1)/64;
    if(absAngle(a+.049+PI*.5)<.33)continue;
    rail.rod(at(10.562,.14,a),at(10.59,1.18,a),.042,edge);
    for(const h of [.319,.512,.707,.904,1.179])rail.rod(at(10.59,h,a),at(10.59,h,c),h>1?.037:.012,edge);
  }
  // Pair the lantern with a soft diffraction halo. No ray is projected
  // toward players who are between the lantern and the foot of the tower.
  const porcelain=mat(0xffffff,.806,{vertexColors:true,normalMap:m.kerb.normalMap,normalScale:new T.Vector2(.055,.055)});
  const lamp=mat('#e7c595',.124,{vertexColors:true,metalness:.47,emissive:'#ffbc58',emissiveIntensity:0});
  b.mount(root,porcelain);rail.mount(root,m.metal);lens.mount(root,lamp);
  porcelain.emissive.set('#cfb58d');
  reflect(root);
  return (light,t)=>{
    porcelain.emissiveIntensity=light.lamps*.154;
    lamp.emissiveIntensity=.1+light.lamps*(2.62+2.55*Math.pow(.5+.5*cos(t*1.57),9));
  };
}
function absAngle(a){return Math.abs(Math.atan2(sin(a),cos(a)))}
function path(scene,m,batch){
  const b=new Forge(),steel=new Forge(),light=new Forge(),root=group(scene),r=rng(7168);
  const width=d=>mix(3.31,4.313,smooth(69,91,d));
  const top=d=>hWalk+.002-.016*smooth(184,205,d);
  const strips=(left,right,lo,hi,material,scale=3.64,n=1)=>{
    const g=grid(n,277,(u,v)=>{
      const d=v*205.24;
      return spurP(d,width(d)*mix(left,right,u),top(d)+mix(lo,hi,u));
    },{uv:(u,v)=>[u*Math.max(.2,Math.hypot((right-left)*3.31,hi-lo))/scale,v*205.24/scale]});
    mesh(root,g,material,V(),false,true);
  };
  strips(-1,1,0,0,m.paver,4.11,4);
  for(const side of [-1,1]){
    const a=side<0?-1:.898;
    strips(a,a+.102,.018,.018,m.kerb,2.468);
    if(side<0)strips(-1,-1,-5.24,.006,m.kerb,4.08);
    else strips(1,1,.006,-5.24,m.kerb,4.08);
    for(let j=0;j<40;j++){
      const d=3.59+1.79*j,at=(d,h)=>spurP(d,side*3.153,h+hWalk);
      const q=at(d,0);
      steel.rod(q,at(d,1.024),.039,'#858a87');
      b.block(at(d,.052),V(.215,.083,.176),'#646765');
      for(const h of [.214,.381,.548,.715,.882,1.063])steel.rod(at(d,h),at(d+1.79,h),h>1?.043:.011,h>1?'#c5c6bf':'#7f8786');
      if(j%5===3){
        b.block(at(d,.31),V(.319,.596,.237),blue);
        light.block(at(d,.507),V(.348,.135,.258),'#ffe3aa');
      }
    }
  }
  for(let d=78;d<151;d+=23){
    for(const x of [-4.62,4.62]){
      const foot=spurP(d,x,hWalk);
      steel.rod(foot,foot.clone().add(V(0,4.145,0)),.065,ink);
      steel.add(cyl,ink,foot.clone().add(V(0,.287)),V(.113,.574,.113));
      steel.add(cyl,ink,foot.clone().add(V(0,4.23)),V(.353,.076,.353));
      light.add(cyl,'#ffdea3',foot.clone().add(V(0,4.106)),V(.204,.17,.204));
    }
  }
  for(let d=5;d<76;d+=7.58){
    for(const x of [-2.26,2.26])b.add(cyl,'#858179',spurP(d,x,-3.22),V(.481,5.64,.481));
  }
  // The paths meet at grade. Two fan-shaped quays fill the block between
  // the pier and the cycleway. Their top remains below both asphalt strips.
  drumAt(b,V(-103,-2.61,1.04),23.76,20.56,'#acaa99');
  drumAt(b,V(-124,-2.61,-18.48),26.77,31.12,'#ada694');
  b.block(V(-140.8,-2.6,-7.2),V(29.33,5.441,78.61),'#9d9685',.161);
  b.block(V(-136.45,-2.635,-53.46),V(25.47,5.434,25.69),'#988c78',.12);
  for(let j=0;j<88;j++){
    const a=TAU*j/88;
    if(cos(a)<.09||Math.abs(sin(a))<.25)continue;
    const pos=(a,h)=>V(-103+23.166*cos(a),h,1.04+19.89*sin(a));
    const a1=a+TAU/88;
    if(Math.abs(pos(a1,0).z)<3.55||Math.abs(pos(a,0).z)<3.55)continue;
    steel.rod(pos(a,.101),pos(a,1.206),.036,edge);
    for(const h of [.353,.667,.964,1.194])steel.rod(pos(a,h),pos(a1,h),h>1?.038:.017,edge);
  }
  // A low post office with a shaded glazed frontage and a curved roof.
  const shop=group(root,V(-134,.135,17.8),.173),wall=new Forge(),glazing=new Forge();
  wall.block(V(0,1.884,0),V(13,3.693,22),white);
  wall.block(V(.55,4.12,-1),V(17.06,.511,27.13),white);
  wall.block(V(.75,4.432,-1),V(16.74,.265,26.5),'#d0cdc1');
  for(let j=0;j<9;j++){
    const z=(j-4)*2.34;
    glazing.block(V(6.586,1.662,z),V(.255,2.92,2.29),'#375561');
    wall.block(V(6.817,1.762,z-1.159),V(.276,3.41,.107),ink);
    wall.block(V(7.87,1.91,z-1.159),V(.164,3.853,.161),blue);
  }
  for(let j=0;j<12;j++){
    const x=(j-5.5)*1.01;
    glazing.block(V(x,1.68,-11.05),V(.947,2.832,.14),'#234c55');
    wall.block(V(x-.482,1.7,-11.16),V(.04,3.08,.23),ink);
  }
  for(let j=0;j<40;j++)wall.block(V(6.6,3.554,(j-20)*.528),V(1.881,.122,.114),bronze);
  wall.mount(shop,m.paint);
  const postMat=mat(0xffffff,.257,{vertexColors:true,metalness:.31,emissive:'#ffb462',emissiveIntensity:0});
  glazing.mount(shop,postMat);
  const name=texture(canvas(1024,144,g=>{
    g.fillStyle='#19423f';g.fillRect(0,0,1024,144);g.textAlign='center';g.fillStyle='#fcf1d8';
    g.font='600 74px Microsoft YaHei,sans-serif';g.fillText('爱 情 邮 局',512,82);
    g.font='400 25px Arial';g.fillText('L O V E    P O S T    O F F I C E',512,124);
  }));
  const plaque=mat(0xffffff,.62,{map:name,emissiveMap:name,emissive:0xffffff,emissiveIntensity:.21});
  mesh(shop,new T.PlaneGeometry(7.46,1.049).rotateY(PI/2),plaque,V(9.124,4.139,-.04));
  mesh(shop,new T.PlaneGeometry(5.2,.73).rotateY(PI),plaque,V(.4,4.14,-14.62));
  for(let k=0;k<8;k++){
    const p=V(-119-k*.28,.154,5.6+k*2.35);
    b.add(cyl,'#866c55',p,V(.59,.8,.59));b.oval(p.clone().add(V(0,.706,0)),V(.89,.73,.77),r.pick(['#4b6536','#5b743e','#68763b']));
  }
  const granite=mat(0xffffff,.842,{vertexColors:true,map:m.paver.map,normalMap:m.paver.normalMap,normalScale:new T.Vector2(.29,.29)});
  const g=b.build(),p=g.attributes.position,uv=g.attributes.uv,n=g.attributes.normal;
  for(let i=0;i<p.count;i++){
    const up=Math.abs(n.getY(i))>.57;
    uv.setXY(i,up?p.getX(i)/4.92:(p.getZ(i)+p.getX(i))/4.1,up?p.getZ(i)/4.92:p.getY(i)/4.1);
  }
  mesh(root,g,granite);
  steel.mount(root,m.metal);
  const lamp=mat(0xffffff,.38,{vertexColors:true,emissive:'#ffd088',emissiveIntensity:0});
  light.mount(root,lamp);reflect(root);
  return light=>{lamp.emissiveIntensity=5.1*light.lamps;postMat.emissiveIntensity=.38*light.lamps;plaque.emissiveIntensity=.11+light.lamps*.95};
}
function drumAt(b,p,x,z,c){
  b.add(new T.CylinderGeometry(1,1.04,5.446,72),c,p,V(x,1,z));
}
export function lighthouse(scene,m,batch){
  const lamp=base(scene,m),walk=path(scene,m,batch);
  return (light,t)=>{lamp(light,t);walk(light)};
}
