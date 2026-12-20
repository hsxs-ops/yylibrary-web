<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { resolvePublicUrl } from '@/utils/mediaUrl'
import { bookInitial, coverPalette, coverSerial } from '@/utils/cover'

const props = withDefaults(
  defineProps<{
    title: string
    coverUrl?: string | null
    /** 占位字 / 封面细节尺寸 */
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
const palette = computed(() => coverPalette(props.title))
const serial = computed(() => coverSerial(props.title))
const initial = computed(() => bookInitial(props.title))

/** 短书名竖排更有书卷气，长书名保持横排以免溢出 */
const isVertical = computed(() => {
  if (props.size === 'sm') return false
  const length = Array.from(props.title.trim()).length
  return length > 0 && length <= 7
})

const titleClass = computed(() => {
  if (props.size === 'sm') return 'text-[11px] leading-[1.5]'
  if (props.size === 'lg') return 'text-2xl leading-[1.7] md:text-[28px]'
  return 'text-[15px] leading-[1.65]'
})

const metaVisible = computed(() => props.size !== 'sm')
</script>

<template>
  <div
    class="relative flex h-full w-full select-none overflow-hidden"
    :style="{ backgroundColor: palette.from, color: palette.ink }"
  >
    <img
      v-if="showImage"
      :src="imageSrc"
      :alt="title"
      class="h-full w-full object-cover"
      @error="imageFailed = true"
    />
    <template v-else>
      <!-- 纸张肌理与光晕 -->
      <div
        class="pointer-events-none absolute inset-0 opacity-80"
        :style="{
          backgroundImage: `radial-gradient(ellipse 90% 60% at 22% 8%, rgba(255,255,255,.16), transparent 58%), radial-gradient(ellipse 80% 60% at 90% 100%, rgba(0,0,0,.24), transparent 62%), linear-gradient(160deg, transparent 30%, ${palette.to} 100%)`,
        }"
      ></div>
      <!-- 书脊 -->
      <div
        class="absolute inset-y-0 left-0 w-[7%] border-r border-white/10"
        :style="{ backgroundColor: palette.to, boxShadow: 'inset -2px 0 3px rgba(0,0,0,.18)' }"
      ></div>
      <div class="absolute inset-y-[3%] left-[8.5%] w-px bg-white/15"></div>

      <!-- 细内框 -->
      <div
        class="pointer-events-none absolute inset-[8%] rounded-[2px] border"
        :style="{ borderColor: palette.line }"
      ></div>

      <!-- 内容 -->
      <div
        class="relative z-10 flex h-full w-full flex-col"
        :class="size === 'sm' ? 'px-[11%] py-[9%]' : size === 'lg' ? 'px-[10%] py-[8%]' : 'px-[10%] py-[8.5%]'"
      >
        <div
          v-if="metaVisible"
          class="flex items-center justify-between text-[8px] tracking-[0.28em]"
          :style="{ color: palette.soft }"
        >
          <span>拾卷</span>
          <span class="font-display tracking-[0.2em]">藏</span>
        </div>

        <div class="flex min-h-0 flex-1 items-center justify-center py-1 text-center">
          <p
            v-if="isVertical"
            class="font-display max-h-full overflow-hidden font-medium tracking-[0.2em]"
            :class="titleClass"
            style="writing-mode: vertical-rl; text-orientation: upright"
          >
            {{ title }}
          </p>
          <p
            v-else
            class="font-display line-clamp-3 max-w-full font-medium tracking-[0.08em]"
            :class="titleClass"
          >
            {{ title }}
          </p>
        </div>

        <div v-if="metaVisible" class="flex items-center gap-2">
          <span class="text-[8px] tracking-[0.22em]" :style="{ color: palette.soft }">图书馆藏</span>
          <span class="h-px flex-1" :style="{ backgroundColor: palette.line }"></span>
          <span class="font-display text-[8px] tracking-[0.12em]" :style="{ color: palette.soft }">
            {{ serial }}
          </span>
        </div>
        <div v-else class="flex items-end justify-between">
          <span class="text-[7px] tracking-[0.2em]" :style="{ color: palette.soft }">馆藏</span>
          <span class="font-display text-[8px]" :style="{ color: palette.soft }">{{ initial }}</span>
        </div>
      </div>
    </template>
  </div>
</template>
