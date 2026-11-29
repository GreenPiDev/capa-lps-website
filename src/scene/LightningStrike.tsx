import { useCallback, useEffect, useMemo, useRef, type RefObject } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { traceCurrent, type Edge, type Network } from './model/lightningNetwork'
import { seededRandom } from './model/textures'

/*
  Yıldırım düşmesi ve topraklama animasyonu.

  Sıra: hava kararır → öncü boşalma gökten iner → ana darbe (parlama) → akım, tesisat ağı boyunca yakalama
  ucundan indirme iletkenlerine ve halkaya yayılır → her toprak elektrodundan toprağa dalga dalga dağılır →
  hava açılır. `request` her arttığında rastgele bir uca vurulur, bitince `onDone` çağrılır.
  Sahne "demand" modunda olduğu için animasyon sürdükçe her kare kendisi invalidate() çağırır.
*/

/* ---------- Ayarlanabilir sabitler ---------- */

const TIMING = {
  darken: 0.5, // havanın kararma süresi (sn)
  leader: 0.22, // öncünün inmeye başladığı an
  impact: 0.6, // ana darbe
  restrike: 1.0, // ikinci darbe
  boltEnd: 1.45,
  earthing: 1.8, // toprağa dağılma sürerken (son elektrottan sonra)
  clearing: 1.0, // havanın açılması
}
const CURRENT_SPEED = 7.5 // akımın ağ boyunca ilerleme hızı (birim/sn); gerçekte ışık hızına yakındır
const SKY_HEIGHT = 13 // yıldırımın başladığı yükseklik (vurulan uçtan yukarı)
const BOLT_VARIANTS = 4 // titreşim için hazır tutulan şekil sayısı
const BOLT_RADIUS = { core: 0.032, halo: 0.2 }
const CURRENT_RADIUS = { core: 0.048, halo: 0.16 }
const RIPPLE_RADIUS = 1.35 // toprağa yayılan dalganın yarıçapı
const REDUCED_FLASH = 0.35 // "hareketi azalt" tercihinde parlama şiddeti

// Sahne ışıklarının okuduğu paylaşılan durum: dim = hava kararması, flash = darbe parlaması (0..1)
export type StormState = { dim: number; flash: number }

export interface ModelProps {
  storm: RefObject<StormState>
  strike: number // her artışta bir yıldırım düşer
  active: boolean // model ekranda değilse süren animasyon iptal edilir
  onDone: () => void // animasyon bittiğinde
}

/* ---------- Shader'lar ---------- */

const SOFT_VERTEX = /* glsl */ `
  attribute float aDist;
  varying float vDist;
  varying vec3 vNormalView;
  varying vec3 vView;
  void main() {
    vDist = aDist;
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    vNormalView = normalMatrix * normal;
    vView = -mv.xyz;
    gl_Position = projectionMatrix * mv;
  }
`

// Akım: önden beyaz sıcak bir baş, arkasında ardışık darbeler
const CURRENT_FRAGMENT = /* glsl */ `
  uniform float uFront;
  uniform float uFade;
  uniform float uHalo;
  varying float vDist;
  varying vec3 vNormalView;
  varying vec3 vView;
  void main() {
    float x = uFront - vDist;
    if (x < 0.0) discard;
    float head = exp(-x * 1.1);
    float pulse = pow(0.5 + 0.5 * sin(x * 4.2), 6.0);
    float energy = max(head, pulse * 0.75);
    vec3 color = mix(vec3(0.12, 0.65, 2.6), vec3(4.0, 4.6, 5.2), energy);
    float alpha = 0.45 + 0.55 * energy;
    if (uHalo > 0.5) {
      float facing = abs(dot(normalize(vNormalView), normalize(vView)));
      color = vec3(0.15, 0.55, 2.2);
      alpha = pow(facing, 2.5) * (0.12 + 0.6 * energy);
    }
    gl_FragColor = vec4(color, alpha * uFade);
  }
`

