import { useEffect, useMemo } from 'react'
import * as THREE from 'three'
import { Builder, createPlantMeshes, grassTuft, instance, leafCluster, oliveTree, pottedShrub, soilFace, type Plants, type Rand, type V3 } from './buildingKit'
import { seededRandom } from './textures'
import { createHouseTextures, type HouseTextures } from './villaTextures'
import { addWire, createNetwork, type Network } from './lightningNetwork'
import LightningStrike, { type ModelProps } from '../LightningStrike'

/*
  Yıldırımdan korunma tesisatlı villa: kenet metal çatılar, ahşap kaplı kanat, garaj, kemerli taş giriş,
  balkon, güneş panelleri, taş baca, bahçe ve toprak kesiti.

  Yerleşim: ana kütle sağda (+x), mahyası z boyunca, kalkanı öne (+z) bakar. Soldaki kanadın mahyası x
  boyunca, ahşap kalkanı -x'e bakar. Garaj kanadın önünde, arka sundurma kanadın arkasındadır. Zemin y = 0.
*/

/* ---------- Ayarlanabilir sabitler ---------- */

const BASE = { x0: -8.4, x1: 8.4, z0: -7.4, z1: 7.2, depth: 1.4, top: 0.12 }

// Ana kütle çatısı: mahya x = ridgeX, saçaklar ±half uzaklıkta
const MAIN = { ridgeX: 2.6, ridgeY: 7.4, eaveY: 4.55, half: 3.65, z0: -4.95, z1: 3.55 }
// Sol kanat çatısı: mahya z = ridgeZ; valley* ana çatıyla birleşme noktaları
const WING = { ridgeZ: -1.0, ridgeY: 6.3, eaveY: 4.0, half: 2.65, x0: -6.1, valleyEave: -1.0, valleyRidge: 1.19 }
const GARAGE = { x0: -5.5, x1: 0.15, zWall: 1.2, zEave: 3.45, highY: 3.35, eaveY: 2.65 }
const ANNEX = { x0: -5.75, x1: -0.6, z0: -5.65, z1: -3.2, lowY: 2.65, highY: 3.6 }

const ROOF_THICKNESS = 0.14
const SEAM_SPACING = 0.36

const CONDUCTOR_RADIUS = 0.03
const LIFT = 0.1 // iletkenin çatı yüzünden yüksekliği
const RING_Y = -0.75
const RING_OFFSET = 0.11

const LAWN_BLADES = 9000

/* ---------- Malzemeler ---------- */

const TILES: Partial<Record<MatKey, [number, number]>> = {
  stone: [2.6, 2.6],
  plaster: [3, 3],
  timber: [1.3, 2.6],
  paving: [3.6, 3.6],
  kerb: [4, 4],
  grass: [3, 3],
}

function createMaterials(t: HouseTextures) {
  const std = (p: THREE.MeshStandardMaterialParameters) => new THREE.MeshStandardMaterial(p)
  return {
    stone: std({ map: t.stone, bumpMap: t.stone, bumpScale: 2.5, roughness: 0.88 }),
    plaster: std({ map: t.plaster, bumpMap: t.plaster, bumpScale: 0.6, roughness: 0.9 }),
    timber: std({ map: t.timber, bumpMap: t.timber, bumpScale: 2, roughness: 0.6 }),
    roofMetal: std({ color: '#30353b', metalness: 0.55, roughness: 0.46 }),
    dark: std({ color: '#1d2023', metalness: 0.6, roughness: 0.4 }),
    door: std({ color: '#33363a', metalness: 0.45, roughness: 0.5 }),
    paving: std({ map: t.paving, bumpMap: t.paving, bumpScale: 0.7, roughness: 0.8 }),
    kerb: std({ map: t.paving, color: '#d8d4cc', roughness: 0.82 }),
    grass: std({ map: t.grass, bumpMap: t.grass, bumpScale: 2, roughness: 1 }),
    soil: std({ map: t.soil, bumpMap: t.soil, bumpScale: 4, roughness: 1, vertexColors: true }),
    earth: std({ color: '#33231a', roughness: 1 }),
    bark: std({ color: '#7a6650', roughness: 0.95 }),
    pot: std({ color: '#8f8b83', roughness: 0.7 }),
    rock: std({ color: '#bdb6a9', roughness: 0.92, flatShading: true }),
    interior: std({ color: '#2a1c10', emissive: '#ffffff', emissiveMap: t.interior, emissiveIntensity: 0.85, roughness: 0.5 }),
    glass: std({ color: '#8ea6b5', metalness: 0.9, roughness: 0.04, transparent: true, opacity: 0.24, depthWrite: false, envMapIntensity: 2 }),
    steel: std({ color: '#c9ced3', metalness: 0.9, roughness: 0.28 }),
    solar: std({ map: t.solar, metalness: 0.55, roughness: 0.16, envMapIntensity: 1.3 }),
    lamp: std({ color: '#fff2d8', emissive: '#ffc777', emissiveIntensity: 3.4 }),
    wallGlow: new THREE.MeshBasicMaterial({ map: t.wallGlow, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.8 }),
    conductor: std({ color: '#ff7a14', emissive: '#ff4d00', emissiveIntensity: 0.55, metalness: 0.45, roughness: 0.3 }),
    clamp: std({ color: '#e06a0c', emissive: '#8a2c00', emissiveIntensity: 0.4, metalness: 0.65, roughness: 0.35 }),
  }
}

type MatKey = keyof ReturnType<typeof createMaterials>
type B = Builder<MatKey>

const NO_AO: MatKey[] = ['glass', 'wallGlow']
const NO_SHADOW: MatKey[] = ['glass', 'wallGlow', 'lamp']

/* ---------- Çatı yüzeyi hesapları ---------- */

