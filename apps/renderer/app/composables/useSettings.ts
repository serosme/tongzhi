import type { Settings } from '#shared/settings/schema'
import { defaults, schemaGroups } from '#shared/settings/schema'

/** 改动停止多久后落盘 */
const SAVE_DELAY = 500

// 分组 + 字段一次算完，模板里不再调函数；顺序与 schema 一致
const groups = Object.entries(schemaGroups).map(([groupKey, group]) => ({
  key: groupKey,
  title: group.title ?? groupKey,
  description: group.description,
  fields: Object.entries(group.properties).map(([fieldKey, field]) => ({
    key: fieldKey,
    title: field.title ?? fieldKey,
    description: field.description,
    type: field.type,
  })),
}))

/** 当前窗口共享的已保存设置，表单草稿不会提前生效。 */
export function useSavedSettings() {
  return useState<Settings>('settings:saved', defaults)
}

/** 当前窗口首次读取设置时为 true。 */
export function useSettingsLoading() {
  return useState('settings:loading', () => true)
}

/** 由根组件初始化一次，表单编辑独立的草稿。 */
export function useSettings() {
  const { $api } = useNuxtApp()
  const settings = useSavedSettings()
  const values = ref<Settings>(defaults())
  const loading = useSettingsLoading()

  // 服务端当前持有的内容快照，用来判断是否真的需要发请求
  let saved = JSON.stringify(values.value)
  let saving = false
  let timer: ReturnType<typeof setTimeout> | undefined

  /** 按 (分组, 字段) 读写；schema 推导的类型太精确，这里统一放宽 */
  function read(group: string, field: string) {
    return (values.value as any)[group][field]
  }

  function set(group: string, field: string, value: unknown) {
    values.value = {
      ...values.value,
      [group]: { ...(values.value as any)[group], [field]: value },
    }
  }

  function resetGroup(group: string) {
    values.value = {
      ...values.value,
      [group]: (defaults() as any)[group],
    }
  }

  onMounted(async () => {
    try {
      const data = await $api<Settings>('/api/settings')
      settings.value = data
      values.value = structuredClone(data)
      saved = JSON.stringify(data)
    }
    // 提示已由 plugins/api.ts 统一弹出，这里只需要把 loading 收尾
    catch {}
    finally {
      loading.value = false
    }
  })

  async function save() {
    if (saving)
      return

    saving = true
    try {
      // 保存期间又有改动就再存一轮；失败由拦截器提示，直接停
      let payload = JSON.stringify(values.value)
      while (payload !== saved) {
        settings.value = await $api<Settings>('/api/settings', {
          method: 'PUT',
          // body 必须是快照：传响应式代理会在序列化前被改动，和 saved 脱钩
          body: JSON.parse(payload),
        })
        saved = payload
        payload = JSON.stringify(values.value)
      }
    }
    catch {}
    finally {
      saving = false
    }
  }

  // values 每次都是整体替换，浅层 watch 就够
  watch(values, () => {
    clearTimeout(timer)
    if (JSON.stringify(values.value) !== saved)
      timer = setTimeout(() => void save(), SAVE_DELAY)
  })

  onScopeDispose(() => clearTimeout(timer))

  return {
    groups,
    loading,
    read,
    set,
    resetGroup,
  }
}
