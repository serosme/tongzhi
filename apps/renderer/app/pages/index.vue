<script setup lang="ts">
const { send, sending } = usePublish()

const message = ref('')

async function submit() {
  const text = message.value
  if (await send(text) && message.value === text)
    message.value = ''
}
</script>

<template>
  <div class="flex h-screen items-center justify-center p-8">
    <div class="flex w-full max-w-md flex-col gap-3">
      <UTextarea
        v-model="message"
        :rows="4"
        class="w-full"
        :ui="{ base: 'resize-none' }"
        placeholder="发送一条测试通知"
      />
      <UButton label="发送" block :loading="sending" :disabled="!message" @click="submit" />
    </div>
  </div>
</template>