const lerp = THREE.MathUtils.lerp
const mainRoofY = (x: number) => lerp(MAIN.ridgeY, MAIN.eaveY, Math.abs(x - MAIN.ridgeX) / MAIN.half)
const wingRoofY = (z: number) => lerp(WING.ridgeY, WING.eaveY, Math.abs(z - WING.ridgeZ) / WING.half)
const garageRoofY = (z: number) => lerp(GARAGE.highY, GARAGE.eaveY, (z - GARAGE.zWall) / (GARAGE.zEave - GARAGE.zWall))
const annexRoofY = (x: number) => lerp(ANNEX.lowY, ANNEX.highY, (x - ANNEX.x0) / (ANNEX.x1 - ANNEX.x0))

/* ---------- Yapı elemanları ---------- */

// Dışbükey bir yüzü verilen vektör kadar kalınlaştırır
function prism(b: B, top: V3[], offset: V3, topMat: MatKey, bottomMat: MatKey = topMat, sideMat: MatKey = topMat) {
  const upper = top.map((p) => new THREE.Vector3(...p))
  const lower = upper.map((p) => p.clone().add(new THREE.Vector3(...offset)))
  const center = [...upper, ...lower].reduce((s, p) => s.add(p), new THREE.Vector3()).divideScalar(upper.length * 2)
  const face = (mat: MatKey, points: THREE.Vector3[]) => {
    // Normal dışa baksın diye sarım yönü gövde merkezine göre düzeltilir
    const normal = new THREE.Triangle(points[0], points[1], points[2]).getNormal(new THREE.Vector3())
    const middle = points.reduce((s, p) => s.add(p), new THREE.Vector3()).divideScalar(points.length)
    const ordered = normal.dot(middle.sub(center)) < 0 ? [...points].reverse() : points
    const positions: number[] = []
    for (let i = 1; i < ordered.length - 1; i++) {
      for (const p of [ordered[0], ordered[i], ordered[i + 1]]) positions.push(p.x, p.y, p.z)
    }
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
    g.computeVertexNormals()
    b.add(mat, g)
  }
  face(topMat, upper)
  face(bottomMat, lower)
  upper.forEach((p, i) => {
    const j = (i + 1) % upper.length
    face(sideMat, [p, upper[j], lower[j], lower[i]])
  })
}

// Kenet metal çatı yüzü: köşeler [saçak0, saçak1, mahya1, mahya0]; kenetler saçaktan mahyaya uzanır
function roofPlane(b: B, corners: [V3, V3, V3, V3], bottomMat: MatKey = 'roofMetal') {
  prism(b, corners, [0, -ROOF_THICKNESS, 0], 'roofMetal', bottomMat, 'dark')
  const [e0, e1, r1, r0] = corners.map((p) => new THREE.Vector3(...p))
  const along = e1.clone().sub(e0).normalize()
  const eaveFrom = 0
  const eaveTo = e0.distanceTo(e1)
  const ridgeFrom = r0.clone().sub(e0).dot(along)
  const ridgeTo = r1.clone().sub(e0).dot(along)
  const up = r0.clone().sub(e0).addScaledVector(along, -ridgeFrom) // saçaktan mahyaya dik vektör
  const lift = 0.018
  for (let s = Math.min(eaveFrom, ridgeFrom) + SEAM_SPACING / 2; s < Math.max(eaveTo, ridgeTo); s += SEAM_SPACING) {
    // Yamuk yüzlerde kenet, yan kenarlar arasında kalan kısmıyla sınırlanır
    let t0 = 0
    let t1 = 1
    for (const [bottom, top, sign] of [[eaveFrom, ridgeFrom, 1], [eaveTo, ridgeTo, -1]] as const) {
      const a = (s - bottom) * sign
      const c = (s - top) * sign
      if (a < 0 && c < 0) t1 = -1
      else if (a < 0) t0 = Math.max(t0, a / (a - c))
      else if (c < 0) t1 = Math.min(t1, a / (a - c))
    }
    if (t1 - t0 < 0.05) continue
    const point = (t: number): V3 => {
      const p = e0.clone().addScaledVector(along, s).addScaledVector(up, t)
      return [p.x, p.y + lift, p.z]
    }
    b.rod('roofMetal', point(t0), point(t1), 0.018, 5)
  }
  // Saçak oluğu
  b.rod('dark', [e0.x, e0.y - 0.1, e0.z], [e1.x, e1.y - 0.1, e1.z], 0.075, 8)
}

type Side = 'front' | 'back' | 'left' | 'right'

// Cephe koordinatı: u = dışarıdan bakınca sağa, v = yükseklik, w = dışarı. at = cephenin düzlemi
function wall(b: B, side: Side, at: number) {
  const point = (u: number, v: number, w: number): V3 =>
    side === 'front' ? [u, v, at + w] : side === 'back' ? [-u, v, at - w] : side === 'left' ? [at - w, v, u] : [at + w, v, -u]
  const turn = { front: 0, back: Math.PI, left: -Math.PI / 2, right: Math.PI / 2 }[side]
  const box = (mat: MatKey, u0: number, u1: number, v0: number, v1: number, w0: number, w1: number) => {
    const p = point(u0, v0, w0)
    const q = point(u1, v1, w1)
    b.span(mat, p[0], q[0], p[1], q[1], p[2], q[2])
  }
  const plane = (mat: MatKey, u: number, v: number, w: number, width: number, height: number) =>
    b.add(mat, new THREE.PlaneGeometry(width, height), point(u, v, w), [0, turn, 0])
  return { point, box, plane }
}

// Siyah doğramalı pencere / sürme kapı: arkada aydınlık iç mekân, önde yansıtan cam
function glazing(b: B, side: Side, at: number, u0: number, u1: number, v0: number, v1: number, panes = 2, sill = true) {
  const f = wall(b, side, at)
  const t = 0.07
  f.plane('interior', (u0 + u1) / 2, (v0 + v1) / 2, 0.012, u1 - u0, v1 - v0)
  f.plane('glass', (u0 + u1) / 2, (v0 + v1) / 2, 0.04, u1 - u0, v1 - v0)
  f.box('dark', u0 - t, u1 + t, v1, v1 + t, 0, 0.1)
  f.box('dark', u0 - t, u1 + t, v0 - t, v0, 0, 0.1)
  for (let i = 0; i <= panes; i++) {
    const u = lerp(u0, u1, i / panes)
    const half = i === 0 || i === panes ? t : t / 2
    f.box('dark', i === 0 ? u - half : u - half / 2, i === panes ? u + half : u + half / 2, v0, v1, 0, 0.085)
  }
  if (sill) f.box('kerb', u0 - 0.14, u1 + 0.14, v0 - t - 0.06, v0 - t, 0, 0.15)
}

