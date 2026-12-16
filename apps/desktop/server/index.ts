import type { RequestListener } from 'node:http'
import type { Settings } from '../../renderer/shared/settings/schema.ts'
import { createServer } from 'node:http'
import { join } from 'node:path'
import process from 'node:process'
import { pathToFileURL } from 'node:url'
import { app } from 'electron'

const APP_HOST = 'localhost'
// 必须与 apps/renderer dev 脚本的 --port 一致
const APP_PORT = 2072
export const APP_URL = `http://${APP_HOST}:${APP_PORT}`

// 设置的真源在渲染端，主进程只按需取值
export async function getSettings(): Promise<Settings> {
  const response = await fetch(`${APP_URL}/api/settings`)

  if (!response.ok)
    throw new Error(`设置接口返回 HTTP ${response.status}`)

  return await response.json() as Settings
}

// 端口当实参传，不碰环境变量
async function startNitroServer() {
  const entry = join(process.resourcesPath, '.output', 'server', 'index.mjs')
  const { listener } = await import(pathToFileURL(entry).href) as { listener: RequestListener }

  // 端口被占时立刻 reject，不必盲等超时
  await new Promise<void>((resolve, reject) => {
    createServer(listener).once('error', reject).listen(APP_PORT, APP_HOST, resolve)
  })
}

// dev 下渲染服务是独立进程，只能轮询；能解析出 JSON 才算就绪
async function waitForDevServer(): Promise<Settings> {
  const deadline = Date.now() + 30_000
  while (Date.now() < deadline) {
    try {
      return await getSettings()
    }
    catch {
      // 还没起来，继续轮询
    }
    await new Promise(r => setTimeout(r, 200))
  }

  throw new Error(`渲染服务未就绪：${APP_URL}`)
}

/** 启动渲染服务，返回首屏要用的设置 */
export async function startServer(): Promise<Settings> {
  if (app.isPackaged) {
    await startNitroServer()
    return await getSettings()
  }

  return await waitForDevServer()
}
