import { T,V,C,PI,TAU,sin,cos,pow,abs,sqrt,max,min,clamp,mix,smooth,curvePow,grid,mesh,group,loft,Forge,cyl,ball,beveled,mat,profile,canvas,texture,basic } from './geo.js';

export const deckLevel=.109,wheelRadius=.037,axle=.346;
const ivory='#e8dfcb',ink='#1b2528',rubber='#242421',gum='#845130',nickel='#a6b0af';

function board(m){
  const deck=new Forge(),trucks=new Forge(),gloss=new Forge();
  // Concave, laminated drop deck with a narrowed waist at each truck.
  function shape(u,v,top){
    const a=u*TAU,ss=sin(a),cc=cos(a);
    const z=.509*curvePow(cc,.53)*v;
    const end=abs(z);
    const wheelWell=smooth(.24,.345,end)*(1-smooth(.35,.42,end));
    const x=.125*curvePow(ss,.64)*v*(1-.15*wheelWell+.025*cos(z*15));
    const y=deckLevel+.0095*pow(abs(x)/.125,2.45)+.049*pow(smooth(.38,.56,end),1.36)-.004*wheelWell;
    return V(x,y+top,z);
  }
  const skin=level=>grid(84,11,(u,v)=>shape(u,v,level),{seam:true,reverse:level===0});
  deck.add(skin(0),'#242726');
  deck.add(skin(-.016),'#245e5b');
  for(let i=0;i<6;i++){
    const colors=['#ac6636','#f0cb96','#b48358','#e2b97e','#6c4836','#edc891'];
    deck.add(grid(84,1,(u,v)=>shape(u,1,-.016+(i+v)*.016/6),{seam:true}),colors[i]);
  }
  for(const z of [-.287,.265,.287])deck.block(V(0,deckLevel+.001,z),V(.165,.001,.005),'#a99778');
  for(const sign of [-1,1]){
    const z=sign*axle;
    trucks.add(beveled(.071,.012,.083,.004,1),ink,V(0,.086,z));
    trucks.add(cyl,'#b77d32',V(0,.066,z),V(.021,.029,.021));
    trucks.rod(V(0,.087,z-sign*.034),V(0,.043,z+sign*.011),.014,nickel);
    trucks.rod(V(-.126,wheelRadius,z),V(.126,wheelRadius,z),.0075,'#545a57');
    for(const side of [-1,1]){
      trucks.rod(V(0,.047,z),V(side*.09,.037,z),.0125,'#899593',new T.CylinderGeometry(.59,1.35,1,12));
      trucks.rod(V(side*.127,.037,z),V(side*.134,.037,z),.0082,'#bdc3ba',new T.CylinderGeometry(1,1,1,6));
      for(const edge of [-.029,.029]){
        const p=V(.023*side,.108,z+edge);
        trucks.add(cyl,'#9fa69c',p,V(.0057,.0024,.0057));
        trucks.block(p.add(V(0,.0016,0)),V(.0057,.001,.0018),ink,.73);
      }
    }
  }
  const wheel=new Forge();
  const rows=[[-.024,.011],[-.024,.0285],[-.021,.034],[-.016,.0365],[-.011,.037],[.012,.037],[.018,.0366],[.022,.0347],[.024,.029],[.024,.011]].map(([h,r])=>[h,r,r]);
  wheel.add(loft(rows,32),'#d19451');
  for(const side of [-1,1]){
    wheel.add(cyl,'#363f38',V(0,side*.024),V(.015,.003,.015));
    wheel.add(cyl,nickel,V(0,side*.025),V(.01,.0036,.01));
    wheel.add(new T.TorusGeometry(.021,.0018,6,26),'#edd6a8',V(0,side*.024,0),V(1,1,1),V(PI/2,0,0));
    for(let j=0;j<3;j++){
      const a=j*TAU/3;
      wheel.block(V(sin(a)*.026,side*.024,cos(a)*.026),V(.008,.001,.003),ink,a);
    }
  }
  const grit=m.road.normalMap;
  return {deck:deck.build(),trucks:trucks.build(),wheel:wheel.build(),grip:mat(0xffffff,.82,{vertexColors:true,normalMap:grit,normalScale:new T.Vector2(.32,.32)})};
}

