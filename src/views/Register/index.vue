<script setup lang="ts">
import { reactive, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import type { FormInstance, FormRules } from 'element-plus'
import { ArrowLeft, BookOpen, Clock, Library, Lock, Mail, Phone, UserPlus, UserRound } from '@lucide/vue'
import { register } from '@/api/auth'
import { getErrorMessage } from '@/utils/request'
import type { RegisterPayload } from '@/types/auth'

interface RegisterForm {
  username: string
  password: string
  confirmPassword: string
  realName: string
  phone: string
  email: string
}

const route = useRoute()
const router = useRouter()

const formRef = ref<FormInstance>()
const loading = ref(false)
const form = reactive<RegisterForm>({
  username: '',
  password: '',
  confirmPassword: '',
  realName: '',
  phone: '',
  email: '',
})

const rules: FormRules = {
  username: [
    { required: true, message: '请输入用户名', trigger: 'blur' },
    {
      pattern: /^[a-zA-Z0-9_]{3,20}$/,
      message: '用户名为 3-20 位字母、数字或下划线',
      trigger: 'blur',
    },
  ],
  password: [
    { required: true, message: '请输入密码', trigger: 'blur' },
    { min: 6, max: 32, message: '密码长度为 6-32 位', trigger: 'blur' },
  ],
  confirmPassword: [
    { required: true, message: '请再次输入密码', trigger: 'blur' },
    {
      validator: (_rule, value, callback) => {
        if (!value) {
          callback(new Error('请再次输入密码'))
        } else if (value !== form.password) {
          callback(new Error('两次输入的密码不一致'))
        } else {
          callback()
        }
      },
      trigger: 'blur',
    },
  ],
  realName: [{ max: 50, message: '姓名长度不能超过 50 个字符', trigger: 'blur' }],
  phone: [
    {
      validator: (_rule, value, callback) => {
        const trimmed = String(value ?? '').trim()
        if (trimmed && !/^1[3-9]\d{9}$/.test(trimmed)) {
          callback(new Error('请输入正确的 11 位手机号'))
        } else {
          callback()
        }
      },
      trigger: 'blur',
    },
  ],
  email: [
    {
      validator: (_rule, value, callback) => {
        const trimmed = String(value ?? '').trim()
        if (trimmed && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
          callback(new Error('请输入正确的邮箱地址'))
        } else {
          callback()
        }
      },
      trigger: 'blur',
    },
  ],
}

async function handleSubmit(): Promise<void> {
  if (!formRef.value) return
  const valid = await formRef.value.validate().catch(() => false)
  if (!valid) return

  loading.value = true
  try {
    const payload: RegisterPayload = {
      username: form.username.trim(),
      password: form.password,
      realName: form.realName.trim() || undefined,
      phone: form.phone.trim() || undefined,
      email: form.email.trim() || undefined,
    }
    await register(payload)
    ElMessage.success('注册成功，请使用新账号登录')
    const redirect = route.query.redirect
    await router.push({
      path: '/login',
      query: typeof redirect === 'string' && redirect ? { redirect } : undefined,
    })
  } catch (err) {
    ElMessage.error(getErrorMessage(err))
  } finally {
    loading.value = false
  }
}

function goLogin(): void {
  const redirect = route.query.redirect
  void router.push({
    path: '/login',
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
      class="relative grid w-full max-w-[1040px] overflow-hidden rounded-[28px] border border-line bg-card shadow-lift md:grid-cols-[0.82fr_1.18fr]"
    >
      <!-- 品牌区 -->
      <div class="relative hidden flex-col justify-between overflow-hidden bg-brand-800 p-10 text-paper md:flex lg:p-12">
        <div
          class="pointer-events-none absolute inset-0 opacity-70"
          style="background-image: radial-gradient(ellipse 70% 50% at 20% 0%, rgba(199,162,74,.18), transparent 60%), radial-gradient(ellipse 60% 55% at 100% 100%, rgba(60,118,96,.5), transparent 65%)"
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
          <h1 class="font-display text-[30px] font-semibold leading-[1.6] tracking-wide">
            开启你的<br />
            借阅档案。
          </h1>
          <p class="mt-5 max-w-[15rem] text-[13px] leading-7 text-brand-100/75">
            注册成为读者，即可在线借阅馆藏、管理借阅记录，并收到到期提醒。
          </p>
          <div class="mt-9 space-y-3.5 text-[13px] text-brand-50/90">
            <div class="flex items-center gap-2.5">
              <BookOpen :size="16" class="text-gold" />
              <span>同时最多借阅 5 本图书</span>
            </div>
            <div class="flex items-center gap-2.5">
              <Clock :size="16" class="text-gold" />
              <span>单次借期 30 天，可续借 1 次</span>
            </div>
            <div class="flex items-center gap-2.5">
              <Lock :size="16" class="text-gold" />
              <span>账号信息与借阅记录安全保存</span>
            </div>
          </div>
        </div>

        <p class="relative text-[11px] tracking-wide text-brand-200/70">© 拾卷 · 课程大作业作品</p>
      </div>

      <!-- 表单区 -->
      <div class="p-7 sm:p-9 md:p-9 lg:p-10">
        <div class="mb-7 flex items-center gap-2.5 md:hidden">
          <span class="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-800 text-paper">
            <Library :size="18" />
          </span>
          <div class="leading-none">
            <p class="font-display text-lg font-semibold tracking-[0.16em] text-ink">拾卷</p>
            <p class="mt-1 text-[9px] tracking-[0.24em] text-muted">图书馆借阅平台</p>
          </div>
        </div>

        <p class="eyebrow">Join The Library</p>
        <h2 class="mt-2.5 font-display text-[28px] font-semibold tracking-wide text-ink">注册读者账号</h2>
        <p class="mt-2 text-sm text-muted">填写以下信息即可成为读者，开启借阅之旅。</p>

        <el-form ref="formRef" :model="form" :rules="rules" label-position="top" class="mt-7" @submit.prevent>
          <el-form-item label="用户名" prop="username">
            <el-input
              v-model="form.username"
              size="large"
              placeholder="3-20 位字母、数字或下划线"
              autocomplete="username"
              :prefix-icon="UserRound"
            />
          </el-form-item>

          <div class="grid gap-x-4 sm:grid-cols-2">
            <el-form-item label="密码" prop="password">
              <el-input
                v-model="form.password"
                size="large"
                type="password"
                show-password
                placeholder="6-32 位密码"
                autocomplete="new-password"
                :prefix-icon="Lock"
              />
            </el-form-item>
            <el-form-item label="确认密码" prop="confirmPassword">
              <el-input
                v-model="form.confirmPassword"
                size="large"
                type="password"
                show-password
                placeholder="请再次输入密码"
                autocomplete="new-password"
                :prefix-icon="Lock"
              />
            </el-form-item>
          </div>

          <div class="grid gap-x-4 sm:grid-cols-2">
            <el-form-item label="姓名（选填）" prop="realName">
              <el-input v-model="form.realName" size="large" placeholder="请输入真实姓名" maxlength="50" />
            </el-form-item>
            <el-form-item label="手机号（选填）" prop="phone">
              <el-input v-model="form.phone" size="large" placeholder="11 位手机号" maxlength="11" :prefix-icon="Phone" />
            </el-form-item>
          </div>

          <el-form-item label="邮箱（选填）" prop="email">
            <el-input v-model="form.email" size="large" placeholder="name@example.com" maxlength="100" :prefix-icon="Mail" />
          </el-form-item>

          <el-button
            type="primary"
            size="large"
            class="mt-3 w-full !rounded-full"
            :loading="loading"
            @click="handleSubmit"
          >
            <UserPlus v-if="!loading" :size="16" class="mr-1.5" />
            注册
          </el-button>
        </el-form>

        <div class="mt-5 text-center text-sm text-muted">
          已有账号？
          <button type="button" class="font-medium text-brand-700 hover:text-brand-800" @click="goLogin">
            返回登录
          </button>
        </div>

        <div class="mt-4 text-center">
          <button
            type="button"
            class="inline-flex items-center gap-1 text-xs text-muted/80 transition-colors hover:text-ink"
            @click="goLogin"
          >
            <ArrowLeft :size="13" />
            返回登录页
          </button>
        </div>
      </div>
    </div>
  </div>
</template>
