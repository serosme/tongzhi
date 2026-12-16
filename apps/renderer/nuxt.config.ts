import desktop from '../desktop/package.json'

export default defineNuxtConfig({
  compatibilityDate: '2026-10-05',

  /** 产品名只在 desktop/package.json 定义，也决定设置文件目录 */
  runtimeConfig: {
    appName: desktop.productName,
  },

  appConfig: {
    displayName: desktop.productName.charAt(0).toUpperCase() + desktop.productName.slice(1),
  },

  ssr: false,

  // node-listener 只导出 listener，端口由主进程传；serveStatic 必须自开，否则 _nuxt 静态资源 404
  nitro: {
    preset: 'node-listener',
    serveStatic: true,
  },

  ui: {
    fonts: false,
  },

  css: ['~/assets/css/main.css'],

  modules: ['@nuxt/ui'],

  devtools: {
    enabled: false,
  },
})
