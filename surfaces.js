import { T, clamp, mix, sin, cos, abs, min, max, sqrt, C, V, rng, canvas, texture, mat } from './geo.js';

// Periodic value noise. Mutable tables are local to the generator; the same
// scene seed always yields the same aggregate, tile joints and weathering.
function octave(out,size,count,gain,random){
  const lut=Float32Array.from({length:count*count},()=>random(-1,1)),mask=count-1,ratio=count/size;
  const cols=new Int32Array(size),ramp=new Float32Array(size);
  for(let x=0;x<size;x++){
    const f=x*ratio,i=f|0,t=f-i;cols[x]=i;ramp[x]=t*t*(3-2*t);
  }
  for(let y=0;y<size;y++){
    const a=cols[y]*count,b=((cols[y]+1)&mask)*count,v=ramp[y];
    for(let x=0,k=y*size;x<size;x++,k++){
      const i=cols[x],j=(i+1)&mask,t=ramp[x];
      out[k]+=gain*mix(mix(lut[a+i],lut[a+j],t),mix(lut[b+i],lut[b+j],t),v);
    }
  }
}
export function noise(size,seed,octaves){
  const out=new Float32Array(size*size),r=rng(seed);
  for(const [n,amp] of octaves)octave(out,size,n,amp,r);
  return out;
}
function data(bytes,n,srgb=false){
  const t=new T.DataTexture(bytes,n,n,T.RGBAFormat);
  if(srgb)t.colorSpace=T.SRGBColorSpace;
  t.wrapS=t.wrapT=T.RepeatWrapping;
  t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipMapLinearFilter;
  t.anisotropy=12;t.generateMipmaps=true;t.needsUpdate=true;return t;
}
export function noiseMap(n=512,seed=910){
  const a=noise(n,seed,[[4,.4],[8,.32],[16,.26],[32,.2],[64,.127],[128,.085],[256,.054]]);
  const b=noise(n,seed+7,[[16,.4],[32,.33],[64,.23],[128,.15],[256,.09]]);
  const c=noise(n,seed+9,[[8,.45],[16,.35],[32,.18],[64,.15],[128,.11]]);
  const p=new Uint8ClampedArray(n*n*4),r=rng(seed);
  for(let i=0;i<a.length;i++)p.set([127+137*a[i],127+148*b[i],127+140*c[i],r(0,255)],i*4);
  return data(new Uint8Array(p.buffer),n);
}
function fractures(n,random){
  const el=canvas(n,n,(c)=>{
    function split(x,y,a,steps,width){
      c.beginPath();c.moveTo(x,y);
      for(let i=0;i<steps;i++){
        a+=random(-.43,.43);
        x+=sin(a)*random(2,8);y+=cos(a)*random(2,8);
        c.lineTo(x,y);
      }
      c.lineJoin=c.lineCap='round';
      c.lineWidth=width*2.4;c.strokeStyle='rgba(255,255,255,.16)';c.stroke();
      c.lineWidth=width;c.strokeStyle='rgba(255,255,255,.74)';c.stroke();
    }
    for(let i=0;i<8;i++)split(random(70,n-70),random(45,n-45),random(-3,3),random(8,60),random(.6,2));
  });
  return el.getContext('2d').getImageData(0,0,n,n).data;
}
function natural(kind,n,seed,base){
  const r=rng(seed), N=n*n,mask=n-1;
  const diffuse=new Uint8ClampedArray(4*N),normal=new Uint8ClampedArray(4*N),height=new Float32Array(N);
  const w=noise(n,seed,[[2,.42],[4,.4],[8,.29],[16,.25],[32,.18],[64,.13],[128,.11],[256,.1]]),
    grit=noise(n,seed*3,[[64,.16],[128,.3],[256,.46],[n>>1,.42]]);
  const road=kind==='road'||kind==='promenade',paver=kind==='paver'||kind==='kerb',rock=kind==='rock',
    sand=kind==='sand',turf=kind==='turf',cloth=kind==='cloth',bark=kind==='bark',denim=kind==='denim';
  const cracks=road?fractures(n,r):null;
  const tx=kind==='kerb'?4:6,ty=kind==='kerb'?4:12;
  const stoneTints=Float32Array.from({length:tx*ty},()=>r(-13,15));
  for(let y=0,k=0;y<n;y++)for(let x=0;x<n;x++,k++){
    const x0=x/n,y0=y/n, f=w[k], g=grit[k], speck=r(-1,1),i=k*4;
    let d=f*14+g*15+speck*13,h=.3*g+.29*speck,rough=207+f*17+speck*15,hue=0;
    if(road){
      const chip=abs(g+.35*speck)>.61 ? 1:0;
      const crack=cracks[i+3]/255;
      const binder=sin(25.13274*x0+f*.24);
      const wear=kind==='promenade'? .35:1;
      const rubber=max(0,binder+g*.05)*wear;
      d=f*21+g*28+speck*26+chip*21-crack*48-rubber*6;
      h=g*.56+speck*.43+chip*.31-crack*1.1+f*.34;
      rough=185+g*26+speck*24+f*34+chip*22-rubber*14;
      hue=g*3+f*9;
    }else if(paver){
      const b=y0*ty,iy=b|0,a=x0*tx+(iy%2)*.5,ix=a|0;
      const dx=(.5-abs(a-ix-.5))*n/tx,dy=(.5-abs(b-iy-.5))*n/ty;
      const edge=min(dx,dy)+g*.53+speck*.19;
      const groove=clamp((1.78-edge)*1.45),bevel=clamp((3.15-edge)*.47);
      const v=stoneTints[iy*tx+ix%tx];
      d+=v-68*groove-8*bevel;h=.14*g+.14*speck-2.15*bevel-.73*groove+.03*v;
      rough=191+v+21*f+speck*22+groove*26;
      hue=v*.45+f*5;
    }else if(rock){
      const strata=sin(f*15+25.1327*x0+50.265*y0+g*.62);
      h=.6*g+.43*speck+strata+f*4;d=f*55+g*27+strata*10+speck*20;
      rough=208+f*23+g*15;hue=f*18;
    }else if(sand){
      const ripple=sin(y0*100.53+sin(x0*25.132+f*6)*.65+f*5);
      d=f*16+g*5+speck*14+ripple*2.4;h=ripple*.4+g*.18+speck*.16;
      rough=204+f*24;hue=f*12;
    }else if(turf){
      d=f*34+g*26+speck*24;h=g*.74+speck*.7;hue=f*24+speck*8;
    }else if(bark){
      const line=sin(2*3.14159265*(y0*13+f*.23)+x0*6.2832);
      d=f*29+g*22+speck*17+line*9-34*max(0,line-.48);h=line*1.48+g*.6+speck*.3;
    }else if(cloth||denim){
      const thread=.46*sin(1.570796*(x+2*y))+.5*cos(1.570796*(y-x));
      d=f*(denim?21:7)+g*6+speck*7+thread*(denim?13:7);h=thread*.2+speck*.08;
      rough=221+speck*16;
    }
    diffuse[i]=base[0]+d+hue;diffuse[i+1]=base[1]+d;diffuse[i+2]=base[2]+d-hue;
    diffuse[i+3]=rough;height[k]=h;
  }
  // One RGBA tile stores albedo and perceptual roughness. Derive a separate
  // tangent-space unit normal by central differences across the repeating seam.
  const strength=rock?.88:paver?.48:road?.59:.48;
  for(let y=0,k=0;y<n;y++)for(let x=0;x<n;x++,k++){
    const dx=(height[y*n+((x-1)&mask)]-height[y*n+((x+1)&mask)])*strength;
    const dy=(height[((y-1)&mask)*n+x]-height[((y+1)&mask)*n+x])*strength;
    const z=127/sqrt(1+dx*dx+dy*dy),i=k*4;
    normal[i]=128+dx*z;normal[i+1]=128+dy*z;normal[i+2]=128+z;normal[i+3]=255;
  }
  return {albedo:data(new Uint8Array(diffuse.buffer),n,true),normalMap:data(new Uint8Array(normal.buffer),n)};
}

