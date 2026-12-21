<script setup lang="ts">
import { ref, nextTick, onBeforeUnmount, useId } from 'vue'

// A styled tooltip: shown on hover and keyboard focus, and on tap on touch
// screens, where there is no hover. It is teleported to the body with fixed
// positioning, so a dialog's overflow cannot clip it. (PKR-23)
interface Properties {
  text: string
}

defineProps<Properties>()
defineOptions({ inheritAttrs: false })

const TOUCH_HIDE_MS = 3000
const EDGE = 8 // nejmenší odstup od okraje obrazovky
const GAP = 8 // mezera mezi prvkem a bublinou

const id = useId()
const trigger = ref<HTMLElement | null>(null)
const bubble = ref<HTMLElement | null>(null)
const isVisible = ref(false)
const position = ref({ top: 0, left: 0, arrowLeft: 0, below: false })
let hideTimer: number | undefined

async function show() {
  window.clearTimeout(hideTimer)
  isVisible.value = true
  await nextTick()
  place()
}

function hide() {
  window.clearTimeout(hideTimer)
  isVisible.value = false
}

/** Above the trigger, or below it when there is no room; kept inside the screen. */
function place() {
  if (!trigger.value || !bubble.value) return
  const rect = trigger.value.getBoundingClientRect()
  const width = bubble.value.offsetWidth
  const height = bubble.value.offsetHeight
  const center = rect.left + rect.width / 2
  const left = Math.min(Math.max(center - width / 2, EDGE), window.innerWidth - width - EDGE)
  const below = rect.top - height - GAP < EDGE
  position.value = {
    top: below ? rect.bottom + GAP : rect.top - height - GAP,
    left,
    arrowLeft: center - left,
    below,
  }
}

function onPointerEnter(event: PointerEvent) {
  if (event.pointerType === 'mouse') show()
}

function onPointerLeave(event: PointerEvent) {
  if (event.pointerType === 'mouse') hide()
}

// A tap does not hover, so it shows the tooltip for a while instead
function onPointerUp(event: PointerEvent) {
  if (event.pointerType === 'mouse') return
  show()
  hideTimer = window.setTimeout(hide, TOUCH_HIDE_MS)
}

function onOutsidePointer(event: PointerEvent) {
  if (!trigger.value?.contains(event.target as Node)) hide()
}

document.addEventListener('pointerdown', onOutsidePointer)
window.addEventListener('scroll', hide, true)
onBeforeUnmount(() => {
  window.clearTimeout(hideTimer)
  document.removeEventListener('pointerdown', onOutsidePointer)
  window.removeEventListener('scroll', hide, true)
})
</script>

<template>
  <span
    ref="trigger"
    v-bind="$attrs"
    :aria-describedby="isVisible ? id : undefined"
    @pointerenter="onPointerEnter"
    @pointerleave="onPointerLeave"
    @pointerup="onPointerUp"
    @focusin="show"
    @focusout="hide"
  >
    <slot />
  </span>

  <Teleport to="body">
    <Transition name="tooltip">
      <div
        v-if="isVisible"
        :id="id"
        ref="bubble"
        role="tooltip"
        class="fixed z-[200] max-w-[16rem] px-3 py-2 rounded-lg bg-gray-950 text-gray-100 text-xs leading-snug font-normal normal-case tracking-normal text-left shadow-xl ring-1 ring-white/10 pointer-events-none"
        :style="{ top: `${position.top}px`, left: `${position.left}px` }"
      >
        {{ text }}
        <span
          class="absolute w-2.5 h-2.5 bg-gray-950 rotate-45 -translate-x-1/2"
          :class="position.below ? '-top-1 border-l border-t border-white/10' : '-bottom-1 border-r border-b border-white/10'"
          :style="{ left: `${position.arrowLeft}px` }"
        />
      </div>
    </Transition>
  </Teleport>
</template>

<style scoped>
.tooltip-enter-active,
.tooltip-leave-active {
  transition: opacity 0.12s ease;
}

.tooltip-enter-from,
.tooltip-leave-to {
  opacity: 0;
}
</style>