const BOLT_FRAGMENT = /* glsl */ `
  uniform float uOpacity;
  uniform float uReveal;
  uniform float uHalo;
  varying float vDist; // 0 gökte, 1 uçta
  varying vec3 vNormalView;
  varying vec3 vView;
  void main() {
    if (vDist > uReveal) discard;
    vec3 color = vec3(6.0, 6.6, 8.0);
    float alpha = 1.0;
    if (uHalo > 0.5) {
      float facing = abs(dot(normalize(vNormalView), normalize(vView)));
      color = vec3(0.45, 0.6, 2.4);
      alpha = pow(facing, 3.0) * 0.55;
    }
    gl_FragColor = vec4(color, alpha * uOpacity);
  }
`

// Toprak yüzünde elektrottan yayılan yarım halkalar
const RIPPLE_VERTEX = /* glsl */ `
  varying vec2 vOffset;
  uniform vec2 uCenter;
  void main() {
    vOffset = position.xy - uCenter;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`
const RIPPLE_FRAGMENT = /* glsl */ `
  uniform float uAge;
  uniform float uFade;
  uniform float uRadius;
  varying vec2 vOffset;
  void main() {
    if (uAge <= 0.0) discard;
    float r = length(vOffset * vec2(1.0, 1.25));
    float reach = uRadius * smoothstep(0.0, 1.1, uAge);
    float inside = 1.0 - smoothstep(reach * 0.75, reach + 0.001, r);
    float falloff = 1.0 - smoothstep(0.0, uRadius, r);
    float wave = pow(0.5 + 0.5 * sin(r * 17.0 - uAge * 11.0), 5.0);
    float alpha = inside * falloff * (0.22 + 0.85 * wave) * uFade;
    gl_FragColor = vec4(mix(vec3(0.1, 0.6, 2.4), vec3(2.5, 3.4, 4.5), wave * falloff), alpha);
  }
`

const shader = (fragmentShader: string, uniforms: Record<string, THREE.IUniform>, blending: THREE.Blending, vertexShader = SOFT_VERTEX) =>
  new THREE.ShaderMaterial({ vertexShader, fragmentShader, uniforms, blending, transparent: true, depthWrite: false })

/* ---------- Geometri ---------- */

const UP = new THREE.Vector3(0, 1, 0)

// İki nokta arasında, boyunca aDist değeri taşıyan açık silindir
function beam(a: THREE.Vector3, b: THREE.Vector3, radiusA: number, radiusB: number, steps: number, distance: (t: number) => number) {
  const dir = new THREE.Vector3().subVectors(b, a)
  const length = dir.length()
  const g = new THREE.CylinderGeometry(radiusB, radiusA, length, 8, steps, true)
  const p = g.getAttribute('position')
  const dist = new Float32Array(p.count)
  for (let i = 0; i < p.count; i++) dist[i] = distance(p.getY(i) / length + 0.5)
  g.setAttribute('aDist', new THREE.BufferAttribute(dist, 1))
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, dir.normalize()))
  g.translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2)
  return g
}

function merged(list: THREE.BufferGeometry[]) {
  const g = mergeGeometries(list)
  list.forEach((item) => item.dispose())
  return g
}

function currentGeometry(edges: Edge[], radius: number) {
  return merged(
    edges.map((e) => {
      const length = e.a.distanceTo(e.b)
      const r = e.buried ? radius * 0.6 : radius
      // Akım iki uçtan birden gelebilir: her noktaya en erken varış
      return beam(e.a, e.b, r, r, Math.ceil(length / 0.2), (t) => Math.min(e.distanceA + t * length, e.distanceB + (1 - t) * length))
    }),
  )
}

// Orta noktayı rastgele kaydırarak kırık yıldırım yolu
function jagged(rand: () => number, from: THREE.Vector3, to: THREE.Vector3, roughness: number, depth: number): THREE.Vector3[] {
  if (depth === 0) return [from, to]
  const spread = from.distanceTo(to) * roughness
  const mid = from.clone().lerp(to, 0.5)
  mid.x += (rand() - 0.5) * spread
  mid.y += (rand() - 0.5) * spread * 0.3
  mid.z += (rand() - 0.5) * spread
  return [...jagged(rand, from, mid, roughness, depth - 1).slice(0, -1), ...jagged(rand, mid, to, roughness, depth - 1)]
}

