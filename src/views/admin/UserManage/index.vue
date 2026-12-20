<script setup lang="ts">
import { nextTick, onMounted, reactive, ref } from 'vue'
import type { FormInstance, FormRules } from 'element-plus'
import { KeyRound, RotateCcw, Search } from '@lucide/vue'
import { adminGetUsers, resetUserPassword, updateUserStatus } from '@/api/admin'
import { getErrorMessage } from '@/utils/request'
import type { UserVO } from '@/types/auth'

const users = ref<UserVO[]>([])
const total = ref(0)
const loading = ref(false)
const actionId = ref<number | null>(null)

const keyword = ref('')
const pagination = reactive({ page: 1, size: 10 })

const resetDialogVisible = ref(false)
const resetTarget = ref<UserVO | null>(null)
const resetting = ref(false)
const resetFormRef = ref<FormInstance>()
const resetForm = reactive({
  newPassword: '',
  confirmPassword: '',
})

const resetRules: FormRules = {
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
        } else if (value !== resetForm.newPassword) {
          callback(new Error('两次输入的新密码不一致'))
        } else {
          callback()
        }
      },
      trigger: 'blur',
    },
  ],
}

async function fetchUsers(): Promise<void> {
  loading.value = true
  try {
    const data = await adminGetUsers({
      keyword: keyword.value.trim() || undefined,
      page: pagination.page,
      size: pagination.size,
    })
    users.value = data.records
    total.value = data.total
  } catch (err) {
    users.value = []
    total.value = 0
    ElMessage.error(getErrorMessage(err))
  } finally {
    loading.value = false
  }
}

function handleSearch(): void {
  pagination.page = 1
  void fetchUsers()
}

function handleReset(): void {
  keyword.value = ''
  pagination.page = 1
  void fetchUsers()
}

function handlePageChange(page: number): void {
  pagination.page = page
  void fetchUsers()
}

function handleSizeChange(size: number): void {
  pagination.size = size
  pagination.page = 1
  void fetchUsers()
}

async function handleToggleStatus(row: UserVO): Promise<void> {
  const nextStatus: 0 | 1 = row.status === 1 ? 0 : 1
  const actionText = nextStatus === 0 ? '禁用' : '启用'
  const message =
    nextStatus === 0
      ? `确认禁用读者「${row.username}」吗？禁用后该读者将无法登录，已有登录状态也会在下一次请求时失效。`
      : `确认启用读者「${row.username}」吗？启用后该读者即可正常登录与借阅。`
  try {
    await ElMessageBox.confirm(message, `${actionText}确认`, {
      type: 'warning',
      confirmButtonText: `确认${actionText}`,
      cancelButtonText: '取消',
    })
  } catch {
    return
  }

  actionId.value = row.id
  try {
    await updateUserStatus(row.id, nextStatus)
    ElMessage.success(`读者「${row.username}」已${actionText}`)
    await fetchUsers()
  } catch (err) {
    ElMessage.error(getErrorMessage(err))
  } finally {
    actionId.value = null
  }
}

function openResetPassword(row: UserVO): void {
  resetTarget.value = row
  resetForm.newPassword = ''
  resetForm.confirmPassword = ''
  resetDialogVisible.value = true
  void nextTick(() => resetFormRef.value?.clearValidate())
}

async function handleResetPassword(): Promise<void> {
  if (!resetFormRef.value || !resetTarget.value) return
  const valid = await resetFormRef.value.validate().catch(() => false)
  if (!valid) return

  resetting.value = true
  try {
    await resetUserPassword(resetTarget.value.id, resetForm.newPassword)
    ElMessage.success(`已重置读者「${resetTarget.value.username}」的密码`)
    resetDialogVisible.value = false
  } catch (err) {
    ElMessage.error(getErrorMessage(err))
  } finally {
    resetting.value = false
  }
}

onMounted(() => {
  void fetchUsers()
})
</script>

