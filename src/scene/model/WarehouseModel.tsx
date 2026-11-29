import { useEffect, useMemo } from 'react'
import * as THREE from 'three'
import { Builder, createPlantMeshes, flowers, grassTuft, instance, leafCluster, oliveTree, pottedShrub, soilFace, type Plants, type Rand, type V3 } from './buildingKit'
import { createTextures, seededRandom, type BuildingTextures } from './textures'
import { addWire, createNetwork, type Network } from './lightningNetwork'
import LightningStrike, { type ModelProps } from '../LightningStrike'

/*
  Yıldırımdan korunma tesisatlı endüstriyel bina (ofis girişli depo).

  Binlerce küçük parça tek tek mesh olmaz: Builder her parçayı malzemesine göre bir kovaya koyar, sonunda
  her kova tek geometride birleştirilir (yaklaşık 40 çizim çağrısı). Yapraklar, çiçekler, otlar ve taşlar
  InstancedMesh'tir. Sahne durağandır; gölge haritası bir kez çizilir.

  Eksenler: uzun cephe x boyunca (yükleme kapıları +z'de), giriş cephesi -x'te. Zemin y = 0.
*/

/* ---------- Ayarlanabilir sabitler ---------- */

const HX = 7 // bina yarı uzunluğu (x)
const HZ = 5 // bina yarı derinliği (z)
const HEIGHT = 3.9 // parapet üstü
const ROOF_Y = 3.66 // çatı kaplaması üstü
const WALL = 0.16 // duvar kalınlığı

// Zemin bloğu (toprak kesiti)
const BASE = { x0: -9.2, x1: 8.2, z0: -6.2, z1: 7.6, depth: 1.45, paving: 0.14 }

// Yıldırımdan korunma tesisatı
const CONDUCTOR_RADIUS = 0.028
const CONDUCTOR_STANDOFF = 0.075 // cepheden uzaklık
const ROOF_GRID_X = [-2.4, 2.4] // çatı ağının z boyunca giden hatları
const ROOF_GRID_Z = [0] // x boyunca giden hatlar
const RING_Y = -0.78 // temel topraklama halkasının derinliği
const RING_OFFSET = 0.11 // toprak yüzünden dışarı taşma
// Her cephedeki indirme iletkenlerinin cephe üzerindeki konumu (u)
const DOWN_CONDUCTORS = {
  front: [-4.75, -3.35, 4.75],
  side: [-6.75, -2.4, 6.75],
  back: [-4.75, 0, 4.75],
  rear: [-6.75, -2.4, 2.4, 6.75],
}
// Yakalama uçları: [x, z, boy, çatı mı parapet mi]
const AIR_TERMINALS: [number, number, number, 'roof' | 'parapet'][] = [
  [-6.92, -4.92, 0.55, 'parapet'],
  [-6.92, 4.92, 0.55, 'parapet'],
  [6.92, -4.92, 0.55, 'parapet'],
  [6.92, 4.92, 0.55, 'parapet'],
  [-2.4, -4.92, 0.55, 'parapet'],
  [2.4, 4.92, 0.55, 'parapet'],
  [-6.92, 0, 0.55, 'parapet'],
  [6.92, 0, 0.55, 'parapet'],
  [-2.4, 0, 1.35, 'roof'],
  [2.4, 0, 1.0, 'roof'],
  [2.65, -3.0, 1.7, 'roof'], // klima ünitelerini koruyan direk
  [6.5, -4.35, 1.7, 'roof'],
]

// Yükleme kapıları (+z cephesi)
const DOCKS = [-0.9, 1.3, 3.5, 5.5]
const DOCK = { width: 1.2, height: 1.5 }

/* ---------- Malzemeler ---------- */

// Dünya ölçüsüne göre UV verilen malzemeler: [karonun genişliği, yüksekliği]
const TILES: Partial<Record<MatKey, [number, number]>> = {
  cladding: [3.4, 2.3],
  roof: [5, 5],
  concrete: [5, 5],
  planter: [4, 4],
  wood: [0.5, 2.4],
}

function createMaterials(t: BuildingTextures) {
  const std = (p: THREE.MeshStandardMaterialParameters) => new THREE.MeshStandardMaterial(p)
  return {
    cladding: std({ map: t.cladding, bumpMap: t.claddingBump, bumpScale: 1.2, color: '#d3d7dc', metalness: 0.35, roughness: 0.46 }),
    blue: std({ color: '#0a55c8', metalness: 0.3, roughness: 0.35 }),
    trim: std({ color: '#b9bec4', metalness: 0.65, roughness: 0.33 }),
    dark: std({ color: '#2b2f34', metalness: 0.6, roughness: 0.42 }),
    door: std({ color: '#4a5057', metalness: 0.55, roughness: 0.45 }),
    rubber: std({ color: '#141517', roughness: 0.9 }),
    roof: std({ map: t.roof, bumpMap: t.roof, bumpScale: 0.6, color: '#a9adb2', roughness: 0.92 }),
    concrete: std({ map: t.concrete, bumpMap: t.concrete, bumpScale: 0.5, roughness: 0.86 }),
    planter: std({ map: t.concrete, color: '#d6d3cd', roughness: 0.8 }),
    soil: std({ map: t.soil, bumpMap: t.soil, bumpScale: 4, roughness: 1, vertexColors: true }),
    earth: std({ color: '#2e1f14', roughness: 1 }),
    wood: std({ map: t.wood, roughness: 0.55 }),
    bark: std({ color: '#6f5b45', roughness: 0.95 }),
    pot: std({ color: '#a9a49b', roughness: 0.75 }),
    metalUnit: std({ color: '#c3c7c9', metalness: 0.55, roughness: 0.42 }),
    steel: std({ color: '#d8dde2', metalness: 0.9, roughness: 0.25 }),
    paint: std({ color: '#eec13a', roughness: 0.55 }),
    yellow: std({ color: '#f2b705', roughness: 0.4, metalness: 0.2 }),
    windowGlass: std({ color: '#34485a', metalness: 0.92, roughness: 0.06, envMapIntensity: 1.2 }),
    skylight: std({ color: '#a9c9dd', metalness: 0.85, roughness: 0.08, envMapIntensity: 1.35 }),
    curtainGlass: std({ color: '#7f9aab', metalness: 0.9, roughness: 0.03, transparent: true, opacity: 0.26, depthWrite: false, envMapIntensity: 2 }),
    interiorWall: std({ color: '#d9c3a0', emissive: '#6b4a24', emissiveIntensity: 0.35, roughness: 0.85 }),
    interiorFloor: std({ color: '#a67c52', emissive: '#3a2612', emissiveIntensity: 0.4, roughness: 0.6 }),
    furniture: std({ color: '#e5d4b8', emissive: '#40301c', emissiveIntensity: 0.35, roughness: 0.5 }),
    lamp: std({ color: '#fff2d8', emissive: '#ffd08a', emissiveIntensity: 3.2 }),
    wallGlow: new THREE.MeshBasicMaterial({ map: t.wallGlow, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.75 }),
    conductor: std({ color: '#ff7a14', emissive: '#ff4d00', emissiveIntensity: 0.5, metalness: 0.45, roughness: 0.3 }),
    clamp: std({ color: '#d9650c', emissive: '#7a2600', emissiveIntensity: 0.35, metalness: 0.65, roughness: 0.35 }),
  }
}

