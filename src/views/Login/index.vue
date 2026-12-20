<script setup lang="ts">
import { reactive, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import type { FormInstance, FormRules } from 'element-plus'
import { BookOpen, Library, Lock, LogIn, UserRound } from '@lucide/vue'
import { useUserStore } from '@/stores/user'
import { sanitizeRedirect } from '@/router'
import { getErrorMessage } from '@/utils/request'

interface LoginForm {
  username: string
  password: string
}

const route = useRoute()
const router = useRouter()
const userStore = useUserStore()

const formRef = ref<FormInstance>()
const loading = ref(false)
const form = reactive<LoginForm>({
  username: '',
  password: '',
})

const rules: FormRules = {
  username: [
    { required: true, message: '请输入用户名', trigger: 'blur' },
    { max: 50, message: '用户名长度不能超过 50 个字符', trigger: 'blur' },
  ],
  password: [
    { required: true, message: '请输入密码', trigger: 'blur' },
    { max: 32, message: '密码长度不能超过 32 个字符', trigger: 'blur' },
  ],
}

function fillDemo(username: string, password: string): void {
  form.username = username
  form.password = password
}

async function handleSubmit(): Promise<void> {
  if (!formRef.value) return
  const valid = await formRef.value.validate().catch(() => false)
  if (!valid) return

  loading.value = true
  try {
    await userStore.login({ username: form.username.trim(), password: form.password })
    ElMessage.success('登录成功')
    const rawRedirect = route.query.redirect
    const target =
      typeof rawRedirect === 'string' && rawRedirect.trim().length > 0
        ? sanitizeRedirect(rawRedirect)
        : userStore.isLibrarian
          ? '/admin/dashboard'
          : '/books'
    await router.replace(target)
  } catch (err) {
    ElMessage.error(getErrorMessage(err))
  } finally {
    loading.value = false
  }
}

function goRegister(): void {
  const redirect = route.query.redirect
  void router.push({
    path: '/register',
    query: typeof redirect === 'string' && redirect ? { redirect } : undefined,
  })
}
</script>

<template>
  <div class="relative flex min-h-screen items-center justify-center overflow-hidden bg-gradient-to-br from-slate-900 via-blue-950 to-indigo-950 px-4 py-10">
    <div class="pointer-events-none absolute -left-24 -top-24 h-80 w-80 rounded-full bg-blue-500/20 blur-3xl"></div>
    <div class="pointer-events-none absolute -bottom-24 -right-16 h-96 w-96 rounded-full bg-indigo-500/20 blur-3xl"></div>

    <div class="relative grid w-full max-w-4xl overflow-hidden rounded-3xl bg-white shadow-2xl md:grid-cols-2">
      <!-- 品牌区 -->
      <div class="hidden flex-col justify-between bg-gradient-to-br from-blue-700 via-blue-700 to-indigo-700 p-10 text-white md:flex">
        <div class="flex items-center gap-3">
          <span class="flex h-11 w-11 items-center justify-center rounded-2xl bg-white/15">
            <Library :size="24" />
          </span>
          <div>
            <p class="text-lg font-semibold">图书借阅平台</p>
            <p class="text-xs text-blue-100">Library Borrowing Platform</p>
          </div>
        </div>

        <div>
          <h1 class="text-3xl font-bold leading-snug">
            让每一本书<br />
            都找到它的读者
          </h1>
          <p class="mt-4 text-sm leading-relaxed text-blue-100">
            在线检索馆藏图书、自助借阅与续借、随时查看借阅记录与到期提醒，让阅读更简单。
          </p>
          <div class="mt-8 space-y-3 text-sm text-blue-50">
            <div class="flex items-center gap-2">
              <BookOpen :size="16" class="text-blue-200" />
              <span>馆藏图书分类浏览与搜索</span>
            </div>
            <div class="flex items-center gap-2">
              <UserRound :size="16" class="text-blue-200" />
              <span>读者自助借阅、续借与归还</span>
            </div>
            <div class="flex items-center gap-2">
              <Lock :size="16" class="text-blue-200" />
              <span>安全登录，个人借阅记录清晰可查</span>
            </div>
          </div>
        </div>

        <p class="text-xs text-blue-200">© 图书借阅平台 · 课程设计作品</p>
      </div>

      <!-- 表单区 -->
      <div class="p-8 md:p-10">
        <div class="mb-8 md:hidden">
          <div class="flex items-center gap-2 text-blue-700">
            <Library :size="22" />
            <span class="text-base font-semibold">图书借阅平台</span>
          </div>
        </div>

        <h2 class="text-2xl font-bold text-slate-900">欢迎回来</h2>
        <p class="mt-1.5 text-sm text-slate-500">登录账号，继续你的阅读之旅</p>

        <el-form ref="formRef" :model="form" :rules="rules" label-position="top" class="mt-7" @submit.prevent>
          <el-form-item label="用户名" prop="username">
            <el-input
              v-model="form.username"
              size="large"
              placeholder="请输入用户名"
              autocomplete="username"
              :prefix-icon="UserRound"
              @keyup.enter="handleSubmit"
            />
          </el-form-item>
          <el-form-item label="密码" prop="password">
            <el-input
              v-model="form.password"
              size="large"
              type="password"
              show-password
              placeholder="请输入密码"
              autocomplete="current-password"
              :prefix-icon="Lock"
              @keyup.enter="handleSubmit"
            />
          </el-form-item>

          <el-button
            type="primary"
            size="large"
            class="mt-2 w-full"
            :loading="loading"
            @click="handleSubmit"
          >
            <LogIn v-if="!loading" :size="16" class="mr-1.5" />
            登录
          </el-button>
        </el-form>

        <div class="mt-5 text-center text-sm text-slate-500">
          还没有账号？
          <button type="button" class="font-medium text-blue-600 hover:text-blue-700" @click="goRegister">
            立即注册
          </button>
        </div>

        <div class="mt-6 rounded-xl bg-slate-50 p-3.5 text-xs leading-relaxed text-slate-500">
          <p class="mb-1.5 font-medium text-slate-600">演示账号（点击填充）</p>
          <div class="flex flex-wrap gap-2">
            <button
              type="button"
              class="rounded-md border border-slate-200 bg-white px-2.5 py-1 text-slate-600 transition-colors hover:border-blue-300 hover:text-blue-600"
              @click="fillDemo('admin', 'Admin@123')"
            >
              管理员：admin / Admin@123
            </button>
            <button
              type="button"
              class="rounded-md border border-slate-200 bg-white px-2.5 py-1 text-slate-600 transition-colors hover:border-blue-300 hover:text-blue-600"
              @click="fillDemo('reader01', 'Reader@123')"
            >
              读者：reader01 / Reader@123
            </button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
