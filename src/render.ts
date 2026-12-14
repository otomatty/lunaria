import {
  AdditiveBlending, BufferGeometry, CanvasTexture, ExtrudeGeometry, Float32BufferAttribute,
  Mesh, PerspectiveCamera, PlaneGeometry, Points, Scene, ShaderMaterial, Shape, Vector2, WebGLRenderer,
} from 'three'
import { type Pose } from './layout.ts'
import type { PlateId } from './plate.tsx'

const vertex = `
  varying vec2 point;
  varying vec3 facing;
  varying float printSide;
  void main() {
    point = position.xy / vec2(.6, 1.) + .5;
    printSide = normal.z;
    facing = normalMatrix * normal;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
  }
`

// The highlights follow the angle of each leaf. Warm pigments reflect a narrow
// band of light as brushed gold. The body and bevel have a separate metallic finish.
const print = `
  varying vec2 point;
  varying vec3 facing;
  varying float printSide;
  uniform sampler2D recto;
  uniform sampler2D verso;
  uniform float reverseArt;
  uniform float opacity;
  uniform float flash;
  uniform float time;
  uniform vec2 light;

  void main() {
    vec3 n = normalize(facing);
    bool front = printSide > 0.;
    vec2 uv = front ? point : vec2(1.-point.x, point.y);
    if (front && reverseArt > .5) uv = 1. - uv;
    vec3 rgb = front ? texture2D(recto, uv).rgb : texture2D(verso, uv).rgb;
    float metal = smoothstep(.06,.44,rgb.r-rgb.b)*smoothstep(.27,.95,rgb.r);
    float t = dot(n.xy + light,vec2(-1.65,.87)) + sin(time + 1.33) * 1.1;
    float streak = (point.x-.5)*1.03 + (point.y-.5)*.6 + t;
    float shine = .24*exp(-6.*streak*streak)+.42*exp(-140.*streak*streak);
    float frost = pow(clamp(1.-abs(dot(n,vec3(0.,0.,1.))),0.,1.),2.);
    float edge = min(min(point.x,1.-point.x)*.60,min(point.y,1.-point.y));
    float rim = 1.-smoothstep(0.,.016,edge);
    rgb = rgb*(1.-.18*frost) + vec3(.33,.42,.55)*frost;
    rgb += vec3(1.,.86,.63)*(shine*(.068+.61*metal+.46*rim) + flash*(.16+.63*rim+.20*metal));
    if (abs(printSide) < .98) {
      vec3 gold = vec3(1.,.75,.34);
      float f = .55+.45*sin(21.*dot(n,normalize(vec3(.53,.74,.9)))+3.*point.y);
      rgb = mix(gold*.55,vec3(1.,.935,.71),f);
    }
    gl_FragColor = vec4(rgb,opacity);
  }
`

const shadow = `
  varying vec2 point;
  uniform float opacity;
  uniform float focus;
  void main() {
    vec2 q = abs((point-.5)*vec2(.6,1.)) - vec2(.221,.393);
    float d = length(max(q,vec2(0.)));
    float m = exp(-d*37.)*.87;
    float halo = exp(-d*18.)*.46*focus;
    vec3 c = mix(vec3(.002,.006,.049), vec3(1.,.7,.26), focus*.92);
    vec2 bounds = min(point,1.-point);
    float falloff = smoothstep(0.,.10,min(bounds.x,bounds.y));
    gl_FragColor = vec4(c, min(.98,m+halo)*opacity*falloff);
  }
`

function leaf() {
  const x=.2975, y=.4975, r=.0255
  const s = new Shape()
  s.moveTo(-x+r,-y)
  s.lineTo(x-r,-y)
  s.quadraticCurveTo(x,-y,x,-y+r)
  s.lineTo(x,y-r)
  s.quadraticCurveTo(x,y,x-r,y)
  s.lineTo(-x+r,y)
  s.quadraticCurveTo(-x,y,-x,y-r)
  s.lineTo(-x,-y+r)
  s.quadraticCurveTo(-x,-y,-x+r,-y)
  const geometry = new ExtrudeGeometry(s, {
    depth:.006,bevelEnabled:true,bevelSegments:3,bevelThickness:.0025,
    bevelSize:.0025, steps:1,curveSegments:6
  })
  geometry.translate(0,0,-.003)
  return geometry
}

