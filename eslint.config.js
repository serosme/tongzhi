import antfu from '@antfu/eslint-config'

export default antfu({
  ignores: ['apps/android/build/**'],
  // WebSocketPair 由 Cloudflare Workers 运行时提供。
  languageOptions: {
    globals: {
      WebSocketPair: 'readonly',
    },
  },
})