type Materials = ReturnType<typeof createMaterials>
type MatKey = keyof Materials

// Ambient occlusion hesabına katılmayan (saydam) malzemeler
const NO_AO: MatKey[] = ['curtainGlass', 'wallGlow']
// Gölge düşürmeyen malzemeler
const NO_SHADOW: MatKey[] = ['curtainGlass', 'wallGlow', 'lamp']

/* ---------- Cephe yardımcıları ---------- */

// Cephe koordinatı: u = cephe boyunca (dışarıdan bakınca sağa), v = yükseklik, w = dışarı doğru
type FaceName = 'front' | 'side' | 'back' | 'rear'

const faceToWorld: Record<FaceName, (u: number, v: number, w: number) => V3> = {
  front: (u, v, w) => [-HX - w, v, u],
  side: (u, v, w) => [u, v, HZ + w],
  back: (u, v, w) => [HX + w, v, -u],
  rear: (u, v, w) => [-u, v, -HZ - w],
}

function facade(b: Builder<MatKey>, face: FaceName) {
  const at = faceToWorld[face]
  const box = (mat: MatKey, u0: number, u1: number, v0: number, v1: number, w0: number, w1: number) => {
    const a = at(u0, v0, w0)
    const c = at(u1, v1, w1)
    b.span(mat, a[0], c[0], a[1], c[1], a[2], c[2])
  }
  return { at, box }
}

/* ---------- Bina kabuğu ---------- */

function buildShell(b: Builder<MatKey>) {
  const faces: FaceName[] = ['front', 'side', 'back', 'rear']
  for (const face of faces) {
    const f = facade(b, face)
    const long = face === 'side' || face === 'rear'
    const half = long ? HX : HZ
    const inner = long ? HX : HZ - WALL // kısa cepheler uzunların arasına oturur

    if (face === 'front') {
      // Giriş boşluğu camlı bölüm için açık bırakılır
      f.box('cladding', -inner, -1.8, 0, HEIGHT, -WALL, 0)
      f.box('cladding', 2.2, inner, 0, HEIGHT, -WALL, 0)
      f.box('cladding', -1.8, 2.2, 3.02, HEIGHT, -WALL, 0)
    } else {
      f.box('cladding', -inner, inner, 0, HEIGHT, -WALL, 0)
    }

    // Mavi şerit, koyu subasman, parapet harpuştası
    const stripe = (u0: number, u1: number) => f.box('blue', u0, u1, 2.62, 2.9, 0, 0.014)
    if (face === 'front') {
      stripe(-half - 0.014, -1.9)
      stripe(2.3, half + 0.014)
      f.box('dark', -half - 0.025, -2.9, 0, 0.17, 0, 0.025)
      f.box('dark', 2.35, half + 0.025, 0, 0.17, 0, 0.025)
    } else {
      stripe(-half - 0.014, half + 0.014)
      f.box('dark', -half - 0.025, half + 0.025, 0, 0.17, 0, 0.025)
    }
    const cap = long ? half + 0.05 : half - WALL - 0.03
    f.box('trim', -cap, cap, HEIGHT, HEIGHT + 0.06, -WALL - 0.03, 0.05)
    // Köşe profili
    f.box('trim', half - 0.07, half + 0.022, 0.17, HEIGHT, 0, 0.022)
    f.box('trim', -half - 0.022, -half + 0.07, 0.17, HEIGHT, 0, 0.022)
  }

  // Çatı kaplaması
  b.span('roof', -HX + WALL, HX - WALL, ROOF_Y - 0.1, ROOF_Y, -HZ + WALL, HZ - WALL)
}

function stripWindow(b: Builder<MatKey>, face: FaceName, u0: number, u1: number, v0 = 1.9, v1 = 2.3) {
  const f = facade(b, face)
  f.box('windowGlass', u0, u1, v0, v1, 0, 0.012)
  f.box('dark', u0 - 0.05, u1 + 0.05, v1, v1 + 0.05, 0, 0.055)
  f.box('trim', u0 - 0.06, u1 + 0.06, v0 - 0.05, v0, 0, 0.08)
  const panes = Math.max(2, Math.round((u1 - u0) / 0.4))
  for (let i = 0; i <= panes; i++) {
    const u = u0 + ((u1 - u0) * i) / panes
    f.box('dark', u - 0.022, u + 0.022, v0, v1, 0, 0.04)
  }
}

