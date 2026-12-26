import {T,V,C,Y,PI,TAU,sin,cos,sqrt,pow,abs,exp,min,max,mix,smooth,clamp,rng,grid,mesh,group,mat,Forge,box,cyl,mid,align,canvas,texture} from './geo.js';
import {P,F,R,marks,yaw,frame,hWalk,tide,ground,mapped} from './route.js';
import {reflect} from './landscape.js';

// Local x is WGS84 east, z is negative north. The control points are a
// simplified subset of the mapped skywalk (OSM 1032472545, 1389924520).
// Section profiles, heights, stairs, kiosks and floodlighting are illustrative.
function balcony(scene,m){
  const centre=V(-981,0,-710),site=group(scene,centre);
  site.name='城市阳台 · 跨路天桥';
  const base=new Forge(),glazing=new Forge(),warm=new Forge(),ice=new Forge(),deck=new Forge();
  const stone='#dddace',ivory='#f7f5e7',dark='#4c6066',gold='#e6bf89',green='#63775c';
  const axis=(x,y,n)=>V(x,y,-n).sub(centre),rngB=rng(6132);
  const path=[
    [-1028,7.36,661],[-1016,7.38,668],[-1009,7.48,680],[-1007,7.61,694],[-1005,7.81,713],
    [-1001,7.9,714],[-992,7.93,709],[-984,8,705],[-977,8,704.9],[-970,8,705.6],[-962,7.99,707.3],
    [-954,7.95,710.4],[-950.4,7.93,715.2],[-952,7.92,720.6],[-967,7.91,732.1],
    [-973,7.9,736.3],[-977,7.85,735.8],[-980,7.76,731.2],[-979,7.67,726],[-976,7.64,715.2]
  ].map(d=>axis(...d));
  const curve=new T.CatmullRomCurve3(path,false,'centripetal');
  const use=(f,x=0,h=0)=>{
    const p=curve.getPointAt(f),n=curve.getTangentAt(f);
    return p.addScaledVector(V(-n.z,0,n.x).normalize(),x).add(V(0,h,0));
  };
  // Broad white edge, dark shadow joint and continuous underside.
  const steps=162,pieces=[
    [-2.64,0,2.64,0,'#a39484'],[2.64,0,2.73,-.17,ivory],[2.73,-.17,2.61,-.5,ivory],
    [2.61,-.5,2.53,-.57,'#405353'],[2.53,-.57,2.34,-.72,stone],[2.34,-.72,1.66,-.91,stone],
    [1.66,-.91,-1.66,-.91,'#b3b4ab'],[-1.66,-.91,-2.34,-.72,stone],[-2.34,-.72,-2.53,-.57,stone],
    [-2.53,-.57,-2.61,-.5,'#405353'],[-2.61,-.5,-2.73,-.17,ivory],[-2.73,-.17,-2.64,0,ivory]
  ];
  for(const [x,a,u,b,color]of pieces)deck.add(grid(1,steps,(k,t)=>use(t,mix(x,u,k),mix(a,b,k))),color);
  for(const i of [-1,1]){
    for(const [x,y,radius,hue,builder]of [[2.55,1.15,.049,ivory,base],[2.51,.116,.061,dark,base],
      [2.52,.98,.014,ivory,base],[2.55,.18,.027,gold,warm],[2.615,-.49,.044,'#c7ebff',ice]]){
      const ps=Array.from({length:steps+1},(_,j)=>use(j/steps,x*i,y));
      builder.curve(ps,radius,hue,6,steps*2);
    }
    glazing.add(grid(1,steps,(k,t)=>use(t,2.5*i,.11+.97*k)),'#9cc6c6');
    for(let j=0;j<=81;j++){
      const a=use(j/81,2.53*i,.017);
      base.rod(a,a.clone().add(V(0,1.142,0)),.047,dark);
    }
  }
  for(const [x,y,n]of [[-1012,7.45,674],[-1007,7.6,696],[-1003,7.87,713],[-953,7.92,711.5],[-953,7.92,721.4],[-974,7.82,735.6]]){
    const foot=axis(x,-4.75,n),cap=axis(x,y-.88,n);
    base.rod(foot,cap,.633,'#cbccbd');
    base.add(new T.CylinderGeometry(1.48,.61,1.75,28),stone,cap.clone().add(V(0,-.725,0)));
    warm.add(new T.CylinderGeometry(.658,.66,.099,28),ivory,cap.clone().add(V(0,-1.85,0)));
  }
  // An accessible lift and a low, planted observation platform on the beach.
  const lift=axis(-963,0,718);
  function disk(b,p,h,rx,rz,H,color,n=50){
    b.add(new T.CylinderGeometry(1,1.001,H,n),color,p.clone().add(V(0,h,0)),V(rx,1,rz));
  }
  disk(base,lift,3.8,2.8,2.8,15.2,dark);
  disk(glazing,lift,4.9,2.88,2.88,12.2,'#69acb7');
  for(let i=0;i<16;i++){
    const a=TAU*i/16;
    base.block(lift.clone().add(V(2.91*sin(a),5.03,2.91*cos(a))),V(.078,11.86,.079),ivory,a);
  }
  for(const h of [1.46,7.88,10.96,11.54])disk(base,lift,h,3.14,3.14,.245,stone);
  disk(ice,lift,11.29,3.074,3.074,.12,'#8de1eb');
  disk(base,lift,11.71,5.7,5.7,.45,ivory);
  disk(base,lift,7.46,7.6,7.9,.84,stone);
  disk(deck,lift,7.92,7.51,7.89,.081,'#ac9273');
  for(const [i,s]of [[0,-1],[1,1]]){
    const p=lift.clone().add(V(6.31,7.98,2.551*s));
    for(let j=0;j<59;j++){
      const c=p.clone().add(V(.298*j,-j*.186,0));
      base.block(c,V(.332,.237,2.76),j%2?'#b8b2a1':'#c3c0af');
      if(j%6===0)base.rod(c.clone().add(V(0,0,s*1.26)),c.clone().add(V(0,1.05,s*1.26)),.035,dark);
    }
    const a=p.clone().add(V(0,1.05,s*1.26)),b=a.clone().add(V(17.284,-10.79,0));
    base.rod(a,b,.055,ivory);warm.rod(a.clone().add(V(0,-.129,0)),b.clone().add(V(0,-.129,0)),.032,gold);
    base.block(p.clone().add(V(8.643,-5.7,0)),V(20.64,.434,2.8),stone,V(0,0,-.558));
    for(let k=0;k<2;k++){
      const point=p.clone().add(V(5.1+7*k,-3.56-4.35*k,0));
      base.rod(point.clone().setY(-4.81),point,.413,stone);
    }
  }
  for(let i=0;i<32;i++){
    const a=i/32*TAU;
    const p=lift.clone().add(V(6.23*sin(a),8.61,6.34*cos(a)));
    if(Math.abs(p.z-lift.z)<4||Math.abs(p.x-lift.x)<4)continue;
    base.add(new T.IcosahedronGeometry(1,1),'#667547',p,V(1.45,.917,1.42));
  }
  const plaza=axis(-1027,0,688);
  for(const [x,n,w,d,H]of [[0,0,21,32,7.36],[-22,31,24,32,12.9],[-28,-22,35,27,15.4]]){
    const p=plaza.clone().add(V(x,0,-n));
    disk(base,p,H*.39-1,w-.81,d-.81,H+4.4,'#485952',72);
    disk(base,p,H-.615,w,d,1.19,ivory,72);
    disk(ice,p,H-.975,w+.035,d+.035,.075,'#b2e8fc',72);
    disk(base,p,H+.055,w-.56,d-.56,.169,'#788647',72);
    for(let i=0;i<75;i++){
      const a=TAU*i/75;
      const p1=p.clone().add(V((w-.65)*sin(a),H*.5-.38,(d-.65)*cos(a)));
      base.block(p1,V(.181,H+.273,.195),stone,a);
      if(i%4===0)warm.block(p1.clone().add(V(0,H*.5-1.6,0)),V(.28,.11,.29),ivory,a);
    }
  }
  // Angled ribs on the roof of the pedestrian gallery.
  for(let i=0;i<41;i++){
    const a=i/40*PI*.97+.08;
    const p=plaza.clone().add(V(18.9*sin(a),7.39,29*cos(a)));
    const q=p.clone().add(V(-.9*sin(a),3.7,-.9*cos(a)));
    base.rod(p,q,.076,ivory);
    base.rod(q.clone().add(V(sin(a)*1.3,0,cos(a)*1.3)),q.clone().add(V(-6.48*sin(a),.25,-6.48*cos(a))),.107,stone);
  }
  for(let i=0;i<69;i++){
    const a=rngB(-1.4,1.02),s=rngB(.44,1.15),p=plaza.clone().add(V(20*cos(a),8.36,29*sin(a)));
    base.add(new T.DodecahedronGeometry(1,0),rngB.pick(['#668135','#687a39','#a17462']),p,V(s,s*.7,s),a);
  }
  const clear=mat('#dbf2ef',.167,{vertexColors:true,metalness:.27,transparent:true,opacity:.468,depthWrite:false,side:T.DoubleSide});
  const amber=mat('#faf6d3',.52,{vertexColors:true,emissive:'#ffbc70',emissiveIntensity:0});
  const mint=mat('#d6eff2',.44,{vertexColors:true,emissive:'#94edfd',emissiveIntensity:0});
  base.mount(site,m.paint);deck.mount(site,m.flat);glazing.mount(site,clear,V(),false,false);
  warm.mount(site,amber,V(),false,false);ice.mount(site,mint,V(),false,false);
  reflect(site);
  return (light,camera)=>{
    site.visible=site.position.distanceToSquared(camera.position)<1540**2;
    amber.emissiveIntensity=light.lamps*2.9;
    mint.emissiveIntensity=light.lamps*2.49;
  };
}

