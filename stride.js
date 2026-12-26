// Rear-foot acceleration. The four phases share one clock across control,
// IK, sound and the contact force. The front foot stays on the deck.
// A 72 cm stroke is parameterised by displacement under the rolling board.
// At high speed contact gets shorter, followed by a longer coast.
import {clamp,max,min,smooth,mix} from './geo.js';
export const peak=100/3.6;
export function resetStride(q){
  Object.assign(q,{stroke:'glide',stepTime:0,cycle:0,queuedPush:false,kicks:0,push:0,groundFoot:false,footTravel:0,
    kickForce:0,stepLength:.72,backLoad:0,lastImpulse:0,strokeGain:0,stepSpeed:0,driveGain:0});
}
function recover(q,seconds){
  if(q.stroke==='recover'){q.groundFoot=false;return}
  q.stroke='recover';q.stepTime=0;q.backLoad=q.cycle;q.restore=seconds;q.recoverFrom=q.push;q.groundFoot=false;
}
export function pushStroke(q,dt,drive,brake,air,limit,audio){
  const skip=brake||air||q.ollie>0||q.landing>.35||q.ended;
  const initial=q.speed;
  q.kickForce=0;
  if(air){q.push=q.cycle=0;q.groundFoot=false;q.stroke='glide';q.queuedPush=false;return 0}
  if(skip){
    q.queuedPush=false;
    if(q.stroke!=='glide'&&q.stroke!=='recover')recover(q,.128);
    if(q.ollie>0&&q.stroke==='recover')q.restore=min(q.restore,q.stepTime+max(.011,q.ollie*.86));
  }
  const shortfall=limit-q.speed;
  const energy=drive||q.queuedPush;
  if(q.stroke==='glide'){
    q.push=0;
    if(skip||!energy)return 0;
    const required=q.queuedPush?.055:q.speed<7?.38:q.cruise?.884:.45;
    if(shortfall<required){q.queuedPush=false;return 0}
    q.queuedPush=false;
    q.stroke='lift';q.cycle=q.stepTime=0;q.footTravel=0;
    q.preload=mix(.245,.211,smooth(0,14,q.speed));
    q.stepSpeed=q.speed;
  }
  if(q.stroke==='recover'&&q.stepTime===0&&q.backLoad>=.647-.000001)q.groundFoot=false;
  q.stepTime+=dt;
  if(q.stroke==='lift'){
    const a=clamp(q.stepTime/q.preload);
    q.cycle=.34*a;
    q.push=smooth(0,.71,a);
    if(a<1)return 0;
    if(shortfall<=.012){recover(q,.24);return 0}
    q.stroke='push';q.stepTime=0;q.groundFoot=true;q.footTravel=0;
    q.kicks++;q.lastImpulse=0;
    const u=q.speed/peak;
    const gain=min(shortfall,mix(4.34,2.86,u)*mix(1,.75,q.press));
    q.strokeGain=gain;
    q.stepLength=mix(.688,.781,smooth(2,12,q.speed));
    // A speed run is deliberately arcade-like. At ordinary push-off
    // speeds the planted shoe stays near one world point. Above running
    // pace keep a readable minimum contact time within human leg reach.
    q.duration=clamp(2*q.stepLength/max(1.59,2*q.speed+gain),.141,.352);
    q.contactSpeed=q.speed;
    audio.hit(q.kicks%2?'push':'shoe',.357+.064*(1-u),.932+.0135*q.speed,.206);
    return 0;
  }
  if(q.stroke==='push'){
    const t=clamp(q.stepTime/q.duration);
    const velocity=smooth(0,1,t);
    const gain=max(0,min(shortfall,q.strokeGain*velocity-q.lastImpulse));
    q.lastImpulse+=gain;q.driveGain+=gain;
    q.footTravel=clamp((q.contactSpeed*t+q.strokeGain*t*t*t*(1-.5*t))/max(.001,q.contactSpeed+q.strokeGain*.5));
    q.cycle=.34+.307*q.footTravel;
    q.kickForce=gain/dt;
    if(t>=1){recover(q,.324+.083*smooth(11,17,initial));q.groundFoot=true}
    return gain;
  }
  if(q.stroke==='recover'){
    const t=clamp(q.stepTime/q.restore);
    q.cycle=mix(q.backLoad,1,t);
    if(q.backLoad<.647)q.cycle=q.backLoad;
    q.push=q.recoverFrom*(1-smooth(q.backLoad<.647?0:.63,1,t));
    if(t>=1)q.stroke='glide';
  }
  return 0;
}
