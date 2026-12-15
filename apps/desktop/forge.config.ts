import type { ForgeConfig } from '@electron-forge/shared-types'
import path from 'node:path'
import MakerZIP from '@electron-forge/maker-zip'

// extraResource 把 renderer 的 .output 拷到 <app>/resources/.output
const rendererOutput = path.resolve(import.meta.dirname, '../renderer/.output')

export default {
  packagerConfig: {
    executableName: 'tongzhi',
    appBundleId: 'com.tongzhi.app',
    win32metadata: {
      ProductName: 'tongzhi',
      FileDescription: 'tongzhi',
      CompanyName: 'tongzhi',
    },
    icon: path.resolve(import.meta.dirname, 'assets/icon.ico'),
    extraResource: [rendererOutput],
  },
  makers: [
    new MakerZIP({}, ['win32']),
  ],
} satisfies ForgeConfig
