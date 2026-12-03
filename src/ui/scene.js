import {rng} from '../audio/rng.js';
const palettes=[
  ['#172731','#617779','#898982','#354957','#253b45','#15262f','#edc68f'],
  ['#262e3c','#81736e','#bb906e','#4c5455','#354548','#223334','#ffd2a0'],
  ['#17263b','#526c7c','#989090','#475b70','#334854','#192f40','#e7bd91'],
  ['#1f333b','#748a83','#95a497','#486761','#364f4e','#233d3e','#d8c79d'],
  ['#202a3b','#687384','#9992a0','#4d566b','#364354','#202c3a','#dfc699'],
  ['#30283c','#806e86','#b99a91','#5e5366','#443e50','#29293c','#ecc99a']
];
const ids=['rain-desk','fire-cabin','ocean-night','forest-stream','deep-focus','classic-lofi'];
function painting(c,w,h,id,thumb=false) {
  const idx=Math.max(0,ids.indexOf(id)),p=palettes[idx],r=rng(924+idx);
  const rect=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(x,y,w,h);};
  function grad(x,y,X,Y,stops){const g=c.createLinearGradient(x,y,X,Y);stops.forEach(([t,col])=>g.addColorStop(t,col));return g;}
  const glow=(x,y,radius,inner,outer)=>{const g=c.createRadialGradient(x,y,1,x,y,radius);g.addColorStop(0,inner);g.addColorStop(1,outer);rect(x-radius,y-radius,2*radius,2*radius,g);};
  function poly(points,color,stroke,width=1){
    c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.fillStyle=color;c.fill();
    if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke();}
  }
  function line(points,color,width=1){
    c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.strokeStyle=color;c.lineWidth=width;c.stroke();
  }
  const ellipse=(x,y,rx,ry,col,rot=0)=>{c.beginPath();c.ellipse(x,y,rx,ry,rot,0,Math.PI*2);c.fillStyle=col;c.fill();};
  c.save();c.scale(w/1100,h/720);
  rect(0,0,1100,720,grad(0,0,180,580,[[0,p[0]],[.63,p[1]],[1,p[2]]]));
  glow(765,212,210,'#e7d6af21','#e7d6af00');
  ellipse(765,204,20,20,'#ded8b780');ellipse(759,201,13,12,'#c3cabb20');
  for(let i=0;i<70;i++) rect(r.range(0,1100),r.range(15,255),r.range(.5,1.8),1.1,'#d4d9cc4d');
  for(let i=0;i<7;i++){
    const y=170+i*18+r.range(-15,15),x=r.range(0,900);
    ellipse(x,y,r.range(75,230),r.range(1,4),'#cad1ce08',-.025);
  }
  const ridge=(y,spread,color,seed)=>{
    const pts=[[0,630],[0,y]];for(let x=0;x<=1120;x+=12)
      pts.push([x,y+Math.sin(x/86+seed)*spread*.55+Math.sin(x/31+seed)*spread*.15+Math.cos(x/178)*spread*.65+r.range(-2,2)]);
    pts.push([1120,640]);poly(pts,color);
  };
  ridge(336,36,p[3],2);ridge(370,38,p[4],.2);
  if([0,4,5].includes(idx)){
    for(let depth=0;depth<3;depth++){
      let x=-20;
      while(x<1110){
        const width=r.int(18,62)+depth*9,top=r.int(303+36*depth,395+40*depth)-Math.sin(x/120)*10;
        const base=[p[3],p[4],p[5]][depth];
        rect(x,top,width,590-top,base);rect(x-2,top-3,width+4,3,base);
        if(r()<.4){rect(x+width*.2,top-6,width*.48,5,base);line([[x+width*.3,top-5],[x+width*.3,top-r.range(10,34)]],base,1);}
        for(let wy=top+8;wy<520;wy+=r.int(9,15)) for(let wx=x+5;wx<x+width-5;wx+=9){
          if(r()<(.13+depth*.025))rect(wx,wy,r.int(2,5),r.int(2,4),r.pick(['#d2ac774d','#d0b99e80','#c8bea055','#9caab85c',p[6]+'90']));
        }
        x+=width+r.int(0,8);
      }
    }
    // Rooftop pipes, railings and distant utility wires.
    poly([[0,474],[187,446],[260,466],[458,453],[594,492],[705,510],[1100,461],[1100,595],[0,595]],'#192830');
    for(let x=20;x<1110;x+=27) line([[x,499],[x,486+Math.sin(x/100)*4]],'#26353b',1.6);
    for(let n=0;n<3;n++){c.beginPath();c.moveTo(0,293+n*9);c.bezierCurveTo(200,357+n*9,410,390+n*9,610,343+n*9);c.strokeStyle='#24353c99';c.lineWidth=1.1;c.stroke();}
  } else if(idx===2) {
    rect(0,389,1100,200,grad(0,389,0,560,[[0,'#687e84'],[1,'#233f4c']]));
    for(let i=0;i<1150;i++) {const y=r.range(390,555),x=r.range(-10,1100);rect(x,y,r.range(2,18)*(y/460),.7,r.pick(['#acb7ad3d','#304f5c66','#dac6aa3d']));}
    ridge(530,28,p[5],3);
  } else {
    for(let depth=0;depth<3;depth++){
      const y=390+depth*48,base=[p[3],p[4],p[5]][depth];
      ridge(y,25,base,depth);
      for(let x=-15;x<1110;x+=r.range(5,16)){
        const height=r.range(18,50)*(1+depth*.25),baseY=y+Math.sin(x/86+depth)*13;
        for(let k=0;k<3;k++) poly([[x,baseY-height+k*height*.18],[x-height*(.11+k*.035),baseY-height*.42+k*height*.21],[x+height*(.12+k*.036),baseY-height*.42+k*height*.21]],base);
      }
    }
    if(idx===3) poly([[580,475],[631,478],[585,495],[678,505],[557,537],[742,567],[340,567],[490,535],[608,509],[540,496]],'#8ba6a282');
  }
  if(thumb){c.restore();return;}
  // Interior reflections, window joinery and a slanted wooden sill.
  poly([[70,0],[280,0],[587,541],[528,541]],'#dce5d209');
  poly([[545,0],[614,0],[892,541],[853,541]],'#dde0c609');
  for(const x of [32,443,895]){
    rect(x-8,0,17,550,'#112128');rect(x-7,0,3,550,'#526161');rect(x+4,0,4,550,'#283b41');rect(x+8,0,1.5,550,'#82918b68');
  }
  rect(0,60,1100,8,'#26373c');rect(0,68,1100,2,'#949b8560');
  rect(0,526,1100,10,'#18292e');rect(0,535,1100,5,'#68726b');rect(0,540,1100,14,'#263437');
  poly([[0,553],[1100,553],[1100,720],[0,720]],grad(0,548,0,720,[[0,'#595046'],[.35,'#484039'],[1,'#252b2e']]));
  line([[0,555],[1100,555]],'#ceac7f7a',2);
  for(let i=0;i<370;i++){
    const x=r.range(-120,1100),y=r.range(555,720);line([[x,y],[x+r.range(10,180),y-r.range(0,2)]],r.pick(['#1d221e28','#b0916629','#1b25262b']),r.range(.5,1.3));
  }
  for(const x of [-120,410,860]) line([[x+115,555],[x-55,720]],'#29252278',2.5);
  // Potted plant at the left edge catches the cool window light.
  const stems=[[-21,376],[15,395],[51,377],[91,405],[122,430],[146,456],[2,442],[65,412]];
  for(const [x,y] of stems) {
    line([[53,538],[(x+53)/2,y+45],[x,y]],'#3e4c40',2.5);
    for(let i=0;i<5;i++){
      const u=i/5,bx=x+(53-x)*u,by=y+(530-y)*u;
      const dx=(i%2?1:-1)*r.range(19,37),dy=r.range(11,23);
      poly([[bx,by],[bx+dx*.46,by-dy],[bx+dx,by-dy*.94],[bx+dx*.7,by-2],[bx+dx*.3,by+2]],r.pick(['#253b37','#344940','#435344','#263e38']));
      line([[bx,by],[bx+dx*.88,by-dy*.8]],'#65715a58',.9);
    }
  }
  ellipse(60,573,57,6,'#10191965');poly([[17,523],[88,523],[79,570],[28,570]],grad(16,525,92,545,[[0,'#303938'],[.35,'#746859'],[1,'#393e3a']]));rect(13,521,80,9,'#5b5b4f');rect(13,522,80,2,'#928475');
  // Articulated reading lamp, a brass shade and a pool of light on the desk.
  glow(754,505,230,'#edb26c28','#f6bc6500');
  poly([[712,377],[786,377],[910,595],[524,595]],grad(0,375,0,598,[[0,'#fbc77c24'],[1,'#e4ab5900']]));
  ellipse(809,572,73,8,'#171d1d8c');ellipse(811,565,52,9,'#383c36');ellipse(811,562,48,7,'#8a785b');ellipse(811,560,43,5,'#615a4a');
  line([[811,557],[851,438],[749,353]],'#252d2d',10);line([[810,553],[845,439],[746,357]],'#a48d69',2.5);
  line([[818,554],[858,437],[757,352]],'#575647',3);ellipse(851,438,8,8,'#70654f');ellipse(851,438,3,3,'#afa080');
  ellipse(751,353,8,8,'#99906e');poly([[738,343],[758,345],[782,371],[704,382]],grad(715,338,771,379,[[0,'#c29e74'],[.45,'#ac8b63'],[1,'#665e50']]),'#443f37');
  ellipse(743,377,40,4,'#e8b87c',-.144);ellipse(741,377,27,2,'#ffe0a5',-.144);
  // Open notebook with individual folios and pencilled lines.
  poly([[318,591],[452,568],[535,580],[637,571],[701,608],[555,637],[487,624],[351,638]],'#2526229c');
  poly([[322,585],[451,566],[531,578],[632,568],[693,602],[551,630],[492,617],[349,631]],'#393835','#9a8969',1.4);
  poly([[325,581],[445,561],[525,575],[545,622],[485,611],[350,625]],'#beb19a');
  poly([[525,575],[631,563],[687,597],[545,622]],'#d0bfa0');
  poly([[325,581],[448,559],[525,575],[493,606],[351,621]],'#b7b09d');
  line([[525,576],[547,622]],'#807965',2);
  for(let j=0;j<10;j++){
    line([[350+j*2.3,582+j*3.4],[446+j*2.4,567+j*3.5],[492+j*1.3,575+j*3.4]],'#645f543f',.9);
    line([[545+j*2.4,578+j*3.6],[621+j*3.9,568+j*3.3]],'#68675e50',.8);
  }
  line([[569,600],[658,589]],'#403e36',4);line([[571,599],[656,588]],'#998970',1.3);
  // Ceramic mug and saucer.
  ellipse(709,590,40,7,'#262a277a');ellipse(704,584,32,6,'#8a8270');ellipse(704,582,26,4,'#5f635a');
  c.beginPath();c.ellipse(728,561,11,12,.15,0,Math.PI*2);c.strokeStyle='#a49a82';c.lineWidth=5;c.stroke();
  poly([[680,546],[725,546],[721,576],[715,582],[691,582],[684,576]],grad(680,546,725,559,[[0,'#65736c'],[.37,'#ada68f'],[1,'#77796b']]));
  ellipse(702.5,547,22.5,5.2,'#c5b79a');ellipse(702.5,547,18.5,3.4,'#473d34');
  // Grain is baked once and never animated.
  for(let i=0;i<11600;i++){const light=r()<.54;rect(r.range(0,1100),r.range(0,720),r.range(.4,1.6),1,light?'#f5ebcf0b':'#01111a0e');}
  rect(0,0,1100,720,grad(0,0,0,720,[[0,'#10192042'],[.52,'#10182000'],[.79,'#10182008'],[1,'#0b121978']]));
  c.restore();
}
export function thumbnail(canvas,id) {
  canvas.width=110;canvas.height=78;painting(canvas.getContext('2d'),110,78,id,true);
}
export function backdrop(canvas,getState) {
  const c=canvas.getContext('2d',{alpha:false});
  const weather=document.createElement('div'),fire=document.createElement('canvas');
  weather.className='weather';weather.setAttribute('aria-hidden','true');
  fire.className='firelight';fire.setAttribute('aria-hidden','true');
  canvas.after(weather,fire);
  const sheets=[0,1].map(i=>{
    const layer=document.createElement('canvas');layer.className='rain-sheet depth-'+i;weather.append(layer);return layer;
  });
  let artKey='',weatherKey='';
  function refresh(){
    const s=getState(),w=innerWidth,h=innerHeight;
    document.body.classList.toggle('hidden-page',document.hidden);
    if(document.hidden)return;
    const dpr=Math.min(devicePixelRatio||1,1.6);
    const artWidth=w<=760||document.body.classList.contains('closed')?w:w-(w>1600?400:w<=980?320:366)*.7;
    const artHeight=w<=760?Math.min(h,artWidth*.76+220):h;
    const key=[w,h,artWidth,dpr,s.id].join('/');
    if(key!==artKey) {
      artKey=key;canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);
      c.setTransform(dpr,0,0,dpr,0,0);c.fillStyle='#1c282c';c.fillRect(0,0,w,h);
      painting(c,artWidth,artHeight,s.id);
      if(artWidth<w)c.drawImage(canvas,Math.floor((artWidth-2)*dpr),0,1,canvas.height,artWidth,0,w-artWidth,h);
      weather.style.width=artWidth+'px';weather.style.height=artHeight*.73+'px';
      fire.width=Math.ceil(artWidth/2);fire.height=Math.ceil(artHeight/2);fire.style.width=artWidth+'px';fire.style.height=artHeight+'px';
      const fc=fire.getContext('2d'),x=fire.width*.72,y=fire.height*.82;
      const g=fc.createRadialGradient(x,y,1,x,y,fire.width*.38);
      g.addColorStop(0,'#f18f4360');g.addColorStop(1,'#f18f4300');fc.fillStyle=g;fc.fillRect(0,0,fire.width,fire.height);
    }
    const rain=s.layers.rain,rainKey=key+'/'+rain.intensity;
    weather.hidden=!rain.on;fire.hidden=!s.layers.fire.on;
    fire.style.setProperty('--glow',String(.22+s.layers.fire.intensity*.5));
    if(rain.on && rainKey!==weatherKey){
      weatherKey=rainKey;
      sheets.forEach((sheet,depth)=>{
        const tw=Math.ceil(artWidth),th=Math.ceil(artHeight*.73),r=rng(2319+depth);
        sheet.width=tw;sheet.height=th*2;const sc=sheet.getContext('2d');
        for(let i=0;i<(15+55*rain.intensity);i++){
          const px=r.range(0,tw),py=r.range(0,th),z=r.range(.6,1.35);
          sc.strokeStyle='rgba(179,205,215,'+(.06+z*.065)+')';sc.lineWidth=.8*z;
          for(const shift of [-th,0,th]){sc.beginPath();sc.moveTo(px,py+shift);sc.lineTo(px-1.5*z,py+shift+10*z);sc.stroke();}
        }
      });
    }
  }
  addEventListener('resize',refresh);document.addEventListener('visibilitychange',refresh);
  refresh();return refresh;
}