// Duvar apliği: yukarı-aşağı ışık veren dikey gövde
function sconce(b: B, side: Side, at: number, u: number, v: number) {
  const f = wall(b, side, at)
  f.box('dark', u - 0.07, u + 0.07, v - 0.25, v + 0.25, 0, 0.11)
  f.box('lamp', u - 0.045, u + 0.045, v - 0.2, v + 0.2, 0.11, 0.125)
  f.plane('wallGlow', u, v - 0.45, 0.02, 1.1, 1.3)
  b.add('wallGlow', new THREE.PlaneGeometry(1, 1).rotateZ(Math.PI), f.point(u, v + 0.65, 0.021), [0, { front: 0, back: Math.PI, left: -Math.PI / 2, right: Math.PI / 2 }[side], 0])
}

/* ---------- Kütleler ve çatılar ---------- */

function buildMain(b: B) {
  const { ridgeX, ridgeY, eaveY, half, z0, z1 } = MAIN
  const x0 = -0.6
  const x1 = 5.8
  const under = (x: number) => mainRoofY(x) - ROOF_THICKNESS
  // Beşgen kesitli gövde (arka cepheden üst kat ön duvarına)
  const shell: V3[] = [[x0, 0, -4.6], [x1, 0, -4.6], [x1, under(x1), -4.6], [ridgeX, under(ridgeX), -4.6], [x0, under(x0), -4.6]]
  prism(b, shell, [0, 0, 6.2], 'plaster')

  // Çatı: önde derin saçak, altı ahşap
  roofPlane(b, [[ridgeX - half, eaveY, z0], [ridgeX - half, eaveY, z1], [ridgeX, ridgeY, z1], [ridgeX, ridgeY, z0]], 'timber')
  roofPlane(b, [[ridgeX + half, eaveY, z1], [ridgeX + half, eaveY, z0], [ridgeX, ridgeY, z0], [ridgeX, ridgeY, z1]], 'timber')
  b.rod('dark', [ridgeX, ridgeY + 0.02, z0], [ridgeX, ridgeY + 0.02, z1], 0.07, 8)
  // Kalkan alın tahtaları
  for (const z of [z0, z1]) {
    for (const x of [ridgeX - half, ridgeX + half]) {
      prism(b, [[x, eaveY + 0.02, z - 0.07], [ridgeX, ridgeY + 0.02, z - 0.07], [ridgeX, ridgeY - 0.27, z - 0.07], [x, eaveY - 0.22, z - 0.07]], [0, 0, 0.14], 'dark')
    }
  }

  // Ön zemin kat (balkonun altı) ve büyük sürme pencere
  b.span('plaster', 2.3, x1, 0, 2.62, 1.6, 3.0)
  glazing(b, 'front', 3.0, 3.0, 5.25, 0.42, 2.22, 3)
  // Balkon döşemesi, cam korkuluk
  b.span('dark', 2.3, x1 + 0.12, 2.62, 2.8, 1.6, 3.35)
  const rail = 3.62
  const posts: V3[] = [[2.52, 2.8, 3.28], [3.55, 2.8, 3.28], [4.6, 2.8, 3.28], [x1 + 0.05, 2.8, 3.28], [x1 + 0.05, 2.8, 1.65]]
  posts.forEach((p, i) => {
    b.rod('dark', p, [p[0], rail, p[2]], 0.025)
    if (i === 0) return
    const q = posts[i - 1]
    b.rod('dark', [q[0], rail, q[2]], [p[0], rail, p[2]], 0.028)
    const length = Math.hypot(p[0] - q[0], p[2] - q[2])
    b.add('glass', new THREE.PlaneGeometry(length - 0.07, 0.68), [(p[0] + q[0]) / 2, 3.2, (p[2] + q[2]) / 2], [0, Math.atan2(q[2] - p[2], p[0] - q[0]), 0])
  })
  // Köşe dikmesi (balkondan çatıya)
  b.span('dark', x1 - 0.14, x1 + 0.04, 2.8, under(x1) + 0.04, 3.08, 3.26)
  // Üst kat cam kapıları
  glazing(b, 'front', 1.6, 2.65, 4.45, 2.84, 4.75, 3, false)
  glazing(b, 'front', 1.6, 0.5, 1.75, 3.2, 4.8, 2, false)
  sconce(b, 'front', 1.6, 5.05, 4.0)

  // Sağ ve arka cephe pencereleri (u: sağ cephede -z, arkada -x)
  glazing(b, 'right', x1, -1.2, 0.6, 0.6, 2.2, 3)
  glazing(b, 'right', x1, 2.0, 3.6, 3.0, 4.15, 2)
  glazing(b, 'right', x1, -1.0, 0.4, 3.0, 4.15, 2)
  for (const [u0, u1] of [[-4.9, -3.2], [-2.0, -0.4]]) {
    glazing(b, 'back', -4.6, u0, u1, 3.9, 5.0, 2)
    glazing(b, 'back', -4.6, u0, u1, 0.8, 2.1, 2)
  }
}

