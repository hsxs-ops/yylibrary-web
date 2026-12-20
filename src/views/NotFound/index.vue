<script setup lang="ts">
import { useRouter } from 'vue-router'
import { BookX, House } from '@lucide/vue'

const router = useRouter()
</script>

<template>
  <div class="flex min-h-screen items-center justify-center bg-slate-50 px-4 py-10">
    <div class="card w-full max-w-md text-center">
      <div class="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-blue-50 text-blue-500">
        <BookX :size="32" />
      </div>
      <p class="mt-5 text-5xl font-black tracking-widest text-slate-200">404</p>
      <h1 class="mt-2 text-xl font-semibold text-slate-900">页面不存在</h1>
      <p class="mt-2 text-sm leading-relaxed text-slate-500">
        你访问的页面可能已被移除、名称已更改，或暂时不可用。
      </p>
      <div class="mt-6 flex justify-center gap-3">
        <el-button @click="router.back()">返回上一页</el-button>
        <el-button type="primary" @click="router.push('/books')">
          <House :size="15" class="mr-1" />
          返回首页
        </el-button>
      </div>
    </div>
  </div>
</template>
