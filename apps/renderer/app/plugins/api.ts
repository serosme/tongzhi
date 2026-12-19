export default defineNuxtPlugin((nuxtApp) => {
  function fail(description: string) {
    nuxtApp.runWithContext(() => {
      useToast().add({ title: 'Request failed', description, color: 'error' })
    })
  }

  const api = $fetch.create({
    onResponseError({ response }) {
      fail(response._data?.message || `HTTP ${response.status}`)
    },
    onRequestError({ error }) {
      fail(error.message)
    },
  })

  return {
    provide: { api },
  }
})
