<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { resolvePublicUrl } from '@/utils/mediaUrl'
import { bookInitial, coverGradient } from '@/utils/cover'

const props = withDefaults(
  defineProps<{
    title: string
    coverUrl?: string | null
    /** 占位首字大小 */
    size?: 'sm' | 'md' | 'lg'
  }>(),
  { coverUrl: null, size: 'md' },
)

const imageFailed = ref(false)

watch(
  () => props.coverUrl,
  () => {
    imageFailed.value = false
  },
)

const imageSrc = computed(() => resolvePublicUrl(props.coverUrl))
const showImage = computed(() => Boolean(imageSrc.value) && !imageFailed.value)
const initial = computed(() => bookInitial(props.title))
const gradient = computed(() => coverGradient(props.title))

const initialClass = computed(() => {
  if (props.size === 'sm') return 'text-lg'
  if (props.size === 'lg') return 'text-5xl md:text-6xl'
  return 'text-3xl'
})
</script>

<template>
  <div
    class="relative flex h-full w-full items-center justify-center overflow-hidden"
    :style="showImage ? undefined : { backgroundImage: gradient }"
  >
    <img
      v-if="showImage"
      :src="imageSrc"
      :alt="title"
      class="h-full w-full object-cover"
      @error="imageFailed = true"
    />
    <span v-else class="select-none font-serif font-bold tracking-wide text-white/95" :class="initialClass">
      {{ initial }}
    </span>
  </div>
</template>