function wallLamp(b: Builder<MatKey>, face: FaceName, u: number, v: number) {
  const f = facade(b, face)
  f.box('dark', u - 0.06, u + 0.06, v - 0.02, v + 0.1, 0, 0.07)
  f.box('dark', u - 0.1, u + 0.1, v, v + 0.06, 0.05, 0.19)
  f.box('lamp', u - 0.075, u + 0.075, v - 0.012, v, 0.065, 0.175)
  const glow = new THREE.PlaneGeometry(1.15, 1.1)
  const turn = { front: -Math.PI / 2, side: 0, back: Math.PI / 2, rear: Math.PI }[face]
  b.add('wallGlow', glow, f.at(u, v - 0.52, 0.019), [0, turn, 0])
}

function loadingDock(b: Builder<MatKey>, u: number) {
  const f = facade(b, 'side')
  const w = DOCK.width / 2
  const h = DOCK.height
  // Seksiyonel kapı: üst üste lameller
  const slats = 13
  for (let i = 0; i < slats; i++) {
    const v0 = 0.08 + (i * (h - 0.08)) / slats
    f.box('door', u - w, u + w, v0, v0 + (h - 0.08) / slats - 0.014, 0.02, 0.06)
  }
  f.box('rubber', u - w, u + w, 0, h, 0, 0.025)
  // Körüklü sundurma çerçevesi
  f.box('dark', u - w - 0.17, u - w, 0, h + 0.2, 0, 0.26)
  f.box('dark', u + w, u + w + 0.17, 0, h + 0.2, 0, 0.26)
  f.box('dark', u - w, u + w, h, h + 0.2, 0, 0.26)
  f.box('trim', u - w - 0.2, u + w + 0.2, h + 0.2, h + 0.235, 0, 0.29)
  // Tamponlar ve rampa dili
  for (const s of [-1, 1]) f.box('rubber', u + s * (w - 0.16) - 0.07, u + s * (w - 0.16) + 0.07, 0.04, 0.26, 0.06, 0.17)
  f.box('trim', u - w + 0.28, u + w - 0.28, 0.01, 0.05, 0.05, 0.38)

  // Sarı-siyah babalar
  for (const s of [-1, 1]) {
    const x = u + s * (w + 0.12)
    const z = HZ + 0.52
    for (let i = 0; i < 5; i++) b.cylinder(i % 2 ? 'rubber' : 'yellow', 0.055, 0.055, 0.1, [x, 0.05 + i * 0.1, z], 14)
    b.sphere('yellow', 0.055, [x, 0.5, z], 12)
  }
  // Saha çizgileri
  for (const s of [-1, 1]) b.span('paint', u + s * (w + 0.12) - 0.02, u + s * (w + 0.12) + 0.02, 0.001, 0.006, HZ + 0.75, BASE.z1 - 0.35)
}

function serviceDoor(b: Builder<MatKey>, face: FaceName, u: number, v0: number) {
  const f = facade(b, face)
  f.box('door', u - 0.34, u + 0.34, v0, v0 + 1.2, 0, 0.03)
  f.box('dark', u - 0.39, u - 0.34, v0, v0 + 1.25, 0, 0.055)
  f.box('dark', u + 0.34, u + 0.39, v0, v0 + 1.25, 0, 0.055)
  f.box('dark', u - 0.34, u + 0.34, v0 + 1.2, v0 + 1.25, 0, 0.055)
  f.box('steel', u + 0.2, u + 0.27, v0 + 0.6, v0 + 0.63, 0.03, 0.08)
}

function buildRamp(b: Builder<MatKey>) {
  const x0 = -6.0
  const x1 = -4.1
  const x2 = -3.05
  const top = 0.34
  const z0 = HZ
  const z1 = HZ + 0.85
  // Eğimli parça: yan profili çekip kalınlaştırılır
  const shape = new THREE.Shape()
  shape.moveTo(x0, 0)
  shape.lineTo(x2, 0)
  shape.lineTo(x2, top)
  shape.lineTo(x1, top)
  shape.closePath()
  b.add('concrete', new THREE.ExtrudeGeometry(shape, { depth: z1 - z0, bevelEnabled: false }), [0, 0, z0])
  // Korkuluk
  const z = z1 - 0.06
  const h = 0.55
  b.path('dark', [[x0 + 0.1, 0, z], [x0 + 0.1, h, z], [x1, top + h, z], [x2 - 0.05, top + h, z], [x2 - 0.05, top, z]], 0.022)
  b.path('dark', [[x0 + 0.1, h * 0.55, z], [x1, top + h * 0.55, z], [x2 - 0.05, top + h * 0.55, z]], 0.014)
  for (const x of [-5.1, -4.1, -3.6]) {
    const ground = Math.min(top, ((x - x0) / (x1 - x0)) * top)
    const rail = x < x1 ? h + ((x - x0 - 0.1) / (x1 - x0 - 0.1)) * top : top + h
    b.rod('dark', [x, ground, z], [x, rail, z], 0.018)
  }
}

function buildFacadeDetails(b: Builder<MatKey>) {
  // Yükleme cephesi
  DOCKS.forEach((u) => loadingDock(b, u))
  for (const [u0, u1] of [[-6.35, -4.85], [-4.4, -2.75], [-1.6, 0.3], [1.9, 3.1], [4.4, 6.25]]) stripWindow(b, 'side', u0, u1)
  for (const u of [0.2, 2.4, 4.5]) wallLamp(b, 'side', u, 1.62)
  serviceDoor(b, 'side', -3.55, 0.34)
  wallLamp(b, 'side', -3.55, 1.66)
  buildRamp(b)

  // Giriş cephesinin düz bölümleri
  for (const u of [-4.05, 3.55]) wallLamp(b, 'front', u, 1.7)

  // Arka cepheler
  for (const [u0, u1] of [[-4.2, -2.4], [-1.9, -0.5], [0.5, 1.9], [2.4, 4.2]]) stripWindow(b, 'back', u0, u1)
  serviceDoor(b, 'back', -1.2, 0)
  wallLamp(b, 'back', -1.2, 1.5)
  for (const [u0, u1] of [[-6.2, -4.4], [-1.7, 0], [0.4, 1.8], [3.4, 5.6]]) stripWindow(b, 'rear', u0, u1)
  for (const u of [-3.6, 4.5]) {
    serviceDoor(b, 'rear', u, 0)
    wallLamp(b, 'rear', u, 1.5)
  }
}

