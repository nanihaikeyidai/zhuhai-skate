import {T,V,clamp,smooth,mix,grid,mesh} from './geo.js';
async function asset(url){
  const res=await fetch(new URL(url,import.meta.url));
  if(!res.ok)throw Error('Missing '+url);
  return res;
}
const [source,heights]=await Promise.all([asset('./map/route.json'),asset('./map/heights.dat')]);
export const area=await source.json();
const dem=await new Response(heights.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
if(dem.byteLength!==area.width*area.rows*4)throw Error('Invalid terrain size');
export const surfaces=new DataView(dem);
const tracks=area.positions,w=area.width,h=area.rows;
export const hWalk=.17,edge=[10.14,18.04],spawn=12.42,tide=-3.6;
export const sunDir=V(1,.32,-.24).normalize(),island=V(area.marks.opera.xy[0],0,-area.marks.opera.xy[1]);
export const sMin=-72,sMax=Math.ceil(area.long/72)*72+72;
export const mainStart=area.junction-area.spur;
export const marks=area.marks;
const eng={gongbei:'GONGBEI',guanao:'BAY TERRACE',gardens:'RIHUA',qinghua:'QINGHUA',jiuzhou:'JIUZHOU BAY',shihua:'SHIHUA EAST',beach:'CITY BEACH',post:'LOVE POST OFFICE',cape:'HEADLAND',fisher:'FISHER GIRL',balcony:'CITY BALCONY',xianglu:'XIANGLU BAY',yeli:'YELI BRIDGE',opera:'OPERA VISTA',harbour:'XIANGZHOU PORT',museum:'ZHUHAI MUSEUM',haitian:'HAITIAN PARK',ridge:'QIYELING',meili:'MEILI BAY',fenghuang:'PHOENIX BAY',yinkeng:'YINKENG',dieshi:'DIESHI',jishan:'JISHAN',sysu:'SUN YAT-SEN UNIVERSITY',qianwan:'QIANWAN',gree:'GREE COAST',peninsula:'PENINSULA',station:'BAY PARK',tangjia:'TANGJIA BAY'};
export const places=Object.keys(marks).map(key=>({key,...marks[key],english:eng[key]}));
export let start=mainStart,finish=area.finish,stops=[],extended=false;
export function selectLine(long){
  extended=!!long;start=extended?0:mainStart;finish=extended?area.long:area.finish;
  stops=places.filter(p=>p.s>=start&&p.s<=finish+.001&&(extended||p.s>area.junction));
  if(!extended)stops.unshift({s:start,key:'beacon',name:'爱情灯塔',english:'LOVE LIGHTHOUSE'});
  stops[stops.length-1]={...stops.at(-1),s:finish};
}
selectLine(false);
export const onSpur=s=>!extended&&s<area.junction;
export const trailWidth=s=>onSpur(s)?mix(2.94,3.8,smooth(69,99,s-mainStart)):3.89;
export const inPlaza=s=>s>6530&&s<6718;
export function limits(s){
  if(!onSpur(s))return edge;
  const w=trailWidth(s),j=smooth(area.junction-25,area.junction,s);
  return [mix(spawn-w,edge[0],j),mix(spawn+w,edge[1],j)];
}
function sample(s,k){
  const r=clamp(s/area.step,0,tracks.length-1.00001),i=r|0;
  return mix(tracks[i][k],tracks[i+1][k],r-i);
}
export const ground=s=>sample(s,2)*.01+tide;
export const grade=s=>(ground(s+4)-ground(s-4))/8;
export const beach=s=>sample(s,4)*.01;
export const surf=s=>spawn+Math.max(7.7,sample(s,3)*.1);
export const urban=s=>sample(s,5)*.01;
export const park=s=>sample(s,6)*.01;
export function mapped(x,z){
  const gx=clamp((x-area.x0)/area.spacing,0,w-1.00001),gy=clamp((-z-area.y0)/area.spacing,0,h-1.00001);
  const a=gx|0,b=gy|0,px=a+w*b,u=gx-a,v=gy-b;
  const read=p=>surfaces.getInt16(p*4,true)*.1+tide;
  return mix(mix(read(px),read(px+1),u),mix(read(px+w),read(px+w+1),u),v);
}
function dirTable(points){
  const bearings=new Float64Array(points.length);
  for(let i=0;i<points.length;i++){
    const a=points[Math.max(0,i-1)],b=points[Math.min(i+1,points.length-1)];
    let y=Math.atan2(a[0]-b[0],b[1]-a[1]);
    if(i)y+=Math.round((bearings[i-1]-y)/(Math.PI*2))*Math.PI*2;
    bearings[i]=y;
  }
  return bearings;
}
const mainA=dirTable(tracks),pierA=dirTable(area.access);
const inc=area.spur/(area.access.length-1);
function heading(s,spur=false){
  const table=spur?pierA:mainA;
  const n=clamp(spur?(s-mainStart)/inc:s/area.step,0,table.length-1.00001);
  const i=n|0;
  return mix(table[i],table[i+1],n-i);
}
export const yaw=s=>heading(s);
export const F=s=>V(-Math.sin(yaw(s)),0,-Math.cos(yaw(s)));
export const R=s=>V(Math.cos(yaw(s)),0,-Math.sin(yaw(s)));
function xyz(s,u,h,spur){
  const path=spur?area.access:tracks,step=spur?inc:area.step;
  const n=(spur?s-mainStart:s)/step,i=clamp(Math.floor(n),0,path.length-2);
  const a=path[i],b=path[i+1],t=n-i,th=heading(s,spur);
  const y=spur?mix(0,ground(area.junction),clamp(n/(path.length-1))):mix(a[2],b[2],clamp(t))*.01+tide;
  return V(mix(a[0],b[0],t)*.01+Math.cos(th)*(u-spawn),y+h,
           -mix(a[1],b[1],t)*.01-Math.sin(th)*(u-spawn));
}
export const P=(s,u=0,h=0)=>xyz(s,u,h,false);
export const walkP=(s,u=spawn,h=0)=>xyz(s,u,h,onSpur(s));
export const walkYaw=s=>heading(s,onSpur(s));
export const walkF=s=>V(-Math.sin(walkYaw(s)),0,-Math.cos(walkYaw(s)));
export const walkR=s=>V(Math.cos(walkYaw(s)),0,-Math.sin(walkYaw(s)));
export function bend(s,span=1){
  const a=walkYaw(s-span),b=walkYaw(s+span);
  return Math.atan2(Math.sin(a-b),Math.cos(a-b))/(2*span);
}
export function localStation(q){return onSpur(q.travel)?area.junction-38:q.travel}
export function spurP(d,x=0,h=0){return xyz(mainStart+d,spawn+x,h,true)}
const val=(a,s,u)=>typeof a==='function'?a(s,u):a;
export function ribbon(parent,material,left,right,h,opts={}){
  if(opts.from===undefined&&opts.to===undefined){
    const result=[];
    for(let i=sMin;i<sMax;i+=288)result.push(ribbon(parent,material,left,right,h,{...opts,from:i,to:Math.min(i+288,sMax)}));
    return result;
  }
  const {from=sMin,to=sMax,step=1.7,across=1,scale=4,us=scale,vs=scale,flip=false,uv,color}=opts;
  // u: across, v: along the route. Right × forward gives up.
  const geo=grid(across,Math.ceil((to-from)/step),(u,v)=>{
    const s=mix(from,to,v),x=mix(val(left,s),val(right,s),u);
    return P(s,x,val(h,s,u));
  },{reverse:flip,uv:uv||((u,v)=>{
    const s=mix(from,to,v);
    return [u*(val(right,s)-val(left,s))/us,s/vs-Math.floor(from/vs)];
  }),color:color||(material.vertexColors?()=>new T.Color(0xffffff):null)});
  return mesh(parent,geo,material,V(),false,true);
}
export function fascia(parent,material,x,low,high,pointsEast=true,opts={}){
  if(opts.from===undefined&&opts.to===undefined){
    const walls=[];
    for(let i=sMin;i<sMax;i+=288)walls.push(fascia(parent,material,x,low,high,pointsEast,{...opts,from:i,to:Math.min(i+288,sMax)}));
    return walls;
  }
  return ribbon(parent,material,x,x,(s,u)=>mix(val(low,s),val(high,s),u),
    {...opts,flip:pointsEast,uv:(u,v)=>[mix(opts.from??sMin,opts.to??sMax,v)/(opts.scale||2),u]});
}
export function frame(s,u=0,height=0){
  const center=P(s,u,height),f=F(s),r=R(s);
  return (x=0,y=0,z=0)=>center.clone().addScaledVector(r,x).addScaledVector(f,-z).add(V(0,y));
}