function buildEntrance(b: B) {
  // Giriş solundaki geri çekik dar pencere duvarı
  b.span('plaster', -0.6, 0.3, 0, 3.0, 1.6, 2.35)
  glazing(b, 'front', 2.35, -0.38, -0.04, 0.45, 2.35, 1, false)
  wall(b, 'front', 2.35).box('timber', -0.6, -0.46, 0.3, 2.6, 0, 0.12)

  // Kemerli taş portal
  const x0 = 0.12
  const x1 = 2.45
  const top = 4.15
  const front = 3.65
  const arch = { center: 1.38, half: 0.6, spring: 2.05 }
  const shape = new THREE.Shape()
  shape.moveTo(x0, 0)
  shape.lineTo(arch.center - arch.half, 0)
  shape.lineTo(arch.center - arch.half, arch.spring)
  shape.absarc(arch.center, arch.spring, arch.half, Math.PI, 0, true)
  shape.lineTo(arch.center + arch.half, 0)
  shape.lineTo(x1, 0)
  shape.lineTo(x1, top)
  shape.lineTo(x0, top)
  shape.closePath()
  b.add('stone', new THREE.ExtrudeGeometry(shape, { depth: 0.55, bevelEnabled: false, curveSegments: 28 }), [0, 0, front - 0.55])
  // Yan duvarlar ve niş
  b.span('stone', x0, arch.center - arch.half, 0, top, 1.6, front - 0.55)
  b.span('stone', arch.center + arch.half, x1, 0, top, 1.6, front - 0.55)
  b.span('stone', arch.center - arch.half, arch.center + arch.half, arch.spring + arch.half, top, 1.6, front - 0.55)
  b.span('timber', arch.center - arch.half, arch.center + arch.half, 0, arch.spring + arch.half, 2.2, 2.28)
  b.span('door', arch.center - 0.43, arch.center + 0.43, 0.36, 2.3, 2.28, 2.34)
  b.rod('steel', [arch.center + 0.26, 1.05, 2.4], [arch.center + 0.26, 1.65, 2.4], 0.018)
  b.span('lamp', arch.center - 0.12, arch.center + 0.12, 2.52, 2.54, 2.5, 2.7)
  // Kemer taşları
  const stones = 13
  for (let i = 0; i < stones; i++) {
    const a = ((i + 0.5) / stones) * Math.PI
    const r = arch.half + 0.15
    b.rounded('stone', [0.29, (Math.PI * r) / stones - 0.025, 0.1], [arch.center + Math.cos(a) * r, arch.spring + Math.sin(a) * r, front + 0.02], 0.025, [0, 0, a])
  }
  // Harpuşta
  b.span('kerb', x0 - 0.08, x1 + 0.08, top, top + 0.12, 1.6, front + 0.09)
  for (const u of [0.55, 2.22]) sconce(b, 'front', front, u, 1.55)

  // Sahanlık ve basamaklar
  b.span('kerb', -0.6, 2.75, 0, 0.36, 2.35, 4.0)
  for (let i = 0; i < 2; i++) b.span('kerb', 0.5 + i * 0.04, 2.75 + (i + 1) * 0.12, 0, 0.24 - i * 0.12, 4.0 + i * 0.34, 4.34 + i * 0.34)
}

function buildWing(b: B) {
  const { ridgeZ, ridgeY, eaveY, half, x0, valleyEave, valleyRidge } = WING
  const z0 = -3.2
  const z1 = 1.2
  const under = (z: number) => wingRoofY(z) - ROOF_THICKNESS
  const section = (x: number, from: number): V3[] => [[x, from, z0], [x, from, z1], [x, under(z1), z1], [x, under(ridgeZ), ridgeZ], [x, under(z0), z0]]
  prism(b, section(-5.6, 0), [5.2, 0, 0], 'plaster')
  // Üst katın ahşap kaplaması: kalkan yüzünde hafif çıkıntılı
  prism(b, section(-5.78, 2.05), [0.2, 0, 0], 'timber')
  b.span('dark', -5.81, -5.56, 1.97, 2.06, z0, z1)
  glazing(b, 'left', -5.78, -1.75, -0.25, 2.65, 4.4, 2)
  // Zemin kat pencereleri
  glazing(b, 'left', -5.6, -2.5, -1.55, 0.75, 1.75, 2)

  roofPlane(b, [[x0, eaveY, ridgeZ + half], [valleyEave, eaveY, ridgeZ + half], [valleyRidge, ridgeY, ridgeZ], [x0, ridgeY, ridgeZ]])
  roofPlane(b, [[valleyEave, eaveY, ridgeZ - half], [x0, eaveY, ridgeZ - half], [x0, ridgeY, ridgeZ], [valleyRidge, ridgeY, ridgeZ]])
  b.rod('dark', [x0, ridgeY + 0.02, ridgeZ], [valleyRidge, ridgeY + 0.02, ridgeZ], 0.065, 8)
  for (const z of [ridgeZ - half, ridgeZ + half]) {
    prism(b, [[x0 - 0.07, eaveY + 0.02, z], [x0 - 0.07, ridgeY + 0.02, ridgeZ], [x0 - 0.07, ridgeY - 0.27, ridgeZ], [x0 - 0.07, eaveY - 0.22, z]], [0.14, 0, 0], 'dark')
  }
}

function buildGarage(b: B) {
  const { x0, x1, zWall, zEave, highY, eaveY } = GARAGE
  const front = 3.0
  b.span('plaster', -5.0, -0.6, 0, eaveY - 0.18, zWall, front)
  roofPlane(b, [[x0, eaveY, zEave], [x1, eaveY, zEave], [x1, highY, zWall], [x0, highY, zWall]])
  // Yan alınlıklar
  for (const x of [-5.0, -0.72]) prism(b, [[x, eaveY - 0.2, zWall], [x, eaveY - 0.2, front], [x, garageRoofY(front) - 0.1, front], [x, highY - 0.1, zWall]], [0.12, 0, 0], 'plaster')
  b.span('dark', x0, x1, eaveY - 0.24, eaveY - 0.1, zEave - 0.08, zEave + 0.02)
  // Seksiyonel garaj kapısı
  const f = wall(b, 'front', front)
  f.box('dark', -4.3, -0.95, 0.12, 2.14, 0, 0.012)
  for (let i = 0; i < 6; i++) f.box('door', -4.24, -1.01, 0.13 + i * 0.327, 0.13 + i * 0.327 + 0.31, 0.012, 0.05)
  // Saçak altı spotları
  for (let x = -4.55; x < -0.7; x += 0.55) {
    b.cylinder('lamp', 0.055, 0.055, 0.025, [x, eaveY - 0.19, 3.16], 12)
    f.plane('wallGlow', x, 2.18, 0.015, 0.6, 0.55)
  }
}