/* ---------- Giriş bloğu: giydirme cephe, ofis içi, saçak, ahşap lameller ---------- */

function buildEntrance(b: Builder<MatKey>) {
  const f = facade(b, 'front')
  const U0 = -1.8
  const U1 = 2.2
  const TOP = 2.96
  const BACK = -1.5
  const GLASS = 0.36

  // Dış koyu çerçeve
  f.box('dark', U0 - 0.16, U0, 0, TOP + 0.2, 0, 0.5)
  f.box('dark', U1, U1 + 0.16, 0, TOP + 0.2, 0, 0.5)
  f.box('dark', U0, U1, TOP, TOP + 0.2, -0.02, 0.5)
  f.box('trim', U0 - 0.2, U1 + 0.2, TOP + 0.2, TOP + 0.235, 0, 0.53)
  f.box('dark', U0, U1, 1.43, 1.6, 0.26, 0.4)

  // İç hacim
  f.box('interiorWall', U0, U1, 0, TOP, BACK - 0.06, BACK)
  f.box('interiorWall', U0 - 0.06, U0, 0, TOP, BACK, 0)
  f.box('interiorWall', U1, U1 + 0.06, 0, TOP, BACK, 0)
  f.box('interiorFloor', U0, U1, 0, 0.025, BACK, GLASS)
  f.box('interiorFloor', U0, U1, 1.46, 1.55, BACK, 0.27)
  f.box('furniture', U0, U1, 1.43, 1.46, BACK, 0.27)
  f.box('interiorWall', U0, U1, TOP, TOP + 0.04, BACK, 0)
  // Tavan armatürleri
  for (const v of [1.41, 2.935]) {
    for (let u = U0 + 0.45; u < U1; u += 0.8) f.box('lamp', u - 0.22, u + 0.22, v, v + 0.018, -0.75, -0.63)
    for (let u = U0 + 0.85; u < U1; u += 0.8) f.box('lamp', u - 0.04, u + 0.04, v, v + 0.018, -0.2, -0.12)
  }
  // Arka duvarda koridor kapıları ve pano
  for (const u of [-1.2, 1.5]) f.box('wood', u - 0.22, u + 0.22, 0, 0.95, BACK, BACK + 0.03)
  f.box('blue', -0.5, 0.7, 0.55, 0.95, BACK, BACK + 0.025)
  f.box('furniture', -0.2, 0.7, 1.9, 2.45, BACK, BACK + 0.025)

  // Üst kat: masalar, monitörler, sandalyeler
  const floor = 1.55
  for (const u of [-1.25, -0.2, 0.85, 1.75]) {
    for (const w of [-0.25, -0.95]) {
      f.box('furniture', u - 0.34, u + 0.34, floor + 0.36, floor + 0.39, w - 0.18, w + 0.18)
      for (const s of [-0.31, 0.31]) f.box('dark', u + s - 0.012, u + s + 0.012, floor, floor + 0.36, w - 0.15, w + 0.15)
      f.box('rubber', u - 0.13, u + 0.13, floor + 0.46, floor + 0.65, w - 0.05, w - 0.03)
      f.box('rubber', u - 0.015, u + 0.015, floor + 0.39, floor + 0.47, w - 0.06, w - 0.04)
      f.box('dark', u - 0.11, u + 0.11, floor + 0.23, floor + 0.27, w - 0.45, w - 0.27)
      f.box('dark', u - 0.1, u + 0.1, floor + 0.27, floor + 0.55, w - 0.46, w - 0.43)
    }
  }
  // Zemin kat: danışma bankosu, bekleme koltukları
  f.box('wood', -1.5, -0.5, 0.02, 0.48, -0.9, -0.55)
  f.box('furniture', -1.55, -0.45, 0.48, 0.52, -0.95, -0.5)
  for (const u of [0.9, 1.4, 1.85]) {
    f.box('blue', u - 0.17, u + 0.17, 0.14, 0.25, -0.75, -0.42)
    f.box('blue', u - 0.17, u + 0.17, 0.25, 0.55, -0.8, -0.72)
  }

  // Cam ve doğramalar
  const pane = new THREE.PlaneGeometry(U1 - U0, TOP)
  b.add('curtainGlass', pane, f.at((U0 + U1) / 2, TOP / 2, GLASS), [0, -Math.PI / 2, 0])
  const columns = 8
  for (let i = 0; i <= columns; i++) {
    const u = U0 + ((U1 - U0) * i) / columns
    f.box('dark', u - 0.018, u + 0.018, 1.55, TOP, GLASS - 0.025, GLASS + 0.035)
    if (i !== 3) f.box('dark', u - 0.018, u + 0.018, 0, 1.43, GLASS - 0.025, GLASS + 0.035)
  }
  for (const v of [2.04, 2.52]) f.box('dark', U0, U1, v - 0.016, v + 0.016, GLASS - 0.02, GLASS + 0.03)
  f.box('dark', U0, U1, 0, 0.07, GLASS - 0.02, GLASS + 0.045)
  // Çift kanatlı giriş kapısı (üçüncü bölme ekseninde)
  const door = U0 + ((U1 - U0) * 3) / columns
  const half = (U1 - U0) / columns
  for (const u of [door - half, door - 0.012, door + 0.012, door + half]) f.box('dark', u - 0.022, u + 0.022, 0, 1.17, GLASS, GLASS + 0.06)
  f.box('dark', door - half, door + half, 1.15, 1.22, GLASS - 0.02, GLASS + 0.065)
  for (const s of [-0.08, 0.08]) b.rod('steel', f.at(door + s, 0.42, GLASS + 0.1), f.at(door + s, 0.82, GLASS + 0.1), 0.014)

  // Saçak ve askı gergileri
  f.box('dark', -1.95, 1.2, 1.3, 1.43, 0.3, 1.5)
  f.box('trim', -1.97, 1.22, 1.43, 1.455, 0.3, 1.52)
  for (const u of [-1.75, 1.0]) b.rod('steel', f.at(u, 1.45, 1.42), f.at(u, 2.04, 0.42), 0.016)
  for (const u of [-1.25, -0.35, 0.55]) f.box('lamp', u - 0.07, u + 0.07, 1.29, 1.3, 0.85, 0.99)

  // Ahşap düşey lameller
  f.box('dark', -2.95, -1.96, 0, TOP + 0.2, 0, 0.06)
  for (let i = 0; i < 8; i++) {
    const u = -2.91 + i * 0.123
    f.box('wood', u, u + 0.062, 0, TOP + 0.2, 0.06, 0.36)
  }
  f.box('dark', -2.97, -1.96, TOP + 0.2, TOP + 0.235, 0, 0.39)

  // Giriş basamağı ve yürüme yolu
  f.box('planter', -1.4, 0.9, 0, 0.045, 0.4, 1.75)
}

