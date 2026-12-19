<script setup lang="ts">
defineProps<{ title?: string }>()

const { displayName } = useAppConfig()
const settingsOpen = useSettingsOpen()
const api = window.electronAPI
</script>

<template>
  <header class="flex items-center gap-2 px-5 py-3 [app-region:drag] [&_button]:[app-region:no-drag]">
    <span class="mr-auto font-semibold tracking-wide">{{ title ?? displayName }}</span>
    <UButton icon="i-lucide-settings" color="neutral" variant="ghost" @click="settingsOpen = true" />
    <UButton icon="i-lucide-x" color="neutral" variant="ghost" @click="api.hideWindow()" />
  </header>
</template>
