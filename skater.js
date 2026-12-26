import { T,V,C,Y,PI,TAU,sin,cos,mix,clamp,abs,max,min,exp,atan2,pow,smooth,group,mesh,loft,mat,texture,canvas,basic,Forge,cyl,box,mid,align } from './geo.js';
import { deckLevel,wheelRadius,axle,kit } from './equipment.js';
import { jersey,flex,joint,hem } from './tailor.js';
import { walkP as P,walkF as F,walkR as R,walkYaw as yaw,hWalk } from './route.js';
const up=V(0,1,0),down=V(0,-1),axis=V(1);
function soleOcclusion(){
  const tx=texture(canvas(128,128,c=>{
    const g=c.createRadialGradient(64,64,0,64,64,64);
    g.addColorStop(0,'rgba(255,255,255,.93)');g.addColorStop(.32,'rgba(255,255,255,.57)');g.addColorStop(.64,'rgba(255,255,255,.16)');g.addColorStop(1,'rgba(255,255,255,0)');
    c.fillStyle=g;c.fillRect(0,0,128,128);
  }));
  return basic('#1a1918',{map:tx,transparent:true,depthWrite:false});
}
function pantsSeat(){
  const f=new Forge();
  const shape=loft([[-.147,.002,.002,0,.001],[-.141,.064,.053,0,.007],[-.115,.13,.112,0,.017],
    [-.088,.156,.138,0,.023],[-.035,.179,.149,0,.023],
    [.045,.174,.141,0,.015],[.113,.155,.115,0,.009],[.116,.001,.001,0,.009]],40);
  f.add(shape,'#3d5161');
  const belt=loft([[.035,.174,.141,0,.015],[.059,.171,.139,0,.014]],36);
  f.add(belt,'#2a3440');
  for(const i of [-1,1]){
    f.curve([V(.026*i,.005,.164),V(.034*i,-.066,.151),V(.091*i,-.074,.127),V(.135*i,-.055,.104),V(.145*i,.018,.103)],.0015,'#89745d',5);
    f.curve([V(.033*i,-.009,.16),V(.082*i,-.028,.151),V(.144*i,.001,.106)],.0011,'#928166',4);
  }
  return f.build();
}
export function workshop(m){
  const parts=kit(m),seat=pantsSeat(),occlusion=soleOcclusion(),jerseys=new Map();
  function rider(scene,variant=0){
    const hero=variant===0;
    if(!jerseys.has(variant))jerseys.set(variant,jersey(variant,m,hero));
    const kit=jerseys.get(variant);
    const root=group(scene);root.name=hero?'Rider':'Companion';
    const board=group(root),deck=group(board,V(0,wheelRadius)),truck=group(board),torso=group(root),head=group(root);
    mesh(deck,parts.deck,parts.grip,V(0,-wheelRadius));
    mesh(truck,parts.trucks,m.metal);
    const wheels=[],sides=[];
    const shade=group(scene);
    const flat=new T.PlaneGeometry(1,1).rotateX(-PI/2),ao=occlusion.clone();
    const pad=mesh(shade,flat,ao,V(),false,false);pad.scale.set(.63,1,1.58);
    for(const z of [-axle,axle])for(const x of [-.108,.108]){
      const w=group(board,V(x,wheelRadius,z));
      const tire=mesh(w,parts.wheel,m.paint);tire.rotation.z=PI/2;
      wheels.push(w);
      const spot=mesh(shade,flat,ao,V(x,.001,z),false,false);spot.scale.set(.136,1,.142);
    }
    const shirt=mesh(torso,kit.geo.clone(),kit.material);
    const drape=hem(shirt,kit.geo);
    mesh(torso,kit.neck,m.paint);
    const waist=mesh(root,seat,kit.jeansMat);waist.scale.set(.93,.96,.91);
    mesh(head,parts.liner,m.paint);mesh(head,parts.shell,parts.shiny);mesh(head,parts.head,parts.skin);
    for(let i=0;i<2;i++){
      const sign=i*2-1;
      sides.push({
        sign,shoe:mesh(root,parts.shoes[i],m.paint),hand:mesh(root,parts.gloves[i],m.paint),
        leg:flex(root,'leg',kit.jeansMat,sign,hero),
        arm:flex(root,'arm',kit.skinMat,sign,hero),
        sleeve:flex(root,'sleeve',kit.sleeveMat,sign,hero)
      });
    }
    // Alpha in the offscreen HDR target marks objects which move with
    // the camera. This keeps shoes, spokes and lettering in focus while
    // the roadside is blurred by the previous/current view transforms.
    const bounced={value:0};
    if(hero){
      const holdout=new Map();
      root.traverse(o=>{
        if(!o.isMesh)return;
        const base=o.material;
        if(!holdout.has(base)){
          const copy=base.clone();
          const fabric=base===kit.material||base===kit.sleeveMat||base===kit.jeansMat;
          const skin=base===kit.skinMat||base===parts.skin;
          // A cotton fibre sheen is strongest at grazing angles. Attenuate
          // it by the actual light received, including tree and self shadow.
          copy.onBeforeCompile=s=>{
            s.uniforms.nightBounce=bounced;
            const edge=fabric||skin?`
              #if NUM_DIR_LIGHTS > 0
                vec3 eyeDir=normalize(vViewPosition);
                vec3 toSun=directionalLights[0].direction;
                float nDotV=clamp(dot(normal,eyeDir),0.,1.);
                float towards=smoothstep(-.24,.88,-dot(eyeDir,toSun));
                float rim=pow(1.-nDotV,2.68)*towards;
                float lit=dot(reflectedLight.directDiffuse,vec3(.299,.587,.114));
                float fibre=smoothstep(.0,.024,lit);
                vec3 scatter=mix(vec3(1.,.721,.438),sqrt(max(vec3(.0),diffuseColor.rgb)),.45);
                outgoingLight*=1.-.135*towards*(1.-smoothstep(.0,.19,lit));
                vec3 cityGlow=sqrt(max(diffuseColor.rgb,vec3(.001)))*vec3(.83,.94,1.21);
                outgoingLight+=nightBounce*cityGlow*(.029+.103*pow(1.-nDotV,3.8))*(1.-.75*fibre);
                outgoingLight+=scatter*rim*(.049+fibre*${fabric?'.61':'.27'});
              #endif
            `:'';
            s.fragmentShader='uniform float nightBounce;\n'+s.fragmentShader.replace('#include <opaque_fragment>',
              edge+'\n#include <opaque_fragment>\ngl_FragColor.a=.025;');
          };
          copy.customProgramCacheKey=()=>'cameraRelative'+(fabric?'Cloth':skin?'Skin':'');
          holdout.set(base,copy);
        }
        o.material=holdout.get(base);
      });
    }
    let measurements={};
    function pose(q,night=0){
      bounced.value=night;
      const {elapsed:t,travel:s,off,dir,lean:bank,slide:sl,jump:hop,speed:v,landing,push,roll,cycle=0}=q;
      const steer=bank*sl,air=smooth(0,.55,hop);
      const pressure=q.press*(1-sl)*(1-air)*(1-.68*push);
      const turnLoad=pressure*bank;
      const spin=q.spin||0,flip=spin*TAU*(q.spinDir||1);
      const clear=smooth(.001,.21,spin)*(1-smooth(.79,.999,spin));
      // Rise out of the tuck in a carve. Lead the turn with the shoulders,
      // balance laterally with the outside arm, keep a low centre in a slide.
      const carve=smooth(.139,.967,abs(bank))*(1-sl)*(1-air)*smooth(2,8,v);
      const drive=q.tuck*(1-sl*.9)*(1-.64*carve)*(1-.89*air)*(1-.45*pressure)*(1-.89*push);
      const handDown=smooth(.61,.944,sl)*smooth(.43,.91,abs(bank))*(1-air);
      const pre=q.ollie?smooth(.143,0,q.ollie):0;
      const liftoff=q.vy>0?.8*(1-smooth(.0,.38,hop)):0;
      const squash=clamp(pre*.8+liftoff+landing+air*.69);
      const wobble=sin(t*2.62)*.5+.5*sin(t*1.07);
      // Rear shoe clears the deck, moves forward, plants and pushes back.
      // During the force interval the outsole lies on the ground plane.
      // Keep that interval visible even when the ride is near top speed.
      const out=smooth(0,.14,cycle)*(1-smooth(.81,1,cycle))*push;
      const plant=smooth(.194,.34,cycle)*(1-smooth(.647,.84,cycle))*out;
      const stride=q.stepLength||.72;
      const sweep=clamp((cycle-.34)/.307),recover=smooth(.647,.785,cycle);
      const swing=(1-2*smooth(.28,.70,cycle))*(1-smooth(.753,.984,cycle));
      const load=smooth(.08,.345,cycle)*(1-smooth(.59,.893,cycle))*push;
      const balance=clamp(1-drive*.77-sl*.44);
      const world=P(s,off,hWalk+.002+hop),angle=yaw(s)+(dir<0?PI:0)-bank*.221-turnLoad*.104;
      const slope=Math.atan((P(s+1.5,off).y-P(s-1.5,off).y)/3)*dir;
      root.position.copy(world);root.rotation.set(slope*(1-.64*air),angle,0,'YXZ');
      board.position.set(0,0,0);
      board.rotation.order='YXZ';board.rotation.y=-steer*.52;
      board.rotation.x=hop>0?clamp(q.vy*.065,-.127,.21)*smooth(0,.22,hop)*(1-clear*.92):0;
      deck.rotation.z=-bank*.091-turnLoad*.104;
      deck.rotation.z*=1-clear*.96;
      board.updateMatrix();deck.updateMatrix();
      shade.position.copy(world);shade.position.y=world.y-hop+.006;
      shade.rotation.set(slope,angle+board.rotation.y+flip,0,'YXZ');
      ao.opacity=.6*exp(-hop*3.1);
      wheels.forEach(w=>{w.rotation.x=-roll/wheelRadius});
      // Hip, shoulder and head follow separate turns. Skate stance is side-on,
      // shoulders open toward the line of travel, the gaze leads the carve.
      const stance=1.11-.09*drive-.79*out-.14*sl+.18*steer+.08*turnLoad;
      const pelvis=V(.006+bank*(.144+.142*sl+.084*pressure)-.063*drive-.075*sl+.034*out,
        .988-.183*drive-.062*out-.121*load-.258*sl-.117*squash-.216*pressure+.026*clear+.008*wobble,
        .039+.043*drive-.161*out+.099*sweep*out+.019*bank);
      const bodyYaw=.55-.23*drive-.39*out+.127*swing*out+.10*steer+.035*wobble-.284*handDown-.128*bank*carve-.22*turnLoad+.11*clear*(q.spinDir||1);
      const pitch=.153+.674*drive+(.254+.117*load+.114*recover)*push+.42*sl+.375*handDown+.139*squash+.229*pressure+.017*wobble;
      const lean=.092+.19*bank+.292*turnLoad+.47*steer+.36*bank*handDown+.042*drive-.177*push+.072*push*swing;
      torso.rotation.set(-pitch,-bodyYaw,-lean,'ZXY');
      torso.scale.set(1+.06*drive,1-.028*sl,1+.054*drive);
      if(handDown>0){
        const lowShoulder=V(Math.sign(bank)*.184,.448,-.008).multiply(torso.scale).applyQuaternion(torso.quaternion);
        pelvis.y=mix(pelvis.y,clamp(.568-lowShoulder.y,.445,.672),handDown);
        pelvis.x+=bank*.034*handDown;
      }
      // Solve both foot plants before the pelvis. If a trailing foot would
      // overextend the knee, absorb the difference at the hips.
      const plants=sides.map(part=>{
        const i=part.sign,back=i>0;
        const foot=part.shoe;
        const footYaw=back?-1.29:mix(-.73,-.148,push);
        const pivot=V(back?-.055:-.042,deckLevel+.002-wheelRadius,back?.281:-.211);
        pivot.applyMatrix4(deck.matrix).applyMatrix4(board.matrix);
        const stanceRot=new T.Quaternion().setFromAxisAngle(Y,footYaw);
        stanceRot.premultiply(deck.quaternion).premultiply(board.quaternion);
        if(back&&out>.0001){
          const lift=smooth(.0,.115,cycle),reach=smooth(.122,.34,cycle),fold=smooth(.775,.97,cycle);
          const x=.305+.058*sin(cycle*PI)+.05*recover;
          const z=.24-.568*reach+stride*sweep+.139*recover-.255*fold;
          const toeBack=(1-smooth(.826,.97,cycle))*recover;
          const elevation=.172+.067*lift+.163*toeBack-.043*fold;
          const target=V(x,.001+(1-plant)*elevation,z);
          pivot.lerp(target,out);
          pivot.y+=(q.stroke==='recover'&&cycle<.647?.096:.036)*Math.sin(Math.PI*out);
          const pitch=.199*sin(reach*PI)-.789*toeBack-.062*fold;
          const stepRot=new T.Quaternion().setFromEuler(new T.Euler(pitch,-.075-.124*toeBack,-.087*(1-plant),'YXZ'));
          stanceRot.slerp(stepRot,out);
        }
        // Feet keep their forward-facing reference during a shove-it. Both
        // are solved before rotating the deck, trucks and four wheels together.
        if(clear>0){
          pivot.y+=clear*(back?.149:.212);
          pivot.x+=clear*(back?.077:-.047)*(q.spinDir||1);
          pivot.z+=clear*(back?.036:-.037);
          stanceRot.multiply(new T.Quaternion().setFromEuler(new T.Euler(back?.114:-.074,i*.087,.063*i)));
        }
        foot.position.copy(pivot);foot.quaternion.copy(stanceRot);
        const ankle=V(0,.093,0).applyQuaternion(stanceRot).add(pivot);
        const anchor=V(i*.094,0,0).applyAxisAngle(Y,-stance);
        const dx=pelvis.x+anchor.x-ankle.x,dz=pelvis.z+anchor.z-ankle.z;
        const reach=Math.sqrt(max(0,.874*.874-dx*dx-dz*dz));
        pelvis.y=min(pelvis.y,ankle.y+reach);
        return {part,i,back,pivot,ankle,anchor};
      });
      // Board follows a shallower arc. Catch it just before the landing.
      if(spin>0){
        board.rotation.y+=flip;
        board.position.y=-min(.071*clear,hop*.29);
        board.position.x=.034*sin(PI*2*spin)*(q.spinDir||1);
        board.updateMatrix();
      }
      waist.position.copy(pelvis);waist.rotation.set(-pitch*.28,-stance,-bank*.11,'ZXY');
      torso.position.copy(pelvis);
      torso.updateMatrix();
      const local=(x,y,z)=>V(x,y,z).applyMatrix4(torso.matrix);
      const neck=local(0,.637,-.041);
      const headRot=new T.Quaternion().setFromEuler(new T.Euler(-.046-.146*drive-.101*sl-.053*air,-.16-.36*bank-.099*steer-.04*sin(t*.71),-lean*.46,'YXZ'));
      head.quaternion.copy(headRot);
      head.position.copy(neck).add(V(0,.072,-.022).applyQuaternion(headRot));
      const jointReadings=[],legs=[];
      for(const {part,i,back,pivot,ankle,anchor} of plants){
        const hip=anchor.add(pelvis);
        const pole=V(.79-.18*drive+.22*sl-out*.55,.08,(i>0?.002:-.63)-out*.94-.052*bank);
        const knee=joint(hip,ankle,.437,.439,pole);
        const lateral=V().crossVectors(ankle.clone().sub(hip),pole).normalize();
        part.leg(hip,knee,ankle,lateral);legs.push({hip,knee});
        // Idle hands are slightly forward of the elbows and uneven in height.
        // Tuck the rear hand alongside the back, lead hand stays by the knee.
        const shoulder=local(i*.184,.448,-.008);
        const reach=abs(bank)*(.235+.076*(i*bank>0))+.13*balance*smooth(3,9,v);
        let wrist=shoulder.clone().add(V(i*(.299+reach)+.031,-.437+.029*i+.055*i*bank+.45*reach,
          -.197+.185*i+.053*sin(t*1.7+i)));
        const tuckTarget=back?pelvis.clone().add(V(.197,.213,.207)):pelvis.clone().add(V(-.235,-.148,-.351));
        wrist.lerp(tuckTarget,drive*.97*(1-.96*carve));
        const outside=i*bank<0;
        if(carve>.001)wrist.lerp(shoulder.clone().add(V(i*(outside?.542:.413),outside?-.091:-.313,
          -.108+.197*i)),carve*.85);
        if(pressure>.001){
          const tucked=shoulder.clone().add(V(i*(outside?.49:.27),outside?-.067:-.48,outside?-.295:.029));
          wrist.lerp(tucked,pressure*.926);
        }
        const action=shoulder.clone().add(V(i*(.183+.061*abs(swing)),-.41+.101*abs(swing),-.131+i*.39*swing));
        wrist.lerp(action,push*.964);
        if(sl>.001){
          const low=i*bank>0;
          const target=low?pelvis.clone().add(V(i*.515,-.567,-.064)):shoulder.clone().add(V(i*.51,.02,-.31));
          target.y=low?.16:target.y;wrist.lerp(target,sl);
          if(low)wrist.lerp(V(shoulder.x+i*.207,.052,shoulder.z+.046),handDown);
        }
        if(air>.001)wrist.lerp(shoulder.clone().add(V(i*.572,-.066,i*.123)),air*.91);
        const delta=wrist.clone().sub(shoulder);
        if(delta.length()>.583)wrist.copy(shoulder).addScaledVector(delta.normalize(),.583);
        const elbowPole=V(i*(.39+.42*drive),-.61,.94-.396*drive);
        const elbow=joint(shoulder,wrist,.308,.286,elbowPole);
        const plane=V().crossVectors(wrist.clone().sub(shoulder),elbowPole).normalize();
        part.arm(shoulder,elbow,wrist,plane);part.sleeve(shoulder,elbow,wrist,plane);
        const hand=part.hand;
        hand.position.copy(wrist);
        const fingerDir=wrist.clone().sub(elbow).normalize().lerp(V(0,-1,0),.27);
        if(back)fingerDir.lerp(V(-.71,-.58,.25),drive*.85*(1-carve));
        if(sl>.1&&i*bank>0)fingerDir.lerp(V(i*.43,-.211,-.84),sl);
        hand.quaternion.setFromUnitVectors(down,fingerDir.normalize());
        hand.rotateY(-i*1.34);
        if(i*bank>0&&handDown>0){
          const palm=new T.Quaternion().setFromEuler(new T.Euler(1.412,-i*.932,0,'YXZ'));
          hand.quaternion.slerp(palm,handDown);
        }
        if(hero)jointReadings.push({
          lengths:[hip.distanceTo(knee),knee.distanceTo(ankle),shoulder.distanceTo(elbow),elbow.distanceTo(wrist)].map(x=>+x.toFixed(3)),
          foot:pivot.toArray().map(n=>+n.toFixed(4)),sole:+pivot.y.toFixed(3),wrist:+wrist.y.toFixed(3)
        });
      }
      drape(torso,waist,legs,t,v);
      if(hero)measurements={boardRotation:+(flip*180/PI).toFixed(2),deckRoll:+(deck.rotation.z*180/PI).toFixed(2),
        boardOffset:+board.position.y.toFixed(3),bodyLean:+lean.toFixed(3),riderHeight:+(head.position.y+.136).toFixed(3),hip:+pelvis.y.toFixed(3),joints:jointReadings};
    }
    return {root,pose,show(b){root.visible=shade.visible=b},get info(){return measurements}};
  }
  return rider;
}
