<script setup lang="ts">
import { onMounted, reactive, ref } from 'vue'
import type { FormInstance, FormRules } from 'element-plus'
import { KeyRound, Save, ShieldCheck, UserRound } from '@lucide/vue'
import { changePassword, updateProfile } from '@/api/auth'
import { useUserStore } from '@/stores/user'
import { getErrorMessage } from '@/utils/request'
import type { ProfilePayload } from '@/types/auth'

const userStore = useUserStore()

const profileFormRef = ref<FormInstance>()
const passwordFormRef = ref<FormInstance>()
const profileSaving = ref(false)
const passwordSaving = ref(false)

const profileForm = reactive({
  username: '',
  realName: '',
  phone: '',
  email: '',
})

const passwordForm = reactive({
  oldPassword: '',
  newPassword: '',
  confirmPassword: '',
})

const profileRules: FormRules = {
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

const passwordRules: FormRules = {
  oldPassword: [{ required: true, message: '请输入原密码', trigger: 'blur' }],
  newPassword: [
    { required: true, message: '请输入新密码', trigger: 'blur' },
    { min: 6, max: 32, message: '密码长度为 6-32 位', trigger: 'blur' },
  ],
  confirmPassword: [
    { required: true, message: '请再次输入新密码', trigger: 'blur' },
    {
      validator: (_rule, value, callback) => {
        if (!value) {
          callback(new Error('请再次输入新密码'))
        } else if (value !== passwordForm.newPassword) {
          callback(new Error('两次输入的新密码不一致'))
        } else {
          callback()
        }
      },
      trigger: 'blur',
    },
  ],
}

function syncProfileForm(): void {
  const user = userStore.user
  profileForm.username = user?.username ?? ''
  profileForm.realName = user?.realName ?? ''
  profileForm.phone = user?.phone ?? ''
  profileForm.email = user?.email ?? ''
}

async function handleSaveProfile(): Promise<void> {
  if (!profileFormRef.value) return
  const valid = await profileFormRef.value.validate().catch(() => false)
  if (!valid) return

  profileSaving.value = true
  try {
    const payload: ProfilePayload = {
      realName: profileForm.realName.trim(),
      phone: profileForm.phone.trim(),
      email: profileForm.email.trim(),
    }
    const updated = await updateProfile(payload)
    userStore.setUser(updated)
    syncProfileForm()
    ElMessage.success('个人资料已更新')
  } catch (err) {
    ElMessage.error(getErrorMessage(err))
  } finally {
    profileSaving.value = false
  }
}

async function handleChangePassword(): Promise<void> {
  if (!passwordFormRef.value) return
  const valid = await passwordFormRef.value.validate().catch(() => false)
  if (!valid) return

  passwordSaving.value = true
  try {
    await changePassword({
      oldPassword: passwordForm.oldPassword,
      newPassword: passwordForm.newPassword,
    })
    ElMessage.success('密码修改成功，请使用新密码登录')
    passwordFormRef.value.resetFields()
  } catch (err) {
    ElMessage.error(getErrorMessage(err))
  } finally {
    passwordSaving.value = false
  }
}

onMounted(async () => {
  if (!userStore.user) {
    await userStore.loadMe()
  }
  syncProfileForm()
})
</script>

<template>
  <div class="mx-auto max-w-5xl">
    <div class="mb-6 border-b border-line/70 pb-6">
      <p class="eyebrow">Profile · 账号</p>
      <h2 class="mt-2 font-display text-3xl font-semibold tracking-wide text-ink">个人中心</h2>
      <p class="mt-2 text-sm text-muted">管理你的个人资料与登录密码</p>
    </div>

    <!-- 账号概览 -->
    <div class="mb-5 flex flex-wrap items-center gap-4 rounded-[20px] border border-line bg-card p-5 shadow-soft">
      <span class="flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-700 font-display text-xl font-semibold text-paper">
        {{ (userStore.user?.realName || userStore.user?.username || 'U').slice(0, 1).toUpperCase() }}
      </span>
      <div class="min-w-0 flex-1">
        <div class="flex flex-wrap items-center gap-2">
          <h3 class="font-display text-lg font-semibold text-ink">
            {{ userStore.user?.realName || userStore.user?.username || '—' }}
          </h3>
          <el-tag :type="userStore.isLibrarian ? 'warning' : 'info'" effect="light" round size="small">
            {{ userStore.isLibrarian ? '管理员' : '读者' }}
          </el-tag>
          <el-tag v-if="userStore.user" :type="userStore.user.status === 1 ? 'success' : 'danger'" effect="plain" round size="small">
            {{ userStore.user.status === 1 ? '账号正常' : '已禁用' }}
          </el-tag>
        </div>
        <p class="mt-1 text-sm text-muted">
          用户名：{{ userStore.user?.username || '—' }}
          <span v-if="userStore.user?.createTime" class="ml-3">注册时间：{{ userStore.user.createTime }}</span>
        </p>
      </div>
      <ShieldCheck :size="28" class="hidden text-brand-200 sm:block" />
    </div>

    <div class="grid gap-5 lg:grid-cols-2">
      <!-- 资料表单 -->
      <section class="card">
        <div class="mb-5 flex items-center gap-2">
          <span class="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-50 text-brand-700">
            <UserRound :size="18" />
          </span>
          <div>
            <h3 class="font-display text-base font-semibold text-ink">基本资料</h3>
            <p class="text-xs text-muted">修改姓名、手机号与邮箱</p>
          </div>
        </div>

        <el-form ref="profileFormRef" :model="profileForm" :rules="profileRules" label-position="top" @submit.prevent>
          <el-form-item label="用户名">
            <el-input v-model="profileForm.username" size="large" disabled />
          </el-form-item>
          <el-form-item label="姓名" prop="realName">
            <el-input v-model="profileForm.realName" size="large" placeholder="请输入真实姓名" maxlength="50" />
          </el-form-item>
          <el-form-item label="手机号" prop="phone">
            <el-input v-model="profileForm.phone" size="large" placeholder="11 位手机号" maxlength="11" />
          </el-form-item>
          <el-form-item label="邮箱" prop="email">
            <el-input v-model="profileForm.email" size="large" placeholder="name@example.com" maxlength="100" />
          </el-form-item>
          <el-button type="primary" size="large" :loading="profileSaving" @click="handleSaveProfile">
            <Save v-if="!profileSaving" :size="16" class="mr-1.5" />
            保存资料
          </el-button>
        </el-form>
      </section>

      <!-- 修改密码 -->
      <section class="card">
        <div class="mb-5 flex items-center gap-2">
          <span class="flex h-9 w-9 items-center justify-center rounded-xl bg-gold-soft text-[#8a6b24]">
            <KeyRound :size="18" />
          </span>
          <div>
            <h3 class="font-display text-base font-semibold text-ink">修改密码</h3>
            <p class="text-xs text-muted">定期更换密码，保护账号安全</p>
          </div>
        </div>

        <el-form ref="passwordFormRef" :model="passwordForm" :rules="passwordRules" label-position="top" @submit.prevent>
          <el-form-item label="原密码" prop="oldPassword">
            <el-input
              v-model="passwordForm.oldPassword"
              size="large"
              type="password"
              show-password
              placeholder="请输入原密码"
              autocomplete="current-password"
            />
          </el-form-item>
          <el-form-item label="新密码" prop="newPassword">
            <el-input
              v-model="passwordForm.newPassword"
              size="large"
              type="password"
              show-password
              placeholder="6-32 位新密码"
              autocomplete="new-password"
            />
          </el-form-item>
          <el-form-item label="确认新密码" prop="confirmPassword">
            <el-input
              v-model="passwordForm.confirmPassword"
              size="large"
              type="password"
              show-password
              placeholder="请再次输入新密码"
              autocomplete="new-password"
            />
          </el-form-item>
          <el-button type="primary" size="large" :loading="passwordSaving" @click="handleChangePassword">
            <KeyRound v-if="!passwordSaving" :size="16" class="mr-1.5" />
            修改密码
          </el-button>
        </el-form>
      </section>
    </div>
  </div>
</template>