// Gövde + yan dallar. Çekirdek ve hale aynı yolu farklı kalınlıkta kullanır.
function boltGeometries(tip: THREE.Vector3, seed: number) {
  const rand = seededRandom(seed)
  const sky = tip.clone().add(new THREE.Vector3((rand() - 0.5) * 5, SKY_HEIGHT, (rand() - 0.5) * 5))
  const paths: { points: THREE.Vector3[]; start: number; end: number; width: number }[] = []
  const trunk = jagged(rand, sky, tip, 0.36, 6)
  paths.push({ points: trunk, start: 0, end: 1, width: 1 })
  for (let i = 0; i < 6; i++) {
    const at = Math.floor((0.12 + rand() * 0.6) * trunk.length)
    const from = trunk[at]
    const length = 1.2 + rand() * 2.8
    const to = from.clone().add(new THREE.Vector3((rand() - 0.5) * 2, -0.4 - rand() * 0.7, (rand() - 0.5) * 2).normalize().multiplyScalar(length))
    const start = at / (trunk.length - 1)
    paths.push({ points: jagged(rand, from, to, 0.4, 4), start, end: Math.min(1, start + length / SKY_HEIGHT), width: 0.45 })
  }

  const build = (radius: number) =>
    merged(
      paths.flatMap(({ points, start, end, width }) => {
        const n = points.length - 1
        return points.slice(1).map((p, i) => {
          // Dallar uca doğru incelir
          const taper = (k: number) => radius * width * (width < 1 ? 1 - (k / n) * 0.85 : 1)
          return beam(points[i], p, taper(i), taper(i + 1), 1, (t) => start + ((i + t) / n) * (end - start))
        })
      }),
    )
  return { core: build(BOLT_RADIUS.core), halo: build(BOLT_RADIUS.halo) }
}

function glowTexture() {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 128
  const ctx = canvas.getContext('2d')!
  const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64)
  g.addColorStop(0, 'rgba(255,255,255,1)')
  g.addColorStop(0.2, 'rgba(180,215,255,0.8)')
  g.addColorStop(1, 'rgba(70,130,255,0)')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, 128, 128)
  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  return texture
}

/* ---------- Animasyon nesnesi ---------- */

// Soil: toprak bloğunun sınırları (dalga düzlemleri köşeden taşmasın)
export interface Soil {
  x0: number
  x1: number
  z0: number
  z1: number
  top: number
  bottom: number
  offset: number // dalga düzleminin toprak yüzünden uzaklığı
}

