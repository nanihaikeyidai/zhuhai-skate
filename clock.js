// The browser supplies UTC. The scene always uses civil time in Zhuhai (UTC+8).
// Solar approximation after NOAA GML, General Solar Position Calculations.
const {sin,cos,PI,asin,acos,atan2,round,min,max}=Math;
const degree=PI/180,offset=8*3600e3,dayms=86400e3,lat=22.268*degree,lon=113.584;
const pad=n=>String(n).padStart(2,'0');
const smooth=(a,b,x)=>{const u=max(0,min(1,(x-a)/(b-a)));return u*u*(3-2*u)};
const names=['自动','日间','夜间'];
function eph(g){
  return {
    correction:229.18*(.000075+.001868*cos(g)-.032077*sin(g)-.014615*cos(2*g)-.040849*sin(2*g))+4*lon-480,
    decl:.006918-.399912*cos(g)+.070257*sin(g)-.006758*cos(2*g)+.000907*sin(2*g)-.002697*cos(3*g)+.00148*sin(3*g)
  };
}
export function localLight(utc=Date.now(),mode=0){
  const local=new Date(utc+offset),y=local.getUTCFullYear(),m=local.getUTCMonth(),d=local.getUTCDate();
  const base=Date.UTC(y,0,1),midnight=Date.UTC(y,m,d);
  const doy=(midnight-base)/dayms,days=(Date.UTC(y+1,0,1)-base)/dayms;
  const noon=eph(2*PI*doy/days),decl=noon.decl;
  const mid=720-noon.correction;
  const crossing=el=>acos((sin(el*degree)-sin(lat)*sin(decl))/(cos(lat)*cos(decl)))/degree*4;
  const rise=mid-crossing(-.833),set=mid+crossing(-.833);
  const minNow=(+local-midnight)/60000;
  const minutes=mode?[0,720,1260][mode]:minNow;
  const e=eph(2*PI*(doy+minutes/1440-.5)/days),D=e.decl;
  const hour=(minutes+e.correction-720)*degree/4;
  const east=-cos(D)*sin(hour),north=cos(lat)*sin(D)-sin(lat)*cos(D)*cos(hour);
  const up=sin(lat)*sin(D)+cos(lat)*cos(D)*cos(hour);
  const alt=asin(max(-1,min(1,up)))/degree,bearing=(atan2(east,north)/degree+360)%360;
  const night=1-smooth(-7.3,1.9,alt),lamps=1-smooth(-4.2,3.8,alt);
  const glow=(1-smooth(1.7,17,alt))*smooth(-8.6,.02,alt);
  const fmt=f=>pad(Math.floor(f/60))+':'+pad(Math.floor(f)%60);
  const name=names[mode];
  const weather=alt<-7?'入夜':alt<-.833?(hour<0?'破晓':'暮色'):alt<10?(hour<0?'晨光':'夕照'):hour< -PI/24?'上午':hour<PI/9?'正午':'午后';
  return {mode,iso:y+'-'+pad(m+1)+'-'+pad(d),mins:minutes,now:fmt(minutes),sec:pad(Math.floor(minutes*60)%60),live:!mode,
    date:pad(m+1)+' 月 '+pad(d)+' 日',name,weather,sky:[east,up,-north],alt,bearing,night,lamps,glow,
    rise:fmt(round(rise)),set:fmt(round(set)),noon:fmt(round(mid))};
}
export function watch(){
  let mode=0,n=-1,light=null;
  function sample(){
    const t=Date.now();
    if(n!==Math.floor(t/1000)||light?.mode!==mode){
      n=Math.floor(t/1000);light=localLight(t,mode);
    }
    return light;
  }
  return {sample,select(i){mode=max(0,min(2,i|0));return sample()},next(){return this.select((mode+1)%3)}};
}
