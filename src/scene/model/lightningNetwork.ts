import * as THREE from 'three'

/*
  Yıldırımdan korunma tesisatının bağlantı ağı. Bina üretilirken çizilen her iletken parçası buraya da
  kaydedilir; yıldırım animasyonu akımın bir yakalama ucundan topraklamaya hangi yoldan ve ne zaman
  ulaştığını bu ağ üzerinde en kısa yol hesabıyla bulur.
*/

type Point = [number, number, number]

// Bir parçanın üzerinde sayılması için bir noktanın en fazla uzaklığı
const TOLERANCE = 0.035

export interface Electrode {
  position: THREE.Vector3 // halkaya bağlandığı nokta
  normal: THREE.Vector3 // göründüğü toprak yüzünün dışa bakan yönü
}

export interface Network {
  segments: { a: THREE.Vector3; b: THREE.Vector3; buried: boolean }[] // buried: zemin altındaki bağlantı
  joints: THREE.Vector3[] // parçaların ortasında kalan bağlantı noktaları (klemensler)
  terminals: THREE.Vector3[] // yakalama uçlarının tepeleri
  electrodes: Electrode[]
}

export const createNetwork = (): Network => ({ segments: [], joints: [], terminals: [], electrodes: [] })

export function addWire(network: Network, points: Point[], buried = false) {
  for (let i = 1; i < points.length; i++) {
    network.segments.push({ a: new THREE.Vector3(...points[i - 1]), b: new THREE.Vector3(...points[i]), buried })
  }
}

export interface Edge {
  a: THREE.Vector3
  b: THREE.Vector3
  distanceA: number // kaynaktan a ucuna akım yolu uzunluğu
  distanceB: number
  buried: boolean
}

// Parçaları bağlantı noktalarından böler ve her ucun kaynağa uzaklığını hesaplar (Dijkstra)
export function traceCurrent(network: Network, source: THREE.Vector3) {
  const nodes: THREE.Vector3[] = []
  const nodeIndex = (p: THREE.Vector3) => {
    const found = nodes.findIndex((n) => n.distanceTo(p) < TOLERANCE)
    return found >= 0 ? found : nodes.push(p.clone()) - 1
  }
  for (const s of network.segments) {
    nodeIndex(s.a)
    nodeIndex(s.b)
  }
  network.joints.forEach(nodeIndex)

  const links: { from: number; to: number; length: number; buried: boolean }[] = []
  const line = new THREE.Line3()
  const closest = new THREE.Vector3()
  for (const s of network.segments) {
    line.set(s.a, s.b)
    const on = nodes
      .map((n, i) => ({ i, t: line.closestPointToPointParameter(n, true), gap: line.closestPointToPoint(n, true, closest).distanceTo(n) }))
      .filter((c) => c.gap < TOLERANCE)
      .sort((p, q) => p.t - q.t)
    for (let k = 1; k < on.length; k++) {
      const from = on[k - 1].i
      const to = on[k].i
      links.push({ from, to, length: nodes[from].distanceTo(nodes[to]), buried: s.buried })
    }
  }

  const neighbors: [number, number][][] = nodes.map(() => [])
  for (const l of links) {
    neighbors[l.from].push([l.to, l.length])
    neighbors[l.to].push([l.from, l.length])
  }
  const distance: number[] = nodes.map(() => Infinity)
  const done = new Set<number>()
  distance[nodeIndex(source)] = 0
  while (done.size < nodes.length) {
    let current = -1
    for (let i = 0; i < nodes.length; i++) {
      if (!done.has(i) && (current < 0 || distance[i] < distance[current])) current = i
    }
    if (!Number.isFinite(distance[current])) break // kalanlar bağlantısız
    done.add(current)
    for (const [next, length] of neighbors[current]) distance[next] = Math.min(distance[next], distance[current] + length)
  }

  const edges: Edge[] = links
    .filter((l) => Number.isFinite(distance[l.from]) && l.length > 0.001)
    .map((l) => ({ a: nodes[l.from], b: nodes[l.to], distanceA: distance[l.from], distanceB: distance[l.to], buried: l.buried }))
  const longest = Math.max(...distance.filter(Number.isFinite))
  const electrodeDistances = network.electrodes.map((e) => distance[nodeIndex(e.position)] ?? Infinity)

  return { edges, longest, electrodeDistances }
}