function trainer(side){
  const shoe=new Forge();
  // Origin on the ankle axis on the sole. Toe points down local -Z.
  function sole(low,height,width,length,offset,color){
    const g=loft([[low,.001,.001],[low,.94*width,.98*length],[low+.002,width,length],
      [low+height-.002,width,length],[low+height,.99*width,.99*length],[low+height,.001,.001]],36,
      (p,a)=>{
        p.x*=pow(max(.015,abs(sin(a))),-.25);
        p.x*=1.0+.09*sin((.067-p.z)*17);
        p.x+=side*.007*smooth(.028,-.117,p.z);
        p.z+=offset;p.y+=.013*pow(smooth(-.107,-.207,p.z),2)+.004*smooth(.052,.077,p.z);
        return p;
      });
    shoe.add(g,color);
  }
  sole(0,.009,.055,.14,-.064,'#754926');
  sole(.007,.024,.056,.14,-.064,'#e6decb');
  sole(.02,.003,.0567,.1404,-.064,ink);
  const upper=loft([[.026,.052,.137,0,-.064,.74],[.036,.054,.139,0,-.064,.74],
    [.051,.051,.131,0,-.063,.73],[.061,.047,.118,0,-.054,.72],
    [.068,.046,.094,0,-.03,.89],[.087,.044,.075,0,-.009,.87],[.107,.042,.059,0,.002,.96],
    [.108,.036,.051,0,.002],[.08,.032,.041,0,.002]],40,(p,a,t)=>{
      p.x+=side*.006*smooth(-.018,-.16,p.z);
      p.y+=.015*smooth(-.134,-.199,p.z)-.012*smooth(.085,.106,p.y)*sin(a)**2;
      return p;
    });
  shoe.add(upper,'#22353c');
  const toe=grid(22,5,(u,v)=>{
    const a=mix(PI*.55,PI*1.45,u),x=.053*sin(a)*(1-.055*v),z=-.064+.141*cos(a)*(1-.038*v);
    return V(x+side*.006,.03+v*(.024-.008*abs(sin(a)))+.013*smooth(-.113,-.198,z),z);
  });
  shoe.add(toe,'#405257');
  for(const i of [-1,1]){
    const path=[V(i*.046,.06,.023),V(i*.051,.07,-.027),V(i*.048,.051,-.058),V(i*.053+side*.004,.054,-.105),V(i*.05+side*.005,.047,-.136)];
    shoe.curve(path,.0049,ivory,6,14);
    shoe.curve([V(i*.04,.085,.022),V(i*.046,.068,-.024),V(i*.049,.048,-.055)],.0015,'#a29c84',4);
    for(let j=0;j<5;j++){
      const t=j/4;
      shoe.oval(V(i*(.025+t*.004),.095-t*.03,-.055-.073*t),V(.0043,.0026,.0047),nickel);
    }
  }
  shoe.add(beveled(.066,.019,.104,.007,1),'#455357',V(0,.082,-.086),V(1,1,1),V(-.414,0,0));
  for(let j=0;j<5;j++){
    const t=j/4,z=-.057-.074*t,h=.1-.031*t;
    const a=.024+t*.005;
    shoe.curve([V(-a,h-.004,z+.005),V(0,h+.004,z),V(a,h-.004,z-.005)],.0028,ivory,5,5);
    if(j<4)shoe.curve([V(-a,h-.01,z-.012),V(.003,h+.001,z-.008),V(a,h-.005,z+.003)],.0022,'#d6ccb5',5,4);
  }
  shoe.block(V(0,.087,.06),V(.044,.017,.007),'#ac3f25');
  shoe.block(V(0,.088,.064),V(.028,.003,.0013),ivory);
  shoe.add(cyl,'#d3cdbc',V(0,.083,0),V(.036,.047,.04));
  return shoe.build();
}