<template>
  <div>
    <div class="mb-6 border-b border-line/70 pb-6">
      <p class="eyebrow">Admin · 读者服务</p>
      <h2 class="mt-2 font-display text-3xl font-semibold tracking-wide text-ink">读者管理</h2>
      <p class="mt-2 text-sm text-muted">管理读者账号状态与登录密码（仅展示读者角色账号）</p>
    </div>

    <div class="rounded-[20px] border border-line bg-card p-4 shadow-soft md:p-5">
      <div class="mb-4 flex flex-wrap items-center gap-3">
        <el-input
          v-model="keyword"
          placeholder="搜索用户名、姓名或手机号"
          clearable
          maxlength="100"
          class="!w-72"
          :prefix-icon="Search"
          @keyup.enter="handleSearch"
          @clear="handleSearch"
        />
        <el-button type="primary" @click="handleSearch">
          <Search :size="15" class="mr-1" />
          查询
        </el-button>
        <el-button @click="handleReset">
          <RotateCcw :size="15" class="mr-1" />
          重置
        </el-button>
        <span class="ml-auto text-sm text-muted">共 {{ total }} 位读者</span>
      </div>

      <el-table v-loading="loading" :data="users" stripe row-key="id" class="w-full">
        <el-table-column prop="id" label="ID" width="76" />
        <el-table-column prop="username" label="用户名" min-width="130">
          <template #default="{ row }">
            <span class="font-medium text-ink">{{ row.username }}</span>
          </template>
        </el-table-column>
        <el-table-column prop="realName" label="姓名" min-width="110">
          <template #default="{ row }">
            <span :class="row.realName ? 'text-ink/85' : 'text-muted/70'">{{ row.realName || '—' }}</span>
          </template>
        </el-table-column>
        <el-table-column prop="phone" label="手机号" min-width="130">
          <template #default="{ row }">
            <span :class="row.phone ? 'text-ink/85' : 'text-muted/70'">{{ row.phone || '—' }}</span>
          </template>
        </el-table-column>
        <el-table-column prop="email" label="邮箱" min-width="190" show-overflow-tooltip>
          <template #default="{ row }">
            <span :class="row.email ? 'text-ink/85' : 'text-muted/70'">{{ row.email || '—' }}</span>
          </template>
        </el-table-column>
        <el-table-column label="状态" width="90" align="center">
          <template #default="{ row }">
            <el-tag :type="row.status === 1 ? 'success' : 'danger'" effect="light" round size="small">
              {{ row.status === 1 ? '正常' : '禁用' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="createTime" label="注册时间" min-width="170" />
        <el-table-column label="操作" width="170" fixed="right">
          <template #default="{ row }">
            <div class="flex items-center gap-1">
              <el-button
                link
                :type="row.status === 1 ? 'warning' : 'success'"
                size="small"
                :loading="actionId === row.id"
                :disabled="actionId !== null && actionId !== row.id"
                @click="handleToggleStatus(row as UserVO)"
              >
                {{ row.status === 1 ? '禁用' : '启用' }}
              </el-button>
              <el-button link type="primary" size="small" :disabled="actionId !== null" @click="openResetPassword(row as UserVO)">
                <KeyRound :size="13" class="mr-0.5" />
                重置密码
              </el-button>
            </div>
          </template>
        </el-table-column>

        <template #empty>
          <el-empty description="暂无读者数据" :image-size="90" />
        </template>
      </el-table>

      <div v-if="total > 0" class="pagination-bar">
        <el-pagination
          background
          layout="total, sizes, prev, pager, next, jumper"
          :total="total"
          :current-page="pagination.page"
          :page-size="pagination.size"
          :page-sizes="[10, 20, 50]"
          @current-change="handlePageChange"
          @size-change="handleSizeChange"
        />
      </div>
    </div>

    <!-- 重置密码弹窗 -->
    <el-dialog
      v-model="resetDialogVisible"
      title="重置读者密码"
      width="440px"
      :close-on-click-modal="false"
      destroy-on-close
    >
      <div v-if="resetTarget" class="mb-4 rounded-xl bg-paper-2/60 px-4 py-3 text-sm text-muted">
        目标读者：<span class="font-medium text-ink">{{ resetTarget.username }}</span>
        <span v-if="resetTarget.realName" class="text-muted/70">（{{ resetTarget.realName }}）</span>
      </div>

      <el-form ref="resetFormRef" :model="resetForm" :rules="resetRules" label-position="top" @submit.prevent>
        <el-form-item label="新密码" prop="newPassword">
          <el-input
            v-model="resetForm.newPassword"
            type="password"
            show-password
            maxlength="32"
            placeholder="请输入 6-32 位新密码"
            autocomplete="new-password"
          />
        </el-form-item>
        <el-form-item label="确认新密码" prop="confirmPassword">
          <el-input
            v-model="resetForm.confirmPassword"
            type="password"
            show-password
            maxlength="32"
            placeholder="请再次输入新密码"
            autocomplete="new-password"
          />
        </el-form-item>
      </el-form>

      <template #footer>
        <el-button @click="resetDialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="resetting" @click="handleResetPassword">确认重置</el-button>
      </template>
    </el-dialog>
  </div>
</template>
