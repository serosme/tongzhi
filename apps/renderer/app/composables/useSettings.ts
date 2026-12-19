import type { Settings, SettingsDraft } from '#shared/settings/schema'
import { defaults } from '#shared/settings/schema'

const SAVE_DELAY = 500

export function useSavedSettings() {
  return useState<Settings>('settings:saved', defaults)
}

export function useSettingsLoading() {
  return useState('settings:loading', () => true)
}

export function useSettingsOpen() {
  return useState('settings:open', () => false)
}

export function useSettings() {
  const { $api } = useNuxtApp()
  const settings = useSavedSettings()
  const values = ref<SettingsDraft>()
  const loading = useSettingsLoading()
  const settingsOpen = useSettingsOpen()
  const snapshot = computed(() => JSON.stringify(values.value))
  let saved: string | undefined
  let saving = false
  let timer: ReturnType<typeof setTimeout> | undefined

  onMounted(async () => {
    try {
      const data = await $api<Settings>('/api/settings', { retry: 0 })
      settings.value = data
      values.value = structuredClone(data)
      saved = snapshot.value
    }
    catch {}
    finally {
      loading.value = false
    }
  })

  async function save() {
    clearTimeout(timer)
    if (saving || !values.value)
      return

    saving = true
    try {
      while (snapshot.value !== saved) {
        const payload = snapshot.value
        settings.value = await $api<Settings>('/api/settings', {
          method: 'PUT',
          body: JSON.parse(payload),
        })
        saved = payload
      }
    }
    catch {}
    finally {
      saving = false
    }
  }

  watch(snapshot, (current) => {
    clearTimeout(timer)
    if (!saving && current !== saved)
      timer = setTimeout(save, SAVE_DELAY)
  })

  watch(settingsOpen, (open) => {
    if (!open)
      void save()
  })
  onScopeDispose(() => clearTimeout(timer))

  return { values, loading }
}
