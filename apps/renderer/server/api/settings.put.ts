import type { Settings } from '#shared/settings/schema'

export default defineEventHandler(async (event) => {
  const settings = await readBody<Settings>(event)
  await writeSettings(settings)
  return settings
})
