import {surface,grain,sin,cos,rect,haze,ellipse,line,ink,grad,vertical,rng} from './atelier.js';
import {resetWood} from './joinery.js';
import {coast} from './coast.js';
import {postcard} from './postcards.js';
import {lightRadio,objects,planks,envelope} from './table.js';
import {paper,vignette} from './paint.js';
import {gouge,reeds} from './alley.js';
import {roomLight} from './quiet.js';
import {china,flicker} from './winter.js';
import {scumble} from './oil.js';
import {silkRoom} from './stream.js';
import {goldRoom,tea} from './maple.js';
import {inkStation} from './woodcut.js';
import {stub} from './awning.js';
import {wake,passage} from './station/timetable.js';

// The clipped ticket is the same piece of paper the curtain hid on the quay.
function fare(g,L,m){
  const {W,seat,radio:[,,k],q}=L;
  const s=k*(.71-.16*q),u=wake(passage(m.service,m.t-m.hills),.34);
  g.save();g.translate(W*(.877+.014*q),seat-16*k);
  g.rotate(-.19+.027*u);
  g.scale(s,s*(.62+.048*sin(m.t*1.6)+.51*u));
  haze(g,4,12,143,75,'#0a0b17',.86,.83);
  g.drawImage(stub(),-111,-64,222,128);
  ellipse(g,79,23,9,10,'#3c251b');
  ellipse(g,81,24,8,9,'#1b1d21');g.restore();
}

export function compose(L,state){
  const n=state.scene,{W,H,shelf}=L;
  const outside=coast(n,L,state),print=postcard(n);
  const fg=surface(W,H,true),tooth=paper(W,H,3516+n,11);
  resetWood();
  planks(fg,L,n);
  if(n===4)goldRoom(fg,L);
  if(n===5)silkRoom(fg,L);
  if(n===6)china(fg,L);
  envelope(fg,L,n);objects(fg,L,n);
  if(n===3){
    haze(fg,W*.32,shelf+27,320,139,'#f4b45b',.34,.41);
    inkStation(fg,[]);
  }
  if(n===6)scumble(fg,624,3.69,.7);
  const sunlight=n===7&&roomLight(L),blind=n===8&&reeds(L);
  if(n===8)gouge(fg);
  if(n===7)rect(fg,0,shelf,W,H-shelf,'#fff0d052');
  grain(fg,W,H,12,7354);
  return (g,m)=>{
    outside.draw(g,m);
    if(blind)blind(g,m);
    g.drawImage(fg.canvas,0,0);
    lightRadio(g,L,m);
    if(n===3)fare(g,L,m);
    if(n===4)tea(g,L,m);
    if(n===5)m.pond?.stone(g,L,m);
    if(n===6)flicker(g,L,m);
    print(g,L,m);
    if(sunlight)sunlight(g,m.t);
    vignette(g,W,H,'#0a1420',.56,.535,.42);tooth(g);
  };
}
