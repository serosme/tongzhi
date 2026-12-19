import type { RequestListener } from 'node:http'
import type { Settings } from '../../renderer/shared/settings/schema.ts'
import { createServer } from 'node:http'
import { join } from 'node:path'
import process from 'node:process'
import { setTimeout as delay } from 'node:timers/promises'
import { pathToFileURL } from 'node:url'
import { app } from 'electron'

const APP_HOST = 'localhost'
const APP_PORT = 2072
export const APP_URL = `http://${APP_HOST}:${APP_PORT}`

async function getSettings(): Promise<Settings> {
  const deadline = Date.now() + 30_000
  while (true) {
    let response: Response | undefined
    try {
      response = await fetch(`${APP_URL}/api/settings`)
    }
    catch (error) {
      if (app.isPackaged || Date.now() >= deadline)
        throw error
    }
    // Nuxt 在开发服务就绪前会先返回 503 启动页。
    if (!response || (!app.isPackaged && response.status === 503 && Date.now() < deadline)) {
      await delay(200)
      continue
    }
    if (!response.ok)
      throw new Error(`Failed to load settings (HTTP ${response.status})`)
    return await response.json() as Settings
  }
}

async function startNitroServer() {
  const entry = join(process.resourcesPath, '.output', 'server', 'index.mjs')
  const { listener } = await import(pathToFileURL(entry).href) as { listener: RequestListener }

  await new Promise<void>((resolve, reject) => {
    createServer(listener).once('error', reject).listen(APP_PORT, APP_HOST, resolve)
  })
}

export async function startServer(): Promise<Settings> {
  if (app.isPackaged)
    await startNitroServer()
  return getSettings()
}