function createStrike(network: Network, soil: Soil, target: number, seed: number) {
  const group = new THREE.Group()
  const tip = network.terminals[target]
  const { edges, longest, electrodeDistances } = traceCurrent(network, tip)
  const geometries: THREE.BufferGeometry[] = []
  const materials: THREE.Material[] = []
  const mesh = (geometry: THREE.BufferGeometry, material: THREE.Material, order: number) => {
    const m = new THREE.Mesh(geometry, material)
    m.userData.noAO = true
    m.renderOrder = order
    m.frustumCulled = false
    geometries.push(geometry)
    materials.push(material)
    group.add(m)
    return m
  }

  // Akım
  const current = [0, 1].map((halo) => {
    const material = shader(
      CURRENT_FRAGMENT,
      { uFront: { value: -1 }, uFade: { value: 1 }, uHalo: { value: halo } },
      halo ? THREE.AdditiveBlending : THREE.NormalBlending,
    )
    mesh(currentGeometry(edges, halo ? CURRENT_RADIUS.halo : CURRENT_RADIUS.core), material, 2 + halo)
    return material
  })

  // Yıldırım
  const boltCore = shader(BOLT_FRAGMENT, { uOpacity: { value: 0 }, uReveal: { value: 0 }, uHalo: { value: 0 } }, THREE.NormalBlending)
  const boltHalo = shader(BOLT_FRAGMENT, { uOpacity: { value: 0 }, uReveal: { value: 0 }, uHalo: { value: 1 } }, THREE.AdditiveBlending)
  const bolts = Array.from({ length: BOLT_VARIANTS }, (_, i) => {
    const g = boltGeometries(tip, seed * 31 + i)
    return [mesh(g.core, boltCore, 5), mesh(g.halo, boltHalo, 4)]
  })

  // Uçtaki parlama
  const map = glowTexture()
  const glowMaterial = new THREE.SpriteMaterial({ map, color: new THREE.Color(2.5, 2.8, 3.5), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true })
  materials.push(glowMaterial)
  const glow = new THREE.Sprite(glowMaterial)
  glow.position.copy(tip)
  glow.userData.noAO = true
  group.add(glow)

  // Toprağa dağılma
  const ripples = network.electrodes.map((electrode, i) => {
    const { position: p, normal: n } = electrode
    const alongX = Math.abs(n.z) > 0.5
    // Düzlemin yerel x ekseni dünyada hangi yöne bakıyor
    const sign = alongX ? Math.sign(n.z) : -Math.sign(n.x)
    const center = (alongX ? p.x : p.z) * sign
    const bounds = (alongX ? [soil.x0, soil.x1] : [soil.z0, soil.z1]).map((v) => v * sign).sort((u, v) => u - v)
    const from = Math.max(bounds[0], center - RIPPLE_RADIUS)
    const to = Math.min(bounds[1], center + RIPPLE_RADIUS)
    const height = soil.top - soil.bottom
    const geometry = new THREE.PlaneGeometry(to - from, height).translate((from + to) / 2, (soil.top + soil.bottom) / 2, 0)
    const material = shader(
      RIPPLE_FRAGMENT,
      { uAge: { value: 0 }, uFade: { value: 1 }, uRadius: { value: RIPPLE_RADIUS }, uCenter: { value: new THREE.Vector2(center, p.y - 0.15) } },
      THREE.NormalBlending,
      RIPPLE_VERTEX,
    )
    const m = mesh(geometry, material, 1)
    m.rotation.y = Math.atan2(n.x, n.z)
    const face = alongX ? (n.z > 0 ? soil.z1 : soil.z0) : n.x > 0 ? soil.x1 : soil.x0
    const out = face + Math.sign(alongX ? n.z : n.x) * soil.offset
    m.position.set(alongX ? 0 : out, 0, alongX ? out : 0)
    return { material, arrival: TIMING.impact + electrodeDistances[i] / CURRENT_SPEED }
  })

  const arrivals = ripples.map((r) => r.arrival)
  const clearAt = Math.max(Math.max(...arrivals), TIMING.impact + longest / CURRENT_SPEED) + TIMING.earthing

  const dispose = () => {
    geometries.forEach((g) => g.dispose())
    materials.forEach((m) => m.dispose())
    map.dispose()
  }

  return { group, tip, current, boltCore, boltHalo, bolts, glow, glowMaterial, ripples, clearAt, end: clearAt + TIMING.clearing, dispose }
}

type Strike = ReturnType<typeof createStrike>

// Hızlı yükselip yavaş sönen darbe
const burst = (t: number, at: number, decay: number) => (t < at ? 0 : Math.exp(-(t - at) / decay))

interface Props extends Omit<ModelProps, 'strike'> {
  network: Network
  soil: Soil
  request: number
}

