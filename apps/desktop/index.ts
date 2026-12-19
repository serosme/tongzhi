import { app, dialog } from 'electron'
import { registerIpcHandlers } from './ipc/index.ts'
import { startServer } from './server/index.ts'
import { createTray } from './tray/index.ts'
import { openMainWindow } from './windows/index.ts'

if (!app.requestSingleInstanceLock()) {
  app.quit()
}
else {
  let ready = false
  let showRequested = false
  app.on('second-instance', () => {
    if (ready)
      void openMainWindow()
    else
      showRequested = true
  })

  app.whenReady()
    .then(async () => {
      // 设置接口由渲染服务提供，必须先起服务
      const { general } = await startServer()
      registerIpcHandlers()
      createTray()

      ready = true
      await openMainWindow(showRequested || !general.silentStart)
    })
    .catch((error) => {
      dialog.showErrorBox('Startup failed', String(error))
      app.quit()
    })
}
