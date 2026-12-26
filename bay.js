import {T,V,C,Y,PI,TAU,sin,cos,pow,sqrt,abs,mix,max,min,clamp,smooth,rng,grid,mesh,mat,basic,group,Forge,texture,canvas,box,cyl,loft,mid,align,beveled} from './geo.js';
import {P,F,R,yaw,surf,tide,beach,hWalk,frame,sunDir,sMin,sMax,mapped,ground,marks,area,localStation,inPlaza} from './route.js';
import {reflect} from './landscape.js';

function sandLevel(s,x){
  const t=(x-19)/(surf(s)-19);
  return tide-ground(s)+(1-t)*(1.73+.147*sin(s*.014))+(sin(s*.17+x*.45)*.063+sin(s*.075)*.089)*sin(PI*clamp(t));
}
function parasol(colour){
  const b=new Forge(),cream='#e7debf',metal='#817864';
  b.rod(V(0,-.154,0),V(0,2.34,0),.029,metal);
  b.oval(V(0,2.366,0),V(.086,.059,.086),cream);
  const at=(u,t,j)=>{
    const a=TAU*(j+u)/10,r=1.31*t;
    const h=2.331-.283*t-.184*t*t+sin(u*PI)*.057*t;
    return V(r*sin(a),h,r*cos(a));
  };
  for(let j=0;j<10;j++){
    const c=j%2===0?cream:colour;
    b.add(grid(4,5,(u,v)=>at(u,v,j),{reverse:true}),c);
    b.add(grid(4,1,(u,v)=>at(u,1,j).add(V(0,-v*(.103+.037*sin(PI*u)),0))),c);
    b.rod(V(0,1.862,0),at(0,.827,j),.013,metal);
    b.rod(V(0,2.289,0),at(0,1,j),.013,cream);
  }
  for(const i of [-1,1]){
    const x=i*.664,z=.148;
    b.block(V(x,.264,z-.175),V(.58,.062,1.353),cream);
    b.block(V(x,.429,z+.721),V(.58,.064,.611),colour,V(-.651,0,0));
    for(const k of [-1,1]){
      b.rod(V(x+k*.281,.216,z-.784),V(x+k*.281,.216,z+.652),.025,metal);
      for(const t of [-1,1])b.rod(V(x+k*.281,-.13,z+t*.608),V(x+k*.281,.24,z+t*.504),.024,metal);
    }
  }
  return b.build();
}
function serviceTower(){
  const b=new Forge(),red='#b94029',cream='#eee4cb',frame='#73614b',teal='#326265';
  for(const x of [-1.46,1.46])for(const z of [-1.11,1.11]){
    b.rod(V(x*1.16,-.56,z*1.21),V(x,1.85,z),.076,frame);
    b.rod(V(x*1.08,.21,z),V(x,1.64,-z),.044,cream);
    b.rod(V(x*1.08,.23,z),V(-x,1.68,z),.045,cream);
  }
  b.block(V(0,1.82,0),V(3.98,.22,3.46),frame);
  b.block(V(-.34,2.46,0),V(2.43,1.29,2.24),cream);
  b.block(V(-.34,2.74,0),V(2.48,.22,2.27),red);
  b.block(V(-.34,3.42,0),V(2.48,1.02,2.29),teal);
  b.block(V(-.34,3.916,0),V(3.41,.191,3.15),red,V(0,0,-.032));
  for(const x of [-1.56,-.368,.897])for(const z of [-1.16,1.16])b.block(V(x,3.42,z),V(.087,.944,.085),cream);
  for(const k of [-1,1]){
    const z=k*1.67;
    for(let j=0;j<=3;j++)b.rod(V(1.94-j*1.25,1.94,z),V(1.94-j*1.25,2.88,z),.033,cream);
    for(const h of [2.26,2.56,2.88])b.rod(V(-1.88,h,z),V(1.95,h,z),.034,cream);
    b.rod(V(1.861,1.93,k*.55),V(3.62,-.11,k*.55),.056,frame);
    b.rod(V(1.861,2.76,k*.55),V(3.62,.71,k*.55),.038,cream);
    b.rod(V(3.61,.02,k*.55),V(3.61,.71,k*.55),.038,cream);
  }
  for(let j=0;j<8;j++)b.block(V(1.954+j*.221,1.733-j*.231,0),V(.26,.079,1.12),cream);
  b.rod(V(-1.61,3.79,.83),V(-1.61,5.87,.83),.026,cream);
  b.add(grid(12,4,(u,v)=>V(-1.61-.083*u+.135*sin(9*u+v),5.78-.65*v-.086*u,.83+1.16*u)),red);
  b.add(new T.TorusGeometry(.306,.062,6,24),red,V(-.24,2.386,1.691));
  return b.build();
}
function skiff(color){
  const b=new Forge();
  const hull=loft([[-.76,.91,2.21],[-.37,1.21,3.41],[.12,1.597,4.92],[.696,1.843,5.41],
    [.817,1.864,5.5],[.828,.027,.039]],30,(p,a,t)=>{
      p.x*=.723+.274*cos(a);p.y+=.183*cos(a*2);return p;
    });
  b.add(hull,'#e3dfcd');
  b.add(loft([[.51,1.87,5.34],[.62,1.91,5.41]],32,(p,a)=>{p.x*=.723+.274*cos(a);p.y+=.183*cos(a*2);return p}),color);
  b.block(V(0,.941,1.192),V(1.834,.531,2.912),'#e8dece');
  b.block(V(0,1.246,1.193),V(1.882,.237,2.512),'#254658');
  b.rod(V(0,.72,-.64),V(0,13.28,-.64),.064,'#746e66');
  b.rod(V(0,1.651,-.64),V(0,1.832,4.124),.062,'#999c96');
  for(const i of [-1,1]){
    const offset=i<0?-4.133:4.782;
    b.add(grid(10,11,(u,v)=>{
      const h=(i<0?1.35:1.79)+v*(i<0?9.116:11.03);
      const z=-.626+offset*(1-v)*u+i*.09;
      return V(-.813*sin(u*PI)*pow(1-v,.59),h,z);
    },{color:(u,v)=>C(v<.132||v>.72&&v<.808?color:'#f4ede1')}),0xffffff);
    b.rod(V(0,12.63,-.64),V(0,.81,i*4.34),.022,'#d7cea2');
  }
  return b.build();
}
function bird(){
  const f=new Forge();
  f.oval(V(0,.02,0),V(.071,.068,.28),'#d8d6c9');
  f.oval(V(0,.072,-.197),V(.064,.075,.084),'#e1d9c5');
  f.rod(V(0,.066,-.244),V(0,.049,-.357),.018,'#ba7533');
  f.add(grid(4,4,(u,v)=>V((u-.5)*(.062+v*.196),.021+v*.014,.115+.219*v)),'#c1c7c4');
  const wing=new Forge();
  wing.add(grid(9,3,(u,v)=>{
    const a=.051+.229*sin(PI*u*.79)-.326*u*u;
    return V(u*.72,a,(v-.5)*(.241-.226*u**1.56)+.207*u*u-.06*sin(u*PI));
  },{color:u=>C(u>.72?'#45494a':'#d8d8cf')}),0xffffff);
  return {body:f.build(),wing:wing.build()};
}
export function bayLife(scene,batch,m){
  const r=rng(3492);
  const brollies=['#ad4b35','#48868a','#c29543','#697d8b'].map(parasol);
  const rescue=serviceTower();
  const summer=m.flat;
  for(let s=sMin+7;s<sMax;s+=211){
    if(inPlaza(s)||beach(s)<.73||surf(s)<39||abs(s-marks.balcony.s)<54)continue;
    const x=r(26.9,32);
    batch.add(rescue,summer,P(s,x,sandLevel(s,x)),V(1,1,1),yaw(s)+r(-.18,.22),0xffffff,true,314);
  }
  for(let start=sMin+21;start<sMax;start+=r(47,96)){
    if(inPlaza(start)||beach(start)<.51||surf(start)<40)continue;
    const count=r.int(3,7),umbrella=r.pick(brollies),x0=r(25,34);
    for(let k=0;k<count;k++){
      const s=start+k*5.15+r(-.62,.62),x=x0+r(-.92,1.15);
      if(inPlaza(s)||beach(s)<.51||surf(s)<x+6)continue;
      const a=yaw(s)-PI/2+r(-.215,.219),scale=r(.86,1.072);
      batch.add(umbrella,summer,P(s,x,sandLevel(s,x)),V(scale,scale,scale),a,0xffffff,true,203);
    }
  }
  const boats=[],gulls=[],hulls=['#b44d31','#396f74','#47637f'].map(skiff);
  for(let s=sMin+18;s<sMax;s+=r(72,152)){
    const site=P(s,r(84,400)+min(surf(s),80));
    const {x,z}=site,angle=r(-PI,PI),speed=r(.31,.73);
    if(mapped(x,z)>tide-3||mapped(x+15,z+15)>tide-2||mapped(x-15,z-15)>tide-2)continue;
    const b=mesh(scene,r.pick(hulls),m.flat,V(x,tide,z),false,false);
    b.layers.enable(3);b.rotation.y=angle;
    boats.push({b,x,z,speed,angle,offset:r(0,TAU)});
  }
  const model=bird();
  for(let i=0;i<15;i++){
    const child=group(scene);
    mesh(child,model.body,m.flat,V(),false,false);
    const wings=[-1,1].map(i=>{
      const wing=mesh(child,model.wing,m.flat,V(),false,false);
      wing.scale.x=i;return wing;
    });
    gulls.push({child,wings,station:r(-175,175),x:r(42,84),h:r(5.2,19),scale:r(9.47,21),offset:r(0,TAU),pace:r(.196,.41)});
  }
  return (t,camera,q,light)=>{
    for(const {b,x,z,angle,speed,offset} of boats){
      b.visible=(x-camera.position.x)**2+(z-camera.position.z)**2<927**2;
      if(!b.visible)continue;
      b.position.set(x-21*sin(angle)*sin(t*.021*speed),tide+.119*sin(t*.86+offset),z-21*cos(angle)*sin(t*.021*speed));
      b.rotation.z=.049*sin(t*.532+offset)+.101;b.rotation.x=.026*sin(t*1.3+offset);
    }
    const s=localStation(q);
    for(const g of gulls){
      const {child,wings,scale,offset,pace}=g;
      const spot=g.station+350*Math.round((s-g.station)/350);
      if(g.last!==spot){g.last=spot;g.center=P(spot,g.x,g.h)}
      child.visible=light.night<.55&&g.center.distanceToSquared(camera.position)<162*162;
      if(!child.visible)continue;
      const a=t*pace+offset,j=sin(a*2.47)*.5+.5;
      child.position.copy(g.center).add(V(cos(a)*scale,.74*sin(a*3),sin(a)*scale));
      child.rotation.set(.11*cos(3*a),PI-a,.36*sin(a),'YXZ');
      wings[1].rotation.z=.19+.52*sin(a*31)*smooth(.5,.79,j);wings[0].rotation.z=-wings[1].rotation.z;
    }
  };
}
