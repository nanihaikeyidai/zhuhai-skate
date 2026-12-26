import {V,PI,TAU,sin,cos,atan2,abs,min,max,clamp,mix,smooth,damp} from './geo.js';
import {walkP,walkF,walkR,bend,ground,start,finish,stops,marks,selectLine,extended,area,hWalk,limits,spawn,mainStart,onSpur} from './route.js';
import {acoustics} from './sound.js';
import {drawMap} from './radar.js';
import {peak,resetStride,pushStroke} from './stride.js';
const $=id=>document.getElementById(id);
const keys=new Set();
const supported=new Set(['w','a','s','d','arrowup','arrowdown','arrowleft','arrowright',' ','shift','v','c','j','k','r','u','h','f','m','t','l','escape','enter']);
const held=(...k)=>k.some(a=>keys.has(a));
const gravity=13.42,impulse=5.136;
const maxFlight=impulse*2/gravity;
const round=n=>+n.toFixed(3);
export function ride(canvas,watch){
  const q={playing:false,paused:false,view:0,elapsed:0,cut:true,sound:true,seq:0};
  const audio=acoustics(q,(text)=>message(text,4));
  let notice=0,lastUI=-1,wasEdge=false,menuOpen=false,lastClock=null,lastMark=-1;
  let spinFrom=0,spinTime=0,jumpKind=0;
  const buttons=[],guide=[...document.querySelectorAll('[data-k]')];
  const ctx=$('map').getContext('2d');
  const flash=new Map();
  const views={beacon:'回望灯塔',fisher:'看渔女',opera:'看日月贝',museum:'看博物馆',sea:'看海'};
  function vista(){
    const a=q.travel;
    if((!extended&&a<area.junction+135&&a>=mainStart+17)||(extended&&abs(a-marks.post.s)<220))return 'beacon';
    if(abs(a-marks.fisher.s)<172)return 'fisher';
    if(abs(a-marks.museum.s-42)<139)return 'museum';
    if(a>=marks.yeli.s-531&&a<=marks.opera.s+559)return 'opera';
    return 'sea';
  }
  function sight(){
    if(!q.playing||q.paused)return;
    if(q.sight){q.sight=false}
    else{
      releaseOrbit();q.vista=vista();q.sight=true;
    }
    refresh();
  }
  let orbit=null,targetArc=0,targetHeight=0;
  function releaseOrbit(){
    orbit=null;targetArc=targetHeight=0;canvas.classList.remove('dragging');
  }
  function resetOrbit(){
    releaseOrbit();q.arc=q.lookAround=q.elevation=q.vistaMix=0;q.sight=false;q.vista='sea';
  }
  canvas.addEventListener('pointerdown',e=>{
    if(!q.playing||q.paused||orbit||e.button!==0)return;
    e.preventDefault();q.sight=false;q.vistaMix=0;canvas.focus({preventScroll:true});canvas.setPointerCapture(e.pointerId);
    orbit={id:e.pointerId,x:e.clientX,y:e.clientY,yaw:q.arc,height:q.elevation};
    targetArc=q.arc;targetHeight=q.elevation;
    canvas.classList.add('dragging');
  });
  canvas.addEventListener('pointermove',e=>{
    if(e.pointerId!==orbit?.id)return;
    const dx=e.clientX-orbit.x,dy=e.clientY-orbit.y;
    targetArc=clamp(orbit.yaw-dx*PI*2/min(1290,innerWidth),-PI,PI);
    targetHeight=clamp(orbit.height+dy*3.64/innerHeight,-1.48,3.4);
  });
  for(const name of ['pointerup','pointercancel','lostpointercapture']){
    canvas.addEventListener(name,e=>{if(orbit?.id===e.pointerId)releaseOrbit()});
  }
  function message(str,duration=1.65){
    $('toast').textContent=str;notice=duration;
  }
  function stopList(){
    const total=(finish-start)/1000;
    $('routeName').textContent=extended?'拱北 → 唐家湾':'爱情灯塔 → 银坑';
    $('tripLen').textContent=total.toFixed(2)+' km';
    $('shortLine').setAttribute('aria-pressed',String(!extended));
    $('longLine').setAttribute('aria-pressed',String(extended));
    $('episode').textContent=extended?'拱北  /  唐家湾':'爱情灯塔  /  银坑';
    $('lead').textContent=extended?'从拱北沿情侣路北上，经香炉湾、美丽湾到唐家湾。':'从灯塔出发，滑过渔女和香炉湾，一路到银坑。';
    $('lineLen').textContent=total.toFixed(2);
    $('stops').replaceChildren();buttons.length=0;
    for(const [i,s] of stops.entries()){
      const el=document.createElement('button');el.dataset.dest=i;
      const name=document.createElement('span'),dist=document.createElement('small');
      name.textContent=s.name;dist.textContent=((s.s-start)/1000).toFixed(2)+' km';
      el.append(name,dist);el.title='前往'+s.name;
      el.onclick=()=>{warp(i);play();message(s.name)};
      $('stops').append(el);buttons.push(el);
    }
  }
  function menu(show){
    menuOpen=show;
    $('routePanel').hidden=!show;$('routeToggle').setAttribute('aria-expanded',String(show));
    if(show){release();q.paused=true;audio.gate();buttons[nearest()]?.scrollIntoView({block:'nearest'})}
    else if(q.playing){q.paused=false;audio.gate();canvas.focus({preventScroll:true})}
  }
  function warp(index=0,reset=false){
    Object.assign(q,{travel:stops[index].s,off:spawn,speed:0,jump:0,vy:0,lean:0,slide:0,dir:index===stops.length-1?-1:1,
      press:0,tuck:0,landing:0,ollie:0,cut:true,flight:0,spin:0,spinDir:1,
      spinning:false,turning:0,cruise:false,limit:peak,curve:0,move:0,edge:false,ended:false,
      score:0,dist:0,roll:0,spins:0,jumps:0,carveMetres:0,airtime:0,lastTrick:'',lastDegrees:0,begin:stops[index].s});
    resetStride(q);spinFrom=spinTime=jumpKind=0;
    if(reset){q.elapsed=0;q.view=0}
    q.seq++;notice=0;release();resetOrbit();wasEdge=false;
    $('toast').textContent='';lastUI=lastMark=-1;refresh();
  }
  function line(long){
    if(extended!==long){
      selectLine(long);stopList();warp(0,true);
      if(q.playing){play();message(extended?'长线出发 · 拱北':'主线出发 · 爱情灯塔')}
    }else if(menuOpen)menu(false);
  }
  function play(){
    if(!q.playing){q.elapsed=0;q.cut=true}
    q.playing=true;q.paused=false;menu(false);document.body.dataset.mode='playing';
    canvas.focus({preventScroll:true});audio.enable();audio.gate();refresh();
  }
  function pause(){
    if(menuOpen){menu(false);return}
    if(!q.playing)return;
    if(q.paused){play();return}
    release();q.paused=true;document.body.dataset.mode='paused';
    $('headline').textContent='稍作停留';$('startText').textContent='继续滑行';
    $('episode').textContent=stops[nearest()].name;
    $('lead').textContent='已滑行 '+(q.dist/1000).toFixed(2)+' km  ·  完成 '+q.spins+' 次转板  ·  '+Math.floor(q.score)+' 分';
    audio.gate();
  }
  function camera(){
    resetOrbit();q.view=(q.view+1)%3;q.cut=true;refresh();
  }
  function sound(){
    q.sound=!q.sound;
    if(q.sound)audio.enable();
    $('sound').setAttribute('aria-pressed',String(q.sound));audio.gate();
    message(q.sound?'声音已开启':'已静音',.94);
  }
  function timeMode(mode){
    const l=typeof mode==='number'?watch.select(mode):watch.next();q.cut=true;clockText(l);
    message(l.live?'已同步珠海时间':l.name+' · '+l.now,1.18);
  }
  function cruise(){
    q.cruise=!q.cruise;
    if(q.cruise&&q.ended){q.cruise=false;message('按 U 掉头后继续');return}
    message(q.cruise?'巡航开启 · 按刹车退出':'已退出巡航',1.22);refresh();
  }
  function spin(){
    if(q.spinning||q.spin>=1||!q.jump||q.flight>maxFlight-.286)return false;
    q.spinning=true;q.spinDir=q.lean>.08?-1:1;
    spinFrom=q.flight;spinTime=max(.185,maxFlight-spinFrom-.071);
    audio.hit('flick',.41,.99,q.spinDir*.17);
    return true;
  }
  function trick(key){
    if(q.jump||q.vy){
      if(key==='k'&&!spin()&&!q.spinning)message('落地后再试一次',.61);
      return;
    }
    if(q.landing>.69)return;
    if(q.ollie>0){if(key==='k')jumpKind=2;return}
    q.ollie=.143;jumpKind=key==='k'?2:1;q.spin=0;q.flight=0;
  }
  $('view').onclick=camera;$('start').onclick=play;$('setting').onclick=pause;
  $('sound').onclick=sound;$('sight').onclick=sight;
  // Clicking a HUD control hands Space back to the brake. Keyboard-only
  // navigation still lets Enter and Space activate a deliberately focused key.
  document.addEventListener('click',e=>{
    if(e.detail&&q.playing&&!q.paused&&!menuOpen&&e.target.closest('button'))canvas.focus({preventScroll:true});
  });
  for(const button of document.querySelectorAll('[data-light]')){
    button.onclick=()=>{
      timeMode(Number(button.dataset.light));
      if(q.playing&&!q.paused)canvas.focus({preventScroll:true});
    };
  }
  $('routeToggle').onclick=()=>menu(!menuOpen);$('closePanel').onclick=()=>menu(false);
  $('shortLine').onclick=()=>line(false);$('longLine').onclick=()=>line(true);
  $('routeSmall').onclick=()=>line(false);$('routeFull').onclick=()=>line(true);
  $('auto').onclick=cruise;$('reset').onclick=()=>{warp(0,true);play()};
  $('guideToggle').onclick=()=>{
    const closed=document.body.classList.toggle('no-guide');
    $('guideToggle').setAttribute('aria-pressed',String(!closed));
    $('guideToggle').textContent=closed?'按键提示':'收起';
  };
  function down(k){
    flash.set(k,performance.now()+165);
    if(k==='escape'){pause();return}
    if(k==='m'){sound();return}
    if(k==='t'){timeMode();return}
    if(k==='r'){warp(0,true);play();return}
    if(menuOpen)return;
    if(!q.playing&&['enter',' ','w','arrowup'].includes(k)){play()}
    if(q.paused){if(k==='enter'||k===' ')play();return}
    if(!q.playing)return;
    keys.add(k);
    if(k==='w'||k==='arrowup')q.queuedPush=true;
    if(k==='v'||k==='c')camera();
    if(k==='l')sight();
    if(k==='h')document.body.classList.toggle('hidden-ui');
    if(k==='f')cruise();
    if(k==='u'){
      if(q.speed<2&&q.jump===0&&!q.ollie){
        resetOrbit();resetStride(q);q.dir*=-1;q.cut=true;q.lean=q.slide=q.press=0;q.ended=false;message('已掉头');
      }else message('减速到 7 km/h 以下可掉头');
    }
    if(k==='j'||k==='k')trick(k);
  }
  const key=e=>e.key==='Spacebar'?' ':e.key.toLowerCase();
  window.addEventListener('keydown',e=>{
    if(e.altKey||e.metaKey||e.ctrlKey)return;
    const k=key(e);if(!supported.has(k))return;
    if((k==='enter'||k===' ')&&document.activeElement?.tagName==='BUTTON'&&document.activeElement.matches(':focus-visible'))return;
    e.preventDefault();if(!e.repeat)down(k);
  });
  window.addEventListener('keyup',e=>keys.delete(key(e)));
  for(const el of document.querySelectorAll('[data-key]')){
    const k=el.dataset.key;
    el.onpointerdown=e=>{
      e.preventDefault();el.setPointerCapture(e.pointerId);down(k);el.classList.add('held');
    };
    el.onpointerup=el.onpointercancel=el.onlostpointercapture=()=>{keys.delete(k);el.classList.remove('held')};
    el.onclick=e=>{if(e.detail===0){down(k);keys.delete(k)}};
  }
  function release(){
    keys.clear();q.queuedPush=false;releaseOrbit();
    for(const b of document.querySelectorAll('.held'))b.classList.remove('held');
  }
  window.addEventListener('blur',release);
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden){release();if(q.playing&&!q.paused)pause()}
    audio.gate();
  });
  function sim(dt){
    if(!q.playing){q.elapsed+=dt;return}
    if(q.paused)return;
    if(q.sight&&q.vista!=='sea'&&q.vista!==vista())q.sight=false;
    q.vistaMix=damp(q.vistaMix,q.sight?1:0,6.1,dt);
    if(q.vistaMix<.0005)q.vistaMix=0;
    const looking=orbit&&(abs(targetArc)>.015||abs(targetHeight)>.025);
    q.arc=damp(q.arc,targetArc,orbit?17:5.8,dt);
    q.elevation=damp(q.elevation,targetHeight,orbit?15:5.8,dt);
    q.lookAround=damp(q.lookAround,looking?1:0,orbit?13:4.6,dt);
    if(!orbit&&q.lookAround<.0004)q.arc=q.elevation=q.lookAround=0;
    const brake=held(' ','s','arrowdown');
    if(brake&&q.cruise)q.cruise=false;
    const drive=held('w','arrowup')||q.cruise;
    const steering=(+held('d','arrowright'))-(+held('a','arrowleft'));
    const air=q.jump>0||q.vy>0,braking=brake&&!air;
    q.elapsed+=dt;
    const s=q.travel,d0=s-mainStart;
    let limit=peak;
    if(!extended){
      // Brake before the two tight park corners. The open promenade then
      // can reach 100 km/h with repeated strokes in manual or cruise mode.
      const narrow=smooth(39,77,d0)*(1-smooth(189,224,d0));
      limit=mix(peak,7.83,narrow)-2.01*smooth(110,129,d0)*(1-smooth(145,154,d0));
    }
    const ahead=walkP(s+q.dir*3,q.off),behind=walkP(s-q.dir*3,q.off);
    const slope=(ahead.y-behind.y)/6;
    const uphill=-slope*6.86;
    // Only the rear foot's loaded interval delivers drive. For a held
    // button, coast and set up for the next kick. A tap completes one kick.
    const carve=held('shift')&&q.speed>3.1;
    const gain=pushStroke(q,dt,drive,brake||carve,air,limit,audio);
    const resistance=.34+.00102*q.speed*q.speed-uphill;
    const coasting=air?-.065:braking?(held(' ')?-13.91:-9.24):(gain>0||q.groundFoot)?0:-max(.1,resistance)*(drive?.69:1);
    q.speed=clamp(q.speed+gain+coasting*dt,0,limit);q.limit=limit;
    const curve=bend(s,2.4),lineBend=bend(s+q.dir*min(3,q.speed*.205),3.7)*q.dir;
    const load=clamp(lineBend*q.speed*q.speed/7.8,-1,1);
    q.curve=curve;q.turning=steering;
    const pressing=held('shift')&&!braking&&!air;
    q.press=damp(q.press,pressing?smooth(.62,3.8,q.speed):0,11.1,dt);
    const steer=steering*smooth(.25,1.56,q.speed);
    const lean=clamp(steer+load*(.49+.51*q.press)*(1-.77*abs(steer)),-1,1);
    q.slide=damp(q.slide,braking&&steering?smooth(.48,3,q.speed):0,10,dt);
    q.lean=damp(q.lean,lean,air?3.3:8.42,dt);
    // Auto banking follows the centreline without moving the board across
    // the path. Only deliberate steering alters the lateral position.
    q.move=damp(q.move,steer,air?2.1:9.51,dt);
    const side=q.move*(.233+.087*q.slide+.075*q.press);
    const ds=dt*q.speed*Math.sqrt(max(0,1-side*side))/max(.61,1-curve*(q.off-spawn));
    const next=q.travel+ds*q.dir;
    const nextOff=q.off+side*q.dir*q.speed*dt;
    q.travel=clamp(next,start,finish);
    q.off=clamp(nextOff,...limits(q.travel));
    q.edge=q.off!==nextOff;
    if(q.edge){
      q.speed=max(0,q.speed-dt*9.62);
      if(!wasEdge)message('步道边缘 · 向内转向',1);
    }
    wasEdge=q.edge;
    const dsReal=q.speed*dt*(ds>0?abs(q.travel-s)/ds:0);
    if(next!==q.travel){
      if(!q.ended){
        const destination=q.dir===1?stops.at(-1):stops[0];
        message('抵达'+destination.name+' · 按 U 掉头',5);q.ended=true;q.cruise=false;
      }
      q.speed=0;
    }
    q.dist+=dsReal;q.roll+=dsReal;
    const carveScore=q.press*abs(q.lean)*dsReal;
    q.carveMetres+=carveScore;
    q.score+=dsReal*(.2+.67*q.slide*abs(q.lean))+carveScore*.51;
    if(q.ollie>0){
      q.ollie=max(0,q.ollie-dt);
      if(!q.ollie){
        q.vy=impulse;q.flight=0;q.jumps++;q.lastDegrees=0;
        q.push=q.cycle=0;q.groundFoot=false;q.stroke='glide';q.queuedPush=false;
        audio.hit('pop',.497,.974+.004*q.speed,-.11);
      }
    }
    if(q.vy||q.jump){
      q.flight+=dt;q.airtime+=dt;
      q.jump+=q.vy*dt-gravity*.5*dt*dt;q.vy-=gravity*dt;
      if(jumpKind===2&&!q.spinning&&q.flight>=.035)spin();
      if(q.spinning){
        const p=clamp((q.flight-spinFrom)/spinTime);
        q.spin=mix(p,smooth(0,1,p),.48);
      }
      if(q.jump<=0){
        const success=q.spinning&&q.spin>=.9999;
        q.lastDegrees=success?360:0;q.lastTrick=success?'360 Shove-it':'Ollie';
        if(success){q.score+=135;q.spins++;message('360° 转板落地  +135',1.45)}
        else{q.score+=20;message('Ollie 落地  +20',1.04)}
        q.vy=q.jump=0;q.landing=1;
        audio.hit('touch',.568,.944+.006*q.speed);
        audio.hit('clack',.21,1.12,-.12,.068);
        q.flight=q.spin=jumpKind=0;q.spinning=false;
      }
    }
    q.landing=damp(q.landing,0,7,dt);
    q.tuck=damp(q.tuck,!brake&&q.stroke==='glide'?smooth(5.1,17.2,q.speed):0,q.push>0?12:5.7,dt);
    if(notice>0){notice-=dt;if(notice<=0)$('toast').textContent=''}
  }
  function nearest(){
    let n=0;
    for(let i=1;i<stops.length;i++)if(abs(stops[i].s-q.travel)<abs(stops[n].s-q.travel))n=i;
    return n;
  }
  function clockText(l){
    if(l===lastClock)return;
    lastClock=l;
    $('clock').textContent=l.now;
    $('skyName').textContent=l.live?'珠海 · '+l.weather:'珠海';
    for(const button of document.querySelectorAll('[data-light]')){
      button.setAttribute('aria-pressed',String(Number(button.dataset.light)===l.mode));
    }
    $('time').title=l.date+'  珠海 '+l.name+'  '+l.now+'  |  日出 '+l.rise+'  日落 '+l.set+'  |  T 切换时段';
    $('time').setAttribute('aria-label',$('time').title);
    $('time').classList.toggle('fixed',!l.live);
    document.body.dataset.sky=l.night>.7?'night':l.glow>.31?'warm':'day';
  }
  function refresh(){
    const n=nearest(),s=stops[n];
    if(n!==lastMark||q.playing!==q.wasPlaying){
      $('place').textContent=q.playing?s.name:'珠海 · 情侣路';
      $('enPlace').textContent=q.playing?s.english:'ZHUHAI  /  COASTLINE';
      buttons.forEach((b,i)=>b.classList.toggle('current',i===n));
      lastMark=n;q.wasPlaying=q.playing;
    }
    $('speed').textContent=Math.round(q.speed*3.6);$('distance').textContent=(q.dist/1000).toFixed(2);
    $('score').textContent=Math.floor(q.score);
    $('meter').style.width=(100*q.speed/peak)+'%';
    const percent=(q.travel-start)*100/(finish-start);
    $('progress').style.width=percent+'%';$('routePercent').textContent=((q.travel-start)/1000).toFixed(2)+' / '+((finish-start)/1000).toFixed(2)+' km';
    const next=stops.findIndex(p=>p.s>q.travel+.7);
    let look=q.dir===1?(next<0?stops.length-1:next):(next<0?stops.length-2:max(0,next-1));
    if(q.dir<0&&abs(q.travel-stops[look].s)<1.5)look=max(0,look-1);
    const target=stops[look],gap=abs(target.s-q.travel);
    $('routeStatus').textContent=q.ended?'到达 · '+s.name:target.name+'  '+(gap>=1000?(gap/1000).toFixed(1)+' km':Math.round(gap)+' m');
    const btn=$('sight'),label=q.sight?'返回镜头':views[vista()];
    if(btn.lastElementChild.textContent!==label)btn.lastElementChild.textContent=label;
    btn.setAttribute('aria-pressed',String(q.sight));
    $('viewName').textContent=['跟随','低位','广角'][q.view];
    $('auto').setAttribute('aria-pressed',String(q.cruise));
    $('auto').textContent=q.cruise?'巡航中':'巡航';
    $('routeSmall').setAttribute('aria-pressed',String(!extended));$('routeFull').setAttribute('aria-pressed',String(extended));
    $('action').textContent=q.spinning?'转板  '+Math.round(q.spin*360)+'°':q.jump?'空中 · K 转板':q.ollie?'蓄力':q.slide>.33?'刹滑':q.press>.33?'压板过弯':q.stroke!=='glide'?'蹬地加速':q.cruise?'巡航':q.speed<.14?'准备':q.limit<peak-.1?'弯道减速':'滑行';
    drawMap(ctx,q);
  }
  function step(dt){
    const l=watch.sample();clockText(l);
    const n=max(1,Math.ceil(dt/.0104));
    for(let i=0;i<n;i++)sim(dt/n);
    if(q.elapsed-lastUI>.077||lastUI>q.elapsed||q.cut){refresh();lastUI=q.elapsed}
    const now=performance.now();
    for(const node of guide){
      const on=node.dataset.k.split('|').some(key=>{
        const k=key==='space'?' ':key;
        return keys.has(k)||(flash.get(k)||0)>now||(k==='f'&&q.cruise);
      });
      node.classList.toggle('on',on);
    }
  }
  stopList();warp(0,true);
  return {state:q,step,message,audio};
}
