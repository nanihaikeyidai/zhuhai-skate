import {T,V,PI,TAU,sin,cos,rng,Forge,loft,cyl,grid} from './geo.js';

// The same storefront has a painted far layer and a near layer of physical
// depth. Everything is laid out in local metres along the front of an arcade.
export function stock(g,r,kind){
  function oval(x,y,a,b,tint,angle=0){
    g.fillStyle=tint;g.beginPath();g.ellipse(x,y,a,b,angle,0,TAU);g.fill();
  }
  function plant(x,y,s,flowers=false){
    g.fillStyle='#a15c3e';g.fillRect(x-12*s,y-22*s,24*s,23*s);
    g.fillStyle='#cb8e5a';g.fillRect(x-14*s,y-24*s,28*s,6*s);
    for(let k=0;k<16;k++){
      const a=k*2.4,dx=sin(a)*r(8,26)*s,dy=r(26,67)*s;
      oval(x+dx,y-dy,r(4,9)*s,r(9,22)*s,r.pick(['#7d8850','#3c6046','#789645','#58773f','#547263']),a);
      if(flowers&&k%3===0)oval(x+dx,y-dy-8*s,6*s,7*s,r.pick(['#ffcc7a','#cc695a','#e6897b']));
    }
  }
  function frame(x,y,w,h,tint){
    g.fillStyle='#251e1a';g.fillRect(x,y,w,h);
    g.fillStyle=tint;g.fillRect(x+3,y+3,w-6,h-6);
  }
  for(const side of [0,512]){
    g.save();g.beginPath();g.rect(side,186,512,284);g.clip();g.translate(side,0);
    const wall=['#463a2e','#453226','#495948','#705140','#69847b','#2b4346','#573630','#413e33'][kind];
    const fill=g.createLinearGradient(0,165,0,481);
    fill.addColorStop(0,'#16282d');fill.addColorStop(.55,wall);fill.addColorStop(1,'#282927');
    g.fillStyle=fill;g.fillRect(0,176,512,304);
    if(kind===0||kind===7){
      for(let j=0;j<4;j++){
        const y=kind===0?225:268;
        frame(12+j*122,y,115,247,'#2d2620');
        for(let k=0;k<5;k++){
          const base=y+(k+1)*45;
          for(let x=0;x<101;){
            const w=r(4,12),h=r(19,39);
            g.fillStyle=r.pick(['#bb5939','#d7bb90','#76764f','#a98861','#47696c','#d9aa57','#996c42']);
            g.fillRect(17+j*122+x,base-h,w-1,h);
            g.fillStyle='#fbdf9b77';g.fillRect(17+j*122+x,base-h+7,w-1,2);
            x+=w;
          }
          g.fillStyle='#a0764a';g.fillRect(15+j*122,base,109,4);
        }
      }
      if(kind===7){
        for(let i=0;i<3;i++){
          frame(27+i*143,320,89,126,'#e3d9bf');
          g.fillStyle='#835338';g.fillRect(35+i*143,332,75,13);
          g.fillStyle='#9b9080';for(let k=0;k<7;k++)g.fillRect(34+i*143,359+k*11,r(34,74),4);
        }
      }
    }else if(kind===2){
      for(let j=0;j<3;j++){
        const y=305+j*78;
        g.fillStyle='#b09064';g.fillRect(0,y,512,7);
        for(let i=0;i<7;i++)plant(25+i*72+r(-10,12),y,r(.8,1.24),j!==1);
      }
    }else if(kind===4){
      for(let i=0;i<7;i++){
        g.save();g.translate(40+70*i,363);g.rotate(r(-.18,.18));
        oval(0,0,28,r(100,139),r.pick(['#d38055','#decba6','#88aea5','#c3ba71']));
        g.fillStyle='#264b49';g.fillRect(-26,15,52,19);
        g.fillStyle='#eee4be';g.fillRect(-25,37,50,7);
        g.fillStyle='#7f664a';g.fillRect(-1,-97,2,201);g.restore();
      }
    }else if(kind===5){
      const line=(a,b,color,width)=>{
        g.strokeStyle=color;g.lineWidth=width;g.beginPath();g.moveTo(...a);g.lineTo(...b);g.stroke();
      };
      for(const [x,y] of [[22,368],[301,392],[115,265]]){
        for(const i of [0,128]){
          g.strokeStyle='#1b2425';g.lineWidth=6;g.beginPath();g.arc(x+41+i,y,39,0,TAU);g.stroke();
          for(let j=0;j<10;j++)line([x+41+i,y],[x+41+i+37*sin(j*.628),y+37*cos(j*.628)],'#93907d',1.2);
        }
        for(const [a,b,c,d] of [[41,0,79,-53],[41,0,105,0],[105,0,79,-53],[105,0,145,-56],[79,-53,145,-56],[169,0,145,-56]]){
          line([x+a,y+b],[x+c,y+d],'#dd9950',6);
        }
        line([x+65,y-58],[x+89,y-58],'#202325',8);
      }
    }else{
      for(let i=0;i<3;i++){
        frame(22+147*i,219,130,101,kind===1?'#213f3f':'#795238');
        for(let j=0;j<6;j++){
          g.fillStyle='#e9cc91';g.fillRect(33+147*i,230+j*13,r(41,89),3);
          g.fillRect(127+147*i,230+j*13,13,3);
        }
      }
      g.fillStyle='#553623';g.fillRect(0,383,512,91);
      for(let j=0;j<40;j++){g.fillStyle='#c08954';g.fillRect(j*13,384,7,76)}
      g.fillStyle='#d5b580';g.fillRect(0,374,512,11);
      if(kind===3){
        frame(21,296,381,78,'#87694d');
        for(let k=0;k<2;k++)for(let i=0;i<8;i++){
          oval(i*47+46,316+33*k,r(14,22),r(9,14),'#edb465',-.33);
          oval(i*47+44,312+33*k,9,3.1,'#ffe0a0',-.55);
        }
      }else{
        frame(42,339,131,39,'#a69e8b');
        g.fillStyle='#312624';g.fillRect(54,350,108,17);
        for(let i=0;i<5;i++)frame(226+i*29,348,25,27,'#c5b89f');
      }
      plant(449,378,1.9);
    }
    g.fillStyle='rgba(12,36,49,.21)';g.fillRect(0,180,512,300);
    g.restore();
  }
}

