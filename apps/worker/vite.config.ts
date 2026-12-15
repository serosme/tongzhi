import { cloudflare } from '@cloudflare/vite-plugin'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [
    cloudflare(),
  ],
  server: {
    // 与渲染端默认的 Worker 地址保持一致，并避免端口被占时静默换端口
    host: '127.0.0.1',
    port: 8787,
    strictPort: true,
  },
})
