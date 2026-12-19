<script setup lang="ts">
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
  <div class="relative grid min-h-screen place-items-center py-14">
    <AppTitleBar class="absolute inset-x-0 top-0 z-10" />
    <div class="flex w-full max-w-md flex-col gap-3 px-6">
      <UTextarea
        v-model="message"
        :rows="4"
        class="w-full"
        :ui="{ base: 'resize-none' }"
        placeholder="Type a test notification"
      />
      <UButton label="Send" block :loading="sending" :disabled="loading || !message" @click="submit" />
    </div>
  </div>
</template>
