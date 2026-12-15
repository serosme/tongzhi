import process from 'node:process'
import { app, dialog } from 'electron'
import { registerIpcHandlers } from './ipc/index.ts'
import { startServer } from './server/index.ts'
import { createTray } from './tray/index.ts'
import { openMainWindow } from './windows/index.ts'

// 重启时新老进程短暂共存，所以带 --relaunch 的那份跳过单实例检查
if (!process.argv.includes('--relaunch') && !app.requestSingleInstanceLock()) {
  app.quit()
}
else {
  app.on('second-instance', () => void openMainWindow())

  app.whenReady()
    .then(async () => {
      // 设置接口由渲染服务提供，必须先起服务
      const { general } = await startServer()
      registerIpcHandlers()
      createTray()

      await openMainWindow(!general.silentStart)
    })
    .catch((error) => {
      dialog.showErrorBox('启动失败', String(error))
      app.quit()
    })
}
