import type { BrowserWindowConstructorOptions } from 'electron'
import { fileURLToPath } from 'node:url'
import { app, BrowserWindow } from 'electron'
import { APP_URL } from '../server/index.ts'

const windows = new Map<string, BrowserWindow>()

// 区分「关窗隐藏」与「退出时真关窗」
let quitting = false

const options: BrowserWindowConstructorOptions = {
  width: 1440,
  height: 900,
  titleBarStyle: 'hidden',
  icon: fileURLToPath(new URL('../assets/icon.ico', import.meta.url)),
  webPreferences: {
    preload: fileURLToPath(new URL('../preload.cjs', import.meta.url)),
    contextIsolation: true,
    nodeIntegration: false,
    // 窗口隐藏后仍要保持 WebSocket 与重连计时器，不能被后台降频。
    backgroundThrottling: false,
  },
}

app.on('before-quit', () => {
  quitting = true
})

// 关掉所有窗口不等于退出：这个应用靠托盘活着
app.on('window-all-closed', () => {})

/** 同名窗口已存在就聚焦，否则新建；name 同时是托盘菜单里的名字 */
export async function openWindow(name: string, path: string, show = true): Promise<void> {
  const existing = windows.get(name)
  if (existing) {
    if (show) {
      existing.show()
      existing.focus()
    }
    return
  }

  const win = new BrowserWindow({ ...options, title: name, show })

  win.on('close', (event) => {
    if (quitting)
      return
    event.preventDefault()
    win.hide()
  })

  win.on('closed', () => windows.delete(name))
  windows.set(name, win)

  await win.loadURL(new URL(path, APP_URL).href)
}

/** 主窗口；名字同时是托盘菜单里显示的名字 */
export function openMainWindow(show = true): Promise<void> {
  return openWindow('Notifications', '/', show)
}

/** 存活的窗口，顺序即创建顺序 */
export function getWindows() {
  return [...windows].map(([name, win]) => ({ name, win }))
}

export function showDevTools(win: BrowserWindow) {
  const { webContents } = win

  if (webContents.isDevToolsOpened()) {
    webContents.devToolsWebContents?.focus()
    return
  }

  webContents.openDevTools({ mode: 'detach' })
}
