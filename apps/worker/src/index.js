import { DurableObject } from 'cloudflare:workers'

// 一个 topic 一个实例，负责广播。
export class TopicRoom extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env)
    // ping/pong 由运行时直接应答，不唤醒休眠实例、不计 Duration。
    this.ctx.setWebSocketAutoResponse(
      new WebSocketRequestResponsePair('ping', 'pong'),
    )
  }

  // 必须用 ctx.acceptWebSocket，否则实例无法休眠、一直计 Duration。
  async fetch() {
    const [client, server] = Object.values(new WebSocketPair())
    this.ctx.acceptWebSocket(server)
    return new Response(null, { status: 101, webSocket: client })
  }

  // 广播给所有在线连接，单条发送失败跳过。
  async broadcast(message) {
    let delivered = 0
    for (const ws of this.ctx.getWebSockets()) {
      try {
        ws.send(message)
        delivered++
      }
      catch {}
    }
    return delivered
  }

  // 客户端断开时要自己调一次 close()，完成关闭握手。
  async webSocketClose(ws) {
    ws.close()
  }
}

// 渲染进程（http://localhost:2072）跨源直连，所以放行任意来源；鉴权仍靠令牌。
const CORS = {
  'access-control-allow-origin': '*',
  'access-control-allow-headers': 'authorization, content-type',
  'access-control-allow-methods': 'POST, OPTIONS',
}

// POST /topics/:topic/messages 发布；GET /topics/:topic/ws 订阅(WebSocket)。
export default {
  async fetch(request, env, ctx) {
    // 预检请求不带令牌，必须在鉴权前放行。
    if (request.method === 'OPTIONS')
      return new Response(null, { status: 204, headers: CORS })

    const url = new URL(request.url)
    const route = matchRoute(request.method, url.pathname)

    if (!route)
      return json({ error: 'not found' }, 404)

    if (!authorized(request, env, url))
      return json({ error: 'unauthorized' }, 401)

    if (route.kind === 'subscribe') {
      // 订阅必须是带 WebSocket 升级头的 GET。
      if (request.headers.get('Upgrade') !== 'websocket')
        return json({ error: 'websocket upgrade required' }, 400)
      return topicStub(ctx.exports.TopicRoom, route.topic).fetch(request)
    }

    return publish(request, ctx.exports.TopicRoom, route.topic)
  },
}

// 返回 { kind: 'publish' | 'subscribe', topic }，无匹配返回 null。
function matchRoute(method, pathname) {
  const seg = pathname.split('/').filter(Boolean)

  if (seg.length !== 3 || seg[0] !== 'topics')
    return null

  const topic = safeDecode(seg[1])
  if (!topic)
    return null

  if (method === 'POST' && seg[2] === 'messages')
    return { kind: 'publish', topic }
  if (method === 'GET' && seg[2] === 'ws')
    return { kind: 'subscribe', topic }
  return null
}

async function publish(request, room, topic) {
  // body 只接受 JSON：{ "message": "..." }
  const body = await request.json().catch(() => ({}))
  const message = body?.message
  if (typeof message !== 'string' || !message)
    return json({ error: 'empty message' }, 400)

  // 统一包成 { message } 广播，订阅端只需读 message。
  const delivered = await topicStub(room, topic).broadcast(JSON.stringify({ message }))
  return json({ delivered })
}

// 令牌：Authorization 头，或 ?token=（浏览器 WebSocket 带不了自定义头）。
function authorized(request, env, url) {
  if (!env.TOKEN)
    return false // 未配置令牌则一律拒绝
  if (request.headers.get('Authorization') === `Bearer ${env.TOKEN}`)
    return true
  return url.searchParams.get('token') === env.TOKEN
}

// 同名 topic 映射到同一个 DO 实例。
function topicStub(room, topic) {
  return room.get(room.idFromName(topic))
}

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'content-type': 'application/json', ...CORS },
  })
}

// 非法编码返回 null，不抛异常。
function safeDecode(value) {
  try {
    return decodeURIComponent(value)
  }
  catch {
    return null
  }
}
