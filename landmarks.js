import {T,V,C,PI,TAU,sin,cos,pow,abs,exp,max,min,sqrt,mix,smooth,clamp,rng,mesh,grid,group,mat,Forge,box,cyl,loft,mid,align,pipe,canvas,texture} from './geo.js';
import {P,R,F,frame,surf,tide,beach,ribbon,sMin,sMax,island,yaw,marks,ground,hWalk} from './route.js';
import {reflect} from './landscape.js';

export function fisher(scene,m){
  // A granite figure on a split sea rock, facing the promenade. The gesture
  // and broad silhouette are modelled for the road-level viewing distance.
  const site=group(scene,V(marks.fisher.xy[0],-.82,-marks.fisher.xy[1]),.61);
  site.name='珠海渔女 · 示意';
  const stone=new Forge(),r=rng(90);
  stone.add(loft([[-3.8,4.54,4.84,.53,.12,.7],[-2.1,4.39,4.62,.59,.14,.65],
    [-1,4.28,4.19,.39,.17,.63],[.52,3.74,3.61,.3,.04,.72],[1.88,3.12,3.12,.19,0,.69],
    [2.44,2.81,2.52,-.16,0,.68],[2.64,2.41,2.22,-.29,.15,.82],[2.79,1.6,1.53,-.29,.15,.76],
    [2.8,.01,.01]],28,(p,a,v)=>{
    const c=.11*sin(4*a+v)+.083*cos(8*a-v*2.6)+.057*sin(19*a+v*3.2);
    p.x+=c*sin(a);p.z+=c*cos(a);p.y+=c*.71;return p;
  }),'#f3dbc2');
  for(let i=0;i<12;i++){
    const x=r(-5,5),s=r(.74,1.69);
    stone.add(new T.DodecahedronGeometry(1,1),'#b6a998',V(x,tide-.25,r(-3.2,3.5)),V(s*1.6,s*.84,s),r(0,6.28));
  }
  // A low fringe of split wet granite fades out into sea level.
  for(let i=0;i<136;i++){
    const a=TAU*r(),d=4+pow(r(),1.6)*29.5;
    const x=cos(a)*d*1.12,z=sin(a)*d*.72,base=1-smooth(5,30,d);
    const scale=r(.32,1.31)+base*1.04;
    const h=tide+.82+.55*base-scale*.57+(r()-.53)*.92;
    stone.add(new T.DodecahedronGeometry(1,1),r.pick(['#73685d','#827361','#b2a38e','#9b8e79']),
      V(x,h,z),V(scale*r(.8,2.1),scale*r(.65,1.09),scale),r(-1,1));
  }
  const plinth=m.rock.clone();plinth.emissive.set('#ffb15e');
  plinth.onBeforeCompile=s=>{
    s.fragmentShader=s.fragmentShader.replace('#include <emissivemap_fragment>',`
      #include <emissivemap_fragment>
      vec3 nw=inverseTransformDirection(normal,viewMatrix);
      totalEmissiveRadiance*=vColor.rgb*(.25+.64*max(0.,dot(nw,normalize(vec3(.39,.8,.42)))));
    `);
  };
  stone.mount(site,plinth);
  const g=group(site,V(-.26,2.79,.13),-.22);
  const statue=new Forge(),alabaster='#e9deca',ochre='#d2c1a4',bone='#e5d4bb';
  // Ankles exposed under the turned-up hem, with a trailing net on one side.
  for(const i of [-1,1]){
    const x=i>0?.29:-.43;
    statue.add(loft([[.03,.27,.54,x,.14],[.19,.232,.46,x,.128],[.32,.173,.294,x,.0],[.71,.191,.19,x,0],[1.38,.233,.239,x-.034,-.032]],22),bone);
    statue.add(loft([[.6,.25,.26,x],[.71,.31,.31,x],[.84,.305,.33,x],[.88,.322,.344,x],[1.22,.31,.348,x],
      [1.87,.346,.32,x+.056],[2.69,.37,.37,x+.082],[3.48,.43,.414,x+.11]],26,(p,a,v)=>{
      const f=.032*sin(a*6+v*5.4)+.029*sin(a*10+v*4);p.x+=sin(a)*f;p.z+=cos(a)*f;
      p.x+=.113*v;p.y+=.053*cos(a*3+v);return p;
    }),alabaster);
  }
  const folds=loft([[.032,.84,.46,.51,-.341],[.19,.816,.624,.41,-.343],[1.15,.71,.59,.29,-.24],
    [2.16,.687,.565,.254,-.174],[2.86,.716,.514,.193,-.058],[3.12,.723,.47,.174,.002],
    [3.42,.79,.542,.146,.052],[3.61,.814,.524,.109,.044],[3.87,.758,.48,.062,.004],
    [4.18,.589,.438,.011,-.018],[4.49,.561,.407,-.026,-.048],[4.72,.632,.462,-.047,-.026],
    [5.02,.704,.483,-.046,.042],[5.31,.758,.46,-.025,.036],[5.53,.795,.392,-.017,0],
    [5.71,.648,.307,-.021,-.013],[5.898,.244,.253,-.051,0]],54,(p,a,v)=>{
      const sweep=sin(8*a+4*v)*.062+cos(13*a-2*v)*.047+.032*sin(18*a+3*v);
      const strength=1-smooth(.21,.77,v);
      p.x+=sin(a)*sweep*(.28+.9*strength);p.z+=cos(a)*sweep*(.41+strength);
      p.y+=sin(a*2.4+v*1.3)*.08;
      if(v<.31)p.z-=max(0,cos(a))*.44;
      return p;
    });
  statue.add(folds,alabaster);
  for(let j=0;j<9;j++){
    const path=[];
    for(let i=0;i<=9;i++){
      const q=i/9;
      path.push(V(-.33+.143*j+q*.25+q*q*.11,3.56-3.42*q,-.123-.35*sin(PI*(j/9))-.23*q+.048*sin(j+q*4)));
    }
    statue.curve(path,.049,ochre,6,14);
  }
  statue.curve([V(-.611,3.69,.164),V(-.436,3.792,.448),V(.14,4.026,.509),V(.616,4.27,.202)],.087,bone,9);
  statue.curve([V(-.56,3.572,.204),V(-.337,3.621,.531),V(.294,3.936,.48),V(.697,4.124,.15)],.051,ochre);
  statue.add(loft([[5.49,.34,.23],[5.916,.233,.245,-.042,.012],[6.265,.24,.231,-.042,.054]],24),bone);
  const face=loft([[5.963,.085,.111,-.061,.246],[6.055,.21,.216,-.069,.16],
    [6.19,.288,.296,-.069,.108],[6.352,.32,.345,-.087,.064],[6.544,.317,.341,-.083,.045],
    [6.72,.253,.286,-.099,.029],[6.81,.019,.028,-.11,.022]],36,
    (p,a,v)=>{p.z+=.094*pow(max(0,cos(a)),16)*exp(-((v-.47)**2)*124);p.y+=.16*p.z;return p});
  statue.add(face,alabaster);
  statue.oval(V(-.115,6.515,-.079),V(.382,.42,.409),bone);
  statue.oval(V(-.31,6.485,-.378),V(.195,.245,.219),ochre);
  for(const i of [-1,1]){
    statue.curve([V(i*.59,5.492,.022),V(i*.792,5.8,.086),V(i*.91,6.169,.11)],.233,alabaster,12);
    const limb=[V(i*.864,6.063,.106),V(i*1.066,6.634,.166),V(i*1.023,6.878,.211),
      V(i*.809,7.174,.251),V(i*.433,7.598,.282),V(i*.291,7.808,.281)];
    const arm=pipe(limb,.153,14,27);
    const positions=arm.attributes.position;
    const curve=new T.CatmullRomCurve3(limb),p=V();
    for(let k=0;k<positions.count;k++){
      const v=arm.attributes.uv.getX(k),center=curve.getPointAt(v);
      p.fromBufferAttribute(positions,k).sub(center).multiplyScalar(1.23-.52*v+.105*sin(v*PI*4)).add(center);
      positions.setXYZ(k,p.x,p.y,p.z);
    }
    arm.computeVertexNormals();statue.add(arm,alabaster);
    statue.oval(V(i*.274,7.814,.282),V(.141,.283,.142),bone,V(0,0,-i*.243));
    for(let j=0;j<4;j++)statue.curve([V(i*.267,7.79,.193+.058*j),V(i*.389,8.03,.204+.058*j),V(i*.403,8.167,.217+.058*j)],.033,alabaster,6,5);
    statue.curve([V(-.082+i*.067,6.481,.392),V(-.082+i*.141,6.502,.394),V(-.082+i*.205,6.472,.359)],.012,ochre,5);
  }
  const rock=mat('#ffffff',.81,{vertexColors:true,normalMap:m.rock.normalMap,normalScale:new T.Vector2(.13,.13)});
  statue.mount(g,rock);
  const pearl=mat('#ffebc4',.23,{metalness:.19,emissive:'#ffedc5'});
  mesh(g,new T.SphereGeometry(.451,40,22),pearl,V(0,8.249,.282));
  reflect(site);
  rock.emissive.set('#ffe3bd');
  rock.onBeforeCompile=s=>{
    s.fragmentShader=s.fragmentShader.replace('#include <emissivemap_fragment>',`
      #include <emissivemap_fragment>
      vec3 nw=inverseTransformDirection(normal,viewMatrix);
      float own=max(0.,dot(nw,normalize(vec3(-.69,-.57,.76))));
      float east=max(0.,dot(nw,normalize(vec3(.81,-.44,-.13))));
      totalEmissiveRadiance*=vColor.rgb*(.139+1.3*own+vec3(.62,.54,.42)*east);
    `);
  };
  return light=>{
    rock.emissiveIntensity=.947*light.lamps;pearl.emissiveIntensity=3.63*light.lamps;
    plinth.emissiveIntensity=.149*light.lamps;
  };
}

