import {rng,sin,cos,abs,PI,clamp,smooth,ink,surface,ellipse,plate,rect,poly,line,quad,vertical,grad,haze,grain,pin} from '../atelier.js';

// Centimetres. The origin is the centre of the running surface. The car's
// end is nearly flat, so its small fixtures can be inked once at high resolution.
function windowGlass(g,r,x,y,w,h){
  plate(g,x-3,y-2,w+6,h+7,13,'#ab8657');
  plate(g,x-3,y-4,w+6,h+6,13,'#f7e7b6');
  plate(g,x-1.8,y-2,w+3.6,h+4,11,'#152831');
  plate(g,x+2,y+2,w-4,h-4,8,vertical(g,y,y+h,'#14232b','#31494b','#81958b','#255051'));
  g.save();g.clip();
  rect(g,x,y,w,10,'#241c1d');
  rect(g,x+8,y+8,w-13,3,'#ffcb84');
  for(let i=0;i<3;i++){
    const u=x+13+26*i,v=y+11;
    line(g,[u,v,u+1,v+9],'#c5ac7ba0',.8);
    g.strokeStyle='#dbc697a0';g.lineWidth=.9;
    g.beginPath();g.arc(u+1,v+12,3.6,0,2*PI);g.stroke();
  }
  rect(g,x-2,y+h-17,w+4,18,'#162c34');rect(g,x+4,y+h-20,w*.45,4,'#24333a');
  for(let i=0;i<13;i++){
    const X=x+r(0,w),Y=y+h-r(19,52);
    poly(g,[X-13,Y+40,X-6,Y+20,X,Y,X+11,Y+40],ink('#163c43',r(-8,9),.35));
  }
  poly(g,[x,y+33,x+w,y+52,x+w,y+64,x,y+42],'#e1e0b636');
  for(const [off,n] of [[-8,26],[23,7],[63,4]]){
    poly(g,[x+off+37,y,x+off+n+37,y,x+off+n-14,y+h,x+off-14,y+h],'#f2f1cb22');
  }
  for(let j=0;j<145;j++){
    const X=x+r(0,w),Y=y+r(0,h);
    ellipse(g,X,Y,r(.18,.65),r(.25,1.3),'#f4e6b990');
    if(j%12===0)line(g,[X,Y,X+r(-1,2),Y+r(1,9)],'#dbefdd85',.41);
  }
  g.restore();
}
function light(g,x,y,r){
  ellipse(g,x+1,y+2,r+3,r+3,'#071e26ab');
  ellipse(g,x,y,r+2,r+2,vertical(g,y-r,y+r,'#ffe0a8','#9d7956','#f8cd85'));
  ellipse(g,x,y,r+.26,r+.26,'#17232d');
  ellipse(g,x,y,r-1.5,r-1.5,'#da7136');
  ellipse(g,x,y,r-3,r-3,'#ffc670');
  ellipse(g,x,y,r-4.6,r-4.6,'#fff6b6');
  for(let i=-2;i<=2;i++)line(g,[x-6,y+2*i,x+6,y+2*i],'#fffad2af',1);
}
function badge(g,y){
  ellipse(g,0,y,17,17,'#071e27');ellipse(g,0,y,16.2,16.2,'#edc97d');
  ellipse(g,0,y,14,14,'#28474e');ellipse(g,4,y-5,4,4,'#e16038');
  poly(g,[-12,y+5,-4,y-6,0,y,4,y-2,12,y+5],'#efe3b0');
  for(let j=0;j<2;j++)line(g,[-8+j*3,y+7+j*2,8-j*2,y+7+j*2],'#deba7a',.89);
}
function cabArt(print){
  const g=surface(1320,1680,true),r=rng(927);
  g.scale(4,4);g.translate(165,400);
  const dark='#142633',green=print?'#176064':'#235d51',edge=print?'#0f4047':'#163c3a';
  // Wheel flanges, underframe, hoses, steps, ribbed buffers and coupling.
  for(let i of [-1,1]){
    plate(g,i*53-9,-72,18,72,4,'#111e25');
    line(g,[i*53-5,-24,i*53-5,-2,i*53+6,-2],'#998364',1.6);
    plate(g,i*89-23,-73,46,49,6,'#131c23');
    for(let j=0;j<3;j++)rect(g,i*89-22,-53+8*j,43,3,'#374347');
  }
  plate(g,-117,-86,234,54,8,'#122027');
  plate(g,-99,-49,198,30,5,vertical(g,-54,-18,'#101d25','#384648','#192831'));
  line(g,[-96,-20,91,-20],'#bea17b',1.4);
  for(let i=-5;i<=5;i++){
    rect(g,i*16-5,-43,10,15,'#101b23');rect(g,i*16-4,-44,9,1,'#7d806f');
  }
  for(const s of [-1,1]){
    quad(g,20*s,-61,46*s,-3,63*s,-68,'#0d1c25',5.4);
    quad(g,20*s,-62,45*s,-13,63*s,-66,'#856744',1.4);
    pin(g,82*s,-42,3.4);
  }
  plate(g,-28,-65,56,26,6,'#13232e');plate(g,-20,-61,40,18,4,'#6d6455');
  plate(g,-19,-58,38,16,3,'#263039');rect(g,-9,-55,20,8,'#0a1a25');
  // Low roof, air scoops and rounded enamel nose.
  plate(g,-66,-380,132,24,6,'#182d36');
  plate(g,-64,-380,128,12,5,vertical(g,-380,-368,'#aaa78f','#354346'));
  for(let i=-2;i<=2;i++)rect(g,i*21-8,-379,14,7,'#475452');
  for(const s of [-1,1]){
    plate(g,s*79-10,-366,20,15,5,'#18252b');
    rect(g,s*79-9,-366,18,3,'#a69171');
  }
  plate(g,-129,-369,258,118,58,vertical(g,-370,-322,'#b9b193','#456269',dark));
  plate(g,-132,-348,264,286,24,grad(g,-132,0,132,0,'#8a876e','#f1e5bc','#fff0c6','#e8d4a4','#988a67'));
  g.save();g.clip();
  rect(g,-135,-184,270,129,grad(g,-135,0,135,0,edge,green,print?'#28757a':'#3f7e66',green,edge));
  poly(g,[-135,-183,-97,-183,0,-155,97,-183,135,-183,135,-175,99,-175,0,-147,-99,-175,-135,-175],'#f7e2ab');
  poly(g,[-135,-175,-97,-175,0,-147,97,-175,135,-175,135,-171,98,-171,0,-143,-98,-171,-135,-171],'#db924e');
  rect(g,-136,-111,272,2,'#e8c27b');
  rect(g,-136,-107,272,1.6,'#182d31');
  rect(g,-136,-88,272,31,vertical(g,-86,-60,edge,'#122734'));
  line(g,[-133,-333,132,-333],dark,3.2);line(g,[-133,-330,132,-330],'#af8f5b',1);
  for(let j=0;j<380;j++){
    const x=r(-131,131),y=r(-335,-72);
    line(g,[x,y,x+r(-.073,.14),y+r(1,19)],j%3?'#f3edca29':'#0b22252e',r(.15,.94));
  }
  for(let i=-120;i<132;i+=20)pin(g,i,-81,1.32);
  g.restore();
  // Route board. Lettering 山川 is drawn by hand, so no font/network is needed.
  plate(g,-44,-358,88,35,6,dark);plate(g,-41,-355,82,29,4,'#c8a872');
  plate(g,-39,-353,78,25,3,vertical(g,-353,-328,'#e0bf7f','#fff0ba','#efd899'));
  line(g,[-25,-344,-25,-333,-8,-334,-8,-344],'#25292b',2.6);
  line(g,[-17,-349,-17,-334],'#25292b',2.5);
  line(g,[9,-348,9,-338,7,-333],'#25292b',2.4);line(g,[16,-347,16,-334],'#25292b',2.35);
  line(g,[24,-349,24,-332],'#25292b',2.55);
  for(const s of [-1,1]){
    const x=s<0?-119:6;
    windowGlass(g,r,x,-307,113,109);
    for(let i=0;i<6;i++){
      rect(g,s*82-27,-324+i*2.12,54,1.34,i%2?'#614f3b':'#977c52');
    }
    const a=s*98;
    light(g,a,-144,12.6);
    ellipse(g,a,-99,6.6,6.6,'#d4b275');ellipse(g,a,-99,5.2,5.2,'#501d1e');
    ellipse(g,a-1,-100,2.6,2.4,'#bd533b');
    for(let j=0;j<4;j++)rect(g,s*57-18,-137+j*4.4,36,2.72,edge);
    line(g,[s*73,-187,s*112,-187],'#cbc09e',3);
    for(let i=0;i<2;i++)pin(g,s*(73+39*i),-187,2.7);
    line(g,[s*127,-295,s*142,-279,s*142,-259],dark,2.5);
    plate(g,s*143-5,-278,10,31,3,dark);rect(g,s*143-2,-275,2,21,'#c9c6a6');
  }
  badge(g,-145);
  plate(g,-31,-99,62,14,2,'#172b33');line(g,[-26,-97,26,-97],'#bf9758',1.15);
  for(const [x,d] of [[-16,0],[-5,3],[6,1],[17,7]]){
    const bits=[119,36,93,109,46,107,123,37,127,111][d];
    for(const [j,p] of [[0,[0,0,5,0]],[1,[0,0,0,4]],[2,[5,0,5,4]],[3,[0,4,5,4]],[4,[0,4,0,8]],[5,[5,4,5,8]],[6,[0,8,5,8]]]){
      if(bits&(1<<j))line(g,p.map((v,i)=>v+(i%2?-95:x)), '#efdeb2',1.16);
    }
  }
  grain(g,g.canvas.width,g.canvas.height,10,331);
  return g.canvas;
}
const cabs=new Map();
export function nose(g,x,y,d,t,beam,print){
  if(!cabs.has(print))cabs.set(print,cabArt(print));
  g.save();g.translate(x,y);g.scale(d*.01,d*.01);
  g.drawImage(cabs.get(print),-165,-400,330,420);
  // Rubber blades rest between sweeps. The two linkages share a motor.
  const f=(t+6.8)%6.8;
  const sweep=smooth(f/.83)*smooth((1.76-f)/.93);
  for(const s of [-1,1]){
    const a=65*s,b=-202,angle=-2.76+2.21*sweep;
    const end=a+43*cos(angle),h=b+43*sin(angle);
    line(g,[a,b,end,h],'#172533',2.8);line(g,[a,b-.86,end,h-.86],'#968a6e',.68);
    line(g,[end-4,h+14,end+6,h-32],'#10212a',3.3);pin(g,a,b,3.6);
    const c=clamp(beam);
    haze(g,98*s,-144,69,62,'#ffb443',.34+.41*c,.25);
    haze(g,98*s,-144,36,31,'#ffdb79',.45+.44*c,.4);
    ellipse(g,98*s,-144,9,9,'#fffbd2');
    ellipse(g,98*s,-144,29,1.03,'#ffffc472');
  }
  haze(g,0,-341,61,23,'#ffcd6c',.22);
  g.restore();
}