function buildAnnex(b: B) {
  const { x0, x1, z0, z1, lowY, highY } = ANNEX
  const under = (x: number) => annexRoofY(x) - ROOF_THICKNESS
  prism(b, [[-5.3, 0, -5.3], [x1, 0, -5.3], [x1, under(x1), -5.3], [-5.3, under(-5.3), -5.3]], [0, 0, 2.1], 'plaster')
  roofPlane(b, [[x0, lowY, z0], [x0, lowY, z1], [x1, highY, z1], [x1, highY, z0]])
  glazing(b, 'left', -5.3, -4.75, -3.9, 0.8, 1.9, 2)
  glazing(b, 'back', -5.3, 1.8, 3.6, 0.8, 1.9, 3)
}

function buildChimney(b: B) {
  const x = -1.75
  const z = -1.75
  b.span('stone', x - 0.42, x + 0.42, 4.9, 7.55, z - 0.42, z + 0.42)
  b.span('kerb', x - 0.5, x + 0.5, 7.55, 7.66, z - 0.5, z + 0.5)
  b.span('dark', x - 0.32, x + 0.32, 7.66, 8.05, z - 0.32, z + 0.32)
  for (let i = 0; i < 4; i++) b.span('dark', x - 0.43, x + 0.43, 7.72 + i * 0.09, 7.75 + i * 0.09, z - 0.43, z + 0.43)
  b.span('dark', x - 0.48, x + 0.48, 8.07, 8.14, z - 0.48, z + 0.48)
}

function buildSolar(b: B) {
  const { ridgeY, eaveY, half } = MAIN
  const angle = Math.atan2(ridgeY - eaveY, half)
  const x = 0.95
  const y = mainRoofY(x)
  const lift = 0.1
  const center: V3 = [x - Math.sin(angle) * lift, y + Math.cos(angle) * lift, 0]
  for (let i = 0; i < 4; i++) {
    const z = -0.35 + i * 0.86
    b.box('steel', [1.75, 0.05, 0.84], [center[0], center[1], z], [0, 0, angle])
    // Doku yüzü: uzun kenarı eğim boyunca
    const face = new THREE.PlaneGeometry(0.79, 1.69).rotateX(-Math.PI / 2).rotateY(Math.PI / 2)
    b.add('solar', face, [center[0] - Math.sin(angle) * 0.028, center[1] + Math.cos(angle) * 0.028, z], [0, 0, angle])
  }
}

/* ---------- Yıldırımdan korunma tesisatı ---------- */

