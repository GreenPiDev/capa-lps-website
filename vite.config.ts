import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'
import { apiDevPlugin } from './server/vite-api.ts'

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  // Yönetim paneli ve blog API'si geliştirme sunucusunda da çalışır, ayarlarını `.env.local` dosyasından okur.
  // Yalnızca `ADMIN_` ve `R2_` önekli değişkenler sunucu tarafına aktarılır, istemci paketine girmez.
  Object.assign(process.env, loadEnv(mode, process.cwd(), ['ADMIN_', 'R2_']))

  return {
    plugins: [react(), apiDevPlugin()],
  }
})
