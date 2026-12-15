import type { SettingsInput } from '#shared/settings/schema'

/** PUT /api/settings —— 全量覆盖，未修改的键不会出现在请求体里 */
export default defineEventHandler(async (event) => {
  const body = await readBody<SettingsInput>(event)

  await writeSettings(body)

  // 返回服务端当前实际持有的完整设置（含默认值），与 GET 同形
  return readSettings()
})
