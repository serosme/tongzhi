import type { Settings } from '#shared/settings/schema'
import { defaults } from '#shared/settings/schema'

/** 退避上限：worker 长时间不可用时不要一直拉长间隔 */
const MAX_DELAY = 30_000
/** 心跳间隔：低于常见 NAT/防火墙 30–60s 的空闲回收阈值 */
const HEARTBEAT_MS = 25_000
/** 发 ping 后多久收不到任何帧就判定假死 */
const PONG_TIMEOUT_MS = 10_000

/** 渲染进程持有 Worker 连接：订阅走 WebSocket，发送走 HTTP。 */
export function useSubscription() {
  const { $api } = useNuxtApp()
  const revision = useState('settings:revision', () => 0)

  const settings = ref<Settings>(defaults())
  const topic = computed(() => settings.value.worker.topic)
  const sending = ref(false)

  let socket: WebSocket | null = null
  let timer: ReturnType<typeof setTimeout> | undefined
  let heartbeat: ReturnType<typeof setInterval> | undefined
  let pongTimer: ReturnType<typeof setTimeout> | undefined
  let retry = 0
  let currentUrl = ''
  let disposed = false

  function clearHeartbeat() {
    clearInterval(heartbeat)
    clearTimeout(pongTimer)
    heartbeat = undefined
    pongTimer = undefined
  }

  function disconnect() {
    clearTimeout(timer)
    clearHeartbeat()
    const previous = socket
    socket = null
    currentUrl = ''
    previous?.close()
  }

  function connect() {
    if (disposed)
      return

    const { server, token } = settings.value.worker
    if (!server || !token) {
      disconnect()
      return
    }

    const url = `${server.replace(/^http/, 'ws')}/topics/${encodeURIComponent(topic.value)}/ws?token=${encodeURIComponent(token)}`
    // 同一目标已经在连或已连上，就别再开一条（watch 可能一次触发多次）
    if (url === currentUrl && socket && socket.readyState <= WebSocket.OPEN)
      return

    if (url !== currentUrl)
      retry = 0

    disconnect()
    currentUrl = url

    const ws = new WebSocket(url)
    socket = ws

    ws.onopen = () => {
      if (socket !== ws) {
        ws.close()
        return
      }

      retry = 0

      // 运行时直接回 pong，不唤醒实例不计费，所以放心发
      heartbeat = setInterval(() => {
        if (socket !== ws || ws.readyState !== WebSocket.OPEN)
          return

        ws.send('ping')
        clearTimeout(pongTimer)
        pongTimer = setTimeout(() => {
          if (socket === ws)
            ws.close()
        }, PONG_TIMEOUT_MS)
      }, HEARTBEAT_MS)
    }

    ws.onmessage = (event) => {
      // 任何一帧（含 pong）都算存活
      clearTimeout(pongTimer)
      pongTimer = undefined

      const data = String(event.data)
      if (data === 'pong')
        return

      try {
        const { message } = JSON.parse(data)
        if (typeof message === 'string')
          window.electronAPI.notify({ title: topic.value, body: message })
      }
      catch {}
    }

    // 握手失败或中途出错都收敛到 close，由 onclose 统一重连
    ws.onerror = () => {
      if (socket === ws)
        ws.close()
    }

    ws.onclose = () => {
      // 换连接时 socket 已指向新实例，这类关闭不重连
      if (socket !== ws)
        return

      clearHeartbeat()
      socket = null
      const delay = Math.min(MAX_DELAY, 1000 * 2 ** retry) * (0.8 + Math.random() * 0.4)
      retry++
      timer = setTimeout(connect, delay)
    }
  }

  async function loadSettings() {
    try {
      settings.value = await $api<Settings>('/api/settings')
    }
    catch {}
  }

  async function send(message: string) {
    if (!message || sending.value)
      return false

    sending.value = true
    try {
      const { server, token } = settings.value.worker
      const { delivered } = await $api<{ delivered: number }>(`/topics/${encodeURIComponent(topic.value)}/messages`, {
        baseURL: server,
        method: 'POST',
        headers: { authorization: `Bearer ${token}` },
        body: { message },
      })
      useToast().add({ title: '已发送', description: `delivered=${delivered}` })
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

  onMounted(async () => {
    await loadSettings()
    connect()
  })

  watch(revision, async () => {
    await loadSettings()
    connect()
  })

  onBeforeUnmount(() => {
    disposed = true
    disconnect()
  })

  return { send }
}