function makeLayer(shape: ExtrudeGeometry, plane: PlaneGeometry) {
  const cardMat = new ShaderMaterial({
    uniforms: {
      recto:{value:null}, verso:{value:null}, reverseArt:{value:0}, flash:{value:0},
      opacity:{value:1}, time:{value:0}, light:{value:new Vector2()}
    },
    vertexShader:vertex,fragmentShader:print,transparent:true
  })
  const shadeMat = new ShaderMaterial({
    uniforms:{opacity:{value:1},focus:{value:0}},
    vertexShader:vertex, fragmentShader:shadow, transparent:true, depthWrite:false
  })
  const mesh = new Mesh(shape, cardMat)
  const shade = new Mesh(plane, shadeMat)
  return { mesh,shade,cardMat,shadeMat }
}

// A few specks lift off the gold leaf as each card turns. The emitters sit in
// world space so the cards occlude the particles that drift behind them.
function goldDust(slot:number) {
  const geometry=new BufferGeometry()
  const seeds=[]
  for(let i=0;i<72;i++) {
    const a=(i+.27+slot*.31)*2.39996323
    const x=Math.cos(a), y=Math.sin(a)
    const edge=Math.max(Math.abs(x)/.3, Math.abs(y)/.5)
    seeds.push(x/edge,y/edge,(i*.75487766+slot*.41)%1)
  }
  geometry.setAttribute('position',new Float32BufferAttribute(seeds,3))
  const material=new ShaderMaterial({
    uniforms:{age:{value:0},scalePx:{value:1}},
    vertexShader:`
      uniform float age;
      uniform float scalePx;
      varying float brightness;
      void main() {
        float seed=position.z;
        float k=fract(seed*17.71);
        float phase=clamp((age-seed*.32)/(.44+k*.24),0.,1.);
        float arc=sin(3.14159*phase);
        float theta=seed*70.+phase*2.;
        vec2 xy=position.xy*(.94+(.22+.18*k)*phase);
        xy+=vec2(.06*arc*cos(theta),phase*(.04+.20*seed));
        vec3 p=vec3(xy,.13*arc*sin(theta));
        brightness=arc*(.73+.27*cos(phase*11.+k*82.));
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
        gl_PointSize=scalePx*(5.+16.*k*k)*(.46+.54*arc);
      }
    `,
    fragmentShader:`
      varying float brightness;
      void main() {
        vec2 d=abs(gl_PointCoord*2.-1.);
        float core=exp(-dot(d,d)*41.);
        float soft=exp(-dot(d,d)*5.);
        float star=(1.-smoothstep(0.,.043,d.x*d.y))*(1.-smoothstep(.0,.87,length(d)));
        float alpha=brightness*(core+.23*soft+.39*star);
        gl_FragColor=vec4(mix(vec3(1.,.64,.22),vec3(1.,.95,.78),core),alpha);
      }
    `,
    transparent:true,blending:AdditiveBlending,depthWrite:false
  })
  const points=new Points(geometry,material)
  points.renderOrder=5200+slot
  points.frustumCulled=false
  points.visible=false
  return points
}

export type Light = { flash: number, focus: number, x: number, y: number, time: number }

