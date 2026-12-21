import { ref, watch, onUnmounted } from 'vue'
import { useTournamentStore } from '@/stores/tournament'
import { useNotifications } from './useNotifications'

export function useTimer() {
  const store = useTournamentStore()
  const notifications = useNotifications()

  const intervalId = ref<number | null>(null)
  const warningPlayed = ref(false)

  const WARNING_THRESHOLD = 60 // 1 minuta před koncem
  const COUNTDOWN_START = 6 // odpočet posledních 6 sekund (první je tichý warmup)
  const TICK_MS = 250
  const MAX_CUE_STEP = 2 // větší skok = návrat z uspání, zvuky se nepřehrají

  /**
   * Plays the cue for the second the clock just reached. Called only while
   * the clock counts down second by second: after a jump (the phone was asleep)
   * the cues it skipped would be stale, so they are not played. (PKR-16)
   */
  const playCue = (seconds: number) => {
    // Upozornění 1 minuta před koncem
    if (seconds === WARNING_THRESHOLD && !warningPlayed.value) {
      notifications.notifyWarning()
      warningPlayed.value = true
    }
    // Odpočet posledních 6 sekund (první je tichý warmup)
    if (seconds === COUNTDOWN_START) {
      notifications.warmup()
    } else if (seconds === 1) {
      notifications.notifyLevelEnd()
    } else if (seconds > 1 && seconds < COUNTDOWN_START) {
      notifications.notifyCountdown()
    }
  }

  const update = () => {
    const before = store.remainingSeconds
    const advanced = store.syncClock()

    // Konec levelu - store už přešel na další level
    if (advanced > 0) {
      warningPlayed.value = false
      // Pokud nový level je přestávka, oznámit přestávku (se zpožděním 1s)
      if (advanced === 1 && store.isBreak) {
        setTimeout(() => {
          notifications.notifyBreak()
        }, 1000)
      }
      return
    }

    const now = store.remainingSeconds
    if (now < before && before - now <= MAX_CUE_STEP) {
      for (let s = before - 1; s >= now; s--) playCue(s)
    }
  }

  const startInterval = () => {
    if (intervalId.value) return
    // Častěji než jednou za sekundu, aby displej nezaostával za hodinami
    intervalId.value = window.setInterval(update, TICK_MS)
  }

  const handleVisibilityChange = () => {
    if (document.visibilityState === 'visible') update()
  }
  document.addEventListener('visibilitychange', handleVisibilityChange)

  const stopInterval = () => {
    if (intervalId.value) {
      clearInterval(intervalId.value)
      intervalId.value = null
    }
  }

  // Sleduj změny isRunning
  watch(
    () => store.isRunning,
    (running) => {
      if (running) {
        startInterval()
      } else {
        stopInterval()
      }
    },
    { immediate: true }
  )

  // Resetuj warning flag při změně levelu
  watch(
    () => store.currentLevelIndex,
    () => {
      warningPlayed.value = false
    }
  )

  onUnmounted(() => {
    stopInterval()
    document.removeEventListener('visibilitychange', handleVisibilityChange)
  })

  return {
    notifications,
  }
}
