import {T,V,clamp,District,group} from './geo.js';
import {walkP as P,walkF as F,start,finish,hWalk,extended,stops} from './route.js';
import {dolly,film} from './camera.js';
import {materials} from './surfaces.js';
import {horizon} from './horizon.js';
import {street,wayfinding} from './street.js';
import {nightLighting} from './night.js';
import {watch} from './clock.js';
import {ride} from './ride.js';
import {buildCoast} from './world.js';

const $=id=>document.getElementById(id);
const stages=[];
window.addEventListener('error',event=>{if(event.error)fail(event.error)});
const phase=async text=>{
  stages.push([text,Math.round(performance.now())]);
  $('phase').textContent=text;await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
};
function fail(e){
  $('fatal').hidden=false;
  $('fatal').textContent='画面初始化失败。请通过本项目的本机网址，在支持 WebGL 2 的 Chrome 或 Edge 中打开。 '+String(e.message||e);
  console.error(e);
}
window.addEventListener('unhandledrejection',e=>fail(e.reason));
async function startGame(){
  const settings=new URLSearchParams(location.search);
  const compact=settings.get('quality')==='lite'||(matchMedia('(pointer:coarse)').matches&&settings.get('quality')!=='high');
  const renderer=new T.WebGLRenderer({antialias:false,powerPreference:'high-performance',alpha:false});
  renderer.outputColorSpace=T.SRGBColorSpace;
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
  renderer.info.autoReset=false;
  const el=renderer.domElement;
  el.tabIndex=0;el.setAttribute('aria-label','海风滑板');$('stage').append(el);
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(49,innerWidth/innerHeight,.093,compact?3510:5360);
  const batch=new District(scene);
  let pipeline;
  function resize(){
    const ratio=Math.min(devicePixelRatio,compact?1:1.35,Math.sqrt((compact?1450000:3600000)/(innerWidth*innerHeight)));
    renderer.setPixelRatio(ratio);renderer.setSize(innerWidth,innerHeight);
    camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();pipeline?.resize();
  }
  resize();window.addEventListener('resize',resize);
  await phase('生成砂石与路面');
  const m=materials(compact);
  await phase('同步珠海日照与海面');
  const clock=watch(),sky=horizon(scene,renderer,m,compact,clock.sample());pipeline=film(renderer,compact);
  await phase('铺设情侣路与沿途路标');
  const streetLights=street(scene,batch,m);wayfinding(scene,batch,m);
  const world=await buildCoast({scene,renderer,batch,compact,m,phase});
  const night=nightLighting(scene,batch,m,compact);
  batch.flush();
  const controls=ride(el,clock),q=controls.state,place=dolly(camera);
  let last=performance.now(),frame=0,calls=0,triangles=0;
  function update(now){
    const dt=clamp((now-last)/1000,0,.12);
    last=now;controls.step(dt);
    const cut=q.cut;
    place(q,q.paused?0:dt,cut);
    const light=clock.sample();
    streetLights(light.lamps);
    const cars=world.update(q,camera,dt,controls.message,light);
    controls.audio.update(camera,cars,light);
    night.update(q,camera,cars,light);
    batch.cull(camera);
    renderer.info.reset();
    const focal=P(q.travel,q.off,hWalk).addScaledVector(F(q.travel),q.dir*8);
    sky.update(camera,focal,q.elapsed,cut,q,light);
    pipeline.render(scene,camera,q.speed,cut);q.cut=false;
    calls=renderer.info.render.calls;triangles=renderer.info.render.triangles;frame++;
    if(frame===1){
      document.body.dataset.mode='intro';
      stages.push(['第一帧',Math.round(performance.now())]);
      window.__skate={stages,get framing(){return world.framing(camera)},get lighting(){return {...night.info}},get audio(){return controls.audio.read()},get time(){return clock.sample()},
        audioStream:()=>controls.audio.stream(),
        get state(){
        return {...q,len:finish-start,start,finish,extended,frame,drawCalls:calls,triangles,
          position:P(q.travel,q.off,hWalk+q.jump).toArray(),camera:camera.position.toArray(),
          instances:batch.n,geometries:renderer.info.memory.geometries,textures:renderer.info.memory.textures,
          quality:compact?'lite':'high',...world.report?.()};
      }};
    }
    requestAnimationFrame(update);
  }
  await phase('检查轮组与镜头');
  last=performance.now();requestAnimationFrame(update);
}
startGame().catch(fail);