function buildProtection(b: B, network: Network) {
  const R = CONDUCTOR_RADIUS
  const wire = (points: V3[], radius = R) => {
    b.path('conductor', points, radius)
    addWire(network, points)
    // Tutucu bilezikler
    for (let i = 1; i < points.length; i++) {
      const a = new THREE.Vector3(...points[i - 1])
      const dir = new THREE.Vector3(...points[i]).sub(a)
      const count = Math.floor(dir.length() / 0.75)
      for (let k = 1; k <= count; k++) {
        const p = a.clone().addScaledVector(dir, k / (count + 1))
        b.sphere('clamp', radius * 1.75, [p.x, p.y, p.z], 8)
      }
    }
  }
  const junction = (p: V3) => {
    network.joints.push(new THREE.Vector3(...p))
    b.sphere('clamp', 0.085, p, 14)
    b.sphere('steel', 0.03, [p[0], p[1] + 0.08, p[2]], 8)
  }
  // Yakalama ucu: iletkenin üzerinden yükselen sivri çubuk
  const terminal = (p: V3, height = 0.65) => {
    const tip = new THREE.Vector3(p[0], p[1] + height, p[2])
    network.terminals.push(tip)
    addWire(network, [p, [tip.x, tip.y, tip.z]])
    b.rod('conductor', p, [p[0], p[1] + height * 0.7, p[2]], 0.032, 10, 0.027)
    b.rod('conductor', [p[0], p[1] + height * 0.7, p[2]], [tip.x, tip.y, tip.z], 0.024, 10, 0.004)
    b.cylinder('clamp', 0.055, 0.055, 0.12, [p[0], p[1] + 0.11, p[2]], 12)
    junction(p)
  }

  const m = MAIN
  const mr = m.ridgeY + LIFT
  const me = m.eaveY + LIFT
  const west = m.ridgeX - m.half
  const east = m.ridgeX + m.half
  const front = m.z1 - 0.12
  const back = m.z0 + 0.12

  // Ana çatı: mahya, iki kalkan kenarı, saçaklar
  wire([[m.ridgeX, mr, back], [m.ridgeX, mr, front]])
  for (const z of [front, back]) wire([[west, me, z], [m.ridgeX, mr, z], [east, me, z]])
  wire([[east, me, front], [east, me, back]])
  wire([[west, me, front], [west, me, 1.85]])
  terminal([m.ridgeX, mr, front])
  terminal([m.ridgeX, mr, 0.4])
  terminal([m.ridgeX, mr, back])

  // Kanat çatısı: mahya vadiden ana mahyaya tırmanır
  const w = WING
  const wr = w.ridgeY + LIFT
  const we = w.eaveY + LIFT
  const wx = w.x0 + 0.08
  const wz0 = w.ridgeZ - w.half
  const wz1 = w.ridgeZ + w.half
  wire([[wx, wr, w.ridgeZ], [w.valleyRidge, wr, w.ridgeZ], [m.ridgeX, mr, w.ridgeZ]])
  junction([m.ridgeX, mr, w.ridgeZ])
  wire([[wx, we, wz1], [wx, wr, w.ridgeZ], [wx, we, wz0]])
  terminal([wx, wr, w.ridgeZ])
  terminal([-3.5, wr, w.ridgeZ])

  // Baca: tepesindeki uç kanat mahyasına bağlanır
  const cx = -1.75
  const cz = -1.75
  wire([[cx, 8.17, cz], [cx - 0.52, 8.17, cz], [cx - 0.52, 7.45, cz], [cx - 0.46, 7.3, cz], [cx - 0.46, wingRoofY(cz) + LIFT, cz], [cx - 0.46, wr, w.ridgeZ]])
  junction([cx - 0.46, wr, w.ridgeZ])
  terminal([cx, 8.17, cz], 0.75)

  // Kanadın ön köşesi → garaj çatısı → garaj köşesinden iniş
  const g = GARAGE
  const gx = g.x0 + 0.1
  const ge = g.eaveY + LIFT
  const gz = g.zEave - 0.1
  const gy = (z: number) => garageRoofY(z) + LIFT
  wire([[wx, we, wz1], [-5.9, 3.75, wz1], [-5.9, gy(1.65) + 0.2, wz1], [gx, gy(1.9), 1.9], [gx, ge, gz]])
  wire([[gx, ge, gz], [g.x1 - 0.1, ge, gz]])
  junction([gx, ge, gz])
  const left: V3[] = [[gx, ge, gz], [gx, ge - 0.1, gz + 0.14], [-5.1, 2.15, 3.1], [-5.1, 0.14, 3.1]]
  wire(left)

  // Ana ön köşe → taş portal üzerinden iniş (S dirseği)
  wire([[west, me, front], [-0.55, 4.5, 3.62], [0.0, 4.42, 3.75], [0.37, 4.1, 3.78], [0.27, 3.75, 3.75], [0.27, 0.4, 3.75]])
  junction([west, me, front])

  // Arka taraf: kanat ve ana kütle köşeleri sundurma çatısında buluşup köşeden iner
  const a = ANNEX
  const ax = a.x0 + 0.1
  const ay = (x: number) => annexRoofY(x) + LIFT
  wire([[wx, we, wz0], [ax, ay(ax), wz0 - 0.1]])
  wire([[ax, ay(ax), wz0 - 0.1], [ax, ay(ax), a.z0 + 0.1]])
  wire([[west, me, back], [west, ay(west) + 0.05, back], [ax, ay(ax), a.z0 + 0.1]])
  junction([ax, ay(ax), a.z0 + 0.1])
  junction([west, me, back])
  wire([[ax, ay(ax), a.z0 + 0.1], [-5.4, 2.2, -5.4], [-5.4, 0.14, -5.4]])

  // Sağ cephe inişleri: ön köşede balkon döşemesinin dışından dolaşır
  wire([[east, me, front], [5.98, 4.3, 3.17], [5.98, 2.55, 3.17], [5.9, 2.35, 2.8], [5.9, 0.14, 2.8]])
  wire([[east, me, back], [east, me - 0.3, back], [5.9, 3.9, -4.45], [5.9, 0.14, -4.45]])
  junction([east, me, front])
  junction([east, me, back])

  // Temel topraklama halkası
  const x0 = BASE.x0 - RING_OFFSET
  const x1 = BASE.x1 + RING_OFFSET
  const z0 = BASE.z0 - RING_OFFSET
  const z1 = BASE.z1 + RING_OFFSET
  wire([[x0, RING_Y, z0], [x1, RING_Y, z0], [x1, RING_Y, z1], [x0, RING_Y, z1], [x0, RING_Y, z0]], R * 1.25)
  const electrode = (x: number, z: number) => {
    const bottom = -BASE.depth + 0.08
    b.rod('conductor', [x, RING_Y, z], [x, bottom, z], 0.032)
    b.cylinder('conductor', 0.032, 0.004, 0.1, [x, bottom - 0.05, z], 10)
    junction([x, RING_Y, z])
    addWire(network, [[x, RING_Y, z], [x, bottom, z]])
    const normal = z === z1 ? new THREE.Vector3(0, 0, 1) : z === z0 ? new THREE.Vector3(0, 0, -1) : new THREE.Vector3(x === x1 ? 1 : -1, 0, 0)
    network.electrodes.push({ position: new THREE.Vector3(x, RING_Y, z), normal })
  }
  // Zeminden toprak kenarındaki halkaya iniş ve elektrot. path: iniş iletkeninin dibinden toprak kenarına
  // giden hat; visible değilse zemin altındadır (yalnızca akım animasyonunda görünür)
  const drop = (path: V3[], visible = false) => {
    const [x, , z] = path[path.length - 1]
    const lip: V3 = [x, -0.05, z]
    if (visible) wire([...path, lip])
    else addWire(network, [...path, lip], true)
    b.sphere('clamp', 0.08, path[0], 12)
    wire([lip, [x, RING_Y, z]])
    electrode(x, z)
  }
  drop([[-5.1, 0.14, 3.1], [-5.1, 0.09, 5.75], [x0, 0.09, 5.75]], true) // bahçeden saksılığın önünden geçer
  drop([[0.27, 0.4, 3.75], [0.27, 0.02, 4.2], [0.27, 0.02, z1]])
  drop([[-5.4, 0.14, -5.4], [-5.4, 0.02, -5.4], [x0, 0.02, -5.4]])
  drop([[5.9, 0.14, 2.8], [5.9, 0.02, 2.8], [x1, 0.02, 2.8]])
  drop([[5.9, 0.14, -4.45], [5.9, 0.02, -4.45], [x1, 0.02, -4.45]])
  for (const x of [x0, x1]) for (const z of [z0, z1]) electrode(x, z)
}

/* ---------- Zemin ve bahçe ---------- */

// Toprak üstündeki sert zeminler [x0, x1, z0, z1]; çim bunların üzerine dikilmez
const PAVED: [number, number, number, number][] = [
  [-5.0, 0.5, 3.0, 6.2], // garaj önü
  [0.5, 2.9, 4.0, 5.7], // giriş önü
]
const BEDS: [number, number, number, number][] = [
  [-8.15, -6.2, -1.2, 5.3], // sol yükseltilmiş saksılık
  [3.2, 8.1, 3.15, 5.1], // pencere önü
]
const HOUSE: [number, number, number, number][] = [
  [-5.8, 5.8, -5.35, 3.0],
  [-0.6, 2.75, 3.0, 4.0],
]

