import { defineStore } from 'pinia'
import { ref, computed, watch } from 'vue'
import type { BlindLevel, Player, ChipDenomination, Deal, DealDraft } from '@/types/poker'
import { defaultStructure, defaultChips } from '@/types/poker'
import { useStorage } from '@/composables/useStorage'
import { detectBrowserLanguage, type SupportedLocale } from '@/i18n'
import { useCurrency, type CurrencyCode } from '@/composables/useCurrency'
import { prizePlaces } from '@/utils/payouts'

// Fresh copies of the defaults. A shallow copy of the array shares the level
// and chip objects, so editing them in place changed the defaults too and a
// reset then restored the edited values (PKR-19).
const freshStructure = (): BlindLevel[] => defaultStructure.map(level => ({ ...level }))
const freshChips = (): ChipDenomination[] => defaultChips.map(chip => ({ ...chip }))

export const useTournamentStore = defineStore('tournament', () => {
  const storage = useStorage()

  // Load from storage or use defaults
  const savedStructure = storage.loadStructure()
  const savedPlayers = storage.loadPlayers()
  const savedSettings = storage.loadSettings()
  const savedState = storage.loadState()
  const savedChips = storage.loadChips()

  // State
  const structure = ref<BlindLevel[]>(savedStructure || freshStructure())
  const currentLevelIndex = ref(savedState?.currentLevelIndex ?? 0)
  const remainingSeconds = ref(savedState?.remainingSeconds ?? 0)
  const isRunning = ref(false) // Always start paused
  const players = ref<Player[]>(savedPlayers || [])
  const startingStack = ref(savedSettings?.startingStack ?? 10000)
  const buyinAmount = ref(savedSettings?.buyinAmount ?? 100)
  const useAnte = ref(savedSettings?.useAnte ?? true)
  const allowRebuy = ref(savedSettings?.allowRebuy ?? true)
  const maxRebuys = ref(savedSettings?.maxRebuys ?? 1)
  const rebuyMinutes = ref(savedSettings?.rebuyMinutes ?? 60)
  const useBounty = ref(savedSettings?.useBounty ?? false)
  const bountyAmount = ref(savedSettings?.bountyAmount ?? 50)
  const useBreaks = ref(savedSettings?.useBreaks ?? true)
  const levelDuration = ref(savedSettings?.levelDuration ?? 1200) // 20 minut v sekundách
  const breakDuration = ref(savedSettings?.breakDuration ?? 600) // 10 minut v sekundách
  // Migrate legacy chips (without count) to new format
  const migratedChips = savedChips?.map(c => ({
    ...c,
    count: typeof c.count === 'number' ? c.count : 50,
  }))
  // The user's remembered chip set; resets return to it instead of the built-in defaults (PKR-25)
  const chipPreset = ref<ChipDenomination[] | null>(storage.loadChipPreset())
  const chipsFromPreset = (): ChipDenomination[] =>
    chipPreset.value ? chipPreset.value.map(chip => ({ ...chip })) : freshChips()
  const chips = ref<ChipDenomination[]>(migratedChips || chipsFromPreset())
  // Track finish order - players who busted (last element = last to bust = 2nd place)
  const finishOrder = ref<{ id: string; name: string; position: number }[]>(savedState?.finishOrder ?? [])
  // Fallback timestamp - when the level should end (used for recovery if timer fails)
  const levelEndTimestamp = ref<number | null>(savedState?.levelEndTimestamp ?? null)
  // The tournament ended with a deal; cleared by cancelling it or a full reset
  const deal = ref<Deal | null>(savedState?.deal ?? null)
  // Chip counts typed into the deal dialog survive closing it and a reload
  const dealDraft = ref<DealDraft>({ stacks: savedState?.dealDraft?.stacks ?? {} })
  // The method last chosen for a deal; outlives the tournament
  const dealMethod = ref<Deal['method']>(storage.loadDealMethod() ?? 'icm')
  watch(dealMethod, (method) => storage.saveDealMethod(method))
  // Language and currency
  const language = ref<SupportedLocale>(savedSettings?.language ?? detectBrowserLanguage())
  const currency = ref<CurrencyCode>(savedSettings?.currency ?? 'CZK')

  /** Index of the next playable level after `from` (breaks skipped when off), or null. */
  function findNextIndex(from: number): number | null {
    let nextIndex = from + 1
    while (!useBreaks.value && nextIndex < structure.value.length && structure.value[nextIndex]?.isBreak) {
      nextIndex++
    }
    return nextIndex < structure.value.length ? nextIndex : null
  }

  /** Length of a level in seconds; level durations are global per level type. */
  function durationOf(level: BlindLevel | undefined): number {
    return level?.isBreak ? breakDuration.value : levelDuration.value
  }

  /**
   * Moves the clock to `now` from the timestamp the running level ends at (PKR-16).
   *
   * The timer used to count interval ticks, and a hidden tab or locked phone
   * throttles or stops the interval, so the clock fell behind. The end
   * timestamp is the source of truth now: every level that ended meanwhile is
   * skipped, each starting where the previous one ended. Past the last level
   * the clock stops at 00:00. Returns how many levels were skipped.
   */
  function advanceClock(now: number): number {
    let end = levelEndTimestamp.value
    if (end === null) return 0
    let advanced = 0
    while (end <= now) {
      const next = findNextIndex(currentLevelIndex.value)
      if (next === null) {
        remainingSeconds.value = 0
        levelEndTimestamp.value = null
        isRunning.value = false
        return advanced
      }
      currentLevelIndex.value = next
      end += durationOf(structure.value[next]) * 1000
      advanced++
    }
    levelEndTimestamp.value = end
    remainingSeconds.value = Math.ceil((end - now) / 1000)
    return advanced
  }

  // Getters
  const currentLevel = computed(() => structure.value[currentLevelIndex.value])

  const nextLevel = computed(() => {
    const nextIndex = findNextIndex(currentLevelIndex.value)
    return nextIndex === null ? null : structure.value[nextIndex]
  })

  const isBreak = computed(() => {
    if (!useBreaks.value) return false
    return currentLevel.value?.isBreak ?? false
  })

  const totalPlayers = computed(() => players.value.length)

  const activePlayers = computed(() => players.value.filter(p => !p.isBusted).length)

  const totalChips = computed(() => {
    return players.value.reduce((sum, p) => sum + (p.isBusted ? 0 : p.stack), 0)
  })

  const averageStack = computed(() => {
    const active = activePlayers.value
    return active > 0 ? Math.round(totalChips.value / active) : 0
  })

  const prizePool = computed(() => {
    return players.value.reduce((sum, p) => sum + (p.buyinCount * buyinAmount.value), 0)
  })

  /** Paid places with their amounts, by the number of players. */
  const payouts = computed(() => prizePlaces(prizePool.value, totalPlayers.value))

  /** All chips at the table: a starting stack for every buy-in. */
  const chipsInPlay = computed(() =>
    players.value.reduce((sum, p) => sum + p.buyinCount, 0) * startingStack.value
  )

  /** Whether the chips on the table are the remembered set (value, color and count, in order). */
  const chipsMatchPreset = computed(() => {
    const key = (list: ChipDenomination[]) => JSON.stringify(list.map(c => [c.value, c.color, c.count]))
    return chipPreset.value !== null && key(chips.value) === key(chipPreset.value)
  })

  const totalLevels = computed(() => structure.value.length)

  const formattedTime = computed(() => {
    const mins = Math.floor(remainingSeconds.value / 60)
    const secs = remainingSeconds.value % 60
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`
  })

  // Calculate elapsed time in seconds (sum of all previous levels + time spent in current level)
  const elapsedSeconds = computed(() => {
    let elapsed = 0
    // Add all completed levels; breaks are skipped when turned off, so they took no time (PKR-18)
    for (let i = 0; i < currentLevelIndex.value; i++) {
      const level = structure.value[i]
      if (level && (useBreaks.value || !level.isBreak)) {
        elapsed += level.isBreak ? breakDuration.value : levelDuration.value
      }
    }
    // Add time spent in current level
    elapsed += durationOf(currentLevel.value) - remainingSeconds.value
    return elapsed
  })

  // Saved positions may predate the renumbering (PKR-22)
  renumberFinishOrder()

  // Watch for changes and save to storage
  watch(structure, (newVal) => storage.saveStructure(newVal), { deep: true })
  watch(players, (newVal) => storage.savePlayers(newVal), { deep: true })
  watch(chips, (newVal) => storage.saveChips(newVal), { deep: true })

  // Update all active players' stacks when startingStack changes
  watch(startingStack, (newStack) => {
    players.value.forEach(player => {
      if (!player.isBusted) {
        player.stack = newStack
      }
    })
  })
  watch([startingStack, buyinAmount, useAnte, allowRebuy, maxRebuys, rebuyMinutes, useBounty, bountyAmount, useBreaks, levelDuration, breakDuration, language, currency], () => {
    storage.saveSettings({
      startingStack: startingStack.value,
      buyinAmount: buyinAmount.value,
      useAnte: useAnte.value,
      allowRebuy: allowRebuy.value,
      maxRebuys: maxRebuys.value,
      rebuyMinutes: rebuyMinutes.value,
      useBounty: useBounty.value,
      bountyAmount: bountyAmount.value,
      useBreaks: useBreaks.value,
      levelDuration: levelDuration.value,
      breakDuration: breakDuration.value,
      language: language.value,
      currency: currency.value,
    })
  })
  watch([currentLevelIndex, remainingSeconds, isRunning, finishOrder, levelEndTimestamp, deal, dealDraft], () => {
    storage.saveState({
      currentLevelIndex: currentLevelIndex.value,
      remainingSeconds: remainingSeconds.value,
      isRunning: isRunning.value,
      finishOrder: finishOrder.value,
      levelEndTimestamp: levelEndTimestamp.value,
      deal: deal.value,
      dealDraft: dealDraft.value,
    })
  }, { deep: true })

  // Update buyin/bounty defaults when currency changes
  const { getDefaultBuyin, getDefaultBounty } = useCurrency()
  watch(currency, (newCurrency) => {
    buyinAmount.value = getDefaultBuyin(newCurrency)
    bountyAmount.value = getDefaultBounty(newCurrency)
  })

  // Actions
  function initializeLevel() {
    if (currentLevel.value) {
      // Použít globální délku podle typu levelu
      remainingSeconds.value = durationOf(currentLevel.value)
      // Update timestamp if timer is running
      if (isRunning.value) {
        levelEndTimestamp.value = Date.now() + remainingSeconds.value * 1000
      } else {
        levelEndTimestamp.value = null
      }
    }
  }

  function start() {
    if (remainingSeconds.value === 0) {
      initializeLevel()
    }
    // Set end timestamp for fallback recovery
    levelEndTimestamp.value = Date.now() + remainingSeconds.value * 1000
    isRunning.value = true
  }

  function pause() {
    advanceClock(Date.now())
    levelEndTimestamp.value = null
    isRunning.value = false
  }

  function toggle() {
    if (isRunning.value) {
      pause()
    } else {
      start()
    }
  }

  /** Brings the running clock up to date; returns how many levels ended meanwhile. */
  function syncClock(): number {
    if (!isRunning.value) return 0
    return advanceClock(Date.now())
  }

  function goToNextLevel() {
    const nextIndex = findNextIndex(currentLevelIndex.value)
    if (nextIndex !== null) {
      currentLevelIndex.value = nextIndex
      initializeLevel()
    }
  }

  function goToPreviousLevel() {
    let prevIndex = currentLevelIndex.value - 1
    // Skip break levels when breaks are disabled
    while (!useBreaks.value && prevIndex >= 0 && structure.value[prevIndex]?.isBreak) {
      prevIndex--
    }
    if (prevIndex >= 0) {
      currentLevelIndex.value = prevIndex
      initializeLevel()
    }
  }

  function goToLevel(index: number) {
    if (index >= 0 && index < structure.value.length) {
      currentLevelIndex.value = index
      initializeLevel()
    }
  }

  /** Seating order at the table: the player list is kept in that order (PKR-21). */
  function setPlayers(newPlayers: Player[]) {
    players.value = newPlayers
  }

  function renamePlayer(id: string, name: string) {
    const trimmed = name.trim()
    const player = players.value.find(p => p.id === id)
    if (!player || !trimmed) return
    player.name = trimmed
    // The finish order keeps a copy of the name for the payouts
    const finished = finishOrder.value.find(f => f.id === id)
    if (finished) finished.name = trimmed
  }

  /** Ends the tournament with a deal: the clock stops and the payouts follow the deal. */
  function makeDeal(newDeal: Deal) {
    if (isRunning.value) pause()
    deal.value = newDeal
  }

  function cancelDeal() {
    deal.value = null
  }

  function addPlayer(name: string) {
    const player: Player = {
      id: crypto.randomUUID(),
      name,
      stack: startingStack.value,
      isBusted: false,
      buyinCount: 1,
    }
    players.value.push(player)
  }

  /**
   * Places follow the order players busted in: the first one out finishes
   * last. Stored positions went stale when a player rebought or was removed,
   * so they are derived again after every change (PKR-22).
   */
  function renumberFinishOrder() {
    finishOrder.value.forEach((finished, k) => {
      finished.position = players.value.length - k
    })
  }

  function removePlayer(id: string) {
    const index = players.value.findIndex(p => p.id === id)
    if (index !== -1) {
      players.value.splice(index, 1)
      // Also remove from finishOrder if present
      const finishIndex = finishOrder.value.findIndex(f => f.id === id)
      if (finishIndex !== -1) {
        finishOrder.value.splice(finishIndex, 1)
      }
      renumberFinishOrder()
    }
  }

  function bustPlayer(id: string) {
    if (deal.value) return
    const player = players.value.find(p => p.id === id)
    if (player) {
      player.isBusted = true
      player.stack = 0
      // Add to finish order
      finishOrder.value.push({
        id: player.id,
        name: player.name,
        position: 0,
      })
      renumberFinishOrder()
    }
  }

  function rebuyPlayer(id: string) {
    if (deal.value) return
    const player = players.value.find(p => p.id === id)
    if (player) {
      player.isBusted = false
      player.stack = startingStack.value
      player.buyinCount++
      // Remove from finish order
      const finishIndex = finishOrder.value.findIndex(f => f.id === id)
      if (finishIndex !== -1) {
        finishOrder.value.splice(finishIndex, 1)
      }
      renumberFinishOrder()
    }
  }

  /** An id no level in the structure has yet (PKR-20). */
  function nextLevelId(): number {
    return Math.max(0, ...structure.value.map(level => level.id)) + 1
  }

  function setStructure(newStructure: BlindLevel[]) {
    structure.value = newStructure
  }

  function setChips(newChips: ChipDenomination[]) {
    chips.value = newChips
  }

  function updateChip(id: string, updates: Partial<ChipDenomination>) {
    const chip = chips.value.find(c => c.id === id)
    if (chip) {
      Object.assign(chip, updates)
    }
  }

  function addChip() {
    const maxValue = Math.max(...chips.value.map(c => c.value), 0)
    chips.value.push({
      id: crypto.randomUUID(),
      value: maxValue * 2 || 10000,
      color: '#6b7280',
      label: 'Nový',
      count: 25,
    })
  }

  function removeChip(id: string) {
    const index = chips.value.findIndex(c => c.id === id)
    if (index !== -1) {
      chips.value.splice(index, 1)
    }
  }

  /** Remembers the current chip set; it outlives the tournament and a full reset. */
  function saveChipPreset() {
    chipPreset.value = chips.value.map(chip => ({ ...chip }))
    storage.saveChipPreset(chipPreset.value)
  }

  function resetChips() {
    chips.value = chipsFromPreset()
  }

  function resetStructure() {
    structure.value = freshStructure()
    currentLevelIndex.value = 0
    isRunning.value = false
    initializeLevel()
  }

  function reset() {
    currentLevelIndex.value = 0
    isRunning.value = false
    levelEndTimestamp.value = null
    initializeLevel()
  }

  function resetAll() {
    structure.value = freshStructure()
    chips.value = chipsFromPreset()
    players.value = []
    finishOrder.value = []
    deal.value = null
    dealDraft.value = { stacks: {} }
    currentLevelIndex.value = 0
    isRunning.value = false
    levelEndTimestamp.value = null
    startingStack.value = 10000
    buyinAmount.value = 100
    useAnte.value = true
    allowRebuy.value = true
    maxRebuys.value = 1
    rebuyMinutes.value = 60
    useBounty.value = false
    bountyAmount.value = 50
    useBreaks.value = true
    levelDuration.value = 1200
    breakDuration.value = 600
    language.value = detectBrowserLanguage()
    currency.value = 'CZK'
    storage.clearAll()
    initializeLevel()
  }

  function adjustTime(seconds: number) {
    remainingSeconds.value = Math.max(0, remainingSeconds.value + seconds)
    // Update timestamp if timer is running
    if (isRunning.value) {
      levelEndTimestamp.value = Date.now() + remainingSeconds.value * 1000
    }
  }

  // Recovery: the timer was running when the page closed, so the time away
  // counts, levels that ended meanwhile included. It always comes back paused.
  if (savedState?.isRunning && levelEndTimestamp.value) {
    advanceClock(Date.now())
  }
  levelEndTimestamp.value = null

  // Initialize level time if not restored from storage
  if (remainingSeconds.value === 0 && currentLevel.value) {
    initializeLevel()
  }

  return {
    // State
    structure,
    currentLevelIndex,
    remainingSeconds,
    isRunning,
    players,
    startingStack,
    buyinAmount,
    useAnte,
    allowRebuy,
    maxRebuys,
    rebuyMinutes,
    useBounty,
    bountyAmount,
    useBreaks,
    levelDuration,
    breakDuration,
    chips,
    chipPreset,
    finishOrder,
    deal,
    dealDraft,
    dealMethod,
    language,
    currency,
    // Getters
    currentLevel,
    nextLevel,
    isBreak,
    totalPlayers,
    activePlayers,
    totalChips,
    averageStack,
    prizePool,
    payouts,
    chipsMatchPreset,
    chipsInPlay,
    totalLevels,
    formattedTime,
    elapsedSeconds,
    // Actions
    initializeLevel,
    start,
    pause,
    toggle,
    syncClock,
    goToNextLevel,
    goToPreviousLevel,
    goToLevel,
    setPlayers,
    renamePlayer,
    makeDeal,
    cancelDeal,
    addPlayer,
    removePlayer,
    bustPlayer,
    rebuyPlayer,
    nextLevelId,
    setStructure,
    setChips,
    updateChip,
    addChip,
    removeChip,
    saveChipPreset,
    resetChips,
    resetStructure,
    reset,
    resetAll,
    adjustTime,
  }
})
