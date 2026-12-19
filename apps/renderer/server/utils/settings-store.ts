import type { Settings } from '#shared/settings/schema'
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises'
import { homedir } from 'node:os'
import { dirname, join } from 'node:path'
import { defaults } from '#shared/settings/schema'

const confPath = join(homedir(), '.config', useRuntimeConfig().appName, 'config.json')

export async function readSettings(): Promise<Settings> {
  try {
    return defaults(JSON.parse(await readFile(confPath, 'utf8')))
  }
  catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT')
      return defaults()
    throw error
  }
}

export async function writeSettings(values: Settings): Promise<void> {
  await mkdir(dirname(confPath), { recursive: true })
  const tmpPath = `${confPath}.tmp`
  await writeFile(tmpPath, `${JSON.stringify(values, null, 2)}\n`, 'utf8')
  await rename(tmpPath, confPath)
}
