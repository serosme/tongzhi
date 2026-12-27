import { DurableObject } from 'cloudflare:workers'

const HISTORY_SIZE = 100

export class TopicRoom extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env)
    this.sql = ctx.storage.sql
    this.sql.exec('CREATE TABLE IF NOT EXISTS inbox (id INTEGER PRIMARY KEY AUTOINCREMENT, message TEXT NOT NULL)')
  }

  async fetch() {
    const [client, server] = Object.values(new WebSocketPair())
    this.ctx.acceptWebSocket(server)
    return new Response(null, { status: 101, webSocket: client })
  }

  async recent() {
    return this.sql.exec('SELECT id,message FROM inbox ORDER BY id DESC LIMIT ?', HISTORY_SIZE).toArray()
  }

  async publish(message) {
    const record = this.ctx.storage.transactionSync(() => {
      const row = this.sql.exec('INSERT INTO inbox(message) VALUES (?) RETURNING id,message', message).one()
      this.sql.exec('DELETE FROM inbox WHERE id <= (SELECT id FROM inbox ORDER BY id DESC LIMIT 1 OFFSET ?)', HISTORY_SIZE)
      return row
    })
    const payload = JSON.stringify(record)
    for (const ws of this.ctx.getWebSockets()) {
      try {
        ws.send(payload)
      }
      catch {
        ws.close(1011, 'Delivery failed')
      }
    }
  }

  async webSocketClose(ws) {
    ws.close()
  }
}

export default {
  async fetch(request, env, ctx) {
    const { method } = request
    const url = new URL(request.url)
    if (!env.TOKEN || request.headers.get('Authorization') !== `Bearer ${env.TOKEN}`)
      return json({ error: 'unauthorized' }, 401)

    const room = ctx.exports.TopicRoom.get(ctx.exports.TopicRoom.idFromName('.'))
    const path = url.pathname
    if (method === 'GET' && path === '/ws') {
      if (request.headers.get('Upgrade') !== 'websocket')
        return json({ error: 'websocket upgrade required' }, 400)
      return room.fetch(request)
    }
    if (method === 'GET' && path === '/messages')
      return json({ messages: await room.recent() })
    if (method !== 'POST' || path !== '/messages')
      return json({ error: 'not found' }, 404)
    const body = await request.json().catch(() => null)
    if (typeof body?.message !== 'string' || !body.message)
      return json({ error: 'empty message' }, 400)
    await room.publish(body.message)
    return new Response(null, { status: 204 })
  },
}

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'content-type': 'application/json', 'cache-control': 'no-store' },
  })
}
