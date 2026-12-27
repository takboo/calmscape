// A small, fixed-resolution sheet bounds the work even on a Retina display.
const canvas = (width,height) => typeof OffscreenCanvas === 'function'
  ? new OffscreenCanvas(width,height) : Object.assign(document.createElement('canvas'), {width,height})
const sheet = canvas(296,216)
const pixels = sheet.getContext('2d')
const image = pixels.createImageData(sheet.width, sheet.height)
const rear = new Float32Array(440)
const front = new Float32Array(440)
let seed = 17172
const random = () => (seed = seed * 16807 % 2147483647) / 2147483647
const field = Float32Array.from({length:65536}, () => random()*2-1)
const {sin, abs, max, min} = Math

const halo = canvas(439,258)
const lamp = halo.getContext('2d')
lamp.translate(218,146)
lamp.scale(1.78,1)
const glow = lamp.createRadialGradient(0,44,3,0,0,110)
glow.addColorStop(0,'#ff6800')
glow.addColorStop(.45,'#fc430075')
glow.addColorStop(1,'#e8410000')
lamp.fillStyle = glow
lamp.fillRect(-112,-112,224,224)

function noise(x,y) {
  const i = Math.floor(x), j = Math.floor(y)
  const a = i&255, b = (i+1)&255, c = (j&255)<<8, d = ((j+1)&255)<<8
  x -= i; y -= j
  x *= x*(3-2*x); y *= y*(3-2*y)
  return (field[c+a]*(1-x)+field[c+b]*x)*(1-y) + (field[d+a]*(1-x)+field[d+b]*x)*y
}

function sample(roots,x) {
  const i = x|0
  return roots[i]+(x-i)*(roots[i+1]-roots[i])
}

// Position, half-width and draft of each fissure in the wood.
const jets = [[129,16,39],[149,23,95],[164,16,62],[192,35,116],[219,22,73],
  [238,31,148],[256,17,75],[278,22,115],[304,30,79],[332,13,43],
  [116,13,19],[153,24,50],[174,15,34],[218,21,24],[252,17,65],[268,12,27],[298,21,19]]

function burn(t,heat) {
  const size = .12 + .88*heat**.59
  let light = 0
  rear.fill(0); front.fill(0)
  jets.forEach(([x,w,h],i) => {
    const roots = i<10 ? rear : front
    const phase = t*(1.5+.07*i) + i*47
    const center = x+5*sin(phase)
    const pulse = (.23*sin(phase*1.7)+.14*sin(phase*3.2)+.13*sin(phase*.49))
    const height = h*size*(i<10 ? 1+pulse : max(.08,.69+pulse*1.9))
    w *= .65+.4*size+.16*sin(phase*2.8)
    light += w*height
    for(let k=Math.ceil(center-w); k<center+w; k++){
      const v = 1-abs(k-center)/w
      roots[k] = max(roots[k], height*v*(.7+.3*v))
    }
  })
  const rgba = image.data
  rgba.fill(0)
  // Each successive eddy rides on a larger one. All four rise with the draft.
  for(let y=max(0,146-Math.ceil(224*size)); y<sheet.height; y++){
    const z = 205-y, strength = min(1,.24+z*.008)
    for(let k=0; k<296; k++){
      const x = 71+k
      const a = noise(x*.026,z*.019-1.38*t)
      const b = noise(x*.055+.45*a,z*.037-3.1*t)
      const c = noise(x*.093+.55*b,z*.067-6.25*t+.44*a)
      const d = noise(x*.19+.48*c,z*.14-12.9*t)
      const u = x+strength*(a*26+b*14+c*7+d*3) + (x-222)*z*.001
      const flow = b*18+c*13+d*7
      const back = sample(rear,u), near = sample(front,x+strength*(b*20+c*16+d*7))
      const tall = z-25+min(12,max(0,(x-224)*.7))-.025*(x-115)+2*c+3*d
      const low = z-5.5+min(10.5,max(0,(x-186)*.39))+c*1.8+d*2.1
      const hot = max(tall>0 && back ? (back-tall+flow*strength)/(24+.59*back)*min(1,tall*.16,back*.09) : 0,
        low>0 && near ? (near-low+flow*.43)/(18+.69*near)*min(1,low*.25,near*.13) : 0)
      if(hot<=0) continue
      const f = hot*(1+.16*c+.1*d)*min(1,y/19,k*.14,(295-k)*.14)
      const p = (296*y+k)*4
      rgba[p] = 254
      rgba[p+1] = 74+166*f
      rgba[p+2] = 13+122*f*f
      rgba[p+3] = min(238,520*f)*min(1,heat*6)
    }
  }
  pixels.putImageData(image,0,0)
  // Keep some headroom for flares and fade the reflected light out with the fire.
  return min(1,light/27400)*min(1,heat*10)
}

const embers = Array.from({length:51},(_,i) => {
  let x = i<24 ? 115+random()*76 : 212+random()*95
  let y = (i<24 ? 212-(x-120)*.022 : 220+(x-220)*.033) + random()**3*4
  const crack = new Path2D()
  crack.moveTo(x,y)
  for(let j=0;j<6;j++){
    x += random()*2.8
    y += random()>.86 ? random()*3 : random()*1.4-.73
    crack.lineTo(x,y)
  }
  return [crack,x,random()*5]
})

export function drawFire(ctx,w,h,seconds,heat=.57) {
  const t = seconds
  const light = heat>0 ? burn(t,heat) : 0
  ctx.save()
  ctx.setTransform(w/439,0,0,h/258,0,0)
  ctx.clearRect(0,0,439,258)
  ctx.globalAlpha = min(.93,.06+.2*heat+.47*light)
  ctx.drawImage(halo,0,0)
  if(heat>0) {
    ctx.globalAlpha = 1
    ctx.drawImage(sheet,71,13)
  }
  for(const [crack,x,q] of embers){
    ctx.globalAlpha = (.45+.22*heat+.21*sin(t*(1+q*.42)+x))*(1-q*.09)
    ctx.strokeStyle = '#cf220048'
    ctx.lineWidth = 3
    ctx.stroke(crack)
    ctx.strokeStyle = q<.85 ? '#ff9025' : '#f94908'
    ctx.lineWidth = .3+.17*q
    ctx.stroke(crack)
  }
  ctx.fillStyle = '#ffc261'
  for(let i=0; i<5; i++){
    const tick = t/(4.2+i*.81) + .67*i
    const age = (tick-Math.floor(tick))*4
    if(age>1) continue
    const phase = Math.floor(tick)*79+i
    const x = 215+61*sin(phase)+age*12*sin(phase+t*5)
    const y = 193-age*(68+80*heat+21*sin(phase*23))
    ctx.globalAlpha = sin(age*Math.PI)*heat
    ctx.fillRect(x,y,1.1,2.1)
  }
  ctx.restore()
  return light
}
