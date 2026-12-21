<script setup lang="ts">
import { ref, computed } from 'vue'
import { useTournamentStore } from '@/stores/tournament'
import { useCurrency } from '@/composables/useCurrency'
import { calculateDeal } from '@/utils/deal'
import Tooltip from './Tooltip.vue'

// Ends the tournament with a deal among the players still in (PKR-23)
const store = useTournamentStore()
const { format, getDealStep } = useCurrency()

const isOpen = ref(false)
// Lives in the store, so what was typed is still there after closing the
// dialog, the settings or reloading the page
const draft = computed(() => store.dealDraft)

const remainingPlayers = computed(() => store.players.filter(p => !p.isBusted))

/** Prizes for the places still played for; places past the paid ones are worth 0. */
const prizesInPlay = computed(() =>
  remainingPlayers.value.map((_, k) => store.payouts[k]?.amount ?? 0)
)
const amountInPlay = computed(() => prizesInPlay.value.reduce((sum, prize) => sum + prize, 0))

const enteredStacks = computed(() => remainingPlayers.value.map(p => Number(draft.value.stacks[p.id]) || 0))
const enteredTotal = computed(() => enteredStacks.value.reduce((sum, stack) => sum + stack, 0))
// Only a hint: chips get changed up during a game (9×10 for a 100), so the
// total need not match. The deal goes by each player's share of what was entered.
const difference = computed(() => store.chipsInPlay - enteredTotal.value)
// Every player needs chips, and together they must hold every chip at the table
const isValid = computed(() => enteredStacks.value.every(stack => stack > 0))

const amounts = computed(() => {
  if (!isValid.value) return null
  // Kč are rounded to tens, € and $ to whole units
  const step = getDealStep(store.currency)
  return {
    icm: calculateDeal(enteredStacks.value, prizesInPlay.value, 'icm', step),
    chip: calculateDeal(enteredStacks.value, prizesInPlay.value, 'chip', step),
  }
})

function formatChips(num: number): string {
  return num.toLocaleString('cs-CZ')
}

// Keeps what was typed for the players still in; players who busted or left drop out
function open() {
  draft.value.stacks = Object.fromEntries(
    remainingPlayers.value.map(p => [p.id, draft.value.stacks[p.id] ?? ''])
  )
  isOpen.value = true
}

function close() {
  isOpen.value = false
}

function confirm() {
  if (!amounts.value) return
  const chosen = amounts.value[draft.value.method]
  store.makeDeal({
    method: draft.value.method,
    payouts: remainingPlayers.value.map((player, k) => ({
      id: player.id,
      name: player.name,
      stack: enteredStacks.value[k]!,
      amount: chosen[k]!,
    })),
  })
  close()
}

defineExpose({ open })
</script>

<template>
  <Teleport to="body">
    <Transition name="fade">
      <div
        v-if="isOpen"
        class="fixed inset-0 bg-black/70 z-[100] flex items-center justify-center p-4"
        @click.self="close"
      >
        <div class="bg-gray-800 rounded-xl shadow-2xl max-w-md w-full max-h-full flex flex-col overflow-hidden">
          <!-- Header -->
          <div class="p-4 border-b border-gray-700 shrink-0">
            <h3 class="text-lg font-bold text-white">{{ $t('deal.title') }}</h3>
            <p class="text-sm text-gray-400 mt-1">
              {{ $t('deal.intro', { count: remainingPlayers.length, amount: format(amountInPlay, store.currency) }) }}
            </p>
          </div>

          <!-- Method -->
          <div class="px-4 pt-4 grid grid-cols-2 gap-2 shrink-0">
            <Tooltip
              v-for="option in (['icm', 'chip'] as const)"
              :key="option"
              :text="$t(`deal.${option}Hint`)"
              class="flex"
            >
              <button
                type="button"
                class="w-full py-2 rounded-lg text-sm font-medium transition-colors"
                :class="draft.method === option ? 'bg-green-700 text-white' : 'bg-gray-700 text-gray-300 hover:bg-gray-600'"
                @click="draft.method = option"
              >
                {{ $t(`deal.${option}`) }}
              </button>
            </Tooltip>
          </div>
          <!-- Touch screens have no hover, so the chosen method is explained here too -->
          <p class="px-4 pt-2 text-xs text-gray-400 shrink-0">
            {{ $t(`deal.${draft.method}Hint`) }}
          </p>

          <!-- Players -->
          <div class="p-4 space-y-2 overflow-y-auto min-h-0">
            <div class="grid grid-cols-[1fr_7rem_4.5rem_4.5rem] gap-2 text-xs uppercase tracking-wider text-gray-500">
              <span></span>
              <span class="text-center">{{ $t('deal.stack') }}</span>
              <Tooltip :text="$t('deal.icmHint')" class="text-right cursor-help" :class="{ 'text-green-400': draft.method === 'icm' }">{{ $t('deal.icm') }}</Tooltip>
              <Tooltip :text="$t('deal.chipHint')" class="text-right cursor-help" :class="{ 'text-green-400': draft.method === 'chip' }">{{ $t('deal.chip') }}</Tooltip>
            </div>
            <div
              v-for="(player, k) in remainingPlayers"
              :key="player.id"
              class="grid grid-cols-[1fr_7rem_4.5rem_4.5rem] gap-2 items-center text-sm"
            >
              <span class="truncate font-medium text-white">{{ player.name }}</span>
              <input
                v-model.number="draft.stacks[player.id]"
                type="number"
                min="1"
                inputmode="numeric"
                class="w-full px-2 py-1.5 bg-gray-700 text-white text-center rounded border border-gray-600 focus:border-primary-500 focus:outline-none [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
              />
              <span class="text-right" :class="draft.method === 'icm' ? 'text-white font-medium' : 'text-gray-500'">
                {{ amounts ? format(amounts.icm[k]!, store.currency) : '–' }}
              </span>
              <span class="text-right" :class="draft.method === 'chip' ? 'text-white font-medium' : 'text-gray-500'">
                {{ amounts ? format(amounts.chip[k]!, store.currency) : '–' }}
              </span>
            </div>

            <!-- Chip count check -->
            <div class="pt-2 text-sm">
              <span class="text-gray-400">{{ $t('deal.chipsInPlay', { chips: formatChips(store.chipsInPlay) }) }}</span>
              <span v-if="difference > 0" class="ml-2 text-yellow-400">
                · {{ $t('deal.under', { chips: formatChips(difference) }) }}
              </span>
              <span v-else-if="difference < 0" class="ml-2 text-yellow-400">
                · {{ $t('deal.over', { chips: formatChips(-difference) }) }}
              </span>
              <p v-if="difference !== 0 && isValid" class="mt-1 text-xs text-gray-500">
                {{ $t('deal.mismatchHint') }}
              </p>
            </div>
          </div>

          <!-- Actions -->
          <div class="p-4 border-t border-gray-700 flex justify-end gap-3 shrink-0">
            <button
              type="button"
              class="px-5 py-2 bg-gray-700 hover:bg-gray-600 active:bg-gray-800 rounded-lg font-medium transition-colors"
              @click="close"
            >
              {{ $t('common.cancel') }}
            </button>
            <button
              type="button"
              :disabled="!isValid"
              class="px-5 py-2 bg-green-700 hover:bg-green-600 active:bg-green-800 disabled:opacity-50 disabled:cursor-not-allowed rounded-lg font-medium transition-colors"
              @click="confirm"
            >
              {{ $t('deal.confirm') }}
            </button>
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<style scoped>
.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.15s ease;
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}
</style>
