import {filter,gain,pan,route,target} from './nodes.js';

// Fixed headphone positions: window, hearth, then the two back walls.
const seats=[[.5,.24,-.866],[-.60,-.08,-.80],[-.86,.07,.5],[.72,.13,.69]];

function room(c,ambient,{rain,stream,fire},wide) {
  let heads;
  try {
    heads=seats.map(([positionX,positionY,positionZ])=>new PannerNode(c,{
      panningModel:'HRTF',rolloffFactor:0,channelCount:1,channelCountMode:'explicit',
      positionX,positionY,positionZ
    }));
  } catch {return null;}
  if(heads.some(node=>node.panningModel!=='HRTF'))return null;
  const [windowSide,hearth,backLeft,backRight]=heads.map((node,i)=>{
    const input=filter(c,'highpass',i<2?120:140,.6);
    input.connect(node);route(node,ambient);
    return input;
  });
  function wall(ms,seat) {
    const delay=new DelayNode(c,{maxDelayTime:.05,delayTime:ms/1000});
    route(delay.connect(filter(c,'lowpass',5100,.6)),seat);
    return delay;
  }
  const left=wall(19.7,backLeft),right=wall(33.1,backRight);

  // Fade before the filters and HRTFs so their inputs go silent when disabled.
  const sends=[];
  function send(src) {
    const input=gain(c,0);
    route(src,input);sends.push(input.gain);
    return input;
  }
  const reflections=new ChannelSplitterNode(c,{numberOfOutputs:2});
  send(wide).connect(filter(c,'highpass',400,-3)).connect(reflections);
  reflections.connect(gain(c,.34,wall(10.7,hearth)),0);
  reflections.connect(gain(c,.29,wall(14.3,windowSide)),1);
  reflections.connect(gain(c,.30,left),1);
  reflections.connect(gain(c,.23,right),0);

  // Centered attacks cancel in L-R on the far wall.
  function place(src,focus,body,spread) {
    const input=send(src),split=new ChannelSplitterNode(c,{numberOfOutputs:2});
    route(input,gain(c,body,focus));
    input.connect(split);
    const rear=focus===hearth?right:left;
    split.connect(gain(c,spread,rear),0);
    split.connect(gain(c,-spread,rear),1);
    route(input,gain(c,.19,focus===hearth?left:right));
  }
  place(rain,windowSide,1.24,.58);
  place(stream,windowSide,1.01,.70);
  place(fire,hearth,1.23,.53);
  return sends;
}

export function spatial(c,ambient,onUnavailable) {
  const direct=gain(c,1,ambient),stereo=gain(c,1,ambient),wide=gain(c,1,stereo);
  // The flame shares brown noise with the noise layer. Keep both time-aligned.
  const stove=pan(c,0,ambient),dry={rain:direct,stream:direct,fire:direct,flame:stove,noise:ambient};
  const inputs={};
  let sends,enabled=false;
  return {
    connect(id,src){inputs[id]=src;route(src,dry[id]??wide);},
    apply(on,t) {
      if(on===enabled||sends===null)return;
      sends??=room(c,ambient,inputs,wide);
      if(sends===null){
        try{onUnavailable?.();}catch{}
        return;
      }
      enabled=on;
      // Bring up the new field first. Compensate for HRTF resampling.
      target(direct.gain,on ? 0 : 1,t,on ? .24 : .08);
      for(const param of sends)target(param,on ? 48000/c.sampleRate : 0,t,on ? .08 : .24);
      target(stereo.gain,on ? .93 : 1,t,.17);
      target(stove.pan,on ? -.24 : 0,t,.17);
    }
  };
}
