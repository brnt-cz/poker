import { ref, onMounted, onUnmounted } from 'vue'

export function useWakeLock() {
  const isSupported = ref(false)
  const isActive = ref(false)
  let wakeLock: WakeLockSentinel | null = null
  // Whether the user turned the lock on. The browser drops the lock whenever
  // the page is hidden, so `isActive` alone cannot say whether to take it
  // back on return (PKR-17).
  let isWanted = false

  const acquire = async () => {
    try {
      wakeLock = await navigator.wakeLock.request('screen')
      isActive.value = true

      wakeLock.addEventListener('release', () => {
        wakeLock = null
        isActive.value = false
      })

      return true
    } catch (err) {
      console.error('Wake Lock error:', err)
      isActive.value = false
      return false
    }
  }

  const request = async () => {
    if (!isSupported.value) return false
    isWanted = true
    return acquire()
  }

  const release = async () => {
    isWanted = false
    if (wakeLock) {
      try {
        await wakeLock.release()
        wakeLock = null
        isActive.value = false
      } catch (err) {
        console.error('Wake Lock release error:', err)
      }
    }
  }

  // Znovu aktivovat po návratu na stránku
  const handleVisibilityChange = async () => {
    if (document.visibilityState === 'visible' && isWanted && !wakeLock) {
      await acquire()
    }
  }

  onMounted(() => {
    isSupported.value = 'wakeLock' in navigator
    document.addEventListener('visibilitychange', handleVisibilityChange)
  })

  onUnmounted(async () => {
    document.removeEventListener('visibilitychange', handleVisibilityChange)
    await release()
  })

  return {
    isSupported,
    isActive,
    request,
    release,
  }
}