// The museum's main block follows the public footprint at the eastern wing
// of the complex. Alternate recessed glazing and cantilevered solid volumes.
function museum(scene,m){
  const origin=marks.museum.xy;
  const root=group(scene,V(origin[0],mapped(origin[0],-origin[1])-.16,-origin[1]));
  root.name='珠海博物馆 · 双馆';
  const outer=new Forge(),lit=new Forge(),interior=new Forge();
  const wall='#e9e9df',grey='#bfc0b6',iron='#3f525a',shadow='#797c73';
  const panel=mat('#f3f5f0',.87,{vertexColors:true,normalMap:m.kerb.normalMap,normalScale:new T.Vector2(.055,.055)});
  const room=mat('#41616b',.21,{vertexColors:true,emissive:'#ffbc70',emissiveIntensity:0,metalness:.53});
  const edge=mat('#eefcf6',.4,{vertexColors:true,emissive:'#fff0cd',emissiveIntensity:0});
  outer.block(V(9,-1.25,-42),V(182,2.4,224),grey);
  outer.block(V(-4,1.56,6),V(123,3.8,56),iron);
  function offsetBlock(f,c,size,drift,colour){
    const g=new T.BoxGeometry(1,1,1,3,1,3),v=g.attributes.position;
    for(let i=0;i<v.count;i++){
      const delta=v.getZ(i)>.12?(v.getZ(i)-.12)/.38*drift:0;
      v.setX(i,v.getX(i)*size.x+delta);v.setY(i,v.getY(i)*size.y);v.setZ(i,v.getZ(i)*size.z);
    }
    g.computeVertexNormals();f.add(g,colour,c);
  }
  function louvre(x,z,width,y,H,angle=0){
    for(let j=0;j<=width/1.53;j++){
      const at=-width*.5+1.53*j;
      const p=V(x+at*sin(angle),y,z+at*cos(angle));
      outer.block(p,V(.17,H,.093),grey,angle);
      if(j%5===1)lit.block(p.clone().add(V(.086,0,0)),V(.11,H*.74,.07),wall,angle);
    }
  }
  outer.block(V(-12,10.64,6),V(110,16.75,54),grey);
  offsetBlock(outer,V(-11,24.45,8),V(116,12.41,59),6.2,wall);
  interior.block(V(43.7,12,6),V(9,17.4,49),0xffffff);
  louvre(48.34,6,49,12,17.6);
  outer.block(V(43.56,9.3,1.6),V(16,7.1,77),wall);
  for(let i=0;i<48;i++)outer.block(V(51.639,9.4,-36+1.564*i),V(.143,6.6,.02),grey);
  lit.block(V(50,5.72,1.6),V(3,.085,76),wall);
  outer.block(V(41,2.7,-47),V(36,5.6,100),iron);
  outer.block(V(43,7.93,-51),V(40,6.9,106),wall);
  interior.block(V(48,13.2,-52),V(16,3.6,98),0xffffff);
  outer.block(V(43,18.3,-50),V(39,6.8,100),grey);
  for(let i=0;i<4;i++){
    const x=52+(i%2?1.8:0),y=4.66+i*10.15,z=-108+i*.43;
    offsetBlock(interior,V(x,y-2.52,z),V(48,6.92,44),3,0xffffff);
    offsetBlock(outer,V(x,y+3.26,z),V(56,7.07,52),i%2?6.81:4.55,wall);
    offsetBlock(outer,V(x,y-.296,z),V(55,.174,51),i%2?6.81:4.55,shadow);
    lit.block(V(x+27.1,y-.407,z-6),V(1,.123,36),wall);
    louvre(x+24.15,z-5,30,y-2.037,3.41);
  }
  for(let i=0;i<12;i++){
    const z=4+i*2.67;
    outer.block(V(56,2.8,z),V(.43,5.7,.404),grey);
    outer.block(V(65,1.24,z),V(18,.27,2.63),shadow);
  }
  for(let i=0;i<8;i++)outer.block(V(74+.46*i,1.12-.158*i,19),V(.56,.254,32),grey);
  for(let j=0;j<20;j++){
    const z=-110+j*7.48;
    outer.rod(V(82,0,z),V(82,2.1,z),.052,iron);
    lit.oval(V(82,2.12,z),V(.18,.15,.18),wall);
  }
  // Recessed lobby and entrance canopy. Keep these behind the footpath.
  for(let i=0;i<25;i++){
    const z=4.46+i*2.636;
    if(z>34)break;
    interior.block(V(54.21,2.38,z),V(.34,5.08,2.63),i===6?'#88b3b0':'#b8c2c7');
    outer.block(V(54.45,2.38,z+1.267),V(.16,5.76,.11),iron);
    lit.block(V(55.48,5.12,z),V(1.67,.1,.132),wall);
  }
  outer.block(V(60,5.21,19),V(14.53,.357,32.1),grey);
  lit.block(V(67.295,5.245,19),V(.09,.07,31.89),wall);
  for(let i=0;i<10;i++){
    const z=-90.6+10.27*i;
    outer.block(V(57.26,1.43,z),V(1.09,6.54,1.11),grey);
    outer.block(V(58.1,13.34,z),V(.91,4.14,.91),grey);
    for(let k=0;k<6;k++){
      outer.block(V(56.03,13.19,z+k*1.711),V(.117,3.588,.073),grey);
      if(k===2||k===4)lit.block(V(56.07,14.54,z+k*1.711),V(.126,.066,1.57),wall);
    }
    lit.block(V(63,4.52,z+4.9),V(.42,.09,7.36),wall);
  }
  const sign=texture(canvas(1024,180,(g,w,h)=>{
    g.font='bold 142px Microsoft YaHei, sans-serif';g.textAlign='center';
    g.fillStyle='#13292c';g.fillText('珠 海 博 物 馆',w/2,135);
  }));
  const plaque=mat(0xffffff,.64,{map:sign,alphaTest:.5,emissive:'#ffe4b2',emissiveIntensity:0});
  const board=mesh(root,new T.PlaneGeometry(22.5,3.8,24,1),plaque,V(47.18,26.875,13.68),false,false);
  board.rotation.y=PI/2;
  const atlas=board.geometry.attributes.position;
  for(let i=0;i<atlas.count;i++){
    const z=(13.68-atlas.getX(i)-8)/59;
    // offsetBlock subdivides this face into three flat panels.
    const inset=6.2*(1/6-.12)/.38;
    atlas.setZ(i,z<1/6?mix(0,inset,clamp((z+1/6)*3)):mix(inset,6.2,(z-1/6)*3));
  }
  for(const [x,z,len,H,y]of [[47,8,59,12.41,24.45],[63,-50,100,6.8,18.3],[63,-51,106,6.9,7.93]]){
    for(let k=0;k<=len/2.9;k++){
      const Z=z-len/2+2.9*k;
      const u=(Z-8)/59,inset=6.2*(1/6-.12)/.38;
      const X=x+(x===47?u<1/6?mix(0,inset,clamp((u+1/6)*3)):mix(inset,6.2,(u-1/6)*3):0);
      outer.block(V(X+.014,y,Z),V(.034,H-.035,.039),'#b2b1ab');
    }
    for(let i=1;i<=3;i++)outer.block(V(x+.013,y+H*(i/4-.5),z-1),V(.024,.031,len-2),'#babcb7');
  }
  outer.mount(root,panel);interior.mount(root,room);lit.mount(root,edge,V(),false,false);
  reflect(root);
  return (light,camera)=>{
    root.visible=camera.position.distanceToSquared(root.position)<1430**2;
    panel.emissive.set('#b5d7ff');panel.emissiveIntensity=.107*light.lamps;
    plaque.emissiveIntensity=1.28*light.lamps;
    room.emissiveIntensity=.19*light.lamps;edge.emissiveIntensity=2.3*light.lamps;
  };
}
export function localSights(scene,m){
  const bridges=balcony(scene,m),buildings=museum(scene,m);
  return (light,camera)=>{bridges(light,camera);buildings(light,camera)};
}
