import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { seededRandom } from './textures'

/*
  Bina modellerinin ortak parçaları: malzeme başına birleştiren geometri toplayıcı, toprak kesiti yüzü
  ve InstancedMesh bitkiler. LightningBuilding.tsx ve LightningHouse.tsx kullanır.
*/

/* ---------- Ayarlanabilir sabitler ---------- */

const OLIVE_LEAVES = 2600

// Bitki fonksiyonlarının kullandığı kadarı: 'bark', 'pot', 'earth' malzemeleri olan her Builder uyar
type PlantBuilder = Pick<Builder<'bark' | 'pot' | 'earth'>, 'add' | 'rod' | 'sphere' | 'cylinder'>

/* ---------- Geometri toplayıcı ---------- */

export type V3 = [number, number, number]
const UP = new THREE.Vector3(0, 1, 0)

export class Builder<K extends string = string> {
  private buckets = new Map<K, THREE.BufferGeometry[]>()
  private tiles: Partial<Record<K, [number, number]>>

  // tiles: dünya ölçüsüne göre UV verilen malzemeler → [karonun genişliği, yüksekliği]
  constructor(tiles: Partial<Record<K, [number, number]>> = {}) {
    this.tiles = tiles
  }

  add(mat: K, geometry: THREE.BufferGeometry, position?: V3, rotation?: V3) {
    // Birleştirme için hepsi indekssiz ve aynı özniteliklerde olmalı
    const g = geometry.index ? geometry.toNonIndexed() : geometry
    if (g !== geometry) geometry.dispose()
    if (!g.getAttribute('uv')) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.getAttribute('position').count * 2), 2))
    if (rotation) g.applyQuaternion(new THREE.Quaternion().setFromEuler(new THREE.Euler(...rotation)))
    if (position) g.translate(...position)
    const list = this.buckets.get(mat)
    if (list) list.push(g)
    else this.buckets.set(mat, [g])
  }

  // İki köşe koordinatıyla kutu
  span(mat: K, x0: number, x1: number, y0: number, y1: number, z0: number, z1: number) {
    this.add(mat, new THREE.BoxGeometry(Math.abs(x1 - x0), Math.abs(y1 - y0), Math.abs(z1 - z0)), [(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2])
  }

  box(mat: K, size: V3, position: V3, rotation?: V3) {
    this.add(mat, new THREE.BoxGeometry(...size), position, rotation)
  }

  rounded(mat: K, size: V3, position: V3, radius = 0.03, rotation?: V3) {
    this.add(mat, new RoundedBoxGeometry(size[0], size[1], size[2], 2, radius), position, rotation)
  }

  cylinder(mat: K, top: number, bottom: number, height: number, position: V3, segments = 16, rotation?: V3) {
    this.add(mat, new THREE.CylinderGeometry(top, bottom, height, segments), position, rotation)
  }

  // İki nokta arasında silindir
  rod(mat: K, a: V3, b: V3, radius: number, segments = 8, endRadius = radius) {
    const from = new THREE.Vector3(...a)
    const dir = new THREE.Vector3(...b).sub(from)
    const length = dir.length()
    const g = new THREE.CylinderGeometry(endRadius, radius, length, segments)
    g.translate(0, length / 2, 0)
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, dir.normalize()))
    this.add(mat, g, a)
  }

  sphere(mat: K, radius: number, position: V3, segments = 10) {
    this.add(mat, new THREE.SphereGeometry(radius, segments, Math.max(6, segments - 2)), position)
  }

  // Köşelerinde yuvarlak ek olan kırık çizgi (iletken, boru, korkuluk)
  path(mat: K, points: V3[], radius: number) {
    points.forEach((p, i) => {
      if (i > 0) this.rod(mat, points[i - 1], p, radius)
      this.sphere(mat, radius * 1.02, p, 8)
    })
  }

  build() {
    const result: { key: K; geometry: THREE.BufferGeometry }[] = []
    for (const [key, list] of this.buckets) {
      const geometry = mergeGeometries(list)
      list.forEach((g) => g.dispose())
      const tile = this.tiles[key]
      if (tile) worldUV(geometry, tile)
      result.push({ key, geometry })
    }
    return result
  }
}

