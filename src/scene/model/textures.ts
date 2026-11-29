import * as THREE from 'three'

/*
  Bina sahnesinin dokuları: hepsi canvas ile kodda üretilir. Rastgelelik tohumlu olduğu için
  her açılışta aynı görüntü çıkar. Tekrarlayan dokuların dünya ölçüsü (bir karonun kaç birim kapladığı)
  LightningBuilding.tsx içindeki TILES tablosundadır.
*/

const ANISOTROPY = 8

export function seededRandom(seed: number) {
  let s = seed >>> 0
  return () => {
    s = (s + 0x6d2b79f5) >>> 0
    let t = s
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

type Draw = (ctx: CanvasRenderingContext2D, w: number, h: number, rand: () => number) => void

export function makeTexture(w: number, h: number, seed: number, draw: Draw, { color = true, repeat = true } = {}) {
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  draw(canvas.getContext('2d')!, w, h, seededRandom(seed))
  const texture = new THREE.CanvasTexture(canvas)
  if (color) texture.colorSpace = THREE.SRGBColorSpace
  if (repeat) texture.wrapS = texture.wrapT = THREE.RepeatWrapping
  texture.anisotropy = ANISOTROPY
  return texture
}

// Kenarlardan taşan lekeyi karşı kenarda da çizer: doku dikişsiz tekrarlanır
export function blob(ctx: CanvasRenderingContext2D, w: number, h: number, x: number, y: number, r: number, rgb: string, alpha: number) {
  for (const dx of [-w, 0, w]) {
    for (const dy of [-h, 0, h]) {
      const cx = x + dx
      const cy = y + dy
      if (cx + r < 0 || cx - r > w || cy + r < 0 || cy - r > h) continue
      const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, r)
      g.addColorStop(0, `rgba(${rgb},${alpha})`)
      g.addColorStop(1, `rgba(${rgb},0)`)
      ctx.fillStyle = g
      ctx.fillRect(cx - r, cy - r, r * 2, r * 2)
    }
  }
}

export function speckle(ctx: CanvasRenderingContext2D, w: number, h: number, rand: () => number, count: number, size: number, alpha: number) {
  for (let i = 0; i < count; i++) {
    const v = rand() > 0.5 ? 255 : 0
    ctx.fillStyle = `rgba(${v},${v},${v},${rand() * alpha})`
    const s = 0.5 + rand() * size
    ctx.fillRect(rand() * w, rand() * h, s, s)
  }
}

// Sandviç panel: yatay ek yerleri, ince mikro nervürler, panel panel hafif ton farkı
const PANEL_ROWS = 5
const PANEL_COLS = 2

function drawPanels(ctx: CanvasRenderingContext2D, w: number, h: number, rand: () => number, bump: boolean) {
  const rowH = h / PANEL_ROWS
  const colW = w / PANEL_COLS
  ctx.fillStyle = bump ? '#808080' : '#d2d5d8'
  ctx.fillRect(0, 0, w, h)

  for (let r = 0; r < PANEL_ROWS; r++) {
    for (let c = 0; c < PANEL_COLS; c++) {
      if (!bump) {
        const tone = rand()
        ctx.fillStyle = tone > 0.5 ? `rgba(255,255,255,${(tone - 0.5) * 0.14})` : `rgba(40,50,60,${(0.5 - tone) * 0.09})`
        ctx.fillRect(c * colW, r * rowH, colW, rowH)
      }
    }
    // Mikro nervürler
    for (let k = 1; k < 4; k++) {
      const y = r * rowH + (rowH * k) / 4
      ctx.fillStyle = bump ? '#727272' : 'rgba(60,65,75,0.09)'
      ctx.fillRect(0, y, w, 2)
      ctx.fillStyle = bump ? '#8c8c8c' : 'rgba(255,255,255,0.16)'
      ctx.fillRect(0, y + 2, w, 2)
    }
    // Yatay ek yeri
    ctx.fillStyle = bump ? '#202020' : 'rgba(45,50,60,0.5)'
    ctx.fillRect(0, r * rowH, w, 4)
    ctx.fillStyle = bump ? '#a8a8a8' : 'rgba(255,255,255,0.5)'
    ctx.fillRect(0, r * rowH + 4, w, 2)
  }
  // Düşey derzler ve vida başları
  for (let c = 0; c < PANEL_COLS; c++) {
    const x = c * colW
    ctx.fillStyle = bump ? '#303030' : 'rgba(45,50,60,0.38)'
    ctx.fillRect(x, 0, 3, h)
    for (let r = 0; r < PANEL_ROWS; r++) {
      for (const dy of [0.25, 0.75]) {
        ctx.fillStyle = bump ? '#b0b0b0' : 'rgba(70,75,85,0.5)'
        ctx.beginPath()
        ctx.arc(x + 12, (r + dy) * rowH, 2.2, 0, Math.PI * 2)
        ctx.fill()
      }
    }
  }
}

// Her iki bina modelinde de kullanılanlar
export function createCommonTextures() {
  // Toprak: iri-ufak topak, taş ve kök
  const soil = makeTexture(1024, 512, 4, (ctx, w, h, rand) => {
    ctx.fillStyle = '#6b4a33'
    ctx.fillRect(0, 0, w, h)
    for (let i = 0; i < 700; i++) {
      const tones = ['38,22,12', '135,95,62', '90,60,40', '25,14,8']
      blob(ctx, w, h, rand() * w, rand() * h, 6 + rand() * 46, tones[Math.floor(rand() * tones.length)], 0.5)
    }
    for (let i = 0; i < 2600; i++) {
      const x = rand() * w
      const y = rand() * h
      const r = 1 + Math.pow(rand(), 3) * 11
      const squash = 0.5 + rand() * 0.45
      const angle = rand() * Math.PI
      ctx.fillStyle = 'rgba(20,10,5,0.55)'
      ctx.beginPath()
      ctx.ellipse(x + 1.5, y + 2, r, r * squash, angle, 0, Math.PI * 2)
      ctx.fill()
      const l = 25 + rand() * 35
      ctx.fillStyle = `hsl(${22 + rand() * 16} ${18 + rand() * 25}% ${l}%)`
      ctx.beginPath()
      ctx.ellipse(x, y, r, r * squash, angle, 0, Math.PI * 2)
      ctx.fill()
    }
    speckle(ctx, w, h, rand, 22000, 2.2, 0.28)
  })

  // Duvar apliğinin cepheye düşen ışık konisi (toplamalı karışım için siyah zeminli)
  const wallGlow = makeTexture(
    256,
    256,
    6,
    (ctx, w, h) => {
      ctx.fillStyle = '#000'
      ctx.fillRect(0, 0, w, h)
      ctx.save()
      ctx.translate(w / 2, 0)
      ctx.scale(0.55, 1)
      const g = ctx.createRadialGradient(0, 0, 0, 0, 0, h * 0.95)
      g.addColorStop(0, 'rgba(255,220,165,1)')
      g.addColorStop(0.3, 'rgba(255,200,130,0.45)')
      g.addColorStop(1, 'rgba(255,190,110,0)')
      ctx.fillStyle = g
      ctx.fillRect(-w, 0, w * 2, h)
      ctx.restore()
    },
    { repeat: false },
  )

  // Zemin bloğunun altındaki yumuşak gölge
  const dropShadow = makeTexture(
    512,
    512,
    7,
    (ctx, w, h) => {
      // shadowBlur ile yumuşatma: şekil tuvalin dışında çizilir, yalnızca gölgesi içeri düşer
      ctx.shadowColor = 'rgba(20,26,36,1)'
      ctx.shadowBlur = 70
      ctx.shadowOffsetX = w * 2
      ctx.fillStyle = '#000'
      ctx.fillRect(-w * 2 + w * 0.17, h * 0.17, w * 0.66, h * 0.66)
    },
    { repeat: false },
  )

  return { soil, wallGlow, dropShadow }
}

export function createTextures() {
  const cladding = makeTexture(1024, 768, 1, (ctx, w, h, rand) => {
    drawPanels(ctx, w, h, rand, false)
    for (let i = 0; i < 60; i++) blob(ctx, w, h, rand() * w, rand() * h, 40 + rand() * 160, rand() > 0.5 ? '255,255,255' : '90,95,105', 0.045)
    speckle(ctx, w, h, rand, 5000, 1.4, 0.07)
  })
  const claddingBump = makeTexture(1024, 768, 1, (ctx, w, h, rand) => drawPanels(ctx, w, h, rand, true), { color: false })

  // Çatı membranı: koyu, mat; birkaç ek bindirme şeridi
  const roof = makeTexture(1024, 1024, 2, (ctx, w, h, rand) => {
    ctx.fillStyle = '#44484d'
    ctx.fillRect(0, 0, w, h)
    for (let i = 0; i < 260; i++) blob(ctx, w, h, rand() * w, rand() * h, 15 + rand() * 120, rand() > 0.55 ? '150,155,160' : '10,12,14', 0.09)
    speckle(ctx, w, h, rand, 26000, 2, 0.16)
    for (let i = 0; i < 4; i++) {
      const y = (i * h) / 4 + 30
      ctx.fillStyle = 'rgba(0,0,0,0.35)'
      ctx.fillRect(0, y, w, 3)
      ctx.fillStyle = 'rgba(255,255,255,0.09)'
      ctx.fillRect(0, y + 3, w, 10)
    }
  })

  // Beton saha: derzli plaklar, leke ve gözenek
  const concrete = makeTexture(1024, 1024, 3, (ctx, w, h, rand) => {
    ctx.fillStyle = '#b4b2ad'
    ctx.fillRect(0, 0, w, h)
    for (let i = 0; i < 4; i++) {
      for (let j = 0; j < 4; j++) {
        const t = rand()
        ctx.fillStyle = t > 0.5 ? `rgba(255,255,255,${(t - 0.5) * 0.16})` : `rgba(40,35,30,${(0.5 - t) * 0.12})`
        ctx.fillRect((i * w) / 4, (j * h) / 4, w / 4, h / 4)
      }
    }
    for (let i = 0; i < 320; i++) blob(ctx, w, h, rand() * w, rand() * h, 8 + rand() * 90, rand() > 0.5 ? '235,232,225' : '70,62,52', 0.09)
    speckle(ctx, w, h, rand, 30000, 1.8, 0.2)
    for (let i = 0; i < 4; i++) {
      ctx.fillStyle = 'rgba(55,50,45,0.55)'
      ctx.fillRect((i * w) / 4, 0, 3, h)
      ctx.fillRect(0, (i * h) / 4, w, 3)
      ctx.fillStyle = 'rgba(255,255,255,0.28)'
      ctx.fillRect((i * w) / 4 + 3, 0, 2, h)
      ctx.fillRect(0, (i * h) / 4 + 3, w, 2)
    }
  })

  // Ahşap lamel damarı (düşey)
  const wood = makeTexture(256, 1024, 5, (ctx, w, h, rand) => {
    ctx.fillStyle = '#9a5f33'
    ctx.fillRect(0, 0, w, h)
    for (let i = 0; i < 220; i++) {
      const x = rand() * w
      ctx.strokeStyle = rand() > 0.45 ? `rgba(55,25,8,${0.15 + rand() * 0.35})` : `rgba(225,165,105,${0.1 + rand() * 0.2})`
      ctx.lineWidth = 0.5 + rand() * 2.5
      const amp = 2 + rand() * 7
      const phase = rand() * Math.PI * 2
      const waves = 1 + Math.floor(rand() * 3)
      ctx.beginPath()
      for (let y = 0; y <= h; y += 16) {
        const px = x + Math.sin((y / h) * Math.PI * 2 * waves + phase) * amp
        if (y === 0) ctx.moveTo(px, y)
        else ctx.lineTo(px, y)
      }
      ctx.stroke()
    }
  })

  return { ...createCommonTextures(), cladding, claddingBump, roof, concrete, wood }
}

export type BuildingTextures = ReturnType<typeof createTextures>

