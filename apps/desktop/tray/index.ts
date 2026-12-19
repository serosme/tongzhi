import type { BrowserWindow, MenuItemConstructorOptions } from 'electron'
import path from 'node:path'
import { app, Menu, Tray } from 'electron'
import { getWindows, openMainWindow, showDevTools } from '../windows/index.ts'

let tray: Tray | undefined

/** 常驻托盘：开窗、窗口管理、重启与退出都由这里发起 */
export function createTray() {
  // 32×32，Electron 按 DPI 再缩到 16
  tray = new Tray(path.join(import.meta.dirname, '../assets/tray.png'))
  const name = app.getName()
  tray.setToolTip(name.charAt(0).toUpperCase() + name.slice(1))
  refresh()

  // 单击托盘唤起主窗口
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
      label: 'Show',
      click: () => {
        win.show()
        win.focus()
      },
    },
    {
      label: 'Hide',
      click: () => win.hide(),
    },
    {
      label: 'Developer Tools',
      click: () => showDevTools(win),
    },
    { type: 'separator' },
    // 绕过窗口 close 事件的隐藏逻辑，销毁窗口并停止该窗口的订阅。
    {
      label: 'Close',
      click: () => win.destroy(),
    },
  ]
}

function relaunch() {
  app.relaunch()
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
    { label: 'Restart', click: relaunch },
    {
      label: 'Quit',
      click: () => app.quit(),
    },
  ]))
}