// Keep doors, signs and planters clear of the columns and the roadside trees.
export function frontage(span,types,index){
  const f=new Forge(),r=rng(407+index*319),metal='#3c4b4c',light='#e5d8b4',warm='#915632';
  const plantGeo=grid(2,5,(u,v)=>V((u-.5)*.16*sin(PI*v),v*.53-.29*v*v,.314*v*v+sin(PI*u)*.045));
  const terra=new T.CylinderGeometry(.289,.211,.458,12);
  const seat=new T.CylinderGeometry(.16,.16,.044,12);
  const rod=new T.CylinderGeometry(1,1,1,5);
  function planter(z,h,florist){
    const x=.671;
    f.add(terra,r.pick(['#ae754e','#bb9a7c','#495957']),V(x,h+.231,z));
    f.add(cyl,'#4c4134',V(x,h+.467,z),V(.26,.021,.26));
    f.add(cyl,'#ecb482',V(x,h+.421,z),V(.296,.033,.296));
    for(let k=0;k<23;k++){
      const a=k*2.4;
      const color=florist&&k%5===0?'#c86055':r.pick(['#769039','#648135','#477659','#aab149']);
      f.add(plantGeo,color,V(x+.109*sin(a),h+.474,z+.109*cos(a)),V(.89,r(.69,1.93),r(.513,1.09)),V(r(-.719,.335),a,.14));
    }
  }
  for(let j=0;j<2;j++){
    const kind=types[j],center=(j-.5)*span*.5;
    const accent=['#27534b','#944d38','#39664b','#a56c3b','#247079','#38565b','#933f36','#314452'][kind];
    f.block(V(.534,3.416,center),V(.242,.804,span*.481),metal);
    f.block(V(.652,3.819,center),V(.153,.055,span*.485),'#b19e78');
    for(const s of [-1,1]){
      const z=center+s*span/8;
      if(kind===1||kind===2||kind===3||kind===6){
        const w=span*.212;
        for(let k=0;k<16;k++){
          const dz=z+w*((k+.5)/16-.5);
          const tint=k%2?accent:light;
          f.block(V(.71,2.783,dz),V(1.724,.057,w/16+.002),tint,V(0,0,-.251));
          f.block(V(1.53,2.478,dz),V(.046,.189,w/16+.002),tint);
        }
        for(const i of [-1,1])f.rod(V(.087,2.04,z+w*.482*i),V(1.49,2.575,z+w*.482*i),.023,metal,rod);
      }
      if(s===1){
        for(const k of [-1,1]){
          f.block(V(-.11,1.649,z+k*.863),V(.107,2.36,.085),metal);
          f.block(V(-.053,1.36,z+k*.104),V(.042,.616,.039),'#bea36d');
          f.block(V(-.09,.579,z+k*.42),V(.091,.227,.8),'#78827e');
        }
        f.block(V(-.11,2.82,z),V(.107,.112,1.828),metal);
        f.block(V(-.11,1.628,z),V(.102,2.39,.038),metal);
      }
      planter(z+1.66*s,.458,kind===2);
      if(kind===1||kind===6||kind===3){
        f.add(cyl,'#897457',V(.643,1.169,z-1.11),V(.323,.037,.323));
        f.rod(V(.643,.46,z-1.11),V(.643,1.17,z-1.11),.033,metal,rod);
        for(const i of [-1,1]){
          const seatZ=z-1.11+i*.525;
          f.add(seat,warm,V(.586,.945,seatZ));
          for(const a of [-1,1])f.rod(V(.582+a*.16,.461,seatZ),V(.582+a*.113,.95,seatZ),.021,metal,rod);
        }
      }else if(kind===2){
        planter(z+.682,.456,true);planter(z-.56,.456,true);
      }else{
        // Slatted timber sandwich board.
        const q=z-1.13;
        f.block(V(.778,.968,q),V(.054,.882,.566),'#263f3c',V(0,0,.189));
        for(const i of [-1,1])for(const k of [-1,1])f.block(V(.68+.122*i,.93,q+k*.305),V(.044,.995,.047),warm,V(0,0,.209*i));
        for(let a=0;a<4;a++)f.block(V(.777+.021*a,1.186-.102*a,q),V(.011,.032,r(.203,.488)),light);
      }
    }
  }
  return f.build();
}
