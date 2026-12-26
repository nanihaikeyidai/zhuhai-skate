import {T,V,C,Y,PI,TAU,sin,cos,pow,abs,exp,max,min,sqrt,mix,smooth,clamp,rng,mesh,grid,group,mat,Forge,box,cyl,loft,mid,align,canvas,texture,transform} from './geo.js';
import {P,R,F,frame,surf,tide,beach,ribbon,sMin,sMax,island,yaw,sunDir,area,surfaces,mapped,ground,park,urban,marks,inPlaza} from './route.js';

function bit(x,y){
  const i=Math.imul(x,1588635695)^Math.imul(y,1117695901);
  return ((Math.imul(i^(i>>>12),45176191)>>>0)/2147483648)-1;
}
function n(x,y){
  const i=Math.floor(x),j=Math.floor(y);
  const u=smooth(0,1,x-i),v=smooth(0,1,y-j);
  return mix(mix(bit(i,j),bit(i+1,j),u),mix(bit(i,j+1),bit(i+1,j+1),u),v);
}
function mass(x,z){
  let f=0,w=.62;
  for(let j=0;j<6;j++){
    f+=w*n(x,z);
    const a=x*1.712+z*1.121;
    z=z*1.72-x*1.153+13.41;x=a+46.14;w*=.51;
  }
  return f;
}
export function reflect(g){g.traverse(o=>{if(o.isMesh)o.layers.enable(3)});return g}
function weatheredStone(seed){
  const geo=new T.DodecahedronGeometry(1,2),p=geo.attributes.position;
  const colors=[],v=V();
  const map=new Map();
  for(let i=0;i<p.count;i++){
    v.fromBufferAttribute(p,i);
    const k=mass(v.x*1.06+seed,v.z*1.83+v.y*1.15);
    const a=.99+.19*k+.057*sin(v.z*5+seed+v.y*5)+.018*sin(v.x*21+v.y*6);
    v.multiplyScalar(a);
    v.y=(Math.sign(v.y)*pow(abs(v.y),.8)+.23*v.x)*.81;
    v.x+=.11*v.y;
    p.setXYZ(i,v.x,v.y,v.z);
    const tint=clamp(.67+v.y*.45+k*.17,.19,1.3);
    colors.push(tint,tint*.974,tint*.956);
  }
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  geo.computeVertexNormals();return geo;
}
/** Fixed world coordinates in metres, elevation from 1 arcsecond gridded samples.
 * Only allocate mesh buffers for nearby cells. An LRU avoids blocking on reentry.
 * The outer row reads the adjacent cell's heights for continuous normals. */