export function materials(compact=false){
  const field=noiseMap(),cache=new Map();
  function tile(kind,n,base,scale=1,macro=0){
    if(!cache.has(kind))cache.set(kind,natural(kind,compact&&n>512?n/2:n,93+cache.size*641,base));
    const maps=cache.get(kind),m=mat(0xffffff,1,{map:maps.albedo,normalMap:maps.normalMap,normalScale:new T.Vector2(scale,scale)});
    // The alpha channel never passes through sRGB decoding. Keep it for
    // roughness, opaque in the diffuse shader. A second, world-space frequency
    // breaks visible repeats along the long road and beach.
    m.onBeforeCompile=shader=>{
      shader.uniforms.uField={value:field};shader.uniforms.uMacro={value:macro};
      shader.vertexShader='varying vec3 vSite;\n'+shader.vertexShader.replace('#include <worldpos_vertex>',
        '#include <worldpos_vertex>\nvSite=(modelMatrix*vec4(transformed,1.)).xyz;');
      shader.fragmentShader='uniform sampler2D uField; uniform float uMacro; varying vec3 vSite;\n'+shader.fragmentShader
        .replace('#include <map_fragment>',`
          vec4 packedD = texture2D(map,vMapUv);
          vec3 mottling = texture2D(uField,vSite.xz*0.022+vSite.y*0.005).rgb - 0.5;
          float stain=dot(mottling,vec3(.77,.44,.32))*uMacro;
          diffuseColor.rgb *= packedD.rgb * clamp(vec3(1.+stain)+mottling.brr*.14*uMacro,.52,1.43);`)
        .replace('#include <roughnessmap_fragment>',`
          float roughnessFactor=clamp(roughness*(packedD.a+.162*stain),.405,1.0);`);
    };
    m.customProgramCacheKey=()=>'weatheredTile';
    m.name=kind;return m;
  }
  const surface={
    field,road:tile('road',1024,[73,75,76],.95,.9),lane:tile('promenade',1024,[117,99,87],.87,.78),
    paver:tile('paver',1024,[175,168,153],1,.69),kerb:tile('kerb',512,[174,175,167],.87,.42),
    rock:tile('rock',512,[138,129,112],1,.82),sand:tile('sand',512,[205,177,137],.7,.64),
    turf:tile('turf',512,[89,103,54],.9,1.12),bark:tile('bark',512,[161,144,123],1,.22),
    cloth:tile('cloth',256,[232,232,227],.6),denim:tile('denim',512,[198,203,212],.7),
    paint:mat('#ffffff',.75,{vertexColors:true}),metal:mat('#ffffff',.36,{metalness:.52,vertexColors:true}),
    plain:mat('#ffffff',.79),steel:mat('#ffffff',.4,{metalness:.6}),
    flat:mat('#ffffff',.92,{vertexColors:true,side:T.DoubleSide})
  };
  surface.road.roughness=.929;surface.lane.roughness=.948;
  surface.sand.vertexColors=surface.turf.vertexColors=surface.rock.vertexColors=true;
  return surface;
}
