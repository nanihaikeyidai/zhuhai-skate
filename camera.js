import {T, V, Y, PI, max, min, clamp, mix, damp, sin, cos, exp, smooth} from './geo.js';
import {walkF as F,walkR as R,walkP as P,hWalk,sunDir,mainStart,onSpur,limits,extended,bend,marks} from './route.js';

export function dolly(camera){
  const look=V(),to=V(),aim=V(),up=V();
  let tilt=0;
  return function place(q,dt,cut=false){
    const {travel:s,off,dir,view,speed:v,jump:j,lean,slide,elapsed:t}=q;
    const p=P(s,off,hWalk),f=F(s).multiplyScalar(dir),r=R(s).multiplyScalar(dir);
    const pier=onSpur(s),arc=pier?smooth(47,77,s-mainStart):0;
    const around=F(s+dir*(pier?2.54:10.4)).multiplyScalar(dir);
    const strength=clamp(Math.abs(bend(s,5))*54);
    const grade=(P(s+dir*5,off).y-P(s-dir*5,off).y)*.1;
    let fov=49+v*.27,roll=-lean*(.044+.043*slide+.053*q.press),k=pier?10:7;
    if(!q.playing){
      const a=sin(t*.22)*.12;
      to.copy(p).addScaledVector(f,-3.15-a).addScaledVector(r,-1.32+a).add(V(0,1.13+a*.27));
      aim.copy(p).addScaledVector(f,5).addScaledVector(r,-.25).add(V(0,1.02));
      fov=46;
    }else if(view===0){
      const follow=smooth(3.1,12.6,v);
      to.copy(p).addScaledVector(f,-3.59+follow*.354).addScaledVector(r,-.925+lean*.417)
        .add(V(0,1.482-.162*follow+.36*j-.268*slide+.018*sin(t*3.7)*v*.06));
      aim.copy(p).addScaledVector(around,pier?5.43:7.2).addScaledVector(r,(pier?1.09:1.817)+lean*.566).add(V(0,.652+j*.27-.24*slide));
    }else if(view===1){
      to.copy(p).addScaledVector(f,-2.28).addScaledVector(r,.97+lean*.35).add(V(0,.73+j*.58-.16*slide));
      aim.copy(p).addScaledVector(around,4.8).addScaledVector(r,.14+lean).add(V(0,.93+j*.36-.37*slide));
      fov=55+v*.285;k=9;
    }else{
      to.copy(p).addScaledVector(f,-9.24).addScaledVector(r,(clamp(off,12.8,15.2)-off)*dir).add(V(0,4.28+j*.23));
      aim.copy(p).addScaledVector(around,pier?5.48:11.6).addScaledVector(r,pier?.556:2.17).add(V(0,1.03));
      fov=50;roll*=.43;k=5;
    }
    const aspect=innerWidth/innerHeight;
    const narrow=1-smooth(.68,1.5,aspect);
    if(narrow>0){
      // A landscape off-axis lens can miss the rider in portrait. Aim through
      // the body, and leave clear space below for the touch controls or title.
      fov+=min(23,max(0,1-aspect)*31);
      let arm,eye;
      if(!q.playing){
        arm=p.clone().addScaledVector(f,-4.52).addScaledVector(r,-.672).add(V(0,1.48));
        eye=p.clone().addScaledVector(r,.16).add(V(0,.375));
      }else if(view===2){
        arm=p.clone().addScaledVector(f,-8.4).add(V(0,4.48+j*.4));
        eye=p.clone().addScaledVector(around,2.7).addScaledVector(r,.67).add(V(0,1.24));
      }else{
        const low=view===1;
        arm=p.clone().addScaledVector(f,low?-2.92:-4.08).addScaledVector(r,(low?.487:-.574)+lean*.26)
          .add(V(0,(low?.777:1.44)+j*.44-.24*slide));
        eye=p.clone().addScaledVector(r,lean*(.176+.155*slide)+.038).add(V(0,.935+j*.707-.28*slide-.102*q.tuck));
      }
      to.lerp(arm,narrow);aim.lerp(eye,narrow);
    }
    if(!q.playing&&!extended){
      // Low, seaward reverse angle at the light. The title occupies the
      // negative space over the open water, clear of the skater and lens.
      const mobile=1-smooth(.62,1.41,aspect);
      const drift=sin(.095*t);
      to.set(-16.29+.39*drift,1.654+.135*sin(.16*t),3.42+.37*drift);
      aim.set(0,mix(7.21,6.1,mobile),mix(-8.04,-1.96,mobile));
      fov=mix(71.5,78,mobile);roll=0;
    }
    if(q.playing){
      const offset=to.clone().sub(p).dot(f);
      to.y+=offset*grade;aim.y+=aim.clone().sub(p).dot(f)*grade;
      // Keep the landing in frame while the front wheels leave the ground.
      to.y-=.088*q.press;aim.y-=.088*q.press;
      if(pier&&view===2)to.lerp(p.clone().addScaledVector(f,-5.27).add(V(0,3.37,0)),arc);
    }
    if(q.playing&&q.vistaMix>0){
      // A voluntary look across the bay. Orbit on an arc instead of
      // interpolating along a chord through the rider. The landmark stays
      // to the right of the rider, including on a reverse run.
      const k=q.vistaMix,beingClose=q.vista==='beacon'&&pier&&s-mainStart<65;
      const at=q.vista==='sea'?p.clone().addScaledVector(R(s),460):q.vista==='beacon'?V():V(marks[q.vista].xy[0],0,-marks[q.vista].xy[1]);
      if(q.vista==='museum'){at.z-=49;at.x+=34}
      const reference=at.clone().sub(p);reference.y=0;reference.normalize();
      const broad=1-narrow;
      const unit=to.clone().sub(p);
      const az=Math.atan2(unit.dot(r),-unit.dot(f));
      const targetAz=Math.atan2(-reference.dot(r),reference.dot(f))+.15+.265*broad;
      const diff=targetAz-az;
      const arc=az+k*Math.atan2(sin(diff),cos(diff));
      const radius=mix(Math.hypot(unit.x,unit.z),mix(4.26,3.8,broad),k);
      const lateral=radius*sin(arc),back=-radius*cos(arc);
      const [a,b]=limits(s);
      const x=clamp(off+lateral*dir,a-.885,b+.37);
      const squeeze=Math.max(0,1-Math.hypot(x-off,back)/radius);
      const h=mix(beingClose?1.52:1.16,beingClose?1.27:1.10,broad);
      const lift=h+smooth(.246,.69,squeeze)*2.68+.54*j-.1*slide;
      to.copy(p).addScaledVector(r,(x-off)*dir).addScaledVector(f,back).add(V(0,mix(unit.y,lift,k)));
      const right=V().crossVectors(p.clone().sub(to),Y).normalize();
      const framing=p.clone().addScaledVector(right,(.354+.588*broad)*(1-squeeze)).add(V(0,(beingClose?1.72:q.vista==='museum'?1.223:1.021)+.56*j-.19*slide-.07*q.tuck,0));
      aim.lerp(framing,k);
      fov=mix(fov,mix(58,43,broad)+squeeze*22+(beingClose?16:0),k);
      roll*=1-k;
    }
    if(q.playing&&q.lookAround>.001){
      // Orbit in route coordinates, preserving distance even on a full turn.
      // Stay inside the verge so trunks and rails cannot bisect the lens.
      const k=q.lookAround;
      const side=to.clone().sub(p).dot(r),forward=to.clone().sub(p).dot(f);
      let angle=Math.atan2(side,-forward)*(1-k)+q.arc;
      const radius=mix(Math.hypot(side,forward),[3.26,2.154,5.67][view],k);
      const across=radius*sin(angle),behind=-radius*cos(angle);
      // Outside the immediate skating corridor the camera can reach
      // 0.75 m past the kerb. Pull up gradually when near a trunk.
      const [l,hmax]=limits(s);
      const safe=clamp(off+across*dir,l+(pier?.19:-.65),hmax+(pier?-.19:.59));
      let h=max(.16,mix(to.y-p.y,view===2?2.44:to.y-p.y,k)+q.elevation);
      const vSide=(safe-off)*dir;
      const gap=Math.hypot(vSide,behind);
      const squeezed=max(0,1-gap/radius);
      const clearWorld=Math.sqrt(max(0,2.67*2.67-gap*gap));
      h+=squeezed*1.48;
      if(squeezed>.22)h=max(h,.89+clearWorld*smooth(.22,.594,squeezed));
      to.copy(p).addScaledVector(f,behind).addScaledVector(r,vSide).add(V(0,h));
      const pivot=p.clone().add(V(.035+lean*.147,(view===2?1.864:.936)+j-.19*q.tuck-.28*slide,0));
      const axis=aim.clone().sub(p);
      axis.applyAxisAngle(Y, -q.arc);
      aim.copy(p).add(axis.multiplyScalar(1-k)).lerp(pivot,k);
      roll*=1-k;
      fov=mix(fov,(view===1?57:view===2?56:44)+squeezed*18,k);
    }
    if(q.playing&&pier&&s-mainStart<15){
      const d=max(0,to.x+4.19);
      if(d>0){to.x=-4.19;fov+=min(16,d*10);if(view===2){to.y=min(to.y,2.72);aim.y-=.81}}
    }
    if(cut||q.lookAround>.001){camera.position.copy(to);look.copy(aim);camera.fov=fov;tilt=roll}
    else{
      // Feed-forward the travelled distance so the camera does not trail
      // several metres at full speed, even at variable frame rates.
      camera.position.addScaledVector(f,dt*v).lerp(to,1-exp(-dt*k));
      look.addScaledVector(f,dt*v).lerp(aim,1-exp(-dt*(k+.65)));
      camera.fov=damp(camera.fov,fov,4,dt);tilt=damp(tilt,roll,6,dt);
    }
    camera.up.copy(up.copy(Y));camera.lookAt(look);camera.rotateZ(tilt);
    camera.updateProjectionMatrix();camera.updateMatrixWorld();
  };
}