export function renderer(canvas:HTMLCanvasElement, count:number, lost:()=>void) {
  const context = canvas.getContext('webgl2', { antialias:true, alpha:true, premultipliedAlpha:true, powerPreference:'low-power' })
  if (!context) return null
  const gl = new WebGLRenderer({canvas,context,alpha:true,antialias:true})
  const scene = new Scene()
  const camera = new PerspectiveCamera(32,1,1,9000)
  const shape = leaf()
  const plane = new PlaneGeometry(.6,1)
  const layers = Array.from({length:count},()=>makeLayer(shape,plane))
  const textures = new Map<PlateId, CanvasTexture>()
  for (const {mesh,shade} of layers) scene.add(mesh,shade)
  const glints=Array.from({length:count===3?0:3},(_,i)=>goldDust(i))
  for(const dust of glints) scene.add(dust)
  const onLost = (event: Event) => { event.preventDefault(); lost() }
  canvas.addEventListener('webglcontextlost',onLost)
  const capacity = Math.min(8, gl.capabilities.getMaxAnisotropy())
  gl.setClearColor(0,0)
  return {
    setSize(w:number,h:number) {
      const dpr = Math.min(window.devicePixelRatio || 1, 2.25, Math.sqrt(3200000/(w*h)))
      gl.setPixelRatio(dpr)
      gl.setSize(w,h,false)
      const distance = Math.max(790, h*2.24, w*.91)
      camera.position.z = distance
      camera.aspect = w/h
      camera.fov = 360 / Math.PI * Math.atan(h/(2*distance))
      camera.far = distance*5
      camera.updateProjectionMatrix()
    },
    setImage(id: PlateId, source: HTMLCanvasElement) {
      if (textures.has(id)) return
      const texture = new CanvasTexture(source)
      texture.anisotropy = capacity
      textures.set(id,texture)
    },
    pose(i:number,id:PlateId,reversed:boolean,p:Pose,l:Light) {
      const {mesh,shade,cardMat,shadeMat} = layers[i]
      const back = textures.get('back')
      const face = textures.get(id)
      const front = Math.cos(p.yaw) >= 0
      mesh.visible = p.opacity>.002 && !!(front ? face : back)
      shade.visible = mesh.visible && p.opacity>.05
      if (!mesh.visible) return
      const factor = 1 - p.z/camera.position.z
      mesh.position.set(p.x*factor,-p.y*factor,p.z)
      mesh.scale.setScalar(p.height*factor)
      mesh.rotation.set(-p.pitch,p.yaw,-p.roll,'ZXY')
      const order = p.z * 10 + i*.001
      mesh.renderOrder = order
      const u = cardMat.uniforms
      u.recto.value = face ?? back
      u.verso.value = back ?? face
      u.reverseArt.value = reversed ? 1 : 0
      u.opacity.value = p.opacity
      u.light.value.set(l.x, l.y)
      u.time.value = l.time + i*.68
      u.flash.value = l.flash
      shade.renderOrder = order - .05
      const offset = p.height*.025
      shade.position.copy(mesh.position)
      shade.position.y -= offset
      shade.position.z -= .019 * p.height
      shade.scale.copy(mesh.scale).multiplyScalar(1.235)
      shade.scale.x *= Math.abs(Math.cos(p.yaw))
      shade.rotation.z = -p.roll
      shadeMat.uniforms.opacity.value = p.opacity * .79
      shadeMat.uniforms.focus.value = l.focus
    },
    sparkle(slot:number,p:Pose,age:number) {
      const dust=glints[slot]
      if(!dust || age<=0 || age>=1) return
      const factor=1-p.z/camera.position.z
      dust.visible=true
      dust.position.set(p.x*factor,-p.y*factor,p.z)
      dust.scale.setScalar(p.height*factor)
      dust.material.uniforms.age.value=age
      dust.material.uniforms.scalePx.value=gl.getPixelRatio()*Math.min(1,p.height/260)
    },
    draw(){
      gl.render(scene,camera)
      for(const dust of glints) dust.visible=false
    },
    dispose() {
      canvas.removeEventListener('webglcontextlost',onLost)
      for (const t of textures.values()) t.dispose()
      for (const {cardMat,shadeMat} of layers) {cardMat.dispose(); shadeMat.dispose()}
      for(const dust of glints) {dust.geometry.dispose();dust.material.dispose()}
      shape.dispose()
      plane.dispose()
      scene.clear()
      gl.dispose()
      gl.forceContextLoss()
    }
  }
}