/* ---------- Çatı ekipmanları ---------- */

// Uçları kırma çatı ışıklığı
function skylight(b: Builder<MatKey>, x: number, z: number) {
  const L = 1.15
  const W = 0.46
  const y0 = ROOF_Y + 0.12
  const y1 = y0 + 0.3
  const ridge = L - 0.42
  b.span('trim', x - L - 0.07, x + L + 0.07, ROOF_Y, y0, z - W - 0.07, z + W + 0.07)

  const a: V3 = [x - L, y0, z - W]
  const c: V3 = [x + L, y0, z - W]
  const d: V3 = [x + L, y0, z + W]
  const e: V3 = [x - L, y0, z + W]
  const r0: V3 = [x - ridge, y1, z]
  const r1: V3 = [x + ridge, y1, z]
  const triangles = [e, d, r1, e, r1, r0, c, a, r0, c, r0, r1, a, e, r0, d, c, r1]
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(triangles.flat(), 3))
  g.computeVertexNormals()
  b.add('skylight', g)

  const bars: [V3, V3][] = [[a, c], [c, d], [d, e], [e, a], [r0, r1], [a, r0], [e, r0], [c, r1], [d, r1]]
  for (let i = 0; i <= 4; i++) {
    const px = x - ridge + (ridge * 2 * i) / 4
    bars.push([[px, y0, z - W], [px, y1, z]], [[px, y0, z + W], [px, y1, z]])
  }
  bars.forEach(([p, q]) => b.rod('trim', p, q, 0.018, 6))
}

function hvacUnit(b: Builder<MatKey>, x: number, z: number, w: number, d: number, h: number, fans: number) {
  const y = ROOF_Y + 0.16
  for (const sx of [-1, 1]) b.span('dark', x + sx * (w / 2 - 0.12) - 0.05, x + sx * (w / 2 - 0.12) + 0.05, ROOF_Y, y, z - d / 2 - 0.06, z + d / 2 + 0.06)
  b.rounded('metalUnit', [w, h, d], [x, y + h / 2, z], 0.04)
  // Panjurlar: ön ve iki yan
  for (let i = 0; i < 9; i++) {
    const v = y + 0.1 + (i * (h - 0.2)) / 8
    b.box('dark', [w * 0.74, 0.022, 0.02], [x, v, z + d / 2 + 0.004])
    b.box('dark', [w * 0.74, 0.022, 0.02], [x, v, z - d / 2 - 0.004])
    b.box('dark', [0.02, 0.022, d * 0.72], [x - w / 2 - 0.004, v, z])
    b.box('dark', [0.02, 0.022, d * 0.72], [x + w / 2 + 0.004, v, z])
  }
  const top = y + h
  const r = Math.min(d, w / fans) * 0.36
  for (let i = 0; i < fans; i++) {
    const fx = x - w / 2 + (w / fans) * (i + 0.5)
    b.cylinder('rubber', r, r, 0.012, [fx, top + 0.006, z], 28)
    b.add('metalUnit', new THREE.TorusGeometry(r + 0.025, 0.028, 8, 32), [fx, top + 0.035, z], [Math.PI / 2, 0, 0])
    for (let k = 0; k < 5; k++) {
      const a = (k / 5) * Math.PI * 2
      b.box('door', [r * 0.82, 0.008, r * 0.32], [fx + Math.cos(a) * r * 0.48, top + 0.025, z - Math.sin(a) * r * 0.48], [0.25, a, 0])
    }
    b.cylinder('dark', r * 0.18, r * 0.18, 0.05, [fx, top + 0.03, z], 12)
    // Koruma teli
    for (const k of [0.4, 0.7]) b.add('steel', new THREE.TorusGeometry(r * k, 0.006, 5, 28), [fx, top + 0.068, z], [Math.PI / 2, 0, 0])
    for (let s = 0; s < 4; s++) {
      const a = (s / 4) * Math.PI
      b.rod('steel', [fx - Math.cos(a) * r, top + 0.068, z - Math.sin(a) * r], [fx + Math.cos(a) * r, top + 0.068, z + Math.sin(a) * r], 0.006, 5)
    }
  }
}

