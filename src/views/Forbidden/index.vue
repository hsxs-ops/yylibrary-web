<script setup lang="ts">
import { useRouter } from 'vue-router'
import { House, ShieldAlert } from '@lucide/vue'

const router = useRouter()
</script>

<template>
  <div class="flex min-h-screen items-center justify-center bg-slate-50 px-4 py-10">
    <div class="card w-full max-w-md text-center">
      <div class="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-amber-50 text-amber-500">
        <ShieldAlert :size="32" />
      </div>
      <p class="mt-5 text-5xl font-black tracking-widest text-slate-200">403</p>
      <h1 class="mt-2 text-xl font-semibold text-slate-900">无权限访问</h1>
      <p class="mt-2 text-sm leading-relaxed text-slate-500">
        当前账号没有访问该页面的权限。如需使用管理功能，请切换为管理员账号登录。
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
