<script setup lang="ts">
import { nextTick, onMounted, reactive, ref } from 'vue'
import type { FormInstance, FormRules } from 'element-plus'
import { Pencil, Plus, RefreshCw, Trash2 } from '@lucide/vue'
import { createCategory, deleteCategory, updateCategory } from '@/api/admin'
import { getCategories } from '@/api/categories'
import { getErrorMessage } from '@/utils/request'
import type { CategorySavePayload, CategoryVO } from '@/types/book'

const categories = ref<CategoryVO[]>([])
const loading = ref(false)
const actionId = ref<number | null>(null)

const dialogVisible = ref(false)
const dialogMode = ref<'create' | 'edit'>('create')
const editingId = ref<number | null>(null)
const submitting = ref(false)
const formRef = ref<FormInstance>()

const form = reactive<{
  name: string
  sort: number | undefined
  remark: string
}>({
  name: '',
  sort: 0,
  remark: '',
})

const rules: FormRules = {
  name: [
    { required: true, message: '请输入分类名称', trigger: 'blur' },
    { max: 50, message: '分类名称长度不能超过 50 个字符', trigger: 'blur' },
  ],
  sort: [
    {
      validator: (_rule, value, callback) => {
        if (value === undefined || value === null || value === '') {
          callback()
          return
        }
        const num = Number(value)
        if (!Number.isInteger(num) || num < 0 || num > 9999) {
          callback(new Error('排序值需为 0-9999 的整数'))
        } else {
          callback()
        }
      },
      trigger: 'change',
    },
  ],
  remark: [{ max: 200, message: '备注长度不能超过 200 个字符', trigger: 'blur' }],
}

async function fetchList(): Promise<void> {
  loading.value = true
  try {
    categories.value = await getCategories()
  } catch (err) {
    categories.value = []
    ElMessage.error(getErrorMessage(err))
  } finally {
    loading.value = false
  }
}

function openCreate(): void {
  dialogMode.value = 'create'
  editingId.value = null
  form.name = ''
  form.sort = 0
  form.remark = ''
  dialogVisible.value = true
  void nextTick(() => formRef.value?.clearValidate())
}

function openEdit(row: CategoryVO): void {
  dialogMode.value = 'edit'
  editingId.value = row.id
  form.name = row.name
  form.sort = row.sort
  form.remark = row.remark ?? ''
  dialogVisible.value = true
  void nextTick(() => formRef.value?.clearValidate())
}

async function handleSubmit(): Promise<void> {
  if (!formRef.value) return
  const valid = await formRef.value.validate().catch(() => false)
  if (!valid) return

  submitting.value = true
  try {
    const payload: CategorySavePayload = {
      name: form.name.trim(),
      sort: form.sort ?? 0,
      remark: form.remark.trim(),
    }
    if (dialogMode.value === 'edit' && editingId.value !== null) {
      await updateCategory(editingId.value, payload)
      ElMessage.success('分类已更新')
    } else {
      await createCategory(payload)
      ElMessage.success('分类新增成功')
    }
    dialogVisible.value = false
    await fetchList()
  } catch (err) {
    ElMessage.error(getErrorMessage(err))
  } finally {
    submitting.value = false
  }
}

async function handleDelete(row: CategoryVO): Promise<void> {
  try {
    await ElMessageBox.confirm(
      `确认删除分类「${row.name}」吗？若该分类下存在图书（含下架）将无法删除。`,
      '删除确认',
      {
        type: 'warning',
        confirmButtonText: '确认删除',
        cancelButtonText: '取消',
        confirmButtonClass: 'el-button--danger',
      },
    )
  } catch {
    return
  }

  actionId.value = row.id
  try {
    await deleteCategory(row.id)
    ElMessage.success('分类已删除')
    await fetchList()
  } catch (err) {
    ElMessage.error(getErrorMessage(err))
  } finally {
    actionId.value = null
  }
}

