<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { useTurnstile } from '@/composables/useTurnstile'

const props = withDefaults(
  defineProps<{
    theme?: 'light' | 'dark' | 'auto'
  }>(),
  { theme: 'auto' },
)

const emit = defineEmits<{
  token: [token: string]
  expired: []
  error: []
}>()

const containerRef = ref<HTMLDivElement | null>(null)

const { enabled, render, reset, destroy } = useTurnstile({
  theme: props.theme,
  onToken: (token) => emit('token', token),
  onExpired: () => emit('expired'),
  onError: () => emit('error'),
})

onMounted(() => {
  if (enabled && containerRef.value) {
    void render(containerRef.value)
  }
})

onBeforeUnmount(() => {
  destroy()
})

defineExpose({ reset })
</script>

<template>
  <!-- site key 未配置时仅保留空容器，不加载脚本、不渲染 -->
  <div ref="containerRef" class="turnstile-widget" :data-enabled="enabled"></div>
</template>

<style scoped>
.turnstile-widget {
  min-height: 0;
}
</style>
