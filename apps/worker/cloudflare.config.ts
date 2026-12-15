import { bindings, defineConfig, exports } from 'cf/config'

/**
 * 本地开发令牌从 .dev.vars 读取；线上到 Cloudflare 页面为 Worker 设置
 * TOKEN 密钥（32 位十六进制字符串）。
 * TOKEN 只在开发模式声明：部署时不强制要求预先提供密钥，部署会保留已设置的密钥。
 */

export default defineConfig(({ mode }) => ({
  worker: {
    name: 'tongzhi-worker',
    compatibilityDate: '2026-04-07',
    entrypoint: 'src/index.js',
    workersDev: false,
    previewUrls: false,
    observability: {
      enabled: true,
      logs: {
        invocationLogs: true,
      },
      traces: {
        enabled: true,
      },
    },
    env: {
      TOKEN: mode === 'development'
        ? bindings.secret()
        : undefined,
    },
    exports: {
      TopicRoom: exports.durableObject({
        storage: 'sqlite',
      }),
    },
  },
}))
