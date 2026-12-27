// The caller supplies a full preset. Only revoice the layers it brings.
// mix: music shelf (dB), stereo side, wall reflections, glass gain and cutoff (Hz).
// sound: gesture name, minimum interval (s) and stereo pan.
export const lands={
  maple:{
    mix:()=>[-1.3,-.075,.115],
    layers:()=>({
      rain:{volume:.537,intensity:.49,proximity:.127},
      thunder:{volume:.28,frequency:'rare'}
    }),
    sound:['tea',.58,.11],
    play({ring,rub,r}){
      const f=r.range(938,967);
      rub(2370,3,.19,.019);
      ring(f,.045,.18);ring(f*2.44,.022,.079);ring(f*3.3,.009,.052);
    }
  },
  stream:{
    mix:()=>[-.45,-.02,.042],
    layers:()=>({
      stream:{volume:.585,flow:.46},
      wind:{volume:.46,pitch:.53,intensity:.42}
    }),
    sound:['drop',.23,.03],
    play({ring,rub,r}){
      const f=r.range(390,690);
      rub(1780,1.6,.26,.047);rub(3100,1.5,.11,.038,.042);
      ring(f,.054,.021,.006);ring(f*1.41,.034,.026,.014);
    }
  },
  snow:{
    mix:()=>[-2.45,-.093,.14],
    layers:(heat=.48)=>({
      fire:{volume:.493+.184*heat,intensity:.16+.77*heat,crackle:.04+.32*heat},
      wind:{volume:.404-.065*heat,intensity:.4,pitch:.18}
    }),
    sound:['stoke',.43,-.14],
    play({rub}){
      rub(224,1.7,1.02,.059,0,.016);
      rub(549,3,.52,.035,.042);rub(2570,3,.49,.013,.085);
      rub(3910,2,.26,.009,.165);
    }
  },
  still:{
    mix:()=>[-1.8,-.11,.085],
    layers:()=>({noise:{volume:.422,color:'brown',brightness:.47}}),
    sound:['sand',.22,-.015],
    play({rub}){
      rub(690,.81,.45,.072,0,.025);rub(2200,1.36,.095,.06,.021,.046);
    }
  },
  alley:{
    // The slats absorb some treble. Even fully raised, there is glass.
    mix:(lift=.83)=>[-3.6+2.6*lift,-.19+.16*lift,.168-.097*lift,.33+.51*lift,680+4190*lift**2],
    layers:()=>({rain:{volume:.595,intensity:.64,proximity:.211}}),
    sound:['slats',.31,.34],
    play({ring,rub}){
      rub(470,2.6,.33,.052,0,.019);rub(1180,1.8,.26,.034,.048);
      ring(262,.031,.04,.003);rub(650,3,.34,.033,.119);
    }
  }
};
