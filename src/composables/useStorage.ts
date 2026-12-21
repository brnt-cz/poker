import type { BlindLevel, Player, ChipDenomination, Deal, DealDraft } from '@/types/poker'
import type { CurrencyCode } from './useCurrency'
import type { SupportedLocale } from '@/i18n'

const STORAGE_KEYS = {
  STRUCTURE: 'poker-timer-structure',
  PLAYERS: 'poker-timer-players',
  SETTINGS: 'poker-timer-settings',
  STATE: 'poker-timer-state',
  CHIPS: 'poker-timer-chips',
} as const

// A preference that outlives the tournament, so a full reset keeps it (PKR-23)
const DEAL_METHOD_KEY = 'poker-timer-deal-method'
// The user's own chip set, which a reset returns to (PKR-25)
const CHIP_PRESET_KEY = 'poker-timer-chip-preset'

interface StoredSettings {
  startingStack: number
  buyinAmount: number
  useAnte?: boolean
  allowRebuy?: boolean
  useBounty?: boolean
  bountyAmount?: number
  useBreaks?: boolean
  maxRebuys?: number
  rebuyMinutes?: number
  levelDuration?: number
  breakDuration?: number
  language?: SupportedLocale
  currency?: CurrencyCode
}

interface StoredState {
  currentLevelIndex: number
  remainingSeconds: number
  isRunning: boolean
  finishOrder?: { id: string; name: string; position: number }[]
  levelEndTimestamp?: number | null  // Fallback timestamp when level should end
  deal?: Deal | null
  dealDraft?: DealDraft
}

/**
 * Levels added after one was removed used to get an id that was already taken
 * (PKR-20). The editor keys its list by id, so a saved structure with duplicate
 * ids is renumbered when loaded.
 */
function withUniqueIds(levels: BlindLevel[]): BlindLevel[] {
  const unique = new Set(levels.map(level => level.id)).size === levels.length
  return unique ? levels : levels.map((level, index) => ({ ...level, id: index + 1 }))
}

export function useStorage() {
  // Save structure
  function saveStructure(structure: BlindLevel[]) {
    try {
      localStorage.setItem(STORAGE_KEYS.STRUCTURE, JSON.stringify(structure))
    } catch (e) {
      console.error('Failed to save structure:', e)
    }
  }

  // Load structure
  function loadStructure(): BlindLevel[] | null {
    try {
      const data = localStorage.getItem(STORAGE_KEYS.STRUCTURE)
      return data ? withUniqueIds(JSON.parse(data)) : null
    } catch (e) {
      console.error('Failed to load structure:', e)
      return null
    }
  }

  // Save players
  function savePlayers(players: Player[]) {
    try {
      localStorage.setItem(STORAGE_KEYS.PLAYERS, JSON.stringify(players))
    } catch (e) {
      console.error('Failed to save players:', e)
    }
  }

  // Load players
  function loadPlayers(): Player[] | null {
    try {
      const data = localStorage.getItem(STORAGE_KEYS.PLAYERS)
      return data ? JSON.parse(data) : null
    } catch (e) {
      console.error('Failed to load players:', e)
      return null
    }
  }

  // Save settings
  function saveSettings(settings: StoredSettings) {
    try {
      localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(settings))
    } catch (e) {
      console.error('Failed to save settings:', e)
    }
  }

  // Load settings
  function loadSettings(): StoredSettings | null {
    try {
      const data = localStorage.getItem(STORAGE_KEYS.SETTINGS)
      return data ? JSON.parse(data) : null
    } catch (e) {
      console.error('Failed to load settings:', e)
      return null
    }
  }

  // Save state (for resuming)
  function saveState(state: StoredState) {
    try {
      localStorage.setItem(STORAGE_KEYS.STATE, JSON.stringify(state))
    } catch (e) {
      console.error('Failed to save state:', e)
    }
  }

  // Load state
  function loadState(): StoredState | null {
    try {
      const data = localStorage.getItem(STORAGE_KEYS.STATE)
      return data ? JSON.parse(data) : null
    } catch (e) {
      console.error('Failed to load state:', e)
      return null
    }
  }

  // Save chips
  function saveChips(chips: ChipDenomination[]) {
    try {
      localStorage.setItem(STORAGE_KEYS.CHIPS, JSON.stringify(chips))
    } catch (e) {
      console.error('Failed to save chips:', e)
    }
  }

  // Load chips
  function loadChips(): ChipDenomination[] | null {
    try {
      const data = localStorage.getItem(STORAGE_KEYS.CHIPS)
      return data ? JSON.parse(data) : null
    } catch (e) {
      console.error('Failed to load chips:', e)
      return null
    }
  }

  // Chip set the user remembered, kept across tournaments
  function saveChipPreset(chips: ChipDenomination[]) {
    try {
      localStorage.setItem(CHIP_PRESET_KEY, JSON.stringify(chips))
    } catch (e) {
      console.error('Failed to save chip preset:', e)
    }
  }

  function loadChipPreset(): ChipDenomination[] | null {
    try {
      const data = localStorage.getItem(CHIP_PRESET_KEY)
      return data ? JSON.parse(data) : null
    } catch (e) {
      console.error('Failed to load chip preset:', e)
      return null
    }
  }

  // Deal method chosen last time, kept across tournaments
  function saveDealMethod(method: Deal['method']) {
    try {
      localStorage.setItem(DEAL_METHOD_KEY, method)
    } catch (e) {
      console.error('Failed to save deal method:', e)
    }
  }

  function loadDealMethod(): Deal['method'] | null {
    try {
      const method = localStorage.getItem(DEAL_METHOD_KEY)
      return method === 'icm' || method === 'chip' ? method : null
    } catch (e) {
      console.error('Failed to load deal method:', e)
      return null
    }
  }

  // Clear all
  function clearAll() {
    Object.values(STORAGE_KEYS).forEach(key => {
      localStorage.removeItem(key)
    })
  }

  return {
    saveStructure,
    loadStructure,
    savePlayers,
    loadPlayers,
    saveSettings,
    loadSettings,
    saveState,
    loadState,
    saveChips,
    loadChips,
    saveChipPreset,
    loadChipPreset,
    saveDealMethod,
    loadDealMethod,
    clearAll,
  }
}