onMounted(() => {
  void fetchList()
})
</script>

<template>
  <div>
    <div class="mb-6 flex flex-wrap items-end justify-between gap-4 border-b border-line/70 pb-6">
      <div>
        <p class="eyebrow">Admin · 分类体系</p>
        <h2 class="mt-2 font-display text-3xl font-semibold tracking-wide text-ink">分类管理</h2>
        <p class="mt-2 text-sm text-muted">维护图书分类与展示排序（排序值越小越靠前）</p>
      </div>
      <div class="flex items-center gap-2">
        <el-button :loading="loading" class="!rounded-full" @click="fetchList">
          <RefreshCw v-if="!loading" :size="15" class="mr-1" />
          刷新
        </el-button>
        <el-button type="primary" class="!rounded-full" @click="openCreate">
          <Plus :size="16" class="mr-1" />
          新增分类
        </el-button>
      </div>
    </div>

    <div class="rounded-[20px] border border-line bg-card p-4 shadow-soft md:p-5">
      <div class="mb-3 text-sm text-muted">共 {{ categories.length }} 个分类</div>

      <el-table v-loading="loading" :data="categories" stripe row-key="id" class="w-full">
        <el-table-column prop="id" label="ID" width="80" />
        <el-table-column prop="name" label="分类名称" min-width="160">
          <template #default="{ row }">
            <span class="font-medium text-ink">{{ row.name }}</span>
          </template>
        </el-table-column>
        <el-table-column prop="sort" label="排序" width="90" align="center" />
        <el-table-column prop="remark" label="备注" min-width="220" show-overflow-tooltip>
          <template #default="{ row }">
            <span :class="row.remark ? 'text-muted' : 'text-muted/70'">{{ row.remark || '—' }}</span>
          </template>
        </el-table-column>
        <el-table-column prop="createTime" label="创建时间" min-width="170" />
        <el-table-column label="操作" width="150" fixed="right">
          <template #default="{ row }">
            <div class="flex items-center gap-1">
              <el-button link type="primary" size="small" :disabled="actionId !== null" @click="openEdit(row as CategoryVO)">
                <Pencil :size="13" class="mr-0.5" />
                编辑
              </el-button>
              <el-button
                link
                type="danger"
                size="small"
                :loading="actionId === row.id"
                :disabled="actionId !== null && actionId !== row.id"
                @click="handleDelete(row as CategoryVO)"
              >
                <Trash2 :size="13" class="mr-0.5" />
                删除
              </el-button>
            </div>
          </template>
        </el-table-column>

        <template #empty>
          <el-empty description="暂无分类数据" :image-size="90" />
        </template>
      </el-table>
    </div>

    <!-- 新增 / 编辑弹窗 -->
    <el-dialog
      v-model="dialogVisible"
      :title="dialogMode === 'edit' ? '编辑分类' : '新增分类'"
      width="480px"
      :close-on-click-modal="false"
      destroy-on-close
    >
      <el-form ref="formRef" :model="form" :rules="rules" label-position="top" @submit.prevent>
        <el-form-item label="分类名称" prop="name">
          <el-input v-model="form.name" maxlength="50" placeholder="请输入分类名称" />
        </el-form-item>
        <el-form-item label="排序值" prop="sort">
          <el-input-number
            v-model="form.sort"
            :min="0"
            :max="9999"
            :precision="0"
            :step="1"
            controls-position="right"
            class="!w-full"
          />
        </el-form-item>
        <el-form-item label="备注" prop="remark">
          <el-input
            v-model="form.remark"
            type="textarea"
            :rows="3"
            maxlength="200"
            show-word-limit
            placeholder="选填，分类说明"
          />
        </el-form-item>
      </el-form>

      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="submitting" @click="handleSubmit">
          {{ dialogMode === 'edit' ? '保存修改' : '确认新增' }}
        </el-button>
      </template>
    </el-dialog>
  </div>
</template>
