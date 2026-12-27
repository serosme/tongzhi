import { cloudflare } from '@cloudflare/vite-plugin'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [
    cloudflare(),
  ],
  server: {
    host: '127.0.0.1',
    port: 8787,
    // 手机使用固定端口连接，端口被占用时直接报错。
    strictPort: true,
    cors: false,
  },
})
