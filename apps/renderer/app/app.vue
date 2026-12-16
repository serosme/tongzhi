<script setup lang="ts">
import { zh_cn } from '@nuxt/ui/locale'

const settings = useSettings()
useSubscription()
</script>

<template>
  <UApp :locale="zh_cn" :toaster="{ position: 'bottom-center' }">
    <NuxtPage />
    <SettingsModal :settings="settings" />
    <AppCommandPalette />
  </UApp>
</template>