function buildRoofEquipment(b: Builder<MatKey>) {
  for (const [x, z] of [[-4.65, -2.4], [-4.65, 2.4], [0, -2.4], [0, 2.4]]) skylight(b, x, z)
  hvacUnit(b, 3.75, -3.7, 1.25, 1.0, 0.78, 1)
  hvacUnit(b, 5.35, -3.7, 1.35, 1.0, 0.9, 1)
  hvacUnit(b, 4.5, -1.75, 1.8, 0.9, 0.55, 2)

  // Soğutucu akışkan boruları
  for (const [off, r] of [[0, 0.055], [0.18, 0.038]] as const) {
    const y = ROOF_Y + 0.3 + off * 0.4
    b.path('steel', [[5.95, y + 0.2, -3.7], [6.3 + off, y + 0.2, -3.7], [6.3 + off, y, -3.7], [6.3 + off, y, -1.0 + off], [3.2, y, -1.0 + off], [3.2, y, -1.75], [3.6, y, -1.75]], r)
  }
  for (const x of [3.6, 4.6, 5.6]) b.span('dark', x - 0.04, x + 0.04, ROOF_Y, ROOF_Y + 0.26, -1.1, -0.7)

  // Havalandırma bacaları
  for (const [x, z] of [[-5.6, -0.9], [-1.1, 1.0], [1.2, -0.9], [4.0, 1.8], [5.6, 3.4], [3.5, 3.9], [-3.4, -4.1], [-1.2, 4.0]]) {
    b.cylinder('trim', 0.16, 0.18, 0.05, [x, ROOF_Y + 0.025, z], 20)
    b.cylinder('metalUnit', 0.085, 0.085, 0.22, [x, ROOF_Y + 0.13, z], 16)
    b.cylinder('metalUnit', 0.1, 0.17, 0.08, [x, ROOF_Y + 0.27, z], 20)
  }
  // Çatı çıkış kapağı
  b.rounded('metalUnit', [0.8, 0.18, 0.8], [5.4, ROOF_Y + 0.09, 1.6], 0.03)
}

/* ---------- Yıldırımdan korunma tesisatı ---------- */

// Tesisatı çizer; aynı anda yıldırım animasyonunun kullandığı bağlantı ağını kaydeder
function buildProtection(b: Builder<MatKey>, network: Network) {
  const R = CONDUCTOR_RADIUS
  const capY = HEIGHT + 0.06
  const lineY = capY + 0.085
  const ex = HX - 0.08
  const ez = HZ - 0.08

  const wire = (points: V3[], radius = R) => {
    b.path('conductor', points, radius)
    addWire(network, points)
  }

  // İletken tutucu: küçük ayak + kelepçe
  const holder = (x: number, base: number, z: number, y: number) => {
    b.cylinder('dark', 0.045, 0.07, 0.04, [x, base + 0.02, z], 10)
    b.rod('clamp', [x, base + 0.04, z], [x, y, z], 0.014, 6)
    b.box('clamp', [0.085, 0.055, 0.085], [x, y, z])
  }
  const junction = (x: number, y: number, z: number) => {
    network.joints.push(new THREE.Vector3(x, y, z))
    b.rounded('clamp', [0.15, 0.085, 0.15], [x, y, z], 0.02)
    b.cylinder('steel', 0.022, 0.022, 0.03, [x, y + 0.052, z], 8)
  }

  // Parapet üstü çevre iletkeni
  wire([[-ex, lineY, -ez], [ex, lineY, -ez], [ex, lineY, ez], [-ex, lineY, ez], [-ex, lineY, -ez]])
  for (let x = -ex + 0.6; x < ex; x += 0.85) for (const z of [-ez, ez]) holder(x, capY, z, lineY)
  for (let z = -ez + 0.6; z < ez; z += 0.85) for (const x of [-ex, ex]) holder(x, capY, z, lineY)

  // Çatı gözü (ağ)
  const roofY = ROOF_Y + 0.11
  const inner = WALL + 0.06
  for (const x of ROOF_GRID_X) {
    wire([[x, lineY, -ez], [x, lineY, -HZ + inner], [x, roofY, -HZ + inner], [x, roofY, HZ - inner], [x, lineY, HZ - inner], [x, lineY, ez]])
    for (let z = -HZ + 0.65; z < HZ - 0.3; z += 0.85) holder(x, ROOF_Y, z, roofY)
    junction(x, lineY, -ez)
    junction(x, lineY, ez)
    for (const z of ROOF_GRID_Z) junction(x, roofY, z)
  }
  for (const z of ROOF_GRID_Z) {
    wire([[-ex, lineY, z], [-HX + inner, lineY, z], [-HX + inner, roofY, z], [HX - inner, roofY, z], [HX - inner, lineY, z], [ex, lineY, z]])
    for (let x = -HX + 0.7; x < HX - 0.3; x += 0.85) holder(x, ROOF_Y, z, roofY)
    junction(-ex, lineY, z)
    junction(ex, lineY, z)
  }

  // Yakalama uçları
  for (const [x, z, h, where] of AIR_TERMINALS) {
    const base = where === 'roof' ? ROOF_Y : capY
    const wireY = where === 'roof' ? roofY : lineY
    const tip = new THREE.Vector3(x, base + h + 0.1, z)
    network.terminals.push(tip)
    addWire(network, [[x, base + 0.1, z], [tip.x, tip.y, tip.z]])
    b.cylinder('dark', 0.11, 0.15, 0.08, [x, base + 0.04, z], 18)
    b.cylinder('clamp', 0.05, 0.05, 0.14, [x, base + 0.14, z], 12)
    b.rod('conductor', [x, base + 0.1, z], [x, base + h * 0.65, z], 0.032, 10, 0.026)
    b.rod('conductor', [x, base + h * 0.65, z], [x, base + h + 0.1, z], 0.022, 10, 0.004)
    b.sphere('clamp', 0.045, [x, base + h * 0.65, z])
    junction(x, wireY, z)
    // Çatıdaki direkler en yakın ağ hattına bağlanır
    if (where === 'roof' && !ROOF_GRID_X.includes(x)) {
      const nearest = ROOF_GRID_X.reduce((p, q) => (Math.abs(q - x) < Math.abs(p - x) ? q : p))
      if (Math.abs(nearest - x) < 1) {
        wire([[x, roofY, z], [nearest, roofY, z]])
        junction(nearest, roofY, z)
      } else {
        // Ağ hattına uzaksa parapet iletkenine çıkar
        wire([[x, roofY, z], [HX - inner, roofY, z], [HX - inner, lineY, z], [ex, lineY, z]])
        junction(ex, lineY, z)
      }
    }
  }

  // İndirme iletkenleri
  for (const face of Object.keys(DOWN_CONDUCTORS) as FaceName[]) {
    const f = facade(b, face)
    for (const u of DOWN_CONDUCTORS[face]) {
      const w = CONDUCTOR_STANDOFF
      wire([f.at(u, lineY, -0.08), f.at(u, lineY, w), f.at(u, 0.01, w)])
      junction(...f.at(u, lineY, -0.08))
      for (let v = 0.3; v < HEIGHT - 0.1; v += 0.55) {
        f.box('clamp', u - 0.045, u + 0.045, v - 0.025, v + 0.025, 0, w + 0.035)
      }
      // Muayene klemensi
      f.box('clamp', u - 0.075, u + 0.075, 0.5, 0.74, w - 0.05, w + 0.055)
      for (const v of [0.56, 0.68]) b.sphere('steel', 0.018, f.at(u, v, w + 0.062), 8)
      // Zemine giriş rozeti
      b.cylinder('clamp', 0.075, 0.085, 0.035, f.at(u, 0.018, w), 14)
    }
  }

  // Temel topraklama halkası: toprak kesitinin yüzünde görünür
  const x0 = BASE.x0 - RING_OFFSET
  const x1 = BASE.x1 + RING_OFFSET
  const z0 = BASE.z0 - RING_OFFSET
  const z1 = BASE.z1 + RING_OFFSET
  wire([[x0, RING_Y, z0], [x1, RING_Y, z0], [x1, RING_Y, z1], [x0, RING_Y, z1], [x0, RING_Y, z0]], R * 1.35)
  const rod = (x: number, z: number) => {
    b.rod('conductor', [x, RING_Y, z], [x, -BASE.depth + 0.08, z], 0.03, 10, 0.03)
    b.cylinder('conductor', 0.03, 0.004, 0.1, [x, -BASE.depth + 0.03, z], 10)
    junction(x, RING_Y, z)
    addWire(network, [[x, RING_Y, z], [x, -BASE.depth + 0.08, z]])
    const normal = z === z1 ? new THREE.Vector3(0, 0, 1) : z === z0 ? new THREE.Vector3(0, 0, -1) : new THREE.Vector3(x === x1 ? 1 : -1, 0, 0)
    network.electrodes.push({ position: new THREE.Vector3(x, RING_Y, z), normal })
  }
  // İndirme iletkeninin hizasında: zeminden halkaya iniş ve toprak elektrodu
  const drop = (face: FaceName, u: number, x: number, z: number) => {
    const top = -BASE.paving - 0.02
    // Cephe dibinden toprak kenarına zemin altı bağlantısı (yalnızca animasyonda görünür)
    addWire(network, [faceToWorld[face](u, 0.01, CONDUCTOR_STANDOFF), [x, 0.015, z], [x, top, z]], true)
    wire([[x, top, z], [x, RING_Y, z]])
    rod(x, z)
  }
  for (const u of DOWN_CONDUCTORS.front) drop('front', u, x0, u)
  for (const u of DOWN_CONDUCTORS.side) drop('side', u, u, z1)
  for (const u of DOWN_CONDUCTORS.back) drop('back', u, x1, -u)
  for (const u of DOWN_CONDUCTORS.rear) drop('rear', u, -u, z0)
  for (const x of [x0, x1]) for (const z of [z0, z1]) rod(x, z)
}

