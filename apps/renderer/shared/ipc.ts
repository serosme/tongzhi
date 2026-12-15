/** 渲染层 → 主进程的 IPC 契约；只能 type-only 引用，desktop 打包产物里没有 renderer */
export interface OpenWindowPayload {
  /** 窗口身份，同时是托盘菜单里显示的名字 */
  name: string
  path: string
  /** 新建时是否立即显示，默认 true */
  show?: boolean
}

/** 渲染进程只负责触发，通知由主进程弹出 */
export interface NotifyPayload {
  title: string
  body: string
}

/** preload 用 contextBridge 暴露给 window.electronAPI 的形态 */
export interface ElectronAPI {
  openWindow: (payload: OpenWindowPayload) => Promise<void>
  hideWindow: () => Promise<void>
  notify: (payload: NotifyPayload) => void
}
