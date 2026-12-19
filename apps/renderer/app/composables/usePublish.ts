export function usePublish() {
  const { $api } = useNuxtApp()
  const toast = useToast()
  const settings = useSavedSettings()
  const sending = ref(false)

  async function send(message: string) {
    if (!message || sending.value)
      return false

    sending.value = true
    try {
      const { server, token, topic } = settings.value.worker
      const { delivered } = await $api<{ delivered: number }>(`/topics/${encodeURIComponent(topic)}/messages`, {
        baseURL: server,
        method: 'POST',
        headers: { authorization: `Bearer ${token}` },
        body: { message },
      })
      toast.add({ title: 'Sent', description: `Delivered: ${delivered}` })
      return true
    }
    catch {
      // 失败提示由 plugins/api.ts 统一弹出
      return false
    }
    finally {
      sending.value = false
    }
  }

  return { send, sending }
}
