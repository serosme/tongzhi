import type { NotifyPayload, OpenWindowPayload } from '../../renderer/shared/ipc.ts'
import { BrowserWindow, ipcMain, Notification } from 'electron'
import { openWindow } from '../windows/index.ts'

export function registerIpcHandlers() {
  ipcMain.handle('window:hide', event => BrowserWindow.fromWebContents(event.sender)?.hide())

  // 不能把 BrowserWindow 返回给 invoke：无法结构化克隆
  ipcMain.handle('window:open', (_event, payload: OpenWindowPayload) =>
    openWindow(payload.name, payload.path, payload.show))

  // 渲染进程只管触发，通知本体由主进程发
  ipcMain.on('notify:show', (_event, payload: NotifyPayload) => {
    if (Notification.isSupported())
      new Notification({ title: payload.title, body: payload.body }).show()
  })
}
