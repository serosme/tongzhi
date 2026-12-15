<script setup lang="ts">
const { open: openSettings } = useSettingsModal()

const paletteOpen = ref(false)

const groups = [
  {
    id: 'actions',
    label: '操作',
    items: [
      {
        label: '打开设置',
        icon: 'i-lucide-settings',
        onSelect: openSettings,
      },
    ],
  },
]

/** 双击 Shift：两次 keydown 间隔 <300ms、中间没有别的键 */
const DOUBLE_SHIFT_MS = 300
let lastShiftAt = -Infinity

function onKeydown(event: KeyboardEvent) {
  if (event.key !== 'Shift' || event.repeat) {
    lastShiftAt = -Infinity
    return
  }

  const now = performance.now()
  if (now - lastShiftAt < DOUBLE_SHIFT_MS) {
    lastShiftAt = -Infinity
    paletteOpen.value = true
    return
  }

  lastShiftAt = now
}

onMounted(() => window.addEventListener('keydown', onKeydown))
onBeforeUnmount(() => window.removeEventListener('keydown', onKeydown))
</script>

<template>
  <UModal v-model:open="paletteOpen" :ui="{ content: 'w-[70vw] max-w-none h-[70vh]' }">
    <template #content>
      <UCommandPalette
        :groups="groups"
        class="h-full"
        :ui="{ itemTrailingIcon: 'hidden' }"
        @update:model-value="paletteOpen = false"
      />
    </template>
  </UModal>
</template>
