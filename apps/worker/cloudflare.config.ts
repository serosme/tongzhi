import { bindings, defineConfig, exports } from 'cf/config'

/**
 * 本地开发令牌从 .dev.vars 读取；线上用
 * `cf workers secrets update TOKEN --worker tongzhi-worker` 设置。
 * TOKEN 使用 32 位十六进制字符串。
 */

export default defineConfig({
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
      TOKEN: bindings.secret(),
    },
    exports: {
      TopicRoom: exports.durableObject({
        storage: 'sqlite',
      }),
    },
  },
})
