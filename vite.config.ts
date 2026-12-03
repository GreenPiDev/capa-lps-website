import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'
import { seoPagesPlugin } from './scripts/vite-seo-pages.ts'
import { apiDevPlugin } from './server/vite-api.ts'

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  // Yönetim paneli, blog ve istatistik API'si geliştirme sunucusunda da çalışır, ayarlarını `.env.local` dosyasından
  // okur. Yalnızca aşağıdaki önekli değişkenler sunucu tarafına aktarılır, istemci paketine girmez.
  Object.assign(process.env, loadEnv(mode, process.cwd(), ['ADMIN_', 'R2_', 'UPSTASH_', 'KV_', 'STATS_']))

  return {
    plugins: [react(), apiDevPlugin(), seoPagesPlugin()],
  }
})
