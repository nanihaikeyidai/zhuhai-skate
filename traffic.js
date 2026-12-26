import {T,V,C,PI,TAU,Y,sin,cos,pow,abs,sqrt,min,max,mix,clamp,smooth,rng,grid,loft,group,mesh,Forge,mat,box,cyl,beveled,mid,align,canvas,texture,basic} from './geo.js';
import {P,F,yaw,sMin,sMax,hWalk,finish,start,localStation,grade,onSpur,area,mainStart} from './route.js';

function rubber(){
  const tire=new Forge();
  const rad=.328;
  tire.add(loft([[-.113,.191,.191],[-.112,.273,.273],[-.098,.307,.307],[-.068,.328,.328],
    [.068,.328,.328],[.098,.307,.307],[.112,.273,.273],[.113,.191,.191]],22),'#171c1d');
  for(const i of [-1,1]){
    tire.add(cyl,'#383d3d',V(0,i*.103,0),V(.216,.015,.216));
    tire.add(new T.TorusGeometry(.213,.013,4,22),'#bbbdba',V(0,.112*i,0),V(1,1,1),V(PI/2,0,0));
    for(let j=0;j<7;j++){
      const a=j*TAU/7;
      tire.block(V(.124*sin(a),.11*i,.124*cos(a)),V(.034,.022,.172),'#adb1ad',a);
    }
    tire.add(cyl,'#d6d2c8',V(0,.123*i,0),V(.065,.023,.065));
  }
  return tire.build().rotateZ(PI/2);
}
function automobile(type){
  const shell=new Forge(),trim=new Forge(),windows=new Forge();
  const suv=type===1,hatch=type===2,short=hatch?.888:1;
  const height=suv?.147:hatch?.063:0,top=1.49+height;
  const trimColor='#283031',bright='#b8b7b1',light='#e7e6cc',dark='#12212a';
  const sections=[
    [-2.31,.678,.615],[-2.27,.793,.726],[-2.18,.866,.79],[-2.01,.903,.822],
    [-1.77,.912,.879],[-1.56,.92,.899],[-1.38,.921,.91],[-1.21,.923,.919],
    [-.98,.921,.945],[-.84,.906,.951],[-.49,.897,.958],[.27,.893,.965],[.85,.91,.987],
    [1.02,.921,.998],[1.2,.925,1.01],[1.38,.927,1.023],[1.57,.93,1.029],[1.75,.926,1.026],
    [2.03,.917,1.013],[2.19,.88,.981],[2.27,.812,.944],[2.30,.76,.833]
  ];
  const body=grid(20,sections.length-1,(u,v,i,j)=>{
    const [z,w,h]=sections[j],well=sqrt(max(0,.378**2-(abs(z)-1.375)**2));
    const y=h+height*.51,bot=.21+height*.24,lower=well?max(bot,well+.319):bot;
    const profile=[[0,y+.014],[.74,y+.012],[.908,y],[.977,y-.047],[1,y-.102],[.998,mix(lower,y,.43)],
      [.984,lower+.028],[.962,lower],[.786,lower-.016],[.68,bot-.03],[0,bot-.04]];
    const [x,b]=profile[i>10?20-i:i];
    return V((i<=10?1:-1)*x*w,b,short*z);
  },{seam:true,reverse:true});
  shell.add(body);
  for(const side of [-1,1]){
    const z=side*short;
    const y=side<0?.485:.574;
    shell.add(beveled(1.64,side<0?.322:.593,.232,.098,2),0xffffff,V(0,y+height*.3,z*2.198));
    trim.add(beveled(1.63,.134,.219,.058,1),trimColor,V(0,.294,z*2.16));
    trim.block(V(0,.443,z*2.322),V(.48,.137,.025),'#13587a');
    for(let j=0;j<6;j++)trim.block(V(-.155+j*.056,.443,z*2.339),V(.023,.061,.007),'#c8d6d7');
    for(const i of [-1,1]){
      const x=i*.637;
      const lamp=side<0?light:'#ad281b';
      trim.add(beveled(.436,.145,.124,.047,1),lamp,V(x,(side<0?.679:.788)+height*.4,z*2.21),V(1,1,1),V(0,i*side*.207,i*(side<0?.115:-.052)));
      trim.block(V(x,.657+height*.5,z*2.283),V(.269,.025,.016),side<0?'#f3efcd':'#a92018');
    }
  }
  trim.block(V(0,.551+height*.27,-2.318*short),V(.926,.255,.041),trimColor);
  for(let i=0;i<4;i++)trim.block(V(0,.469+i*.053+height*.27,-2.343*short),V(.85,.012,.009),bright);
  const rear=suv?2.04:hatch?2.0:1.69,nose=-1.175,roofRear=suv?1.73:hatch?1.54:.925,roofFront=-.402;
  const glass=loft([[.903+height*.362,.856,(rear-nose)/2,0,(rear+nose)/2,.266],
    [.991+height*.526,.85,(rear-nose)/2,0,(rear+nose)/2,.27],
    [top-.111,.717,(roofRear-roofFront)/2+.134,0,(roofRear+roofFront)/2,.34],
    [top-.061,.687,(roofRear-roofFront)/2+.059,0,(roofRear+roofFront)/2,.41]],40);
  windows.add(glass,0xffffff,V(),V(1,1,short));
  shell.add(loft([[top-.094,.718,(roofRear-roofFront)/2+.167,0,(roofRear+roofFront)/2,.334],
    [top-.034,.692,(roofRear-roofFront)/2+.096,0,(roofRear+roofFront)/2,.348],
    [top,.592,(roofRear-roofFront)/2-.029,0,(roofRear+roofFront)/2,.534],
    [top+.008,.02,.02,0,(roofRear+roofFront)/2]],32),0xffffff,V(),V(1,1,short));
  for(const side of [-1,1]){
    const bottom=.947+height*.511;
    for(const [a,b] of [[nose+.156,roofFront+.027],[.25,.242],[rear-.118,roofRear-.019]]){
      const p=V(side*.851,bottom,a*short),q=V(side*.696,top-.086,b*short);
      shell.rod(p,q,.047,0xffffff);
    }
    trim.block(V(side*.884,bottom,.246*short),V(.033,.036,(rear-nose)*short),bright);
    trim.block(V(side*.899,.274,0),V(.037,.098,1.925*short),trimColor);
    for(const z of [.057,1.118])trim.block(V(side*.917,.849+height*.48,z*short),V(.032,.037,.191),bright);
    trim.rod(V(side*.931,.281,.221*short),V(side*.919,bottom,.221*short),.006,trimColor);
    trim.rod(V(side*.859,bottom,-.791*short),V(side*1.062,1.017+height*.49,-.725*short),.026,trimColor);
    shell.oval(V(side*1.037,1.033+height*.49,-.716*short),V(.137,.066,.091),0xffffff);
    trim.oval(V(side*1.039,1.031+height*.49,-.669*short),V(.116,.052,.052),dark);
    for(const j of [-1,1]){
      const arc=[];
      for(let n=0;n<=14;n++){
        const a=n*PI/14;
        arc.push(V(side*.91,.323+.391*sin(a),(j*1.375+.4*cos(a))*short));
      }
      trim.curve(arc,suv?.034:.016,trimColor,5,15);
    }
    if(suv)trim.rod(V(side*.567,top+.033,-.37),V(side*.567,top+.033,1.68),.023,bright);
  }
  return {shell:shell.build(),trim:trim.build(),windows:windows.build(),short};
}
function bus(){
  const paint=new Forge(),trim=new Forge(),glass=new Forge(),cabin=new Forge();
  const navy='#123941',band='#5baba6',rubber='#11191b',steel='#9aa5a3';
  const hub=1.375*2.09,lip=.496;
  // A continuous upper shell and a separate skirt leave two actual wheel
  // pockets. Clip the turquoise belt into the circular arch at each axle.
  paint.add(beveled(2.34,2.351,9.6,.176,3),0xffffff,V(0,1.959,0));
  paint.add(beveled(1.95,.284,5.8,.083,1),'#edece2',V(0,3.213,0));
  paint.add(beveled(1.79,.139,1.41,.054,1),'#dacfc1',V(0,3.16,3.682));
  for(let n=0;n<10;n++)trim.block(V(0,3.362,1.16+n*.129),V(1.64,.019,.036),steel);
  trim.block(V(0,.596,0),V(1.713,.542,9.52),rubber);
  const skirt=[[0,2*(hub-lip)],[-(hub+lip+4.62)/2,4.62-hub-lip],[(hub+lip+4.62)/2,4.62-hub-lip]];
  for(const [zc,w]of skirt)paint.add(beveled(2.333,.539,w,.044,1),0xffffff,V(0,.648,zc));
  for(const s of [-1,1]){
    const x=1.169*s;
    trim.block(V(x,1.061,0),V(.045,.382,9.27),band);
    trim.block(V(x,1.277,0),V(.045,.036,9.27),navy);
    for(const [zc,w]of skirt)trim.block(V(x,.699,zc),V(.046,.125,w),navy);
    trim.block(V(x,2.148,0),V(.051,1.454,9.186),navy);
    for(let j=0;j<8;j++){
      const cz=-4.02+j*1.145;
      glass.block(V(1.201*s,2.149,cz),V(.014,1.251,1.092),0xffffff);
      trim.block(V(1.21*s,2.449,cz),V(.013,.026,1.092),rubber);
      if(s===1&&(j===0||j===4||j===5))continue;
      cabin.block(V(1.212*s,2.718,cz),V(.012,.036,.962),0xffffff);
      trim.block(V(1.207*s,1.623,cz),V(.023,.037,1.112),navy);
    }
    for(const d of [-1,1]){
      const arc=[];
      for(let j=0;j<=16;j++){
        const a=j*PI/16;
        arc.push(V(1.18*s,.403+lip*sin(a),d*hub+lip*cos(a)));
      }
      trim.curve(arc,.037,rubber,6,16);
      trim.curve(arc.map(v=>V(v.x,.403+1.104*(v.y-.403),d*hub+1.104*(v.z-d*hub))),.016,steel,4,16);
    }
    if(s===1)for(const z of [-3.995,1.132]){
      trim.block(V(x,.97,z),V(.09,1.144,1.069),navy);
      trim.block(V(1.22*s,1.598,z),V(.031,2.386,1.064),rubber);
      for(const d of [-1,1]){
        glass.block(V(1.242,1.692,z+d*.257),V(.014,1.87,.434),0xffffff);
        trim.block(V(1.254,.623,z+d*.257),V(.017,.041,.421),'#e6bf67');
      }
    }
    for(let i=0;i<7;i++)trim.block(V(1.202*s,.813+i*.067,4.032),V(.012,.021,.928),navy);
    const z=s*4.795;
    paint.add(beveled(2.226,.561,.39,.082,2),0xffffff,V(0,.665,z*.958));
    trim.block(V(0,2.173,z),V(2.14,1.66,.029),navy);
    glass.block(V(0,2.105,z*1.006),V(2.08,1.424,.017),0xffffff);
    trim.block(V(0,2.68,z*1.011),V(1.35,.177,.015),'#243536');
    for(let j=0;j<6;j++)cabin.block(V(-.438+j*.17,2.683,z*1.013),V(.085,.091,.017),'#fbb856');
    for(const i of [-1,1]){
      trim.add(beveled(.351,.233,.061,.025,1),s<0?'#eee2c2':'#a82b1e',V(i*.863,.916,z));
      trim.block(V(i*.864,.762,z),V(.273,.04,.041),'#db8d27');
      if(s<0){
        trim.rod(V(i*1.047,2.85,z+.095),V(i*1.343,2.72,z-.092),.031,navy);
        trim.add(beveled(.16,.388,.162,.062,2),rubber,V(i*1.343,2.557,z-.076));
        trim.rod(V(i*.72,1.406,z-.067),V(i*.192,1.594,z-.065),.012,rubber);
      }
    }
    trim.block(V(0,.623,z),V(.516,.157,.041),'#a7c44e');
    trim.block(V(0,.51,z),V(1.98,.096,.053),navy);
  }
  return {shell:paint.build(),trim:trim.build(),windows:glass.build(),cabin:cabin.build(),short:2.09,bus:true};
}
export function streetLife(scene,m,makeRider){
  const types=[automobile(0),automobile(1),automobile(2),bus()],tire=rubber(),r=rng(714),cars=[];
  const colours=['#d4d4c9','#293941','#f1ede0','#596970','#962f23','#b5a894','#3a575e','#e0e1da','#627b88'];
  const paints=colours.map(c=>mat(c,.265,{metalness:.35,vertexColors:true}));
  const cabin=mat('#feeccb',.68,{emissive:'#ffe4b2',vertexColors:true,emissiveIntensity:0});
  const glass=mat('#264752',.12,{metalness:.59,vertexColors:true});
  const shade=basic('#18201d',{map:texture(canvas(128,256,(g,w,h)=>{
    g.filter='blur(8px)';g.fillStyle='#fff';g.fillRect(22,31,84,196);
  })),transparent:true,opacity:.72,depthWrite:false});
  const plane=new T.PlaneGeometry(1,1).rotateX(-PI/2);
  const front=mat('#e6e5cf',.2,{emissive:'#ffeecc',emissiveIntensity:0}),rear=mat('#a62119',.26,{emissive:'#ff2c0f',emissiveIntensity:0});
  const lit=new T.SphereGeometry(1,10,6);
  const gleam=texture(canvas(256,256,(g,w,h)=>{
    const a=g.createRadialGradient(128,128,0,128,128,133);
    a.addColorStop(0,'rgba(249,231,173,.76)');a.addColorStop(.64,'rgba(247,217,154,.25)');a.addColorStop(1,'rgba(250,229,159,0)');
    g.fillStyle=a;g.fillRect(0,0,256,256);
  }));
  const pools=basic('#ffe2bb',{map:gleam,transparent:true,opacity:0,depthWrite:false,blending:T.AdditiveBlending});
  const cycle=764;
  for(let lane=0;lane<4;lane++){
    const dir=lane<2?1:-1,off=[5.33,1.833,-1.873,-5.44][lane];
    const count=lane===0||lane===3?8:5;
    const velocity=[10.81,14.12,13.92,9.34][lane];
    for(let j=0;j<count;j++){
      const model=(lane===0&&j===3||lane===3&&j===1)?types[3]:types[r.int(0,2)];
      const obj=group(scene);
      mesh(obj,model.shell,model.bus?paints[2]:r.pick(paints));
      mesh(obj,model.windows,glass);mesh(obj,model.trim,m.metal);
      if(model.cabin)mesh(obj,model.cabin,cabin,V(),false,false);
      const wheels=[];
      for(const a of [-1,1])for(const b of [-1,1]){
        const scale=model.bus?1.23:1;
        const w=mesh(obj,tire,m.metal,V((model.bus?1.1:.851)*a,.328*scale,1.375*model.short*b),false,true);
        w.scale.setScalar(scale);wheels.push(w);
      }
      const spot=mesh(obj,plane,shade,V(0,.018,0),false,false);
      spot.scale.set(model.bus?3.46:2.67,1,model.bus?11.81:5.9);
      const extent=model.bus?4.847:model.short*2.293;
      for(const i of [-1,1])for(const a of [-1,1]){
        const lamp=mesh(obj,lit,a<0?front:rear,V((model.bus?.86:.644)*i,model.bus?.918:a<0?.694:.791,extent*a),false,false);
        lamp.scale.set(model.bus?.134:.179,.049,.043);
      }
      const pool=mesh(obj,plane,pools,V(0,.032,-extent-3.78),false,false);
      pool.scale.set(4.491,1,12.05);
      const s0=(j+(.14+lane*.067))*cycle/count+r(-12,10);
      cars.push({id:cars.length,extent,obj,off,wheels,s0,dir,velocity,bus:!!model.bus,velocity3:V()});
    }
  }
  const rivals=[{first:33,v:5.64,u:15.02,variant:1},{first:109,v:6.92,u:11.27,variant:2}];
  for(const rival of rivals)rival.actor=makeRider(scene,rival.variant);
  let prevSeq=-1;
  return function move(q,message,light){
    const t=q.elapsed,center=localStation(q);
    front.emissiveIntensity=.2+light.lamps*7;
    cabin.emissiveIntensity=light.lamps*1.9;
    rear.emissiveIntensity=.16+light.lamps*3.86;
    pools.opacity=.279*light.lamps;
    for(const car of cars){
      const {obj,off,wheels,s0,dir,velocity,velocity3}=car;
      const base=s0+velocity*dir*t;
      const s=base+Math.round((center-base)/cycle)*cycle;
      obj.visible=s>sMin+5&&s<sMax-6&&abs(center-s)<357;
      if(!obj.visible)continue;
      obj.position.copy(P(s,off,.016));
      obj.rotation.set(Math.atan(grade(s))*dir,yaw(s)+(dir<0?PI:0),0,'YXZ');
      velocity3.copy(F(s)).multiplyScalar(velocity*dir);
      for(const wheel of wheels){
        wheel.visible=abs(center-s)<108;
        wheel.rotation.x=-velocity*t/(.328*wheel.scale.y);
      }
    }
    for(const rival of rivals){
      const base=rival.first+rival.v*t;
      const s=base+Math.round((center-base)/497)*497;
      const u=rival.u+sin(t*.76+rival.u)*.416;
      const active=s<finish+21&&s>start-8&&!onSpur(s)&&abs(s-center)<158;
      rival.actor.show(active);if(!active)continue;
      if(prevSeq!==q.seq||rival.s!==undefined&&abs(rival.s-s)>50)rival.scored=false;
      rival.s=s;
      rival.actor.pose({...q,travel:s,off:u,dir:1,speed:rival.v,lean:.134*cos(t*.76+rival.u),roll:t*rival.v,
        slide:0,press:0,spin:0,push:0,tuck:.147+.118*sin(t*.68),ollie:0,landing:0,vy:0,jump:0});
      if(!rival.scored&&q.dir===1&&abs(s-q.travel)<1.9&&abs(u-q.off)<1.73&&q.speed>5){
        q.score+=35;rival.scored=true;message('擦身而过  +35');
      }
    }
    prevSeq=q.seq;
    return cars;
  };
}
