import { bindings, defineConfig, exports } from 'cf/config'

export default defineConfig(({ mode }) => ({
  worker: {
    name: 'tongzhi-worker',
    compatibilityDate: '2026-04-07',
    entrypoint: 'src/index.js',
    workersDev: false,
    previewUrls: false,
    observability: {
      enabled: true,
      headSamplingRate: 1,
      redactQueryString: false,
      logs: {
        enabled: true,
        headSamplingRate: 1,
        invocationLogs: true,
        persist: true,
      },
      traces: {
        enabled: true,
        headSamplingRate: 1,
        persist: true,
      },
    },
    env: {
      // 本地从 .dev.vars 读取 TOKEN，线上使用 Cloudflare 中配置的同名密钥。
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
