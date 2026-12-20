<script setup lang="ts">
import { reactive, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import type { FormInstance, FormRules } from 'element-plus'
import { ArrowLeft, Library, Lock, Mail, Phone, UserPlus, UserRound } from '@lucide/vue'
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
  <div class="relative flex min-h-screen items-center justify-center overflow-hidden bg-gradient-to-br from-slate-900 via-blue-950 to-indigo-950 px-4 py-10">
    <div class="pointer-events-none absolute -left-24 -top-24 h-80 w-80 rounded-full bg-blue-500/20 blur-3xl"></div>
    <div class="pointer-events-none absolute -bottom-24 -right-16 h-96 w-96 rounded-full bg-indigo-500/20 blur-3xl"></div>

    <div class="relative w-full max-w-lg rounded-3xl bg-white p-8 shadow-2xl md:p-10">
      <div class="mb-6 flex items-center gap-2 text-blue-700">
        <Library :size="22" />
        <span class="text-sm font-semibold">图书借阅平台</span>
      </div>

      <h2 class="text-2xl font-bold text-slate-900">注册读者账号</h2>
      <p class="mt-1.5 text-sm text-slate-500">填写以下信息即可成为读者，开启借阅之旅</p>

      <el-form ref="formRef" :model="form" :rules="rules" label-position="top" class="mt-6" @submit.prevent>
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

        <el-form-item label="姓名（选填）" prop="realName">
          <el-input v-model="form.realName" size="large" placeholder="请输入真实姓名" maxlength="50" />
        </el-form-item>

        <div class="grid gap-x-4 sm:grid-cols-2">
          <el-form-item label="手机号（选填）" prop="phone">
            <el-input v-model="form.phone" size="large" placeholder="11 位手机号" maxlength="11" :prefix-icon="Phone" />
          </el-form-item>
          <el-form-item label="邮箱（选填）" prop="email">
            <el-input v-model="form.email" size="large" placeholder="name@example.com" maxlength="100" :prefix-icon="Mail" />
          </el-form-item>
        </div>

        <el-button type="primary" size="large" class="mt-2 w-full" :loading="loading" @click="handleSubmit">
          <UserPlus v-if="!loading" :size="16" class="mr-1.5" />
          注册
        </el-button>
      </el-form>

      <div class="mt-5 text-center text-sm text-slate-500">
        已有账号？
        <button type="button" class="font-medium text-blue-600 hover:text-blue-700" @click="goLogin">
          返回登录
        </button>
      </div>

      <div class="mt-4 text-center">
        <button
          type="button"
          class="inline-flex items-center gap-1 text-xs text-slate-400 transition-colors hover:text-slate-600"
          @click="goLogin"
        >
          <ArrowLeft :size="13" />
          返回登录页
        </button>
      </div>
    </div>
  </div>
</template>
