<script setup lang="ts">
import { useRouter } from 'vue-router'
import { BookX, House } from '@lucide/vue'

const router = useRouter()
</script>

<template>
  <div class="paper-texture flex min-h-screen items-center justify-center bg-paper px-4 py-10">
    <div class="card w-full max-w-md text-center">
      <div class="mx-auto flex h-16 w-16 items-center justify-center rounded-[18px] bg-brand-50 text-brand-700">
        <BookX :size="32" :stroke-width="1.6" />
      </div>
      <p class="mt-5 font-display text-6xl font-semibold tracking-[0.18em] text-line">404</p>
      <h1 class="mt-3 font-display text-2xl font-semibold tracking-wide text-ink">页面不存在</h1>
      <p class="mt-3 text-sm leading-7 text-muted">
        你访问的页面可能已被移除、名称已更改，或暂时不可用。
      </p>
      <div class="mt-7 flex justify-center gap-3">
        <el-button class="!rounded-full" @click="router.back()">返回上一页</el-button>
        <el-button type="primary" class="!rounded-full" @click="router.push('/')">
          <House :size="15" class="mr-1" />
          返回首页
        </el-button>
      </div>
    </div>
  </div>
</template>
