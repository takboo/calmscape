import {rng,ellipse,rect,plate,ink,haze,grad,vertical,glint,quad,pin} from './atelier.js';
import {bronze} from './table.js';

// A single bent-neck reading lamp. Its silhouette is used again at 1:6,
// reflected in the long window when seen from outside.
export function readingLamp(g,x,y,s,lit,detail=true){
  const r=rng(32777);
  g.save();g.translate(x,y);g.scale(s,s);
  if(lit&&detail){
    g.save();g.globalCompositeOperation='screen';
    haze(g,-102,-206,246,279,'#ffa639',.32,.51);
    haze(g,-162,-26,363,107,'#ff8426',.32,.47,-.03);
    haze(g,-211,-17,237,58,'#fbb95b',.56,.44,-.02);
    haze(g,-134,-8,162,34,'#ffd36b',.44,.47,-.01);
    for(let i=0;i<235;i++){
      const a=r(-2.1,1.3);
      rect(g,-168+127*a,r(-91,24),r(.3,76),r(.2,2.7),ink('#ffb144',r(0,45),r(.026,.22)));
    }
    g.restore();
    haze(g,-141,-167,90,147,'#ffbf53',.3,.48,.28);
    haze(g,-173,-102,151,165,'#ffae41',.17,.48,.28);
  }
  haze(g,9,1,154,24,'#100e18',.9,.83,-.012);
  ellipse(g,0,-7,78,17,'#100f16');
  plate(g,-76,-24,152,21,7,bronze(g,-75,-20,151,0));
  ellipse(g,0,-7,76,16,bronze(g,-75,-19,150,0));
  ellipse(g,0,-13,77,16,vertical(g,-27,2,'#95633a','#332126','#2c2022','#d28a45'));
  ellipse(g,0,-20,76,15,bronze(g,-61,-54,119,116));
  ellipse(g,0,-22,68,13,vertical(g,-33,-6,'#e49b51','#915b35','#533029'));
  ellipse(g,0,-24,48,9,bronze(g,-35,-30,77,26));
  // The switch and cable are visible even with the bulb off.
  ellipse(g,-52,-25,9,4,'#321923');rect(g,-58,-36,12,10,'#171825');
  ellipse(g,-52,-36,6,2.5,'#925f38');
  if(detail)quad(g,54,-12,96,-52,226,-57,'#171421',4);
  g.lineCap='round';
  g.beginPath();g.moveTo(3,-33);g.lineTo(3,-208);
  g.bezierCurveTo(6,-345,-98,-345,-119,-300);
  for(const [w,c] of [[15,'#181421'],[12,'#735033'],[7,'#b78246'],[3,'#483338']]){
    g.lineWidth=w;g.strokeStyle=c;g.stroke();
  }
  g.beginPath();g.moveTo(-1,-52);g.lineTo(-1,-213);
  g.bezierCurveTo(1,-322,-82,-348,-117,-301);
  g.strokeStyle=lit?'#ffcf73':'#859ca9';g.lineWidth=1.62;g.stroke();
  plate(g,-8,-78,23,49,5,bronze(g,-9,-32,25,0));
  for(const v of [-73,-38])ellipse(g,3,v,13,3,bronze(g,-8,v,23,0));
  g.translate(-129,-237);g.rotate(.243);
  plate(g,-15,-85,30,38,5,bronze(g,-14,-83,31,0));pin(g,-6,-69,6);
  ellipse(g,0,-61,31,9,bronze(g,-30,-57,61,0));
  // Spun brass shade with a rolled lip, vent slots and a porcelain socket.
  g.beginPath();g.moveTo(-94,0);g.bezierCurveTo(-80,-26,-59,-57,-29,-60);
  g.quadraticCurveTo(0,-66,29,-60);g.bezierCurveTo(60,-54,77,-24,94,0);
  g.closePath();
  g.fillStyle=grad(g,-86,-20,79,-12,'#25202c','#644731','#dd984e','#7d542d','#322831','#1c1a24','#584037');g.fill();
  g.save();g.clip();
  haze(g,-36,-59,45,84,'#fff095',.45,.52,.44);
  if(detail)for(let i=0;i<89;i++){
    const v=r(-64,5);
    quad(g,-98,v,-2,v-19,101,v,ink(i%5?'#fbc577':'#392434',0,r(.035,.24)),r(.27,1));
  }
  g.restore();
  for(let i=-2;i<=2;i++)ellipse(g,i*13,-48,3.1,1.8,'#302229');
  ellipse(g,0,0,96,23,bronze(g,-93,2,181,-18));
  ellipse(g,0,2,93,20,vertical(g,-16,23,'#412525','#231920','#946237'));
  if(lit){
    ellipse(g,0,3,88,18,grad(g,-87,2,84,0,'#e99d37','#ffe579','#fffbd1','#ffc45b','#bc672c'));
    haze(g,0,6,173,103,'#ff9e1e',.71,.33);
    haze(g,-5,2,86,65,'#fff9a1',.83,.47);
    ellipse(g,0,12,26,18,'#fffce1');
    glint(g,2,12,19,'#fffcec');
  }else{
    ellipse(g,0,11,23,16,vertical(g,1,31,'#3d3441','#998475','#645c5f'));
  }
  if(!lit&&detail){
    g.save();g.globalCompositeOperation='source-atop';haze(g,0,-28,202,124,'#0b1f39',.62,.89);g.restore();
  }
  g.restore();
}
