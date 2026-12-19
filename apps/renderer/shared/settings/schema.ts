interface FieldTypes {
  boolean: boolean
  string: string
  array: string[]
}

type Field = {
  [K in keyof FieldTypes]: {
    type: K
    title: string
    default: FieldTypes[K]
  }
}[keyof FieldTypes]

interface Group {
  title: string
  fields: Record<string, Field>
}

const schema = {
  general: {
    title: 'General',
    fields: {
      silentStart: {
        type: 'boolean',
        title: 'Start Hidden',
        default: false,
      },
    },
  },
  worker: {
    title: 'Notification Service',
    fields: {
      server: {
        type: 'string',
        title: 'Server URL',
        default: 'http://127.0.0.1:8787',
      },
      topic: {
        type: 'string',
        title: 'Topic',
        default: 'demo',
      },
      token: {
        type: 'string',
        title: 'Token',
        default: '',
      },
    },
  },
} satisfies Record<string, Group>

type GroupValues<G extends Group> = {
  [F in keyof G['fields']]: FieldTypes[G['fields'][F]['type']]
}

type Groups = typeof schema
export type Settings = { [G in keyof Groups]: GroupValues<Groups[G]> }

// 表单按动态字段名渲染，业务代码仍使用精确的 Settings 类型。
export const settingsSchema: Record<keyof Settings, Group> = schema
export type SettingsDraft = Record<keyof Settings, Record<string, FieldTypes[keyof FieldTypes]>>

// 只读取当前 Schema 的字段，缺失时使用独立的默认值。
export function defaults(values: Record<string, Record<string, unknown>> = {}): Settings {
  return Object.fromEntries(
    Object.entries(schema).map(([key, group]) => [
      key,
      Object.fromEntries(Object.entries(group.fields).map(([name, field]) => [
        name,
        values[key]?.[name] ?? structuredClone(field.default),
      ])),
    ]),
  ) as Settings
}