function buildGround(b: B, plants: Plants) {
  const { x0, x1, z0, z1, depth, top } = BASE
  const cx = (x0 + x1) / 2
  const cz = (z0 + z1) / 2
  const side = depth - top
  const midY = -top - side / 2
  b.span('grass', x0 - 0.02, x1 + 0.02, -top, 0, z0 - 0.02, z1 + 0.02)
  b.add('soil', soilFace(x1 - x0, side, 31), [cx, midY, z1])
  b.add('soil', soilFace(x1 - x0, side, 32), [cx, midY, z0], [0, Math.PI, 0])
  b.add('soil', soilFace(z1 - z0, side, 33), [x0, midY, cz], [0, -Math.PI / 2, 0])
  b.add('soil', soilFace(z1 - z0, side, 34), [x1, midY, cz], [0, Math.PI / 2, 0])
  b.add('earth', new THREE.PlaneGeometry(x1 - x0, z1 - z0), [cx, -depth, cz], [Math.PI / 2, 0, 0])

  for (const [a, c, d, e] of PAVED) b.span('paving', a, c, 0, 0.045, d, e)
  // Çim arasındaki basamak taşları ve ön kenar bordürü
  for (const [x, z] of [[1.0, 6.2], [1.95, 6.2], [3.35, 4.95], [3.35, 5.65], [4.3, 5.65]]) b.rounded('paving', [0.82, 0.06, 0.55], [x, 0.03, z], 0.015)
  b.span('kerb', -5.2, -2.2, 0, 0.14, 6.95, z1)
  b.span('kerb', 3.0, 4.9, 0, 0.1, 6.6, 6.95)

  // Sol saksılık: alçak beton duvar + toprak
  const [px0, px1, pz0, pz1] = BEDS[0]
  b.span('kerb', px0, px1, 0, 0.42, pz1 - 0.16, pz1)
  b.span('kerb', px0, px0 + 0.16, 0, 0.42, pz0, pz1 - 0.16)
  b.span('kerb', px1 - 0.16, px1, 0, 0.42, pz0, pz1 - 0.16)
  b.span('kerb', px0 + 0.16, px1 - 0.16, 0, 0.42, pz0, pz0 + 0.16)
  b.span('earth', px0 + 0.16, px1 - 0.16, 0, 0.35, pz0 + 0.16, pz1 - 0.16)
  const [qx0, qx1, qz0, qz1] = BEDS[1]
  b.span('earth', qx0, qx1, 0, 0.025, qz0, qz1)

  // Çim yaprakları
  const rand = seededRandom(41)
  const inside = (x: number, z: number) => [...PAVED, ...BEDS, ...HOUSE].some(([a, c, d, e]) => x > a - 0.03 && x < c + 0.03 && z > d - 0.03 && z < e + 0.03)
  for (let i = 0; i < LAWN_BLADES; i++) {
    const x = lerp(x0 + 0.04, x1 - 0.04, rand())
    const z = lerp(z0 + 0.04, z1 - 0.04, rand())
    if (inside(x, z)) continue
    const color = new THREE.Color().setHSL(0.2 + rand() * 0.07, 0.5, 0.22 + rand() * 0.2, THREE.SRGBColorSpace)
    plants.blades.push(instance(new THREE.Vector3(x, -0.01, z), rand, [1.1, 0.06 + rand() * 0.08, 1.1], color, 0.5))
  }
}

function shrub(plants: Plants, rand: Rand, x: number, y: number, z: number, r: number, hue = 0.25) {
  leafCluster(plants.leaves, rand, [x, y + r * 0.75, z], [r, r * 0.85, r], Math.round(1900 * r), 0.048, hue, 0.42, 0.25)
}

function lavender(plants: Plants, rand: Rand, x: number, y: number, z: number, r: number) {
  leafCluster(plants.leaves, rand, [x, y + 0.1, z], [r * 0.8, 0.14, r * 0.8], 180, 0.04, 0.3, 0.2, 0.3)
  for (let i = 0; i < 110; i++) {
    const a = rand() * Math.PI * 2
    const d = Math.sqrt(rand())
    const base = new THREE.Vector3(x + Math.cos(a) * d * r * 0.6, y + 0.08, z + Math.sin(a) * d * r * 0.6)
    const lean = new THREE.Vector3(Math.cos(a) * d * 0.55, 1, Math.sin(a) * d * 0.55).normalize()
    const length = 0.28 + rand() * 0.2
    const rotation = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), lean))
    plants.blades.push({ position: base, rotation, scale: new THREE.Vector3(0.6, length, 0.6), color: new THREE.Color('#6d7f55') })
    for (let k = 0; k < 4; k++) {
      const p = base.clone().addScaledVector(lean, length * (0.75 + k * 0.1))
      const color = new THREE.Color().setHSL(0.71 + rand() * 0.05, 0.45, 0.45 + rand() * 0.22, THREE.SRGBColorSpace)
      plants.petals.push(instance(p, rand, 0.022 + rand() * 0.012, color))
    }
  }
}

function boulder(b: B, rand: Rand, x: number, y: number, z: number, s: number) {
  const g = new THREE.IcosahedronGeometry(s, 1)
  const p = g.getAttribute('position')
  for (let i = 0; i < p.count; i++) {
    // Aynı köşeyi paylaşan üçgenler ayrılmasın diye gürültü konumdan türetilir
    const n = 1 + Math.sin(p.getX(i) * 23 + x) * 0.12 + Math.sin(p.getZ(i) * 31 + p.getY(i) * 17) * 0.1
    p.setXYZ(i, p.getX(i) * n * 1.25, p.getY(i) * n * 0.7, p.getZ(i) * n)
  }
  g.computeVertexNormals()
  b.add('rock', g, [x, y + s * 0.4, z], [0, rand() * Math.PI, 0])
}

function bollard(b: B, x: number, z: number) {
  b.cylinder('dark', 0.07, 0.07, 0.55, [x, 0.275, z], 14)
  b.cylinder('lamp', 0.062, 0.062, 0.17, [x, 0.64, z], 14)
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + 0.4
    b.rod('dark', [x + Math.cos(a) * 0.066, 0.55, z + Math.sin(a) * 0.066], [x + Math.cos(a) * 0.066, 0.73, z + Math.sin(a) * 0.066], 0.008, 5)
  }
  b.cylinder('dark', 0.08, 0.08, 0.05, [x, 0.75, z], 14)
}