/* ---------- Zemin bloğu ---------- */

function buildGround(b: Builder<MatKey>) {
  const { x0, x1, z0, z1, depth, paving } = BASE
  const cx = (x0 + x1) / 2
  const cz = (z0 + z1) / 2
  const midY = -(paving + depth) / 2
  b.span('concrete', x0 - 0.02, x1 + 0.02, -paving, 0, z0 - 0.02, z1 + 0.02)
  b.add('soil', soilFace(x1 - x0, depth - paving, 11), [cx, midY, z1])
  b.add('soil', soilFace(x1 - x0, depth - paving, 12), [cx, midY, z0], [0, Math.PI, 0])
  b.add('soil', soilFace(z1 - z0, depth - paving, 13), [x0, midY, cz], [0, -Math.PI / 2, 0])
  b.add('soil', soilFace(z1 - z0, depth - paving, 14), [x1, midY, cz], [0, Math.PI / 2, 0])
  b.add('earth', new THREE.PlaneGeometry(x1 - x0, z1 - z0), [cx, -depth, cz], [Math.PI / 2, 0, 0])
}

// Yükseltilmiş beton saksılık: dört duvar + toprak
function planter(b: Builder<MatKey>, plants: Plants, rand: Rand, x0: number, x1: number, z0: number, z1: number) {
  const h = 0.3
  const t = 0.09
  b.span('planter', x0, x1, 0, h, z0, z0 + t)
  b.span('planter', x0, x1, 0, h, z1 - t, z1)
  b.span('planter', x0, x0 + t, 0, h, z0 + t, z1 - t)
  b.span('planter', x1 - t, x1, 0, h, z0 + t, z1 - t)
  b.span('earth', x0 + t, x1 - t, 0, h - 0.06, z0 + t, z1 - t)
  const pebbles = Math.round((x1 - x0) * (z1 - z0) * 60)
  for (let i = 0; i < pebbles; i++) {
    const p = new THREE.Vector3(x0 + t + rand() * (x1 - x0 - 2 * t), h - 0.055, z0 + t + rand() * (z1 - z0 - 2 * t))
    plants.stones.push(instance(p, rand, 0.015 + rand() * 0.025, new THREE.Color().setHSL(0.07, 0.25, 0.15 + rand() * 0.2, THREE.SRGBColorSpace)))
  }
}

