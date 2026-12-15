import type { BrowserWindow, MenuItemConstructorOptions } from 'electron'
import path from 'node:path'
import process from 'node:process'
import { app, Menu, Tray } from 'electron'
import { getWindows, openMainWindow, showDevTools } from '../windows/index.ts'

let tray: Tray | undefined

/** 常驻托盘：开窗、窗口管理、重启与退出都由这里发起 */
export function createTray() {
  // 32×32，Electron 按 DPI 再缩到 16
  tray = new Tray(path.join(import.meta.dirname, '../assets/tray.png'))
  tray.setToolTip(app.getName())
  refresh()

  // 菜单里没有 Open，窗口被关掉后靠单击唤起
  tray.on('click', () => void openMainWindow())

  app.on('browser-window-created', (_event, win) => {
    win.on('closed', () => setImmediate(refresh))
    setImmediate(refresh)
  })

  app.on('will-quit', () => tray?.destroy())
}

function windowMenu(win: BrowserWindow): MenuItemConstructorOptions[] {
  return [
    {
      label: '显示',
      click: () => {
        win.show()
        win.focus()
      },
    },
    {
      label: '开发者工具',
      click: () => showDevTools(win),
    },
    { type: 'separator' },
    // destroy 绕过 close 事件里的隐藏逻辑
    {
      label: '关闭',
      click: () => win.destroy(),
    },
  ]
}

// --relaunch 让新进程跳过单实例检查；先滤掉旧的，避免反复重启叠加
function relaunch() {
  const args = process.argv.slice(1).filter(arg => arg !== '--relaunch')
  args.push('--relaunch')

  app.relaunch({ args })
  app.quit()
}

/** 每个窗口一个子菜单 + 进程级操作 */
function refresh() {
  // will-quit 之后延后的 refresh 可能仍在排队，不能再碰托盘
  if (!tray || tray.isDestroyed())
    return

  const windows = getWindows()

  tray.setContextMenu(Menu.buildFromTemplate([
    ...windows.map(({ name, win }) => ({
      label: name,
      submenu: windowMenu(win),
    })),
    ...(windows.length
      ? [
          { type: 'separator' } satisfies MenuItemConstructorOptions,
        ]
      : []),
    { label: '重启', click: relaunch },
    {
      label: '退出',
      click: () => app.quit(),
    },
  ]))
}
