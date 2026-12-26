import {walkP,walkF,walkR,P,spawn,stops,start,finish,onSpur,area,mainStart} from './route.js';
import {PI,TAU,sin,cos,min,max,clamp} from './geo.js';
// Course-up chart. Render the sampled track and locally cropped coastline
// in the same projected metres. Heading is independent of camera orbit.
const outlines=[];
for(const line of area.coastlines){
  for(let n=0;n<line.length;n+=39){
    const chain=line.slice(n,n+40);if(chain.length<2)continue;
    const px=chain.map(a=>a[0]),py=chain.map(a=>a[1]);
    outlines.push({chain,x0:min(...px),x1:max(...px),y0:min(...py),y1:max(...py)});
  }
}
export function drawMap(g,q){
  const pos=walkP(q.travel,q.off),f=walkF(q.travel).multiplyScalar(q.dir),r=walkR(q.travel).multiplyScalar(q.dir);
  const pier=onSpur(q.travel),scale=pier?1.09:.48,w=268;
  const xy=(x,z)=>[w/2+((x-pos.x)*r.x+(z-pos.z)*r.z)*scale,168-((x-pos.x)*f.x+(z-pos.z)*f.z)*scale];
  g.clearRect(0,0,w,w);g.save();
  g.beginPath();g.arc(w*.5,w*.5,130,0,TAU);g.clip();
  g.fillStyle='rgba(12,40,47,.68)';g.fillRect(0,0,w,w);
  g.lineJoin=g.lineCap='round';
  g.lineWidth=1.5;g.strokeStyle='rgba(165,218,216,.2)';
  for(let x=14;x<268;x+=48){
    g.beginPath();g.moveTo(x,0);g.lineTo(x,w);g.moveTo(0,x);g.lineTo(w,x);g.stroke();
  }
  g.lineWidth=3.6;g.strokeStyle='#8fd7d3b0';
  for(const {chain,x0,x1,y0,y1} of outlines){
    if(x1<pos.x-440||x0>pos.x+440||y1<-pos.z-440||y0>-pos.z+440)continue;
    g.beginPath();for(const [x,y] of chain)g.lineTo(...xy(x,-y));g.stroke();
  }
  const route=(a,b,color,width)=>{
    g.strokeStyle=color;g.lineWidth=width;g.beginPath();
    for(let s=a;s<b;s+=pier?1.6:4){
      const p=walkP(s,spawn);g.lineTo(...xy(p.x,p.z));
    }
    const p=walkP(b,spawn);g.lineTo(...xy(p.x,p.z));g.stroke();
  };
  const low=max(start,q.travel-455),high=min(finish,q.travel+455);
  route(low,high,'#172d33',14);route(low,high,'#f9f8ed',6);
  route(q.dir>0?low:q.travel,q.dir>0?q.travel:high,'#e4ad55',6);
  for(const stop of stops){
    if(stop.s<low||stop.s>high)continue;
    const p=walkP(stop.s);g.fillStyle='#ffdc96';g.beginPath();g.arc(...xy(p.x,p.z),7,0,TAU);g.fill();
  }
  g.beginPath();g.moveTo(w/2,146);g.lineTo(150,181);g.lineTo(134,175);g.lineTo(118,181);g.closePath();
  g.strokeStyle='#0f2729';g.lineWidth=5;g.stroke();g.fillStyle='#ffce79';g.fill();
  g.textAlign='center';g.textBaseline='middle';g.font='600 21px Arial';
  g.fillStyle='#fffef5';g.fillText('N',134-r.z*105,134+f.z*105);
  g.lineWidth=3;g.strokeStyle='#fff8e753';g.beginPath();g.arc(134,134,128,0,TAU);g.stroke();g.restore();
}
