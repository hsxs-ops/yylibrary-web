<script setup lang="ts">
import { reactive, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import type { FormInstance, FormRules } from 'element-plus'
import { BookOpen, Library, Lock, LogIn, UserRound } from '@lucide/vue'
import { useUserStore } from '@/stores/user'
import { sanitizeRedirect } from '@/router'
import { getErrorMessage } from '@/utils/request'
import TurnstileWidget from '@/components/common/TurnstileWidget.vue'
import { getTurnstileSiteKey } from '@/composables/useTurnstile'

interface LoginForm {
  username: string
  password: string
}

const route = useRoute()
const router = useRouter()
const userStore = useUserStore()

const formRef = ref<FormInstance>()
const loading = ref(false)

/** 是否启用了 Cloudflare Turnstile 人机验证（site key 非空时启用） */
const turnstileEnabled = getTurnstileSiteKey().length > 0
const turnstileRef = ref<InstanceType<typeof TurnstileWidget> | null>(null)
const turnstileToken = ref('')
const turnstileError = ref(false)

function handleTurnstileToken(token: string): void {
  turnstileToken.value = token
  turnstileError.value = false
}

function handleTurnstileExpired(): void {
  turnstileToken.value = ''
}

function handleTurnstileError(): void {
  turnstileToken.value = ''
  turnstileError.value = true
}

/** 清空旧 token 并重置组件（token 单次有效，每次失败后需重新验证） */
function resetTurnstile(): void {
  turnstileToken.value = ''
  void turnstileRef.value?.reset()
}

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
  if (turnstileEnabled && !turnstileToken.value) {
    ElMessage.warning(turnstileError.value ? '人机验证加载失败，请刷新页面后重试' : '请先完成人机验证')
    return
  }

  loading.value = true
  try {
    await userStore.login({
      username: form.username.trim(),
      password: form.password,
      ...(turnstileEnabled ? { turnstileToken: turnstileToken.value } : {}),
    })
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
    // Turnstile token 单次有效，认证失败（含人机校验失败）后必须重新验证
    resetTurnstile()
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
  <div class="paper-texture relative flex min-h-screen items-center justify-center overflow-hidden bg-paper px-4 py-10">
    <RouterLink
      to="/"
      class="absolute left-5 top-5 z-10 inline-flex items-center gap-2 text-sm text-muted transition-colors hover:text-brand-700 lg:left-8 lg:top-8"
    >
      <Library :size="17" />
      返回首页
    </RouterLink>

    <div
      class="relative grid w-full max-w-[980px] overflow-hidden rounded-[28px] border border-line bg-card shadow-lift md:grid-cols-[0.92fr_1.08fr]"
    >
      <!-- 品牌区 -->
      <div class="relative hidden flex-col justify-between overflow-hidden bg-brand-800 p-10 text-paper md:flex lg:p-12">
        <div
          class="pointer-events-none absolute inset-0 opacity-70"
          style="background-image: radial-gradient(ellipse 70% 50% at 80% 0%, rgba(199,162,74,.2), transparent 60%), radial-gradient(ellipse 60% 50% at 0% 100%, rgba(60,118,96,.45), transparent 65%)"
        ></div>
        <div class="pointer-events-none absolute inset-6 rounded-[18px] border border-white/12"></div>

        <div class="relative flex items-center gap-3">
          <span class="flex h-11 w-11 items-center justify-center rounded-[14px] bg-white/10">
            <Library :size="23" :stroke-width="1.7" />
          </span>
          <div class="leading-none">
            <p class="font-display text-xl font-semibold tracking-[0.16em]">拾卷</p>
            <p class="mt-1.5 text-[10px] tracking-[0.28em] text-brand-200">图书馆借阅平台</p>
          </div>
        </div>

        <div class="relative my-10">
          <span class="font-display text-5xl leading-none text-gold/70">「</span>
          <h1 class="mt-1 font-display text-[30px] font-semibold leading-[1.6] tracking-wide">
            让每一本书，<br />
            都找到它的读者。
          </h1>
          <p class="mt-5 max-w-xs text-[13px] leading-7 text-brand-100/75">
            在线检索馆藏、自助借阅与续借、随时查看借阅记录与到期提醒，让阅读回到简单而专注的样子。
          </p>
          <div class="mt-9 space-y-3.5 text-[13px] text-brand-50/90">
            <div class="flex items-center gap-2.5">
              <BookOpen :size="16" class="text-gold" />
              <span>馆藏图书分类浏览与搜索</span>
            </div>
            <div class="flex items-center gap-2.5">
              <UserRound :size="16" class="text-gold" />
              <span>读者自助借阅、续借与归还</span>
            </div>
            <div class="flex items-center gap-2.5">
              <Lock :size="16" class="text-gold" />
              <span>安全登录，借阅记录清晰可查</span>
            </div>
          </div>
        </div>

        <p class="relative text-[11px] tracking-wide text-brand-200/70">© 拾卷 · 课程大作业作品</p>
      </div>

      <!-- 表单区 -->
      <div class="p-7 sm:p-9 md:p-10 lg:p-12">
        <div class="mb-8 flex items-center gap-2.5 md:hidden">
          <span class="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-800 text-paper">
            <Library :size="18" />
          </span>
          <div class="leading-none">
            <p class="font-display text-lg font-semibold tracking-[0.16em] text-ink">拾卷</p>
            <p class="mt-1 text-[9px] tracking-[0.24em] text-muted">图书馆借阅平台</p>
          </div>
        </div>

        <p class="eyebrow">Welcome Back</p>
        <h2 class="mt-2.5 font-display text-[28px] font-semibold tracking-wide text-ink">欢迎回来</h2>
        <p class="mt-2 text-sm text-muted">登录账号，继续你的阅读之旅。</p>

        <el-form ref="formRef" :model="form" :rules="rules" label-position="top" class="mt-8" @submit.prevent>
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

          <div v-if="turnstileEnabled" class="mb-1">
            <TurnstileWidget
              ref="turnstileRef"
              theme="light"
              @token="handleTurnstileToken"
              @expired="handleTurnstileExpired"
              @error="handleTurnstileError"
            />
            <p v-if="turnstileError" class="mt-1.5 text-xs text-red-500">人机验证加载失败，请刷新页面重试</p>
            <p v-else class="mt-1.5 text-xs text-muted">登录前请完成 Cloudflare 人机验证</p>
          </div>

          <el-button
            type="primary"
            size="large"
            class="mt-2 w-full !rounded-full"
            :loading="loading"
            @click="handleSubmit"
          >
            <LogIn v-if="!loading" :size="16" class="mr-1.5" />
            登录
          </el-button>
        </el-form>

        <div class="mt-5 text-center text-sm text-muted">
          还没有账号？
          <button type="button" class="font-medium text-brand-700 hover:text-brand-800" @click="goRegister">
            立即注册
          </button>
        </div>

        <div class="mt-7 rounded-2xl border border-line/80 bg-paper-2/45 p-4 text-xs leading-relaxed text-muted">
          <p class="mb-2 font-medium text-ink/70">演示账号（点击填充）</p>
          <div class="flex flex-wrap gap-2">
            <button
              type="button"
              class="rounded-full border border-line bg-card px-3 py-1.5 text-muted transition-colors hover:border-brand-300 hover:text-brand-700"
              @click="fillDemo('admin', 'Admin@123')"
            >
              管理员：admin / Admin@123
            </button>
            <button
              type="button"
              class="rounded-full border border-line bg-card px-3 py-1.5 text-muted transition-colors hover:border-brand-300 hover:text-brand-700"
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