function buildLandscape(b: Builder<MatKey>, plants: Plants) {
  const rand = seededRandom(21)

  // Giriş sağındaki saksılık
  planter(b, plants, rand, -8.9, -7.2, 2.7, 6.2)
  oliveTree(b, plants, rand, -8.0, 0.24, 3.65, 1.12)
  flowers(plants, rand, -8.4, 0.24, 4.75, 0.42)
  flowers(plants, rand, -7.75, 0.24, 5.25, 0.34)
  grassTuft(plants, rand, -8.35, 0.24, 5.7, 1)
  grassTuft(plants, rand, -7.65, 0.24, 4.5, 0.85)
  grassTuft(plants, rand, -8.5, 0.24, 2.98, 0.8)
  leafCluster(plants.leaves, rand, [-7.65, 0.42, 5.8], [0.3, 0.25, 0.3], 500, 0.045, 0.26, 0.4, 0.26)

  // Giriş solundaki alçak saksılık
  planter(b, plants, rand, -8.7, -7.45, -5.1, -3.3)
  oliveTree(b, plants, rand, -8.05, 0.24, -4.2, 0.78)
  grassTuft(plants, rand, -8.2, 0.24, -3.65, 0.75)
  flowers(plants, rand, -7.95, 0.24, -4.75, 0.28)

  pottedShrub(b, plants, rand, -7.75, -2.45, 1.15)
  pottedShrub(b, plants, rand, -7.75, 1.95, 0.95)

  // Toprak yüzüne gömülü taşlar
  const { x0, x1, z0, z1, depth, paving } = BASE
  const edges: [number, (t: number) => [number, number]][] = [
    [x1 - x0, (t) => [x0 + t, z1]],
    [x1 - x0, (t) => [x0 + t, z0]],
    [z1 - z0, (t) => [x0, z0 + t]],
    [z1 - z0, (t) => [x1, z0 + t]],
  ]
  for (const [length, point] of edges) {
    for (let i = 0; i < length * 34; i++) {
      const [x, z] = point(0.06 + rand() * (length - 0.12))
      const s = 0.014 + Math.pow(rand(), 3) * 0.075
      const p = new THREE.Vector3(x, -paving - 0.08 - rand() * (depth - paving - 0.12), z)
      const color = new THREE.Color().setHSL(0.06 + rand() * 0.04, 0.2 + rand() * 0.2, 0.14 + rand() * 0.28, THREE.SRGBColorSpace)
      plants.stones.push(instance(p, rand, [s, s * 0.75, s], color))
    }
    // Alt kenardaki dökülmüş topaklar
    for (let i = 0; i < length * 9; i++) {
      const [x, z] = point(rand() * length)
      const color = new THREE.Color().setHSL(0.07, 0.35, 0.1 + rand() * 0.14, THREE.SRGBColorSpace)
      plants.stones.push(instance(new THREE.Vector3(x, -depth + rand() * 0.04, z), rand, 0.03 + rand() * 0.06, color))
    }
  }
}

/* ---------- Bileşen ---------- */

function createModel() {
  const textures = createTextures()
  const materials = createMaterials(textures)
  const builder = new Builder<MatKey>(TILES)
  const plants: Plants = { leaves: [], petals: [], blades: [], stones: [] }

  buildGround(builder)
  buildShell(builder)
  buildFacadeDetails(builder)
  buildEntrance(builder)
  buildRoofEquipment(builder)
  const network = createNetwork()
  buildProtection(builder, network)
  buildLandscape(builder, plants)

  return {
    network,
    textures,
    materials,
    parts: builder.build(),
    plants: createPlantMeshes(plants),
  }
}

// Modelin görsel merkezi (kamera bunun çevresinde döner)
const BUILDING_CENTER: V3 = [(BASE.x0 + BASE.x1) / 2, 1, (BASE.z0 + BASE.z1) / 2]

const SOIL = { x0: BASE.x0, x1: BASE.x1, z0: BASE.z0, z1: BASE.z1, top: -BASE.paving, bottom: -BASE.depth, offset: RING_OFFSET + 0.06 }

export default function WarehouseModel({ storm, strike, active, onDone }: ModelProps) {
  const model = useMemo(createModel, [])

  useEffect(
    () => () => {
      model.parts.forEach((p) => p.geometry.dispose())
      Object.values(model.materials).forEach((m) => m.dispose())
      Object.values(model.textures).forEach((t) => t.dispose())
      model.plants.forEach((mesh) => {
        mesh.geometry.dispose()
        ;(mesh.material as THREE.Material).dispose()
        mesh.dispose()
      })
    },
    [model],
  )

  const shadowSize: [number, number] = [(BASE.x1 - BASE.x0) * 1.55, (BASE.z1 - BASE.z0) * 1.55]

  return (
    <group position={[-BUILDING_CENTER[0], -BUILDING_CENTER[1], -BUILDING_CENTER[2]]}>
      {model.parts.map(({ key, geometry }) => (
        <mesh
          key={key}
          geometry={geometry}
          material={model.materials[key]}
          castShadow={!NO_SHADOW.includes(key)}
          receiveShadow={key !== 'wallGlow'}
          userData={{ noAO: NO_AO.includes(key) }}
        />
      ))}
      {model.plants.map((mesh) => (
        <primitive key={mesh.uuid} object={mesh} />
      ))}

      <LightningStrike network={model.network} soil={SOIL} storm={storm} request={strike} active={active} onDone={onDone} />

      {/* Ofis içinin sıcak ışığı */}
      <pointLight position={[-6.45, 1.15, 0.2]} color="#ffc27a" intensity={3} distance={3.2} />
      <pointLight position={[-6.45, 2.65, 0.2]} color="#ffc27a" intensity={3} distance={3.2} />

      {/* Zemin bloğunun altındaki yumuşak gölge */}
      <mesh position={[BUILDING_CENTER[0] + 0.5, -BASE.depth - 0.12, BUILDING_CENTER[2] - 0.3]} rotation-x={-Math.PI / 2} userData={{ noAO: true }}>
        <planeGeometry args={shadowSize} />
        <meshBasicMaterial map={model.textures.dropShadow} transparent opacity={0.45} depthWrite={false} />
      </mesh>
    </group>
  )
}
