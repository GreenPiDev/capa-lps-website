import { blob, createCommonTextures, makeTexture, speckle } from './textures'

/*
  Villa modelinin dokuları (hepsi canvas ile kodda). Tekrarlayan dokuların dünya ölçüsü
  VillaModel.tsx içindeki TILES tablosundadır.
*/

export function createHouseTextures() {
  // Kesme taş duvar: sıra yüksekliği sabit, taş boyları ve tonları değişken, açık harçlı
  const stone = makeTexture(1024, 1024, 21, (ctx, w, h, rand) => {
    ctx.fillStyle = '#b9aa92'
    ctx.fillRect(0, 0, w, h)
    const rows = 12
    const rowH = h / rows
    for (let r = 0; r < rows; r++) {
      const start = rand() * w
      let used = 0
      while (used < w) {
        let len = 80 + rand() * 170
        if (w - used - len < 70) len = w - used
        const x = (start + used) % w
        const tone = `hsl(${32 + rand() * 10} ${18 + rand() * 18}% ${68 + rand() * 17}%)`
        // Dikişi aşan taş karşı kenarda da çizilir
        for (const dx of [0, -w]) {
          ctx.fillStyle = tone
          ctx.beginPath()
          ctx.roundRect(x + dx + 3, r * rowH + 3, len - 6, rowH - 6, 7)
          ctx.fill()
          ctx.fillStyle = 'rgba(70,52,30,0.28)'
          ctx.fillRect(x + dx + 6, (r + 1) * rowH - 7, len - 12, 4)
          ctx.fillStyle = 'rgba(255,250,235,0.45)'
          ctx.fillRect(x + dx + 6, r * rowH + 4, len - 12, 3)
        }
        used += len
      }
    }
    for (let i = 0; i < 900; i++) blob(ctx, w, h, rand() * w, rand() * h, 4 + rand() * 34, rand() > 0.5 ? '255,248,232' : '105,82,55', 0.12)
    speckle(ctx, w, h, rand, 34000, 2.2, 0.2)
  })

  // Beyaz sıva
  const plaster = makeTexture(512, 512, 22, (ctx, w, h, rand) => {
    ctx.fillStyle = '#eeebe4'
    ctx.fillRect(0, 0, w, h)
    for (let i = 0; i < 90; i++) blob(ctx, w, h, rand() * w, rand() * h, 20 + rand() * 110, rand() > 0.5 ? '255,255,255' : '150,138,118', 0.05)
    speckle(ctx, w, h, rand, 12000, 1.6, 0.08)
  })

  // Düşey ahşap kaplama: dar tahtalar, derz gölgeleri ve damar
  const timber = makeTexture(512, 1024, 23, (ctx, w, h, rand) => {
    const boards = 10
    const bw = w / boards
    for (let i = 0; i < boards; i++) {
      ctx.fillStyle = `hsl(${19 + rand() * 8} ${42 + rand() * 14}% ${23 + rand() * 12}%)`
      ctx.fillRect(i * bw, 0, bw, h)
      for (let k = 0; k < 26; k++) {
        const x = i * bw + 4 + rand() * (bw - 8)
        ctx.strokeStyle = rand() > 0.45 ? `rgba(30,12,3,${0.15 + rand() * 0.35})` : `rgba(215,145,90,${0.08 + rand() * 0.18})`
        ctx.lineWidth = 0.5 + rand() * 2
        const phase = rand() * Math.PI * 2
        ctx.beginPath()
        for (let y = 0; y <= h; y += 24) ctx.lineTo(x + Math.sin((y / h) * Math.PI * 4 + phase) * 2.5, y)
        ctx.stroke()
      }
      ctx.fillStyle = 'rgba(8,3,0,0.75)'
      ctx.fillRect(i * bw, 0, 5, h)
      ctx.fillStyle = 'rgba(240,180,125,0.25)'
      ctx.fillRect(i * bw + 5, 0, 2, h)
    }
  })

  // Büyük format dış mekân karosu
  const paving = makeTexture(1024, 1024, 24, (ctx, w, h, rand) => {
    ctx.fillStyle = '#bcb6ad'
    ctx.fillRect(0, 0, w, h)
    for (let i = 0; i < 4; i++) {
      for (let j = 0; j < 4; j++) {
        const t = rand()
        ctx.fillStyle = t > 0.5 ? `rgba(255,250,240,${(t - 0.5) * 0.3})` : `rgba(60,50,40,${(0.5 - t) * 0.2})`
        ctx.fillRect((i * w) / 4, (j * h) / 4, w / 4, h / 4)
      }
    }
    for (let i = 0; i < 500; i++) blob(ctx, w, h, rand() * w, rand() * h, 6 + rand() * 70, rand() > 0.5 ? '240,234,222' : '85,74,60', 0.1)
    speckle(ctx, w, h, rand, 30000, 2, 0.2)
    for (let i = 0; i < 4; i++) {
      ctx.fillStyle = 'rgba(55,46,36,0.6)'
      ctx.fillRect((i * w) / 4, 0, 4, h)
      ctx.fillRect(0, (i * h) / 4, w, 4)
    }
  })

  // Çim zemini (üstüne ayrıca tek tek ot yaprakları dikilir)
  const grass = makeTexture(512, 512, 25, (ctx, w, h, rand) => {
    ctx.fillStyle = '#4b6a25'
    ctx.fillRect(0, 0, w, h)
    for (let i = 0; i < 220; i++) blob(ctx, w, h, rand() * w, rand() * h, 10 + rand() * 60, rand() > 0.5 ? '120,150,50' : '30,48,14', 0.3)
    for (let i = 0; i < 9000; i++) {
      const x = rand() * w
      const y = rand() * h
      ctx.strokeStyle = `hsl(${70 + rand() * 35} ${40 + rand() * 25}% ${18 + rand() * 32}%)`
      ctx.lineWidth = 1
      ctx.beginPath()
      ctx.moveTo(x, y)
      ctx.lineTo(x + (rand() - 0.5) * 5, y - 3 - rand() * 6)
      ctx.stroke()
    }
  })

  // Pencerelerin arkasında görünen sıcak iç mekân: perde, sarkıt lamba, mobilya silueti
  const interior = makeTexture(
    256,
    256,
    26,
    (ctx, w, h, rand) => {
      const g = ctx.createLinearGradient(0, 0, 0, h)
      g.addColorStop(0, '#6a4524')
      g.addColorStop(0.55, '#a8723c')
      g.addColorStop(1, '#2c1a0d')
      ctx.fillStyle = g
      ctx.fillRect(0, 0, w, h)
      blob(ctx, w, h, w * 0.55, h * 0.3, w * 0.42, '255,214,150', 0.75)
      ctx.fillStyle = 'rgba(35,20,10,0.75)'
      ctx.fillRect(w * 0.54, 0, 2, h * 0.24)
      ctx.fillStyle = '#ffe6bb'
      ctx.beginPath()
      ctx.ellipse(w * 0.55, h * 0.26, 18, 8, 0, 0, Math.PI * 2)
      ctx.fill()
      ctx.fillStyle = 'rgba(30,17,8,0.8)'
      ctx.fillRect(w * 0.28, h * 0.68, w * 0.45, h * 0.05)
      for (const x of [0.3, 0.42, 0.58, 0.7]) ctx.fillRect(w * x, h * 0.58, 12, h * 0.28)
      // İki yandaki tül perdeler
      for (const [from, to] of [[0, 0.22], [0.8, 1]]) {
        for (let x = from * w; x < to * w; x += 9) {
          ctx.fillStyle = `rgba(228,205,170,${0.55 + rand() * 0.35})`
          ctx.fillRect(x, 0, 6, h)
        }
      }
    },
    { repeat: false },
  )

  // Fotovoltaik panel: hücre ızgarası ve ince bara çizgileri
  const solar = makeTexture(
    256,
    512,
    27,
    (ctx, w, h, rand) => {
      ctx.fillStyle = '#c9d2de'
      ctx.fillRect(0, 0, w, h)
      const cols = 6
      const rows = 10
      for (let i = 0; i < cols; i++) {
        for (let j = 0; j < rows; j++) {
          ctx.fillStyle = `hsl(218 ${58 + rand() * 14}% ${17 + rand() * 8}%)`
          ctx.fillRect(6 + (i * (w - 12)) / cols + 1, 6 + (j * (h - 12)) / rows + 1, (w - 12) / cols - 2, (h - 12) / rows - 2)
        }
        for (const dx of [0.33, 0.67]) {
          ctx.fillStyle = 'rgba(190,205,230,0.35)'
          ctx.fillRect(6 + ((i + dx) * (w - 12)) / cols, 6, 1, h - 12)
        }
      }
    },
    { repeat: false },
  )

  return { ...createCommonTextures(), stone, plaster, timber, paving, grass, interior, solar }
}

export type HouseTextures = ReturnType<typeof createHouseTextures>
