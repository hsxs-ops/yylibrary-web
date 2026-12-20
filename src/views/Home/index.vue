<script setup lang="ts">
import { ref } from 'vue'
import { CircleAlert, RefreshCw, Server } from '@lucide/vue'
import { getHealth } from '@/api'
import { getErrorMessage } from '@/utils/request'

const techStack = [
  'Vue 3',
  'TypeScript',
  'Vite',
  'Pinia',
  'Vue Router',
  'Element Plus',
  'Tailwind CSS v4',
  'Axios',
  '@lucide/vue',
  'Turnstile',
  'Cloudflare R2',
]

const checking = ref(false)
const healthStatus = ref<string | null>(null)
const errorMessage = ref('')

async function checkHealth(): Promise<void> {
  checking.value = true
  healthStatus.value = null
  errorMessage.value = ''
  try {
    const data = await getHealth()
    healthStatus.value = data.status
  } catch (err) {
    errorMessage.value = getErrorMessage(err)
  } finally {
    checking.value = false
  }
}
</script>

<template>
  <main class="flex min-h-screen items-center justify-center px-4 py-10">
    <section class="card w-full max-w-2xl">
      <div class="flex items-center gap-3">
        <div class="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
          <Server :size="22" />
        </div>
        <div>
          <h1 class="text-2xl font-semibold text-slate-900">final exam homework</h1>
          <p class="text-sm text-slate-500">前后端分离课程大作业 · 前端骨架占位页</p>
        </div>
      </div>

      <div class="mt-6">
        <h2 class="mb-3 text-sm font-medium text-slate-600">技术栈</h2>
        <div class="flex flex-wrap gap-2">
          <el-tag v-for="item in techStack" :key="item" type="info" effect="plain" round>
            {{ item }}
          </el-tag>
        </div>
      </div>

      <div class="mt-6 border-t border-slate-100 pt-6">
        <h2 class="mb-3 text-sm font-medium text-slate-600">后端连通性</h2>
        <div class="flex flex-wrap items-center gap-3">
          <el-button type="primary" :loading="checking" @click="checkHealth">
            <RefreshCw v-if="!checking" :size="16" class="mr-1" />
            检查后端连接
          </el-button>
          <el-tag v-if="healthStatus" type="success" effect="light">
            后端状态：{{ healthStatus }}
          </el-tag>
          <el-tag v-if="errorMessage" type="danger" effect="light">
            <span class="inline-flex items-center gap-1">
              <CircleAlert :size="14" />
              {{ errorMessage }}
            </span>
          </el-tag>
        </div>
        <p class="mt-3 text-xs text-slate-400">调用 GET /api/health，仅用于验证前后端骨架连通。</p>
      </div>
    </section>
  </main>
</template>