function buildGarden(b: B, plants: Plants) {
  const rand = seededRandom(51)

  // Sol saksılık: zeytin, lavanta, otlar
  oliveTree(b, plants, rand, -7.15, 0.34, 2.2, 1.15)
  for (const [x, z, r] of [[-7.5, 4.2, 0.45], [-6.9, 3.35, 0.4], [-7.55, 0.7, 0.38]]) lavender(plants, rand, x, 0.35, z, r)
  for (const [x, z, s] of [[-6.7, 4.7, 1.3], [-7.6, 3.1, 1], [-6.75, 0.2, 1.1]]) grassTuft(plants, rand, x, 0.35, z, s)
  shrub(plants, rand, -7.3, 0.33, -0.65, 0.35)

  // Sol arka: servi
  leafCluster(plants.leaves, rand, [-7.5, 1.45, -4.6], [0.36, 1.45, 0.36], 2600, 0.06, 0.29, 0.38, 0.18)
  leafCluster(plants.leaves, rand, [-7.5, 2.7, -4.6], [0.2, 0.65, 0.2], 600, 0.05, 0.29, 0.38, 0.19)
  shrub(plants, rand, -7.4, 0, -6.2, 0.5)
  shrub(plants, rand, -6.4, 0, -6.55, 0.34)

  // Garaj önü, ön sol köşe
  for (const [x, z, r] of [[-1.65, 6.55, 0.4], [-0.75, 6.4, 0.46], [0.05, 6.75, 0.34]]) shrub(plants, rand, x, 0, z, r, 0.23)
  boulder(b, rand, -0.45, 0, 6.95, 0.28)
  grassTuft(plants, rand, -2.2, 0, 6.55, 1.1)

  // Pencere önü ve sağ köşe
  for (const [x, z, r] of [[3.45, 3.55, 0.3], [4.2, 3.85, 0.48], [7.55, 3.5, 0.36], [7.6, 5.0, 0.34], [7.4, 0.9, 0.45], [7.5, -1.9, 0.38]]) shrub(plants, rand, x, 0, z, r)
  for (const [x, z, r] of [[5.55, 4.45, 0.52], [6.2, 3.55, 0.4], [7.3, -0.4, 0.4]]) lavender(plants, rand, x, 0, z, r)
  for (const [x, z, s] of [[5.0, 3.5, 1.5], [4.55, 4.65, 1.1], [6.5, 4.85, 0.9]]) grassTuft(plants, rand, x, 0, z, s)
  boulder(b, rand, 6.75, 0, 4.1, 0.36)
  oliveTree(b, plants, rand, 7.0, 0, 2.2, 1.35)

  // Arka bahçe
  oliveTree(b, plants, rand, 6.9, 0, -5.8, 1.0)
  for (let x = -4.2; x < 5; x += 1.5) shrub(plants, rand, x + rand() * 0.4, 0, -6.6, 0.3 + rand() * 0.16)

  // Saksılar: giriş sahanlığı ve balkon
  pottedShrub(b, plants, rand, -0.24, 3.35, 1.1, 0.36)
  pottedShrub(b, plants, rand, 5.15, 2.55, 1.05, 2.8)

  bollard(b, -6.55, -2.3)
  bollard(b, 0.75, 6.65)
  bollard(b, 4.9, 5.6)

  // Toprak yüzüne gömülü taşlar
  const { x0, x1, z0, z1, depth, top } = BASE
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
      const p = new THREE.Vector3(x, -top - 0.06 - rand() * (depth - top - 0.1), z)
      const color = new THREE.Color().setHSL(0.05 + rand() * 0.04, 0.25 + rand() * 0.2, 0.12 + rand() * 0.25, THREE.SRGBColorSpace)
      plants.stones.push(instance(p, rand, [s, s * 0.75, s], color))
    }
  }
}

/* ---------- Bileşen ---------- */

function createHouseModel() {
  const textures = createHouseTextures()
  const materials = createMaterials(textures)
  const builder = new Builder<MatKey>(TILES)
  const plants: Plants = { leaves: [], petals: [], blades: [], stones: [] }
  const network = createNetwork()

  buildGround(builder, plants)
  buildMain(builder)
  buildEntrance(builder)
  buildWing(builder)
  buildGarage(builder)
  buildAnnex(builder)
  buildChimney(builder)
  buildSolar(builder)
  buildProtection(builder, network)
  buildGarden(builder, plants)

  return { network, textures, materials, parts: builder.build(), plants: createPlantMeshes(plants) }
}

// Modelin görsel merkezi (kamera bunun çevresinde döner)
const CENTER: V3 = [(BASE.x0 + BASE.x1) / 2, 2.7, (BASE.z0 + BASE.z1) / 2]

const SOIL = { x0: BASE.x0, x1: BASE.x1, z0: BASE.z0, z1: BASE.z1, top: -BASE.top, bottom: -BASE.depth, offset: RING_OFFSET + 0.06 }

export default function VillaModel({ storm, strike, active, onDone }: ModelProps) {
  const model = useMemo(createHouseModel, [])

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

  return (
    <group position={[-CENTER[0], -CENTER[1], -CENTER[2]]}>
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

      {/* Giriş nişi ve garaj saçağının sıcak ışığı */}
      <pointLight position={[1.38, 2.2, 3.0]} color="#ffbd70" intensity={2.5} distance={3} />
      <pointLight position={[-2.6, 2.1, 3.55]} color="#ffbd70" intensity={2.5} distance={3.2} />

      {/* Zemin bloğunun altındaki yumuşak gölge */}
      <mesh position={[CENTER[0] + 0.5, -BASE.depth - 0.12, CENTER[2] - 0.3]} rotation-x={-Math.PI / 2} userData={{ noAO: true }}>
        <planeGeometry args={[(BASE.x1 - BASE.x0) * 1.55, (BASE.z1 - BASE.z0) * 1.55]} />
        <meshBasicMaterial map={model.textures.dropShadow} transparent opacity={0.45} depthWrite={false} />
      </mesh>
    </group>
  )
}
