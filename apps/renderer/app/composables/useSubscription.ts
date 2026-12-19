/** 退避上限：worker 长时间不可用时不要一直拉长间隔 */
const MAX_DELAY = 30_000
/** 心跳间隔：低于常见 NAT/防火墙 30–60s 的空闲回收阈值 */
const HEARTBEAT_MS = 25_000
/** 发 ping 后多久收不到任何帧就判定假死 */
const PONG_TIMEOUT_MS = 10_000

/** 根组件持有唯一订阅，仅在已保存的连接参数变化时重连。 */
export function useSubscription() {
  const settings = useSavedSettings()
  const toast = useToast()

  let socket: WebSocket | null = null
  let timer: ReturnType<typeof setTimeout> | undefined
  let heartbeat: ReturnType<typeof setInterval> | undefined
  let pongTimer: ReturnType<typeof setTimeout> | undefined
  let retry = 0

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

    previous?.close()
  }

  function connect() {
    const { server, token, topic } = settings.value.worker
    let ws: WebSocket
    try {
      const url = new URL(server)
      url.protocol = url.protocol.replace(/^http/, 'ws')
      url.pathname = `${url.pathname.replace(/\/$/, '')}/topics/${encodeURIComponent(topic)}/ws`
      url.searchParams.set('token', token)
      ws = new WebSocket(url)
    }
    catch {
      toast.add({ title: 'Subscription failed. Check the server URL.', color: 'error' })
      return
    }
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
      if (socket !== ws)
        return

      // 任何一帧（含 pong）都算存活
      clearTimeout(pongTimer)
      pongTimer = undefined

      const data = String(event.data)
      if (data === 'pong')
        return

      try {
        const { message } = JSON.parse(data)
        if (typeof message === 'string')
          window.electronAPI.notify({ title: topic, body: message })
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

  watch([
    () => settings.value.worker.server,
    () => settings.value.worker.token,
    () => settings.value.worker.topic,
  ], ([server, token]) => {
    disconnect()
    retry = 0
    if (server && token)
      connect()
  }, { immediate: true })

  onBeforeUnmount(disconnect)
}
