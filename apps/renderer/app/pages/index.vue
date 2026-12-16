<script setup lang="ts">
const { displayName } = useAppConfig()
const api = window.electronAPI
const loading = useSettingsLoading()
const { send, sending } = usePublish()

const message = ref('')

async function submit() {
  const text = message.value
  if (await send(text) && message.value === text)
    message.value = ''
}
</script>

<template>
  <div class="grid min-h-screen grid-rows-[auto_1fr_3.5rem]">
    <header class="flex items-center gap-2 px-5 py-3 [app-region:drag]">
      <span class="mr-auto font-semibold tracking-wide">{{ displayName }}</span>
      <button aria-label="隐藏到托盘" class="size-8 rounded-md hover:bg-elevated [app-region:no-drag]" @click="api.hideWindow()">
        <svg viewBox="0 0 16 16" class="mx-auto size-4" stroke="currentColor"><path d="M3 3L13 13M13 3L3 13" /></svg>
      </button>
    </header>
    <div class="flex w-full max-w-md flex-col gap-3 place-self-center px-6">
      <UTextarea
        v-model="message"
        :rows="4"
        class="w-full"
        :ui="{ base: 'resize-none' }"
        placeholder="发送一条测试通知"
      />
      <UButton label="发送" block :loading="sending" :disabled="loading || !message" @click="submit" />
    </div>
  </div>
</template>