// Linear-HDR pipeline. One depth texture supports near-object contact
// darkening, light occlusion and reprojection. Everything stays linear until
// the final display transform, including the glow buffers.
export function film(renderer,compact){
  const samples=compact?0:4;
  const colorType=renderer.extensions.has('EXT_color_buffer_float')?T.HalfFloatType:T.UnsignedByteType;
  const source=new T.WebGLRenderTarget(4,4,{samples,type:colorType,depthTexture:new T.DepthTexture(4,4,T.UnsignedIntType)});
  const low=()=>new T.WebGLRenderTarget(4,4,{type:colorType,depthBuffer:false});
  const bloom=low(),scratch=low(),wide=low(),far=low();
  const ortho=new T.OrthographicCamera(-1,1,1,-1,0,1),blit=new T.Scene();
  const triangle=new T.BufferGeometry();
  triangle.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,3,-1,0,-1,3,0],3));
  const quad=new T.Mesh(triangle);quad.frustumCulled=false;blit.add(quad);
  const u={src:{value:source.texture},depthTex:{value:source.depthTexture},pixel:{value:new T.Vector2()},
    dir:{value:new T.Vector2()},hot:{value:bloom.texture},glare:{value:wide.texture},shine:{value:V()},
    tick:{value:0},motion:{value:new T.Matrix4()},velocity:{value:0},near:{value:0},far:{value:0}};
  function pass(code){
    return new T.ShaderMaterial({uniforms:u,depthTest:false,depthWrite:false,
      defines:compact?{LITE:1}:{},
      vertexShader:`varying vec2 v;
        void main(){v=position.xy*.5+.5;gl_Position=vec4(position,1.);}`,
      fragmentShader:`
        varying vec2 v;
        uniform vec2 pixel,dir;
        uniform sampler2D src,depthTex,hot,glare;
        uniform float tick,velocity,near,far;
        uniform vec3 shine;
        uniform mat4 motion;
        `+code});
  }
  const threshold=pass(`
    void main(){
      vec3 c=vec3(0.);
      for(int i=0;i<4;i++){
        vec2 o=vec2(i%2,i/2)*2.-1.;
        c+=min(vec3(19.),texture2D(src,v+o*pixel).rgb);
      }
      c*=.25;
      float m=max(max(c.r,c.g),c.b);
      gl_FragColor=vec4(c*smoothstep(1.09,3.75,m),1.);
    }`);
  const blur=pass(`
    void main(){
      vec3 c=texture2D(src,v).rgb*.227027;
      c+=(texture2D(src,v+dir*1.384615).rgb+texture2D(src,v-dir*1.384615).rgb)*.316216;
      c+=(texture2D(src,v+dir*3.230769).rgb+texture2D(src,v-dir*3.230769).rgb)*.070270;
      gl_FragColor=vec4(c,1.);
    }`);
  const final=pass(`
    float hash(vec2 p){return fract(52.982*.99*fract(dot(p,vec2(.06711056,.00583715))));}
    float zView(vec2 p){
      float d=texture2D(depthTex,p).x;
      return near*far/(far-d*(far-near));
    }
    vec3 display(vec3 v){
      // Fitted filmic shoulder with slightly more room in blue/cyan skies.
      v=max(vec3(0.),v*.83);
      return clamp((v*(2.51*v+.03))/(v*(2.43*v+.59)+.14),0.,1.);
    }
    void main(){
      float depth=texture2D(depthTex,v).x,z=zView(v);
      float grain=hash(gl_FragCoord.xy+tick);
      vec4 sample0=texture2D(src,v);
      vec3 color=sample0.rgb;
      #ifndef LITE
      if(z<34.){
        vec2 radius=pixel*clamp(92./z,1.,46.);
        float ao=0.;
        for(int i=0;i<10;i++){
          float a=float(i)*2.399963+grain*1.73;
          vec2 uv=v+vec2(cos(a),sin(a))*radius*(.14+.095*float(i));
          float dz=z-zView(uv);
          ao+=smoothstep(.024,.125,dz)*(1.-smoothstep(.1,.66,dz));
        }
        color*=1.-min(.29,ao*.047)*(1.-smoothstep(16.,33.,z));
      }
      if(velocity>1. && sample0.a>.17 && z>.12 && z<450.){
        vec4 prev=motion*vec4(v*2.-1.,depth*2.-1.,1.);
        vec2 delta=(prev.xy/prev.w*.5+.5-v)*.723;
        float blend=smoothstep(.8,6.,velocity)*smoothstep(.0009,.0042,length(delta));
        delta*=min(1.,.0215/(length(delta)+1.e-5));
        vec3 flow=color;float total=1.;
        for(int i=0;i<9;i++){
          vec2 uv=v+delta*((float(i)+grain)/9.-.448);
          vec4 tap=texture2D(src,uv);
          float weight=smoothstep(.17,.75,tap.a);
          flow+=tap.rgb*weight;total+=weight;
        }
        color=mix(color,flow/total,blend*.863);
      }
      #endif
      vec2 d=shine.xy-v,metric=vec2(pixel.y/pixel.x,1.);
      float r=length(d*metric);
      vec3 halo=texture2D(hot,v).rgb*.124+texture2D(glare,v).rgb*.14;
      color+=halo;
      if(shine.z>.0&&r<1.03){
        float vis=0.,sunlit=0.;
        // Integrate the whole solar disc. One depth comparison at its
        // centre would abruptly turn the lens effect on/off under leaves.
        for(int i=0;i<12;i++){
          float f=(float(i)+grain)/12.;
          vec2 uv=v+d*(1.-f*f);
          vis+=step(.999988,texture2D(depthTex,uv).x);
          float az=float(i)*2.399963;
          vec2 off=vec2(cos(az),sin(az))*.0109*sqrt((float(i)+.5)/12.)/metric;
          sunlit+=step(.99999,texture2D(depthTex,shine.xy+off).x);
        }
        float open=(sunlit/12.)*shine.z;
        float light=(vis/12.)*shine.z;
        float a=atan(d.y,d.x*metric.x)+.098;
        float dst=exp(-r*14.7);
        float streak=(pow(max(0.,cos(a*8.)),44.)+.39*pow(max(0.,cos(a*14.)),88.))*dst;
        float veil=(.156*light*exp(-r*4.55)+.149*open*exp(-r*5.58));
        color+=vec3(1.,.702,.359)*(veil+2.87*open*streak+.04*light*light*exp(-r*2.4));
        vec2 lens=v-.5;vec2 pivot=shine.xy-.5;
        float ghost=length((lens+pivot*.71)*metric);
        color+=vec3(.009,.016,.011)*open*shine.z*(1.-smoothstep(.047,.061,ghost));
      }
      vec2 k=v-.5;
      color*=1.-.53*dot(k,k);
      color=display(color);
      float lum=dot(color,vec3(.2126,.7152,.0722));
      color=mix(vec3(lum),color,1.025);
      color*=vec3(1.017,1.003,.977);
      color+=vec3(.001,.005,.011)*(1.-smoothstep(.0,.29,lum));
      gl_FragColor=vec4(color,1.);
      #include <colorspace_fragment>
      gl_FragColor.rgb+=.009*(grain-.5);
    }`);
  const size=new T.Vector2();
  function resize(){
    renderer.getDrawingBufferSize(size);
    const w=size.x,h=size.y;
    source.setSize(w,h);u.pixel.value.set(1/w,1/h);
    for(const rt of [bloom,scratch])rt.setSize(max(1,w>>2),max(1,h>>2));
    for(const rt of [wide,far])rt.setSize(max(1,w>>4),max(1,h>>4));
  }
  function draw(shader,target,src,dx=0,dy=0){
    u.src.value=src.texture;u.dir.value.set(dx/src.width,dy/src.height);
    quad.material=shader;renderer.setRenderTarget(target);renderer.render(blit,ortho);
  }
  const previous=new T.Matrix4(),vp=new T.Matrix4(),inverse=new T.Matrix4();
  let index=0;
  function render(scene,camera,speed,cut){
    renderer.setRenderTarget(source);renderer.render(scene,camera);
    draw(threshold,bloom,source);draw(blur,scratch,bloom,1,0);draw(blur,bloom,scratch,0,1);
    draw(blur,far,bloom,3.6,0);draw(blur,wide,far,0,1.2);
    const sun=u.shine.value.copy(camera.position).addScaledVector(sunDir,100).project(camera);
    sun.x=.5*sun.x+.5;sun.y=.5*sun.y+.5;
    sun.z=sun.z>=1?0:smooth(-.015,.066,sunDir.y)*smooth(.0,.14,min(sun.x,sun.y,1-sun.x,1-sun.y));
    vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
    inverse.copy(vp).invert();u.motion.value.multiplyMatrices(previous,inverse);
    previous.copy(vp);u.tick.value=index++%71;
    u.velocity.value=cut?0:speed;u.near.value=camera.near;u.far.value=camera.far;
    draw(final,null,source);
  }
  resize();return {render,resize};
}
