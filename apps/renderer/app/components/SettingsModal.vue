<script setup lang="ts">
import { defaults, settingsSchema } from '#shared/settings/schema'

const settingsOpen = useSettingsOpen()
const { values, loading } = useSettings()
</script>

<template>
  <UModal
    v-model:open="settingsOpen"
    title="Settings"
    :ui="{
      content: 'w-[70vw] max-w-none h-[70vh]',
      body: 'flex-1 min-h-0 p-0 sm:p-0',
    }"
  >
    <template #body>
      <div v-if="loading" class="grid h-full place-items-center text-muted">
        Loading settings…
      </div>
      <div v-else-if="values" class="h-full space-y-6 overflow-y-auto p-4 sm:p-6 scrollbar-none">
        <UCard v-for="(group, groupKey) in settingsSchema" :key="groupKey" :ui="{ body: 'p-0 sm:p-0' }">
          <template #header>
            <div class="flex items-start justify-between gap-3">
              <h2 class="text-base font-semibold text-highlighted">
                {{ group.title }}
              </h2>
              <UButton
                icon="i-lucide-rotate-ccw"
                color="neutral"
                variant="ghost"
                size="xs"
                @click="values[groupKey] = defaults()[groupKey]"
              />
            </div>
          </template>

          <div class="divide-y divide-default">
            <UFormField
              v-for="(field, fieldKey) in group.fields"
              :key="fieldKey"
              :label="field.title"
              orientation="horizontal"
              :ui="{ root: 'place-items-center px-4 py-3 sm:px-6', wrapper: 'min-w-0' }"
            >
              <USwitch
                v-if="field.type === 'boolean'"
                v-model="values[groupKey][fieldKey] as boolean"
              />
              <UInputTags
                v-else-if="field.type === 'array'"
                v-model="values[groupKey][fieldKey] as string[]"
                placeholder="Type and press Enter"
                class="w-64 shrink-0"
              />
              <UInput
                v-else
                v-model="values[groupKey][fieldKey] as string"
                class="w-64 shrink-0"
              />
            </UFormField>
          </div>
        </UCard>
      </div>
    </template>
  </UModal>
</template>
