/** GET /api/settings —— 完整的设置对象，磁盘上没有的字段已用 schema 默认值补齐 */
export default defineEventHandler(() => readSettings())
