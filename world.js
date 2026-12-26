import {T,V} from './geo.js';
import {workshop} from './skater.js';
import {botany} from './botany.js';
import {streetLife} from './traffic.js';
import {bayLife} from './bay.js';
import {city} from './architecture.js';
import {shore} from './landscape.js';
import {localSights} from './civic.js';
import {lighthouse} from './beacon.js';
import {fisher,theatre} from './landmarks.js';
import {P,F,finish,hWalk,yaw} from './route.js';
export async function buildCoast({scene,batch,m,phase,compact}){
  await phase('雕刻海岸与远山');
  const terrain=shore(scene,batch,m,compact);
  const monuments=localSights(scene,m);
  const sculpture=fisher(scene,m),opera=theatre(scene,m),beacon=lighthouse(scene,m,batch);
  await phase('生成林荫和棕榈');
  const wind=botany(scene,batch,m,compact);
  await phase('布置骑楼与沿街商铺');
  const blocks=city(scene,batch,m),beach=bayLife(scene,batch,m);
  await phase('调整板面与服装');
  const makeRider=workshop(m),rider=makeRider(scene);
  const activity=streetLife(scene,m,makeRider);
  return {update(q,camera,dt,message,light){
    terrain(camera);wind(q.elapsed);blocks(light);beach(q.elapsed,camera,q,light);
    monuments(light,camera);sculpture(light);opera(light,q.elapsed);beacon(light,q.elapsed);
    rider.pose(q,light.night);return activity(q,message,light);
  },report:()=>rider.info,framing(camera){
    // On-demand sample of projected vertices, never part of the render loop.
    const vp=new T.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
    const mp=new T.Matrix4(),p=V(),bounds=new T.Box3();
    rider.root.traverse(o=>{
      if(!o.isMesh)return;
      mp.multiplyMatrices(vp,o.matrixWorld);
      const a=o.geometry.attributes.position;
      for(let i=0;i<a.count;i++){
        p.fromBufferAttribute(a,i).applyMatrix4(mp);
        bounds.expandByPoint(p);
      }
    });
    const {min,max}=bounds;
    return [min.x*.5+.5,.5-max.y*.5,max.x*.5+.5,.5-min.y*.5].map(x=>+x.toFixed(4));
  }};
}
