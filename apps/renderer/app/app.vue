<script setup lang="ts">
import { zh_cn } from '@nuxt/ui/locale'

useSubscription()
</script>

<template>
  <UApp :locale="zh_cn" :toaster="{ position: 'bottom-center' }">
    <NuxtPage />
    <SettingsModal />
  </UApp>
</template>
