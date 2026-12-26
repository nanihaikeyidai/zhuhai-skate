import { T, V, C, Y, TAU, PI, cos, sin, exp, min, max, mix, clamp, smooth, mesh, grid, mat } from './geo.js';
import { P, sunDir, tide, surf, area, surfaces, sMin, localStation, onSpur, spurP, mainStart } from './route.js';

const atmosphere=`
uniform vec3 sun;
uniform sampler2D field;
uniform float clock,night,glow;
uniform vec3 fogHue;
const vec3 luna=vec3(.445,.574,-.687);
vec3 blueHour(vec3 d,float h){
  float horizon=pow(1.-clamp(h,0.,1.),5.);
  float halo=pow(max(0.,dot(d,luna)),64.);
  return mix(vec3(.002,.006,.020),vec3(.049,.079,.12),horizon)
    +vec3(.035,.056,.104)*halo+vec3(.019,.007,.004)*pow(max(0.,-d.x),3.)*horizon;
}
vec3 skyLight(vec3 d){
  float h=max(0.,d.y),mu=clamp(dot(d,sun),0.,1.);
  float air=pow(1.-min(1.,h),6.5);
  vec3 sky=mix(vec3(.038,.135,.317),vec3(.12,.329,.63),pow(1.-h,2.2));
  vec3 haze=mix(vec3(.57,.75,.926),vec3(1.43,.962,.594),pow(mu,6.));
  sky=mix(sky,haze,air*.745);
  sky+=vec3(.21,.125,.059)*pow(mu,12.)+vec3(.87,.533,.237)*pow(mu,112.);
  vec3 sunset=mix(vec3(.047,.105,.23),vec3(.43,.218,.2),air);
  sunset+=vec3(1.81,.59,.133)*pow(mu,5.1)*air+vec3(1.8,.697,.192)*pow(mu,58.);
  sky=mix(sky,sunset,glow*.91);
  return mix(sky,blueHour(d,h),night);
}
float body(vec2 p){
  vec3 a=texture2D(field,p).rgb;
  vec3 b=texture2D(field,p*2.37+.256).rgb;
  return a.r*.86+a.b*.31+a.g*.14+b.g*.09+b.b*.16;
}
vec3 aerial(vec3 d){
  float h=max(.002,d.y);
  float mu=max(0.,dot(d,sun));
  vec3 sky=skyLight(d);
  vec2 p=d.xz/(h+.032)*vec2(.055,.083)+vec2(.37+clock*.00036,.16);
  float top=body(p*vec2(.86,.34)+.634);
  float cirrus=smoothstep(.63,1.12,top)*smoothstep(.0,.18,h);
  sky=mix(sky,vec3(1.5,1.56,1.65)+vec3(.42,.27,.08)*pow(mu,10.),.16*cirrus*(1.-night)*mix(1.,.51,glow));
  float f=body(p),g=body(p+sun.xz*.006);
  float amount=smoothstep(.845,1.008,f)*smoothstep(.012,.134,h);
  float bright=clamp(.65+(f-g)*3.8-(f-.84)*1.8,.0,1.);
  vec3 clouds=mix(vec3(.222,.316,.431),vec3(1.33,1.34,1.33),bright);
  clouds+=vec3(.75,.46,.21)*pow(mu,6.)*(.62+.56*bright);
  clouds*=mix(vec3(1.),vec3(.97,.53,.398)*(.48+.6*mu),glow);
  clouds=mix(clouds,vec3(.023,.037,.064)*(.74+.75*bright)+vec3(.014,.028,.042)*pow(max(dot(d,luna),0.),15.),night);
  float lunar=length(d-luna);
  vec2 star=d.xz/(.54+h)*311.;
  float seed=fract(sin(dot(floor(star),vec2(23.91,61.78)))*3197.81);
  float stellar=step(.9923,seed)*(.68+.25*sin(seed*3200.+clock))*(1.-smoothstep(.0,.214,length(fract(star)-.5)));
  sky+=night*vec3(.78,.89,1.)*((1.-smoothstep(.011,.013,lunar))*2.25+.00031/(.00029+lunar*lunar)+stellar*.36*smoothstep(.03,.31,h));
  sky=mix(sky,clouds,amount*.86);
  float dSun=length(d-sun);
  float disc=1.-smoothstep(.0108,.0122,dSun);
  sky+=mix(vec3(1.,.783,.462),vec3(1.,.476,.127),glow)*(disc*38.+.004/(.00034+dSun*dSun))*(1.-.63*amount)
    *smoothstep(-.044,.009,sun.y);
  return mix(fogHue,sky,smoothstep(-.15,.003,d.y));
}
`;
function coastline(){
  const n=area.width*area.rows,a=new Uint8Array(n);
  for(let i=0;i<n;i++)a[i]=surfaces.getInt8(4*i+2)+128;
  const tex=new T.DataTexture(a,area.width,area.rows,T.RedFormat,T.UnsignedByteType);
  tex.magFilter=tex.minFilter=T.LinearFilter;tex.needsUpdate=true;
  return tex;
}
export function horizon(scene,renderer,materials,compact,initial){
  sunDir.set(...initial.sky);
  const fogHue=C('#c9d8de');
  const shared={field:{value:materials.field},clock:{value:0},sun:{value:sunDir},
    night:{value:initial.night},glow:{value:initial.glow},fogHue:{value:fogHue}};
  const skyMat=new T.ShaderMaterial({
    side:T.BackSide,depthWrite:false,uniforms:shared,
    vertexShader:`
      varying vec3 ray;
      void main(){
        ray=position;
        vec4 p=projectionMatrix*viewMatrix*modelMatrix*vec4(position,1.);
        gl_Position=p.xyww;
      }`,
    fragmentShader:atmosphere+`
      varying vec3 ray;
      void main(){gl_FragColor=vec4(aerial(normalize(ray)),1.);}
    `
  });
  const dome=mesh(scene,new T.SphereGeometry(1200,40,24),skyMat,V(),false,false);
  dome.frustumCulled=false;dome.renderOrder=100;dome.layers.enable(3);
  // Generate the IBL from precisely this sky. A lower hemisphere the colour
  // of sand/stone keeps underside reflections dimmer than the visible sky.
  const capture=new T.Scene();
  const captureMat=skyMat.clone();
  captureMat.uniforms=shared;
  captureMat.fragmentShader=captureMat.fragmentShader.replace('aerial(normalize(ray))',
    'mix(vec3(.125,.097,.073)*(1.-.86*night),aerial(normalize(ray)),smoothstep(-.13,.0,normalize(ray).y))');
  const shell=mesh(capture,new T.SphereGeometry(100,40,24),captureMat,V(),false,false);
  const generator=new T.PMREMGenerator(renderer);
  let env=null,iblKey='';
  scene.fog=new T.FogExp2('#c9d8de',.00056);
  const hemi=new T.HemisphereLight('#cbdffc','#d7b58c',.96);scene.add(hemi);
  const key=new T.DirectionalLight('#ffe0b4',4.65);
  key.castShadow=true;
  const res=compact?1536:3072,span=compact?28:39;
  key.shadow.mapSize.set(res,res);
  const fr=key.shadow.camera;
  Object.assign(fr,{left:-span,right:span,top:span,bottom:-span,near:3,far:197});fr.updateProjectionMatrix();
  key.shadow.bias=-.000087;key.shadow.normalBias=.018;key.shadow.radius=2;
  scene.add(key,key.target);
  const lamps=[0,1].map(()=>{
    const light=new T.SpotLight(0xffc583,0,25,1.215,.39,1.87);
    scene.add(light,light.target);
    if(!compact){
      light.castShadow=true;
      light.shadow.mapSize.set(1280,1280);
      light.shadow.bias=-.00052;light.shadow.normalBias=.019;
      light.shadow.camera.near=.365;light.shadow.autoUpdate=false;
    }
    return light;
  });
  const lunarDir=V(.445,.574,-.687).normalize(),lightDir=sunDir.clone();
  let stamp=null;
  function paint(light){
    if(light===stamp)return;
    stamp=light;
    const {night,glow,alt,sky}=light,bright=smooth(-1.3,18,alt);
    sunDir.set(...sky);shared.night.value=night;shared.glow.value=glow;
    fogHue.set('#cadbe1').lerp(C('#f5b69a'),glow*.77).lerp(C('#3b5066'),night);
    scene.fog.color.copy(fogHue);
    scene.fog.density=(compact?.00069:.000525)+night*.000068;
    scene.environmentIntensity=mix(.42,.55,night);
    hemi.color.set('#ccddfc').lerp(C('#b0c1ef'),glow).lerp(C('#91aeec'),night);
    hemi.groundColor.set('#d7b58c').lerp(C('#ef9773'),glow).lerp(C('#c39475'),night);
    hemi.intensity=mix(1.07-.2*glow,.526,night);
    const moon=alt<-2.9;
    key.intensity=moon?.558*night*smooth(-2.9,-4.82,alt):mix(1.62,4.35,bright)*smooth(-2.2,3.8,alt);
    if(moon){key.color.set('#95bcf7');lightDir.copy(lunarDir)}
    else{
      lightDir.copy(sunDir);lightDir.y=max(.034,lightDir.y);lightDir.normalize();
      key.color.set('#fff0d6').lerp(C('#ff994f'),glow*.84);
    }
    const id=light.iso+'/'+light.mode+'/'+Math.floor(light.mins/(alt<13&&alt>-9?3:12));
    if(id!==iblKey){
      const next=generator.fromScene(capture,.01,.1,300,{size:compact?64:128});
      scene.environment=next.texture;env?.dispose();env=next;iblKey=id;
    }
  }
  paint(initial);
  const reflection=new T.WebGLRenderTarget(compact?384:864,compact?216:486,{type:T.HalfFloatType});
  const mirrorCam=new T.PerspectiveCamera();
  mirrorCam.layers.set(3);
  const mirrorMatrix=new T.Matrix4();
  const seaMat=new T.ShaderMaterial({
    uniforms:{...shared,coast:{value:coastline()},
      gridInfo:{value:new T.Vector4(area.x0,area.y0,area.width*area.spacing,area.rows*area.spacing)},mirrored:{value:reflection.texture},mirrorVP:{value:mirrorMatrix}},
    vertexShader:`
      varying vec3 world;
      void main(){
        world=(modelMatrix*vec4(position,1.)).xyz;
        gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
      }`,
    fragmentShader:atmosphere+`
      varying vec3 world;
      uniform sampler2D mirrored,coast;
      uniform mat4 mirrorVP;
      uniform vec4 gridInfo;
      float edge(vec2 p){
        vec2 uv=(vec2(p.x,-p.y)-gridInfo.xy+6.)/gridInfo.zw;
        return (128.-texture2D(coast,uv).r*255.)*1.5;
      }
      void main(){
        vec2 p=world.xz;
        vec3 v=normalize(cameraPosition-world);
        float l=length(cameraPosition-world);
        float shallow=edge(p);
        float t=clock;
        // A long crossing swell, short capillary waves and incoming breakers.
        // Blend in a coarser band at grazing incidence, where implicit mips
        // alone reduce hundreds of metres of open water to a flat mirror.
        vec2 drift=vec2(.012,-.005)*t;
        vec2 w=mat2(.928,-.373,.373,.928)*p;
        vec2 a=textureLod(field,w*vec2(.0041,.0027)+drift*.18,1.).rg-.5;
        vec2 b=textureLod(field,p*vec2(.021,.012)+drift*.87+a*.073,clamp(log2(l*.023),0.,3.2)).gb-.5;
        vec2 c=textureLod(field,w*vec2(.079,.043)-drift*1.78+b*.051,clamp(log2(l*.071),.5,4.2)).rb-.5;
        vec2 foamNoise=texture2D(field,w*vec2(.316,.223)+drift*2.71+a*.047).gr-.5;
        float ripples=sin(w.x*.735-w.y*.283+a.x*2.3+b.y*2.34+t*1.7);
        float crest=shallow*1.51+t*1.98+.72*sin(p.y*.691-shallow*.124+t*.42)+3.9*a.x+b.y*1.95;
        float swell=sin(crest);
        vec2 waves=(a*.115+b*.247+c*.183)+foamNoise*.096;
        waves+=vec2(.021,-.016)*ripples;
        waves.x+=swell*.064*(1.-smoothstep(1.,18.,shallow));
        vec3 n=normalize(vec3(waves.x,1.,waves.y));
        vec3 rd=reflect(-v,n);
        float facing=clamp(dot(n,v),0.,1.);
        vec3 deep=mix(vec3(.018,.213,.206),vec3(.011,.083,.144),smoothstep(3.,110.,shallow));
        deep=mix(vec3(.182,.336,.302),deep,smoothstep(-.6,7.,shallow));
        deep*=.9+.41*a.x+.32*a.y+.24*b.y+.07*ripples;
        deep*=mix(vec3(1.),vec3(.71,.55,.49),glow)*mix(vec3(1.),vec3(.138,.124,.179),night);
        vec4 q=mirrorVP*vec4(world,1.);
        vec2 uv=q.xy/q.w*.5+.5;
        uv+=waves*vec2(.137,.66)*clamp(68./l,.17,.94);
        vec3 env=skyLight(vec3(rd.x,abs(rd.y),rd.z));
        float border=smoothstep(.0,.05,min(min(uv.x,1.-uv.x),min(uv.y,1.-uv.y)));
        vec3 reflected=mix(env*.72,texture2D(mirrored,clamp(uv,.002,.998)).rgb,border);
        float fresnel=.056+.85*pow(1.-facing,4.35);
        vec3 col=mix(deep,reflected*.64,fresnel*.79);
        vec3 halfDir=normalize(sun+v);
        float spec=max(dot(halfDir,n),0.);
        float shine=pow(spec,1150.)*9.7+.55*pow(spec,174.);
        col+=mix(vec3(1.,.78,.44),vec3(1.,.29,.061),glow)*shine*smoothstep(-.032,.02,sun.y);
        float moon=max(dot(normalize(luna+v),n),0.);
        col+=vec3(.39,.55,1.)*night*(pow(moon,1033.)*2.35+.19*pow(moon,159.));
        float f=texture2D(field,p*vec2(.137,.239)+drift+waves*.056).r;
        float runup=shallow+.76*sin(t*1.31+p.y*.183+a.x*2.)+b.x*1.7+.18;
        float lace=1.-smoothstep(.11,1.43,abs(runup)+foamNoise.x*.71+c.y);
        float breakWave=smoothstep(.73,1.1,swell+f*1.27-.69)*(1.-smoothstep(.0,8.2,abs(shallow)));
        float spray=clamp(lace+breakWave*.86,.0,1.)*smoothstep(.07,.84,f+foamNoise.y*.69+a.x*.3);
        col=mix(col,vec3(1.03,1.08,1.06)*(1.-.908*night),clamp(spray,.0,.86));
        float haze=1.-exp(-l*.00053);
        col=mix(col,fogHue+vec3(.37,.18,.04)*pow(max(dot(sun,-v),0.),7.)*(1.-night),haze);
        gl_FragColor=vec4(col,1.);
      }`
  });
  const ocean=mesh(scene,new T.PlaneGeometry(11600,11600),seaMat,V(0,tide,-700),false,false);
  ocean.rotation.x=-PI*.5;
  const xAxis=V().crossVectors(Y,sunDir).normalize(),yAxis=V().crossVectors(sunDir,xAxis).normalize();
  const unit=2*span/res;
  let frame=0;
  function update(camera,focus,time,force,q,light){
    paint(light);
    ocean.position.x=camera.position.x;ocean.position.z=camera.position.z;
    xAxis.crossVectors(Y,lightDir).normalize();yAxis.crossVectors(lightDir,xAxis).normalize();
    const isPier=onSpur(q.travel)&&q.travel-mainStart<156;
    const spacing=isPier?23:42;
    const s=isPier?q.travel-mainStart:localStation(q)-sMin;
    const origin=isPier?78+23*Math.floor((s-78)/23):Math.floor(s/spacing)*spacing;
    for(let i=0;i<2;i++){
      const lamp=lamps[i],d=origin+i*spacing;
      const rail=isPier&&d<78;
      lamp.position.copy(isPier?spurP(d,rail?-3.12:-4.62,rail?1.09:4.22):P(sMin+d,9.62,5.66));
      lamp.target.position.copy(isPier?spurP(d,rail?.2:-.41,.03):P(sMin+d,12.01,.07));
      lamp.target.updateMatrixWorld();
      lamp.intensity=(rail?5.3:isPier?44:67)*light.lamps;
      if(lamp.castShadow)lamp.shadow.needsUpdate=!lamp.shadow.map||(light.lamps>.001&&Math.abs(d-s)<18);
    }
    shared.clock.value=time;
    // Snap the light frustum in the light's plane, not world X/Z. Remaining
    // sub-texel camera motion must not crawl along the road or the rail.
    const center=focus.clone();
    for(const axis of [xAxis,yAxis]){
      const d=center.dot(axis);center.addScaledVector(axis,Math.round(d/unit)*unit-d);
    }
    key.target.position.copy(center);key.target.updateMatrixWorld();
    key.position.copy(center).addScaledVector(lightDir,109);
    if(force||frame++%(compact?4:2)===0){
      mirrorCam.position.copy(camera.position);mirrorCam.position.y=2*tide-camera.position.y;
      const dir=camera.getWorldDirection(V());dir.y*=-1;
      mirrorCam.up.copy(Y).applyQuaternion(camera.quaternion);mirrorCam.up.y*=-1;
      mirrorCam.lookAt(mirrorCam.position.clone().add(dir));
      mirrorCam.projectionMatrix.copy(camera.projectionMatrix);
      mirrorCam.projectionMatrixInverse.copy(camera.projectionMatrixInverse);
      mirrorCam.updateMatrixWorld();
      mirrorMatrix.multiplyMatrices(mirrorCam.projectionMatrix,mirrorCam.matrixWorldInverse);
      dome.position.copy(mirrorCam.position);
      renderer.shadowMap.autoUpdate=false;
      renderer.setRenderTarget(reflection);renderer.render(scene,mirrorCam);
      renderer.shadowMap.autoUpdate=true;
      renderer.setRenderTarget(null);
    }
    dome.position.copy(camera.position);
  }
  return {update,key,dome,ocean,get env(){return env},mirrorCam};
}
