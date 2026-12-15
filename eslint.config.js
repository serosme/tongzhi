import antfu from '@antfu/eslint-config'

export default antfu({
  // Globals provided by the Cloudflare Workers runtime (no types in plain JS).
  languageOptions: {
    globals: {
      WebSocketPair: 'readonly',
      WebSocketRequestResponsePair: 'readonly',
    },
  },
})