// Baskın normal eksenine göre dünya koordinatlarından UV: doku her kutuda aynı ölçekte görünür
function worldUV(geometry: THREE.BufferGeometry, [tw, th]: [number, number]) {
  const p = geometry.getAttribute('position')
  const n = geometry.getAttribute('normal')
  const uv = geometry.getAttribute('uv')
  for (let i = 0; i < p.count; i++) {
    const ax = Math.abs(n.getX(i))
    const ay = Math.abs(n.getY(i))
    const az = Math.abs(n.getZ(i))
    if (ay > ax && ay > az) uv.setXY(i, p.getX(i) / tw, p.getZ(i) / th)
    else if (ax > az) uv.setXY(i, p.getZ(i) / tw, p.getY(i) / th)
    else uv.setXY(i, p.getX(i) / tw, p.getY(i) / th)
  }
}

/* ---------- Toprak kesiti ---------- */

// Pürüzlü toprak yüzü: alt bölünmüş düzlem, dışa doğru gürültüyle kabartılır; kenarlarda sıfıra iner
export function soilFace(width: number, height: number, seed: number) {
  const g = new THREE.PlaneGeometry(width, height, Math.round(width * 9), 12)
  const rand = seededRandom(seed)
  const p = g.getAttribute('position')
  const colors = new Float32Array(p.count * 3)
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i)
    const y = p.getY(i)
    const edge = Math.min(1, (width / 2 - Math.abs(x)) * 4, (height / 2 - Math.abs(y)) * 8)
    p.setZ(i, (rand() - 0.5) * 0.11 * Math.max(0, edge))
    // Üstte koyu bitkisel toprak, aşağı indikçe açılan tabakalar
    const depth = 0.5 - y / height + Math.sin(x * 1.7) * 0.05
    const tone = depth < 0.22 ? 0.62 : depth < 0.62 ? 1.08 : 0.82
    const jitter = 0.88 + rand() * 0.24
    colors.set([tone * jitter, tone * jitter * 0.97, tone * jitter * 0.93], i * 3)
  }
  g.setAttribute('color', new THREE.BufferAttribute(colors, 3))
  const uv = g.getAttribute('uv')
  for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) * width) / 3.2, (uv.getY(i) * height) / 1.6)
  g.computeVertexNormals()
  return g
}

/* ---------- Peyzaj ---------- */

export interface Instance {
  position: THREE.Vector3
  rotation: THREE.Euler
  scale: THREE.Vector3
  color: THREE.Color
}

export interface Plants {
  leaves: Instance[]
  petals: Instance[]
  blades: Instance[]
  stones: Instance[]
}

export type Rand = () => number

export const instance = (position: THREE.Vector3, rand: Rand, scale: number | V3, color: THREE.Color, tilt = Math.PI): Instance => ({
  position,
  rotation: new THREE.Euler((rand() - 0.5) * tilt * 2, rand() * Math.PI * 2, (rand() - 0.5) * tilt * 2),
  scale: typeof scale === 'number' ? new THREE.Vector3(scale, scale, scale) : new THREE.Vector3(...scale),
  color,
})

// Elipsoit hacmine dağılmış yaprak kümesi (dışa doğru yoğun)
export function leafCluster(out: Instance[], rand: Rand, center: V3, radius: V3, count: number, size: number, hue: number, sat: number, light: number) {
  for (let i = 0; i < count; i++) {
    const dir = new THREE.Vector3(rand() - 0.5, rand() - 0.5, rand() - 0.5).normalize()
    const r = Math.pow(rand(), 0.35)
    const p = new THREE.Vector3(center[0] + dir.x * radius[0] * r, center[1] + dir.y * radius[1] * r, center[2] + dir.z * radius[2] * r)
    const l = light * (0.7 + rand() * 0.45 + dir.y * 0.25)
    const color = new THREE.Color().setHSL(hue + (rand() - 0.5) * 0.04, sat, l, THREE.SRGBColorSpace)
    out.push(instance(p, rand, size * (0.7 + rand() * 0.6), color))
  }
}

export function oliveTree(b: PlantBuilder, plants: Plants, rand: Rand, x: number, y: number, z: number, s: number) {
  const fork: V3 = [x + 0.04 * s, y + 0.65 * s, z - 0.03 * s]
  b.rod('bark', [x, y, z], fork, 0.1 * s, 9, 0.065 * s)
  const crowns: V3[] = [
    [0, 1.55, 0],
    [-0.42, 1.22, 0.12],
    [0.4, 1.28, -0.16],
    [0.14, 1.12, 0.4],
    [-0.12, 1.3, -0.42],
    [0.22, 1.72, 0.18],
  ]
  for (const [dx, dy, dz] of crowns) {
    const c: V3 = [x + dx * s, y + dy * s, z + dz * s]
    const bend: V3 = [(fork[0] + c[0]) / 2 + (rand() - 0.5) * 0.15 * s, (fork[1] + c[1]) / 2, (fork[2] + c[2]) / 2 + (rand() - 0.5) * 0.15 * s]
    b.rod('bark', fork, bend, 0.048 * s, 7, 0.03 * s)
    b.rod('bark', bend, c, 0.03 * s, 6, 0.008 * s)
    leafCluster(plants.leaves, rand, c, [0.36 * s, 0.28 * s, 0.36 * s], Math.round(OLIVE_LEAVES / crowns.length), 0.055 * s, 0.22, 0.2, 0.36)
  }
}

