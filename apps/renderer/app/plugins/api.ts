// 全局请求实例：提示统一在这出。非 2xx 走 onResponseError，连不上服务走 onRequestError
export default defineNuxtPlugin((nuxtApp) => {
  function fail(description: string) {
    // toast 延迟到出错时才取：那时 UApp 已挂载，useToast 的 inject 才有上下文
    nuxtApp.runWithContext(() => {
      useToast().add({ title: '请求失败', description, color: 'error' })
    })
  }

  const $api = $fetch.create({
    onResponseError({ response }) {
      const body = response._data as { message?: unknown, error?: unknown } | undefined
      const detail = [body?.message, body?.error].find((value): value is string => typeof value === 'string' && value.trim().length > 0)
      fail(detail ?? `HTTP ${response.status}`)
    },
    onRequestError({ error }) {
      fail(error.message)
    },
  })

  return {
    provide: {
      api: $api,
    },
  }
})
