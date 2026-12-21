<script setup lang="ts">
import { ref, computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { useTournamentStore } from '@/stores/tournament'
import ConfirmDialog from './ConfirmDialog.vue'
import Tooltip from './Tooltip.vue'

const store = useTournamentStore()
const { t } = useI18n()
const editingChipId = ref<string | null>(null)
const dropdownPosition = ref({ top: 0, left: 0 })
const confirmDialog = ref<InstanceType<typeof ConfirmDialog> | null>(null)

async function removeChip(id: string, label: string) {
  const confirmed = await confirmDialog.value?.open({
    title: t('chips.removeTitle'),
    message: t('chips.removeConfirm', { label }),
    confirmText: t('common.remove'),
    cancelText: t('common.cancel'),
    danger: true,
  })
  if (confirmed) {
    store.removeChip(id)
  }
}

// Reset returns to the remembered set when there is one (PKR-25)
async function resetChips() {
  const hasPreset = store.chipPreset !== null
  const confirmed = await confirmDialog.value?.open({
    title: hasPreset ? t('chips.restorePreset') : t('chips.restoreTitle'),
    message: hasPreset ? t('chips.restorePresetConfirm') : t('chips.restoreConfirm'),
    confirmText: t('common.restore'),
    cancelText: t('common.cancel'),
    danger: true,
  })
  if (confirmed) {
    store.resetChips()
  }
}

function startEditChip(id: string, event: MouseEvent) {
  if (editingChipId.value === id) {
    editingChipId.value = null
  } else {
    const button = event.currentTarget as HTMLElement
    const rect = button.getBoundingClientRect()
    dropdownPosition.value = {
      top: rect.bottom + 8,
      left: rect.left + rect.width / 2,
    }
    editingChipId.value = id
  }
}

function stopEditChip() {
  editingChipId.value = null
}

// Map color hex to translation key
const colorKeyMap: Record<string, string> = {
  '#ffffff': 'white',
  '#ef4444': 'red',
  '#3b82f6': 'blue',
  '#16a34a': 'green',
  '#181a1c': 'black',
  '#9333ea': 'purple',
  '#eab308': 'yellow',
  '#f97316': 'orange',
  '#ec4899': 'pink',
  '#6b7280': 'gray',
  '#06b6d4': 'turquoise',
  '#92400e': 'brown',
}

// Get translated color label from hex
function getColorLabel(hex: string): string {
  const key = colorKeyMap[hex]
  return key ? t(`colors.${key}`) : hex
}

const availableColors = computed(() =>
  Object.entries(colorKeyMap).map(([value, key]) => ({
    value,
    key,
    label: t(`colors.${key}`)
  }))
)
</script>

<template>
  <div class="bg-gray-800 rounded-lg overflow-hidden h-full flex flex-col">
    <!-- Header -->
    <div class="flex items-center justify-between p-4 border-b border-gray-700 shrink-0">
      <div class="flex items-center gap-3">
        <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5 text-gray-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <circle cx="12" cy="12" r="9" />
          <circle cx="12" cy="12" r="5" />
          <line x1="12" y1="3" x2="12" y2="7" />
          <line x1="12" y1="17" x2="12" y2="21" />
          <line x1="3" y1="12" x2="7" y2="12" />
          <line x1="17" y1="12" x2="21" y2="12" />
        </svg>
        <span class="font-medium">{{ $t('chips.title') }}</span>
      </div>
      <div class="flex gap-1">
        <button
          @click="store.addChip"
          class="px-2 py-1 text-sm bg-gray-700 hover:bg-gray-600 text-bold rounded transition-colors"
          :title="$t('chips.addChip')"
        >
          +
        </button>
        <Tooltip :text="$t('chips.rememberTitle')" class="flex">
          <button
            type="button"
            :disabled="store.chipsMatchPreset"
            class="flex items-center gap-1 px-2 py-1 text-sm rounded transition-colors"
            :class="store.chipsMatchPreset ? 'bg-gray-700 text-gray-400 cursor-default' : 'bg-green-700 hover:bg-green-600'"
            @click="store.saveChipPreset"
          >
            <svg v-if="store.chipsMatchPreset" xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.5">
              <path stroke-linecap="round" stroke-linejoin="round" d="M5 13l4 4L19 7" />
            </svg>
            {{ store.chipsMatchPreset ? $t('chips.remembered') : $t('chips.remember') }}
          </button>
        </Tooltip>
        <button
          @click="resetChips"
          class="px-2 py-1 text-sm bg-red-800 hover:bg-red-700 rounded transition-colors"
          :title="store.chipPreset ? $t('chips.restorePreset') : $t('chips.restoreDefault')"
        >
          {{ $t('common.reset') }}
        </button>
      </div>
    </div>

    <!-- Content -->
    <div class="p-4 flex-1 overflow-y-auto">
      <!-- Column headers -->
      <div class="flex items-center gap-3 px-1 mb-2 text-xs text-gray-500 uppercase tracking-wide">
        <div class="w-8 shrink-0" />
        <div class="w-20 text-center">{{ $t('chips.value') }}</div>
        <div class="w-20 text-center">{{ $t('chips.count') }}</div>
      </div>

      <div class="space-y-3">
        <div
          v-for="chip in store.chips"
          :key="chip.id"
          class="flex items-center gap-3"
        >
          <!-- Color picker -->
          <div class="shrink-0">
            <button
              @click="startEditChip(chip.id, $event)"
              class="w-8 h-8 rounded-full hover:scale-110 transition-transform"
              :style="{ backgroundColor: chip.color, outline: (chip.color === '#ffffff' ? '#3b82f6' : 'white') + ' dashed 4px', outlineOffset: '-4px' }"
              :title="getColorLabel(chip.color)"
            />
          </div>

          <!-- Value input -->
          <input
            :value="chip.value"
            @change="(e) => store.updateChip(chip.id, { value: parseInt((e.target as HTMLInputElement).value) || chip.value })"
            type="number"
            min="1"
            :title="$t('chips.value')"
            class="w-20 px-2 py-1.5 bg-gray-700 text-white text-center rounded border border-gray-600 focus:border-primary-500 focus:outline-none [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
          />

          <!-- Count input -->
          <input
            :value="chip.count"
            @change="(e) => store.updateChip(chip.id, { count: Math.max(0, parseInt((e.target as HTMLInputElement).value) || 0) })"
            type="number"
            min="0"
            :title="$t('chips.count')"
            class="w-20 px-2 py-1.5 bg-gray-700 text-white text-center rounded border border-gray-600 focus:border-primary-500 focus:outline-none [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
          />

          <!-- Remove button -->
          <button
            @click="removeChip(chip.id, chip.label)"
            class="p-1 text-gray-500 hover:text-red-500 transition-colors ml-auto"
            :title="$t('common.remove')"
          >
            <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
      </div>
    </div>

    <!-- Color dropdown (teleported to body) -->
    <Teleport to="body">
      <template v-if="editingChipId">
        <div class="fixed inset-0 z-[60]" @click="stopEditChip" />
        <div
          class="fixed z-[70] bg-gray-700 rounded-lg p-3 shadow-xl grid grid-cols-4 gap-2 left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 sm:top-auto sm:left-auto sm:translate-x-0 sm:translate-y-0 sm:-translate-x-1/2"
          :style="{ '--dropdown-top': dropdownPosition.top + 'px', '--dropdown-left': dropdownPosition.left + 'px' }"
          :class="{ 'sm:!top-[var(--dropdown-top)] sm:!left-[var(--dropdown-left)]': true }"
        >
          <button
            v-for="color in availableColors"
            :key="color.value"
            @click="store.updateChip(editingChipId!, { color: color.value, label: color.key }); stopEditChip()"
            class="w-12 h-12 sm:w-10 sm:h-10 rounded-full border-2 border-gray-500 hover:border-white active:scale-95 transition-all"
            :style="{ backgroundColor: color.value }"
            :title="color.label"
          />
        </div>
      </template>
    </Teleport>

    <ConfirmDialog ref="confirmDialog" />
  </div>
</template>