function panelTexture(){
  const c=canvas(512,512,(g,w,h)=>{
    const r=rng(219);
    g.fillStyle='#929e9e';g.fillRect(0,0,w,h);
    for(let j=0;j<8;j++)for(let i=0;i<8;i++){
      const v=r.int(226,245);
      g.fillStyle='rgb('+v+','+(v+1)+','+(v-3)+')';g.fillRect(i*64+1,j*64+1,62,62);
      g.fillStyle='rgba(60,76,82,.18)';
      for(let a=0;a<10;a++)for(let b=0;b<10;b++)g.fillRect(3+i*64+a*6,3+j*64+b*6,2,2);
    }
  });
  const tx=texture(c,true,true);tx.repeat.set(3,2);return tx;
}
function valve(root,shellMat,archMat,glass,m,height,rotation,x,z){
  const main=group(root,V(x,6.4,z),rotation),h=height-6.4;
  const glassCase=new Forge(),ribs=new Forge();
  // A pair of shallow bent skins on each auditorium. The circular section
  // reaches maximum span above the lobby, then pinches to a curved rim.
  function point(u,v,side){
    const a=mix(-.62,PI*.5,v),b=mix(-PI*.5,PI*.5,u);
    const width=.642*h,depth=.223*h;
    const x=width*cos(a)*sin(b);
    const opening=h*.139*pow(max(.0,cos(b)),2.08);
    const y=opening+(h-opening)*(sin(a)+sin(.62))/(1+sin(.62));
    const z=side*(2.16+depth*cos(a)*pow(max(0,cos(b)),1.35))+.093*y;
    return V(x,y,z);
  }
  for(const side of [-1,1]){
    const surface=grid(68,56,(u,v)=>point(u,v,side),{reverse:side<0,color:(u,v)=>{
      // Dense perforations and open steel behind the foot of the skin.
      const gain=.46+.62*smooth(.01,.65,v)+.141*sin(PI*u);
      return C('#afc6cf').lerp(C('#fffced'),smooth(.003,.34,v)).multiplyScalar(gain);
    }});
    mesh(main,surface,shellMat,V(),false,false);
    const arcade=grid(49,6,(u,v)=>{
      const p=point(u,0,side);
      p.z=side*(abs(p.z)-1.54-.72*(1-v));
      p.y=mix(-.7,p.y+.42,v);return p;
    },{reverse:side<0});
    mesh(main,arcade,glass,V(),false,false);
    const edge=[];
    for(let j=0;j<=48;j++){
      const head=point(j/48,0,side);
      edge.push(head.clone());
      const foot=V(head.x,-.51,head.z-side*2.34);
      ribs.rod(foot,head.clone().add(V(0,0,-side*1.33)),.105,'#9bb1b1');
    }
    ribs.curve(edge,.29,'#cbd1cd',8,52);
    // Only the edge has tubular structure. Panel joints are mipmapped
    // in the metal texture to avoid flickering subpixel rods across the bay.
    for(const u of [0,1]){
      const spine=[];
      for(let j=0;j<=24;j++)spine.push(point(u,j/24,side));
      ribs.curve(spine,.245,'#bdcecd',7,29);
    }
  }
  for(const u of [0,1]){
    const joint=grid(4,46,(a,v)=>point(u,v,mix(-1,1,a)));
    mesh(main,joint,glass,V(),false,false);
  }
  glassCase.add(new T.CylinderGeometry(1,1,1,48),'#517883',V(0,-.53,0),V(.531*h,9.06,.33*h));
  for(let j=0;j<46;j++){
    const a=TAU*j/46;
    ribs.block(V(sin(a)*h*.53,-1.68,cos(a)*h*.33),V(.35,7.2,.43),'#d1d2cb',a);
  }
  glassCase.mount(main,archMat,V(),false,false);ribs.mount(main,archMat,V(),false,false);
}
export function theatre(scene,m){
  const root=group(scene,island,-.822);root.name='野狸岛 · 日月贝';
  const porcelain=mat('#f9f9f9',.444,{metalness:.225,side:T.DoubleSide,vertexColors:true,map:panelTexture(),
    emissive:'#bad5dc',emissiveIntensity:.195});
  // Dimmable ceramic courses, radial steel fins and a washed entry arch.
  // Filter subpixel details at oblique angles on the smaller auditorium.
  const wash={value:0};
  porcelain.onBeforeCompile=s=>{
    s.uniforms.wash=wash;
    s.fragmentShader='uniform float wash;\n'+s.fragmentShader.replace('#include <emissivemap_fragment>',`
      #include <emissivemap_fragment>
      vec2 panel=vMapUv/vec2(3.,2.);
      float u=panel.x,v=panel.y;
      float arc=sin(3.141593*u)*cos(1.5708*v);
      float rim=1.-clamp(arc,0.,1.);
      float seam=abs(fract(u*24.+.5)-.5);
      float pixel=max(.01,fwidth(u)*24.);
      float fin=(1.-smoothstep(.035,.056+pixel,seam))*(1.-smoothstep(.24,1.11,pixel));
      float lamp=pow(max(0.,cos(75.39822*u)),4.)*exp(-5.4*v);
      vec3 blue=vec3(.078,.37,1.0),ice=vec3(.52,.9,1.);
      vec3 lit=mix(blue,ice,smoothstep(.03,1.,rim));
      float silk=.5+.5*sin(u*7.65+v*5.31+wash);
      lit=mix(lit,vec3(1.,.51,.328),.46*smoothstep(.48,1.,silk));
      lit=mix(lit,vec3(1.,.59,.23),exp(-22.*v));
      float strength=.26+.37*rim+.26*pow(rim,5.)+.43*lamp+1.02*exp(-70.*v);
      totalEmissiveRadiance*=lit*strength*(1.-.49*fin)*(.73+.59*silk);
      diffuseColor.rgb*=1.-.25*fin;
    `);
  };
  const glass=mat('#366674',.178,{metalness:.51,side:T.DoubleSide});
  const matte=mat('#ffffff',.66,{vertexColors:true});
  const plaza=new Forge(),r=rng(827);
  plaza.add(new T.CylinderGeometry(1,1.047,1,84),'#8c8979',V(4,-.49,-7),V(169,6.6,98));
  plaza.add(new T.CylinderGeometry(.992,.997,1,84),'#627351',V(4,2.96,-7),V(168,.82,97));
  plaza.block(V(-3,4,-4),V(204,2.1,82),'#b9b9a9');
  plaza.block(V(-4,5.1,-3),V(201,1.2,78),'#e7e2d1');
  plaza.block(V(-2,7,5),V(144,3.26,54),'#4e7379');
  plaza.block(V(-3,8.99,5),V(153,.76,55),'#d9d9d6');
  // The promenade, layered lobby, broad approach stairs and green roof
  // separate the island from the bridge when seen across the water.
  plaza.block(V(12,6.663,23.8),V(174,4.031,24),'#284854');
  plaza.block(V(12,8.88,24.1),V(178,.68,26),'#d1cac1');
  for(let x=-72;x<98;x+=5.63){
    plaza.block(V(x,6.864,36.14),V(.28,3.92,.57),'#c3c2b8');
  }
  for(let j=0;j<8;j++)plaza.block(V(-29,3.44+j*.264,54-j*1.72),V(36-j*.62,.33,2.31),'#cbccbf');
  for(const i of [-1,1]){
    const q=V(23+i*81,5,5);
    plaza.add(new T.CylinderGeometry(1,1,1,34),'#607569',q,V(43,4,29));
    plaza.add(new T.CylinderGeometry(.976,.997,1,34),'#bdc0aa',q.clone().add(V(0,2.16)),V(43.7,.94,29.6));
    plaza.add(new T.CylinderGeometry(.976,.997,1,34),'#638039',q.clone().add(V(0,2.71)),V(42.8,.21,28.3));
  }
  for(let j=0;j<119;j++){
    const x=r(-153,160),z=r(42,83)*sqrt(1-(x/180)**2),w=r(1.87,3.45);
    plaza.add(new T.IcosahedronGeometry(1,0),'#405b3e',V(x,4.36,z),V(w,w*.76,w),r(0,6));
  }
  plaza.mount(root,matte,V(),false,false);
  valve(root,porcelain,matte,glass,m,90,-.317,-39,-4);
  valve(root,porcelain,matte,glass,m,60,.83,50,8);
  const bridge=new Forge(),from=P(marks.yeli.s,18.3,-1.47),to=V(-694,1.92,-2055);
  for(let i=0;i<18;i++){
    const a=mid(from,to,i/18),b=mid(from,to,(i+1)/18);
    const z=a.distanceTo(b),yaw=Math.atan2(b.x-a.x,b.z-a.z);
    bridge.block(mid(a,b),V(12,1.39,z+.17),'#a6b3af',yaw);
    bridge.block(mid(a,b).add(V(0,1,0)),V(12.12,.48,z+.17),'#e1e2d9',yaw);
    bridge.rod(a.clone().setY(-4),a,1.31,'#8b9290');
  }
  const b=bridge.mount(scene,m.paint,V(),false,false);b.layers.enable(3);
  reflect(root);
  porcelain.emissive.set('#cfdeff');glass.emissive.set('#ffb373');
  matte.emissive.set('#cdeafc');
  return (light,t)=>{
    wash.value=t*.107;
    porcelain.emissiveIntensity=light.lamps*1.51;
    glass.emissiveIntensity=light.lamps*.83;matte.emissiveIntensity=light.lamps*.08;
  };
}
