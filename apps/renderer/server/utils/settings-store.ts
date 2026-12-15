import type { Settings, SettingsInput } from '#shared/settings/schema'
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises'
import { homedir } from 'node:os'
import { dirname, join } from 'node:path'
import { defaults, stripDefaults, withDefaults } from '#shared/settings/schema'

/** 设置文件的唯一位置：~/.config/<产品名>/config.json */
const confPath = join(homedir(), '.config', useRuntimeConfig().appName, 'config.json')

/** 文件不存在（首次运行）或 JSON 损坏就用全默认值 */
export async function readSettings(): Promise<Settings> {
  try {
    return withDefaults(JSON.parse(await readFile(confPath, 'utf8')))
  }
  catch {
    return defaults()
  }
}

/** 只落盘非默认值；先写临时文件再 rename，避免中断留下半截 JSON */
export async function writeSettings(values: SettingsInput): Promise<void> {
  await mkdir(dirname(confPath), { recursive: true })

  const tmpPath = `${confPath}.tmp`
  await writeFile(tmpPath, `${JSON.stringify(stripDefaults(values), null, 2)}\n`, 'utf8')
  await rename(tmpPath, confPath)
}