export default function LightningStrike({ network, soil, storm, request, active, onDone }: Props) {
  const invalidate = useThree((s) => s.invalidate)
  const root = useRef<THREE.Group>(null)
  const light = useRef<THREE.PointLight>(null)
  const strike = useRef<Strike | null>(null)
  const time = useRef(0)
  const count = useRef(0)
  const startDim = useRef(0)
  const flashScale = useMemo(() => (window.matchMedia('(prefers-reduced-motion: reduce)').matches ? REDUCED_FLASH : 1), [])

  const clear = useCallback(() => {
    if (!strike.current) return
    root.current?.remove(strike.current.group)
    strike.current.dispose()
    strike.current = null
  }, [])

  const start = useCallback(
    (target: number) => {
      clear()
      count.current++
      const next = createStrike(network, soil, target, count.current)
      root.current?.add(next.group)
      strike.current = next
      time.current = 0
      startDim.current = storm.current.dim // art arda başlatmada hava bir anlığına açılmasın
      light.current?.position.set(next.tip.x, next.tip.y + 0.35, next.tip.z)
      invalidate()
    },
    [network, soil, storm, clear, invalidate],
  )

  // Öncekinden farklı rastgele bir uç
  const lastTarget = useRef(-1)
  const lastRequest = useRef(request)
  useEffect(() => {
    if (request === lastRequest.current) return
    lastRequest.current = request
    const total = network.terminals.length
    let target = Math.floor(Math.random() * total)
    if (target === lastTarget.current) target = (target + 1) % total
    lastTarget.current = target
    start(target)
  }, [request, network, start])

  useEffect(() => clear, [clear])

  useEffect(() => {
    if (active || !strike.current) return
    clear()
    storm.current.dim = 0
    storm.current.flash = 0
    if (light.current) light.current.intensity = 0
    invalidate()
  }, [active, clear, storm, invalidate])

  useFrame((_, delta) => {
    const s = strike.current
    if (!s) return
    // Boşta geçen süre ilk kareye yüklenmesin diye adım sınırlanır
    const t = (time.current += Math.min(delta, 0.05))

    if (t >= s.end) {
      clear()
      storm.current.dim = 0
      storm.current.flash = 0
      if (light.current) light.current.intensity = 0
      invalidate()
      onDone()
      return
    }

    const fade = 1 - THREE.MathUtils.smoothstep(t, s.clearAt, s.end)
    const rise = THREE.MathUtils.lerp(startDim.current, 1, THREE.MathUtils.smoothstep(t, 0, TIMING.darken))
    storm.current.dim = rise * fade
    const flash = Math.max(burst(t, TIMING.impact, 0.13), burst(t, TIMING.restrike, 0.1) * 0.7)
    storm.current.flash = flash * flashScale

    // Öncü: soluk ve kademeli iner; ana darbede tüm kanal parlar
    const leading = t >= TIMING.leader && t < TIMING.impact
    const reveal = leading ? Math.floor(((t - TIMING.leader) / (TIMING.impact - TIMING.leader)) * 12) / 12 : 1
    const opacity = leading ? 0.4 : t < TIMING.boltEnd ? Math.min(1, flash * 1.5) : 0
    for (const material of [s.boltCore, s.boltHalo]) {
      material.uniforms.uReveal.value = reveal
      material.uniforms.uOpacity.value = opacity
    }
    const variant = leading ? 0 : t < TIMING.restrike ? Math.floor((t - TIMING.impact) * 14) % 2 : 2 + (Math.floor((t - TIMING.restrike) * 14) % 2)
    s.bolts.forEach((meshes, i) => meshes.forEach((m) => (m.visible = i === Math.max(0, variant) && opacity > 0.01)))

    const hit = t >= TIMING.impact ? Math.max(flash, 0.22 + 0.06 * Math.sin(t * 30)) * fade : 0
    s.glow.visible = hit > 0
    s.glow.scale.setScalar(0.5 + hit * 2.6)
    s.glowMaterial.opacity = Math.min(1, hit * 1.6)
    if (light.current) light.current.intensity = (flash * 110 * flashScale + hit * 12) * fade

    for (const material of s.current) {
      material.uniforms.uFront.value = t < TIMING.impact ? -1 : (t - TIMING.impact) * CURRENT_SPEED
      material.uniforms.uFade.value = fade
    }
    for (const ripple of s.ripples) {
      ripple.material.uniforms.uAge.value = t - ripple.arrival
      ripple.material.uniforms.uFade.value = fade
    }
    invalidate()
  })

  return (
    <group ref={root}>
      {/* Işık sayısı değişmesin (malzemeler yeniden derlenmesin) diye hep sahnede, boştayken sönük */}
      <pointLight ref={light} color="#a9c8ff" intensity={0} distance={16} />
    </group>
  )
}
