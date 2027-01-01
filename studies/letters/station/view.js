import {clamp,smooth,min,max} from '../atelier.js';

// The vermilion disc is also the registration point for a ticket held up
// to the sky. The warm pool reflected in the mist lies a little below it.
export function disc({W,H,q,hy}){
  const span=min(H,W*(.689+.56*q));
  return {span,x:W*(.563-.018*q),y:hy+(.129-.011*q-.442)*span,r:min(.054*W,.075*span)};
}

// Position the platform, sleepers and carriage in metres, sharing the book's paper.
export function platform({W,H,radio,seat}){
  const q=smooth((1.38-W/H)/.89),u=W/1600,v=H/1000,k=clamp(u,.78,1.17);
  const hy=H*(.442+.051*q),vx=W*(.352+.001*q),focus=W*(.67+1.21*q);
  const edge=.86*u/v+.146*q,eye=1.36,rail=1.91;
  const postX=.107*W+q*18,postD=(.90*H-hy)/eye;
  const postOff=(postX-vx)/postD;
  const station=(off,d,y=0)=>[vx+off*d,hy+(eye-y)*d];
  const curve=d=>.204*W*max(0,1-d/(114*u))**3;
  const track=(off,d,y=0)=>[vx+(edge+1.119+off)*d+curve(d),hy+(rail-y)*d];
  const sunX=W*(.583+.005*q),sunY=hy-H*(.217-.052*q);
  const scale=clamp((W/1600)**.56,.74,1.12),boardS=scale*(1+.16*q);
  const board=[postX,hy-238*boardS-q*75,boardS];
  const benchY=seat-23*radio[2];
  const roofD=88*u,roofY=1.42,eave=edge-(.218-.079*q);
  return {W,H,u,v,q,k,hy,vx,focus,sunX,sunY,station,track,curve,edge,eye,rail,postOff,postX,postD,
    scale,benchY,radio,board,eave,roofD,roofY};
}