// Mid-distance evergreen canopy. The underlying DEM is continuous. Each
// patch streams its own horizon silhouettes independently of nearby avenue
// trees. Exclude the playable corridor and authored buildings at source.
function woodland(scene,m,compact){
  const {width:w,rows:h,x0,y0,spacing}=area,occupied=new Uint8Array(w*h);
  const omit=(x,y,n)=>{
    const i=Math.round((x-x0)/spacing),j=Math.round((y-y0)/spacing);
    for(let b=-n;b<=n;b++)for(let a=-n;a<=n;a++)
      if(a*a+b*b<=n*n+1)occupied[(j+b)*w+i+a]=1;
  };
  for(let k=0;k<area.positions.length;k+=4){
    const [x,y]=area.positions[k];omit(x*.01,y*.01,3);
  }
  for(const [x,y] of area.access)omit(x*.01,y*.01,2);
  for(const [x,y,h,w,d] of area.buildings)omit(x,y,min(6,Math.ceil(max(w,d)/22)));
  for(const [key,r] of [['museum',9],['fisher',6],['opera',12],['balcony',6]])omit(...marks[key].xy,r);
  const r=rng(7148),image=canvas(256,256,(c,w,h)=>{
    const dot=(x,y,a,b,color)=>{
      c.fillStyle=color;c.beginPath();c.ellipse(x,y,a,b,0,0,TAU);c.fill();
    };
    c.fillStyle='#827a63';c.fillRect(124,113,8,145);
    for(let i=0;i<78;i++){
      const a=i*2.399963,D=r(.0,1.0),x=126+87*D*cos(a),y=112+75*D*sin(a);
      const n=r(18,39),value=Math.round(r(93,187)+.29*(112-y));
      dot(x,y,n,n*.92,'rgb('+value+','+value+','+~~(value*.85)+')');
      for(let j=0;j<52;j++){
        const a=j*2.39996,d=r(.47,1.21)*n,u=x+cos(a)*d,v=y+sin(a)*d;
        const t=Math.floor(value*.9+r(-7,33)-.76*(v-y)),e=r(1.33,4.87);
        dot(u,v,e,e*r(.79,1.42),'rgb('+t+','+~~(t*1.05)+','+~~(t*.963)+')');
      }
    }
  });
  const crowns=new Forge();
  for(let i=0;i<3;i++){
    const a=PI*i/3;
    const g=grid(2,2,(u,v)=>V(u-.5,v-.21,.182*sin(u*PI)*sin(v*PI)),{
      color:(u,v)=>C('#fffdec').multiplyScalar(.32+v*.93)
    });
    const normals=g.attributes.normal;
    for(let j=0;j<9;j++){
      const n=V((j%3-1)*.52,.62+Math.floor(j/3)*.33,.68).normalize();
      normals.setXYZ(j,n.x,n.y,n.z);
    }
    crowns.add(g,0xffffff,V(),V(1,.964,1),a);
  }
  const geo=crowns.build();
  const leaf=mat('#ecffe6',.91,{vertexColors:true,side:T.DoubleSide,map:texture(image),alphaTest:.39,alphaToCoverage:!compact});
  // Both faces receive sky light, the trunk never shows a cut-out black back.
  leaf.onBeforeCompile=s=>{
    s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_begin>',`
      #include <normal_fragment_begin>
      normal*=faceDirection;
    `);
  };
  const fills=['#709245','#547446','#6c8139','#667d40','#455e36','#527846'].map(C);
  return (l,t,right,bottom)=>{
    const random=rng(47211+l*713+t*81331),stuff=[];
    const stride=compact?2:1;
    for(let j=t;j<bottom;j+=stride)for(let i=l;i<right;i+=stride){
      const offset=4*(i+j*w),flags=surfaces.getUint8(offset+3);
      if(occupied[i+j*w]||flags&1||surfaces.getInt8(offset+2)<7)continue;
      const H=surfaces.getInt16(offset,true)*.1;
      const park=flags&2,forest=smooth(7.5,31,H);
      // Young, scattered woodland behind the north foreshore.
      const flats=y0+j*spacing>9750&&x0+i*spacing>250&&!park&&H<8;
      if(H<(flats?1.88:2.8)||(!park&&H<8&&!flats))continue;
      const density=flats?.18+n(i*.087,j*.087)*.47:.36+n(i*.14,j*.14)*.59+forest*.45+(park?.1:0);
      if(random()>density)continue;
      const x=x0+(i+random(-.43,.43))*spacing,z=-y0-(j+random(-.44,.44))*spacing;
      const y=mapped(x,z);
      const height=random(5.5,10.6)+forest*random(.1,2.1);
      const cover=height*random(.81,1.42)*(compact?1.52:1.04);
      const tint=random.pick(fills).clone().multiplyScalar(random(.69,1.21));
      stuff.push([x,y,z,cover,height,tint]);
    }
    if(!stuff.length)return null;
    const forest=new T.InstancedMesh(geo,leaf,stuff.length);
    let id=0;
    for(const [x,y,z,size,hue,tint]of stuff){
      forest.setMatrixAt(id,transform(V(x,y-.8,z),V(size,hue*1.22,size),random(0,PI)));
      forest.setColorAt(id,tint);id++;
    }
    forest.computeBoundingSphere();forest.name='山林';scene.add(forest);
    return forest;
  };
}

function relief(scene,m,compact){
  const grow=woodland(scene,m,compact);
  const {width:w,rows:h,x0,y0,spacing}=area;
  const cells=new Map(),paint=mat(0xffffff,.965,{vertexColors:true,normalMap:m.rock.normalMap,normalScale:new T.Vector2(.47,.47)});
  paint.onBeforeCompile=s=>{
    s.uniforms.patchiness={value:m.field};
    s.fragmentShader='uniform sampler2D patchiness;\n'+s.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      vec3 patch1=texture2D(patchiness,vNormalMapUv*.213).rgb-.5;
      vec3 patch2=texture2D(patchiness,vNormalMapUv*.0532).rgb-.5;
      vec3 patch3=texture2D(patchiness,vNormalMapUv*.785).rgb-.5;
      float shade=dot(patch1,vec3(.69,.48,.12))+dot(patch2,vec3(.73,.53,.27))+patch3.r*.49;
      diffuseColor.rgb*=clamp(vec3(.842+shade)+.34*patch1.bgr,vec3(.46),vec3(1.37));
    `);
  };
  const palette=['#3c5635','#557342','#6e804b','#536745','#7b8364','#bdaa87','#967e62'].map(C);
  const fx=marks.fisher.xy[0],fy=marks.fisher.xy[1];
  const height=(i,j)=>{
    const H=surfaces.getInt16(4*(clamp(j,0,h-1)*w+clamp(i,0,w-1)),true)*.1;
    // The global DEM folds the statue and its small rocks into two tall,
    // flat cells. Use the actual model here, and keep the coastline beyond.
    const dx=x0+i*spacing-fx,dy=y0+j*spacing-fy;
    if(H<-.5||abs(dx)>60||abs(dy)>64)return H;
    const d=sqrt((dx-.15*dy)**2+dy*dy*.81);
    return mix(min(H,-.78),H,smooth(38,57,d));
  };
  const a=48,size=a*spacing,bounds=compact?2875:4015;
  let pass=0,cx=null,cz=null;
  function build(x,y){
    const l=x*a,t=y*a,r=min(w-1,l+a),b=min(h-1,t+a);
    if(l<0||t<0||l>=r||t>=b)return null;
    const nx=r-l+1,ny=b-t+1,nv=nx*ny;
    let highest=-1e3;
    for(let j=t;j<=b;j++)for(let i=l;i<=r;i++)highest=max(highest,height(i,j));
    if(highest<-.1)return null;
    const pos=new Float32Array(3*nv),uv=new Float32Array(2*nv),col=new Float32Array(3*nv);
    const indices=[],normals=new Float32Array(3*nv),up=V();
    for(let j=t;j<=b;j++)for(let i=l;i<=r;i++){
      const k=(i-l)+nx*(j-t),offset=4*(i+j*w),q=surfaces.getUint8(offset+3);
      let H=height(i,j);
      const x=x0+i*spacing,z=-y0-j*spacing;
      const rough=bit(i,j),patch=n(i*.18,j*.18);
      const high=smooth(7,44,H),isPark=(q&2)>0,shore=surfaces.getInt8(offset+2)*1.5;
      const hshift=(.73*patch+.46*rough)*high*2.7;
      pos.set([x,H+tide+hshift,z],k*3);
      const dx=height(i-1,j)-height(i+1,j),dz=height(i,j+1)-height(i,j-1);
      up.set(dx+rough*high*3,spacing*2,dz+patch*3*high).normalize().toArray(normals,3*k);
      let tone=palette[3].clone().lerp(palette[1],clamp(.37+patch*.82+rough*.203));
      tone.lerp(palette[0],high*.64);
      if(!isPark)tone.lerp(palette[4],(1-high)*.48);
      if(q&1)tone.copy(palette[5]);
      else if(shore<15)tone.lerp(palette[6],smooth(15,1,shore)*.84);
      if(up.y<.79)tone.lerp(palette[4],smooth(.81,.47,up.y));
      tone.multiplyScalar((.921+.23*patch+.195*rough)*mix(.58,1,smooth(.05,2.4,H))).toArray(col,3*k);
      uv.set([x/13,z/13],k*2);
      if(i<r&&j<b&&(H>-.1||height(i+1,j)>-.1||height(i,j+1)>-.1||height(i+1,j+1)>-.1))
        indices.push(k,k+1,k+nx,k+nx,k+1,k+nx+1);
    }
    const geo=new T.BufferGeometry();
    for(const [name,data,n] of [['position',pos,3],['uv',uv,2],['normal',normals,3],['color',col,3]])
      geo.setAttribute(name,new T.BufferAttribute(data,n));
    geo.setIndex(indices);geo.computeBoundingSphere();
    const patch=mesh(scene,geo,paint,V(),false,true);patch.layers.enable(3);
    return patch;
  }
  return camera=>{
    const p=camera.position;
    const x=Math.floor((p.x-x0)/size),z=Math.floor((-p.z-y0)/size);
    if(cx===x&&cz===z)return;
    cx=x;cz=z;pass++;
    const reach=Math.ceil(bounds/size);
    for(let j=z-reach;j<=z+reach;j++)for(let i=x-reach;i<=x+reach;i++){
      if((i-x)**2+(j-z)**2>reach*reach)continue;
      const key=j*1024+i;
      if(!cells.has(key))cells.set(key,{o:build(i,j)});
      const info=cells.get(key);info.frame=pass;
      if(info.o){
        info.o.visible=true;
        const show=(i-x)**2+(j-z)**2<=(compact?4:9);
        if(show&&info.trees===undefined)info.trees=grow(i*a,j*a,min(w-1,(i+1)*a),min(h-1,(j+1)*a));
        if(info.trees)info.trees.visible=show;
        if(!show&&info.trees){scene.remove(info.trees);info.trees.dispose();info.trees=undefined}
      }
    }
    for(const [key,info] of cells){
      if(info.o&&info.frame<pass)info.o.visible=false;
      if(info.trees&&info.frame<pass){scene.remove(info.trees);info.trees.dispose();info.trees=undefined}
      if(info.frame<pass-2){
        if(info.o){scene.remove(info.o);info.o.geometry.dispose()}
        cells.delete(key);
      }
    }
  };
}
export function shore(scene,batch,m,compact){
  const r=rng(816),stones=[7,32,69,101,151].map(weatheredStone);
  const land=group(scene),update=relief(scene,m,compact);
  // Raised seawall, a strip of planted embankment, and only those
  // stretches of sand backed by a beach polygon. Stationing never resets.
  const width=s=>max(1.7,min(131,surf(s)-19.05));
  const extent=s=>mix(min(16.5,width(s)),width(s),smooth(.011,.082,beach(s)));
  for(let t=sMin;t<sMax;t+=144){
    const last=min(sMax,t+144);
    let sandy=false;
    for(let s=t;s<=last;s+=2)if(beach(s)>.008)sandy=true;
    const geo=grid(sandy?18:6,Math.ceil((last-t)/2.8),(u,v)=>{
      const s=mix(t,last,v),w=extent(s),x=19+u*(w+3.4),a=(x-19)/w;
      const rough=.064*sin(s*.17+x*.45)+.074*sin(s*.075)+n(x*.41,s*.27)*.053;
      const hBeach=tide+(1-a)*(1.73+.147*sin(s*.014))+rough*sin(PI*clamp(a));
      const q=P(s,x),H=mapped(q.x,q.z);
      const bed=min(-.065+ground(s),max(tide-.45,H-.2));
      const hWild=mix(ground(s)-.298,bed,smooth(.044,.908,a))+.072*rough;
      q.y=mix(hWild,hBeach,smooth(.006,.069,beach(s)));return q;
    },{uv:(u,v,i,j,p)=>[p.x*.205,p.z*.205],
      color:(u,v,i,j,p)=>{
        const wet=smooth(.42,.024,p.y-tide+.046*sin(p.z*1.07));
        const grit=C('#fff9ed').lerp(C('#a59379'),wet).multiplyScalar(.99+r(-.027,.027));
        return sandy?C('#617137').lerp(grit,smooth(.013,.58,beach(mix(t,last,v)))):C('#f2efe9');
      }});
    const groundStrip=mesh(land,geo,sandy?m.sand:m.turf,V(),false,true);groundStrip.layers.enable(3);
  }
  for(let s=sMin;s<sMax;s+=r(1.06,2.73)){
    const fringe=1-beach(s),count=fringe>.52&&surf(s)<39?3:beach(s)>.75?r()<.08?1:0:r()<.42?1:0;
    for(let i=0;i<count;i++){
      const size=r(.32,.93)+fringe*r(.18,1.08),x=max(19.22+1.4*size,r(19.35,20.11+fringe*7));
      const t=clamp((x-19)/width(s)),q=P(s,x);
      q.y=tide+(1-t)*1.36-.4*size;
      if(fringe>.6)q.y=mix(ground(s)-.43,mapped(q.x,q.z),smooth(.033,.93,t))-.31*size;
      if(q.y<tide-size)q.y=tide-.39*size;
      batch.add(r.pick(stones),m.rock,q,V(size*r(.74,1.38),size*r(.64,1.3),size*r(.9,1.7)),r(0,TAU),
          r.pick(['#d6d3c8','#f0e5cc','#e6dfd1','#fffafa','#cad0c4']),true,164);
    }
    if(!inPlaza(s)&&surf(s)<34&&fringe>.7&&r()<.21){
      const size=r(.52,1.8),q=P(s,r(29,48));q.y=tide-.22;
      batch.add(r.pick(stones),m.rock,q,V(size*1.2,size*r(.36,.88),size),r(-2,2),'#aba493',false,287);
    }
  }
  // Granite on the cut under the hillside. Omit the built-up stretches.
  for(let s=sMin;s<sMax;s+=r(3.2,9.3)){
    if(park(s)<.37&&urban(s)>.13)continue;
    const x=r(-32,-22),a=r(1.6,5.1),q=P(s,x);
    q.y=max(q.y-.45,mapped(q.x,q.z)-.4);
    if(s<6880||s>7940)if(mapped(q.x,q.z)-q.y<.6&&r()<.72)continue;
    batch.add(r.pick(stones),m.rock,q,V(a,.96*a,a*1.38),r(-PI,PI),'#d0cfc6',true,233);
  }
  return update;
}