export function pottedShrub(b: PlantBuilder, plants: Plants, rand: Rand, x: number, z: number, s: number, y = 0) {
  const profile = [[0, 0], [0.17, 0], [0.19, 0.03], [0.25, 0.42], [0.27, 0.44], [0.27, 0.48], [0.22, 0.48], [0.21, 0.43], [0, 0.43]]
  b.add('pot', new THREE.LatheGeometry(profile.map(([r, h]) => new THREE.Vector2(r * s, h * s)), 24), [x, y, z])
  b.cylinder('earth', 0.21 * s, 0.21 * s, 0.02, [x, y + 0.435 * s, z], 20)
  b.rod('bark', [x, y + 0.43 * s, z], [x, y + 0.75 * s, z], 0.028 * s)
  b.sphere('earth', 0.12 * s, [x, y + 0.92 * s, z], 10)
  leafCluster(plants.leaves, rand, [x, y + 0.93 * s, z], [0.32 * s, 0.3 * s, 0.32 * s], 800, 0.05 * s, 0.27, 0.42, 0.25)
}

export function flowers(plants: Plants, rand: Rand, x: number, y: number, z: number, r: number) {
  leafCluster(plants.leaves, rand, [x, y + 0.08, z], [r, 0.14, r], 260, 0.045, 0.28, 0.45, 0.27)
  for (let i = 0; i < 90; i++) {
    const a = rand() * Math.PI * 2
    const d = Math.sqrt(rand())
    const p = new THREE.Vector3(x + Math.cos(a) * d * r, y + 0.12 + (1 - d * d) * 0.14 + rand() * 0.04, z + Math.sin(a) * d * r)
    const color = new THREE.Color().setHSL(0.9 + rand() * 0.07, 0.6, 0.55 + rand() * 0.25, THREE.SRGBColorSpace)
    plants.petals.push(instance(p, rand, 0.026 + rand() * 0.018, color, 0.6))
  }
}

export function grassTuft(plants: Plants, rand: Rand, x: number, y: number, z: number, s: number) {
  for (let i = 0; i < 90; i++) {
    const p = new THREE.Vector3(x + (rand() - 0.5) * 0.18 * s, y, z + (rand() - 0.5) * 0.18 * s)
    const color = new THREE.Color().setHSL(0.11 + rand() * 0.1, 0.4, 0.38 + rand() * 0.22, THREE.SRGBColorSpace)
    plants.blades.push(instance(p, rand, [s, s * (0.25 + rand() * 0.3), s], color, 0.75))
  }
}

function instancedMesh(geometry: THREE.BufferGeometry, material: THREE.Material, list: Instance[]) {
  const mesh = new THREE.InstancedMesh(geometry, material, list.length)
  const matrix = new THREE.Matrix4()
  const q = new THREE.Quaternion()
  list.forEach((it, i) => {
    mesh.setMatrixAt(i, matrix.compose(it.position, q.setFromEuler(it.rotation), it.scale))
    mesh.setColorAt(i, it.color)
  })
  mesh.castShadow = true
  mesh.receiveShadow = true
  mesh.computeBoundingSphere()
  return mesh
}

export function createPlantMeshes(plants: Plants) {
  // Sivri uçlu yaprak (birim boy)
  const leafShape = new THREE.Shape()
  leafShape.moveTo(-1, 0)
  leafShape.quadraticCurveTo(0, 0.55, 1, 0)
  leafShape.quadraticCurveTo(0, -0.55, -1, 0)
  const leaf = new THREE.ShapeGeometry(leafShape, 3)
  const petal = new THREE.CircleGeometry(1, 5).rotateX(-Math.PI / 2)
  const blade = new THREE.ConeGeometry(0.012, 1, 3).translate(0, 0.5, 0)
  const stone = new THREE.DodecahedronGeometry(1, 0)
  const foliage = () => new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 0.65 })

  return [
    instancedMesh(leaf, foliage(), plants.leaves),
    instancedMesh(petal, foliage(), plants.petals),
    instancedMesh(blade, foliage(), plants.blades),
    instancedMesh(stone, new THREE.MeshStandardMaterial({ roughness: 0.95, flatShading: true }), plants.stones),
  ]
}