function helmet(){
  const h=new Forge(),satin=new Forge(),skin=new Forge();
  const rows=[[-.036,.102,.111,0,.007],[-.027,.114,.128,0,.004],[.013,.119,.139],
    [.049,.114,.136],[.077,.103,.123],[.099,.086,.108],[.116,.064,.082],
    [.128,.041,.054],[.133,.02,.026],[.135,.0004,.0005]];
  function shell(p,a,t){
    p.y+=(-.036*max(0,cos(a))+.025*max(0,-cos(a)))*(1.-smooth(.0,.66,t));
    return p;
  }
  const g=loft(rows,64,shell);
  const attr=g.attributes.position,colors=[];
  for(let i=0;i<attr.count;i++){
    const x=abs(attr.getX(i)),col=x<.015?'#e4e0cb':x<.019?'#b64c31':x<.024?'#e4dfc3':'#253b40';
    const c=C(col);colors.push(c.r,c.g,c.b);
  }
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3));satin.add(g);
  const rim=Array.from({length:56},(_,i)=>{const a=i*TAU/56;return shell(V(.111*sin(a),-.029,.127*cos(a)+.006),a,0)});
  h.curve(rim,.0065,'#1d2221',8,64,true);
  h.oval(V(0,-.052,.093),V(.08,.031,.036),'#292727');
  h.oval(V(0,-.059,.13),V(.025,.019,.011),'#171b1b');
  for(const i of [-1,1]){
    for(const z of [-.046,.044]){
      h.oval(V(.044*i,.121,z),V(.009,.004,.024),'#141b1b',V(z*.8,0,-i*.33));
    }
    h.curve([V(i*.102,-.033,.066),V(i*.098,-.084,.005),V(i*.069,-.126,-.043),V(i*.026,-.14,-.058)],.0066,'#171b1b',7);
    h.curve([V(i*.11,-.014,-.054),V(i*.098,-.069,-.044),V(i*.087,-.097,-.008)],.0058,'#212625');
    h.oval(V(.109*i,.015,.048),V(.005,.007,.007),'#d5b671');
    skin.oval(V(i*.087,-.053,-.006),V(.018,.036,.022),'#bc7951');
    skin.oval(V(i*.096,-.054,-.003),V(.011,.022,.014),'#955337');
  }
  // Sculpted brow / nose / cheek / chin cross sections.
  const jaw=[[-.158,.003,.007,0,-.078],[-.156,.023,.03,0,-.076],[-.15,.04,.05,0,-.064],
    [-.139,.052,.072,0,-.045],[-.126,.063,.08,0,-.034],[-.118,.067,.085,0,-.03],
    [-.111,.068,.087,0,-.031],[-.106,.07,.09,0,-.029],[-.101,.072,.091,0,-.027],
    [-.094,.074,.093,0,-.023],[-.088,.075,.094,0,-.022],[-.083,.076,.095,0,-.021],
    [-.077,.078,.096,0,-.02],[-.07,.081,.099,0,-.018],[-.06,.083,.101,0,-.016],
    [-.05,.086,.101,0,-.014],[-.039,.086,.103,0,-.013],[-.031,.087,.104,0,-.013],
    [-.02,.089,.106,0,-.009],[.002,.092,.108,0,-.008],[.065,.079,.091]];
  const near=(x,a,w)=>Math.exp(-((x-a)**2)/(w*w));
  const head=loft(jaw,72,(p,a)=>{
    const forward=max(0,-cos(a)),x=abs(p.x),y=p.y;
    const nose=near(x,0,.013)*(.027*near(y,-.079,.012)+.013*near(y,-.061,.027));
    const cheek=.0058*near(x,.047,.019)*near(y,-.077,.021);
    const orbit=.005*near(x,.035,.026)*near(y,-.049,.01);
    p.z-=forward*(nose+cheek-orbit+.0033*near(x,.018,.012)*near(y,-.105,.009));
    p.y+=.0295*(1-forward)*near(y,-.133,.029);return p;
  });
  const faceColor=[];
  for(let j=0;j<head.attributes.position.count;j++){
    const v=head.attributes.position,x=abs(v.getX(j)),y=v.getY(j),z=v.getZ(j);
    const shade=1-.24*smooth(-.056,-.007,y)-.158*smooth(-.118,-.15,y);
    const warm=near(x,.054,.025)*near(y,-.083,.022)*smooth(.02,-.052,z);
    const c=C('#be835f').lerp(C('#b96d56'),.44*warm).multiplyScalar(shade);
    faceColor.push(c.r,c.g,c.b);
  }
  head.setAttribute('color',new T.Float32BufferAttribute(faceColor,3));
  skin.add(head,0xffffff);
  for(const s of [-1,1]){
    skin.oval(V(s*.01,-.084,-.126),V(.009,.006,.008),'#b27352');
    skin.oval(V(s*.008,-.088,-.131),V(.0043,.0019,.003),'#603a2d');
    const rim=loft([[-.018,.016,.004],[-.016,.028,.005,0,0,.64],[-.008,.035,.005,0,0,.54],
      [.012,.038,.005,0,0,.57],[.017,.033,.005,0,0,.57],[.019,.005,.002]],24);
    const at=V(s*.041,-.051,-.116),rot=V(.17,-s*.354,s*.061);
    h.add(rim,'#162125',at,V(1.087,1.11,1.03),rot);
    satin.add(rim,'#314b56',at.clone().add(V(0,0,-.003)),V(1,1,1),rot);
    h.curve([V(s*.075,-.045,-.104),V(s*.088,-.036,-.065),V(s*.091,-.033,.014)],.0048,'#252726',6);
    h.block(V(s*.08,-.041,-.098),V(.005,.004,.012),'#b69867',s*.36);
    h.curve([V(.098*s,-.022,-.024),V(.084*s,-.037,-.023),V(.084*s,-.059,-.023)],.006,'#302420',6);
  }
  h.curve([V(-.011,-.046,-.128),V(0,-.043,-.131),V(.011,-.046,-.128)],.0034,'#152227',6);
  skin.curve([V(-.025,-.106,-.116),V(-.009,-.106,-.121),V(0,-.107,-.1218),V(.009,-.106,-.121),V(.025,-.106,-.116)],.0025,'#874c41',6,12);
  skin.curve([V(-.018,-.108,-.117),V(0,-.11,-.12),V(.018,-.108,-.117)],.0023,'#b56a57',6);
  h.curve([V(-.026,-.139,-.058),V(0,-.145,-.057),V(.026,-.139,-.058)],.0065,'#282b2a',6);
  const hair=loft([[-.09,.072,.063,0,.035],[-.077,.086,.081,0,.025],[-.058,.092,.089,0,.023],[-.009,.099,.098,0,.018]],34,
    (p,a,t)=>{p.y+=.011*sin(a*5)*(1-t)+.048*max(0,-cos(a));return p});
  h.add(hair,'#261e1a');
  return {liner:h.build(),shell:satin.build(),head:skin.build()};
}
function glove(side){
  const a=new Forge();
  a.add(loft([[-.115,.029,.018],[-.1,.044,.021],[-.062,.044,.026],[-.033,.035,.024],[.018,.034,.027]],24),'#202928');
  for(let i=0;i<4;i++){
    const x=(i-1.5)*.021,l=[.069,.076,.068,.052][i],s=i*.003;
    a.curve([V(x,-.092+s,0),V(x*1.07,-.115+s,.004),V(x*1.09,-.099-l*.73,.012),V(x,-.094-l,.027)],.0096,i===3?'#202828':'#151d1c',7,7);
    a.oval(V(x,-.094-l,.027),V(.0096,.01,.0095),'#111719');
    a.oval(V(x,-.096,-.014),V(.009,.014,.006),'#323c3c');
  }
  a.curve([V(-side*.027,-.047,.007),V(-side*.053,-.061,.021),V(-side*.057,-.092,.042)],.014,'#242c28');
  a.oval(V(0,-.068,.022),V(.037,.035,.011),'#aa7944');
  a.add(cyl,'#111a1c',V(0,-.012,0),V(.041,.027,.034));
  a.block(V(0,-.013,-.035),V(.027,.012,.003),'#c88c41');
  return a.build();
}
export function kit(m){
  return {...board(m),...helmet(),shoes:[trainer(-1),trainer(1)],gloves:[glove(-1),glove(1)],
    shiny:mat(0xffffff,.31,{metalness:.16,vertexColors:true}),
    skin:mat(0xffffff,.63,{vertexColors:true})};
}
