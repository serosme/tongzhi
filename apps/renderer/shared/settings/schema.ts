// 设置的唯一真源：顶层属性 = 一张卡片，第二层 = 一行字段；字段只认 type/title/description/default
const settingsSchema = {
  type: 'object',
  properties: {
    general: {
      type: 'object',
      title: '常规',
      description: '常用的基础设置',
      properties: {
        silentStart: {
          type: 'boolean',
          title: '静默启动',
          description: '启动时隐藏主窗口，仅在系统托盘保留图标',
          default: false,
        },
      },
    },
    worker: {
      type: 'object',
      title: '通知服务',
      description: 'tongzhi Worker 的连接配置',
      properties: {
        server: {
          type: 'string',
          title: '服务地址',
          description: 'Worker 的 HTTP 地址，订阅与发送都用它',
          default: 'http://127.0.0.1:8787',
        },
        topic: {
          type: 'string',
          title: '主题',
          description: '订阅与发送使用的主题',
          default: 'demo',
        },
        token: {
          type: 'string',
          title: '令牌',
          description: '与 Worker 的 TOKEN 一致，走 Authorization: Bearer',
          default: '',
        },
      },
    },
  },
} as const

/** 字段 schema → TS 类型，只覆盖渲染层支持的三种 */
type FieldOf<S> = S extends { type: 'boolean' } ? boolean
  : S extends { type: 'string' } ? string
    : S extends { type: 'array' } ? string[]
      : never

type Groups = typeof settingsSchema.properties

/** 磁盘与请求体上的设置：稀疏，只含用户改过的字段 */
export type SettingsInput = {
  [K in keyof Groups]?: {
    [F in keyof Groups[K]['properties']]?: FieldOf<Groups[K]['properties'][F]>
  }
}

/** 读取层返回的设置：默认值已补齐，每个字段都有值 */
export type Settings = {
  [K in keyof Groups]: {
    [F in keyof Groups[K]['properties']]: FieldOf<Groups[K]['properties'][F]>
  }
}

/** 遍历用的分组结构，defaults() 与设置页渲染共用 */
export const schemaGroups = settingsSchema.properties as Record<string, {
  title?: string
  description?: string
  properties: Record<string, {
    type: string
    title?: string
    description?: string
    default: unknown
  }>
}>

export function defaults(): Settings {
  return Object.fromEntries(
    Object.entries(schemaGroups).map(([groupKey, group]) => [
      groupKey,
      Object.fromEntries(Object.entries(group.properties).map(([fieldKey, field]) => [fieldKey, field.default])),
    ]),
  ) as Settings
}

// 读设置的唯一出口：用默认值补齐缺失字段，磁盘上多出来的分组/字段原样保留
export function withDefaults(values: SettingsInput): Settings {
  const merged: Record<string, any> = { ...values }

  for (const [groupKey, groupDefaults] of Object.entries(defaults())) {
    merged[groupKey] = {
      ...groupDefaults,
      ...(values as Record<string, any>)[groupKey],
    }
  }

  return merged as Settings
}

// withDefaults 的逆操作：磁盘上只留真正的自定义，旧默认值不会挡住将来的新默认值
export function stripDefaults(values: SettingsInput): SettingsInput {
  const base = defaults() as Record<string, any>
  const custom: Record<string, Record<string, unknown>> = {}

  for (const [groupKey, group] of Object.entries(values as Record<string, any>)) {
    const fields = Object.entries<any>(group)
      .filter(([fieldKey, value]) => !isSame(value, base[groupKey]?.[fieldKey]))

    if (fields.length)
      custom[groupKey] = Object.fromEntries(fields)
  }

  return custom as SettingsInput
}

/** 字段值只有 boolean / number / string / string[]，JSON 比较就够 */
function isSame(a: unknown, b: unknown): boolean {
  return JSON.stringify(a) === JSON.stringify(b)
}
