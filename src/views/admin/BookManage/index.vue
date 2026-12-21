<script setup lang="ts">
import { nextTick, onMounted, reactive, ref } from 'vue'
import type { FormInstance, FormRules } from 'element-plus'
import { Pencil, Plus, RotateCcw, Search, Trash2, Upload, WandSparkles } from '@lucide/vue'
import BookCover from '@/components/common/BookCover.vue'
import {
  adminGetBooks,
  createBook,
  deleteBook,
  updateBook,
  updateBookStatus,
  uploadBookCover,
} from '@/api/admin'
import { getCategories } from '@/api/categories'
import { getErrorMessage } from '@/utils/request'
import { formatMoney } from '@/utils/borrow'
import type { BookSavePayload, BookVO, CategoryVO } from '@/types/book'

interface BookForm {
  isbn: string
  title: string
  author: string
  publisher: string
  publishDate: string
  categoryId: number | undefined
  coverUrl: string
  price: number | undefined
  location: string
  summary: string
  totalStock: number | undefined
}

const categories = ref<CategoryVO[]>([])
const books = ref<BookVO[]>([])
const total = ref(0)
const loading = ref(false)
const actionId = ref<number | null>(null)

const filters = reactive<{
  keyword: string
  categoryId: number | undefined
  status: 0 | 1 | undefined
}>({
  keyword: '',
  categoryId: undefined,
  status: undefined,
})

const pagination = reactive({ page: 1, size: 10 })

const dialogVisible = ref(false)
const dialogMode = ref<'create' | 'edit'>('create')
const editingBook = ref<BookVO | null>(null)
const submitting = ref(false)
const formRef = ref<FormInstance>()
const coverInputRef = ref<HTMLInputElement | null>(null)
const coverUploading = ref(false)

const COVER_TYPES = ['image/jpeg', 'image/png', 'image/webp']
const COVER_MAX_BYTES = 2 * 1024 * 1024

const form = reactive<BookForm>({
  isbn: '',
  title: '',
  author: '',
  publisher: '',
  publishDate: '',
  categoryId: undefined,
  coverUrl: '',
  price: undefined,
  location: '',
  summary: '',
  totalStock: 1,
})

const rules: FormRules = {
  isbn: [
    { required: true, message: '请输入 ISBN', trigger: 'blur' },
    { max: 20, message: 'ISBN 长度不能超过 20 个字符', trigger: 'blur' },
  ],
  title: [
    { required: true, message: '请输入书名', trigger: 'blur' },
    { max: 200, message: '书名长度不能超过 200 个字符', trigger: 'blur' },
  ],
  author: [{ max: 100, message: '作者长度不能超过 100 个字符', trigger: 'blur' }],
  publisher: [{ max: 100, message: '出版社长度不能超过 100 个字符', trigger: 'blur' }],
  categoryId: [{ required: true, message: '请选择图书分类', trigger: 'change' }],
  coverUrl: [{ max: 255, message: '封面地址长度不能超过 255 个字符', trigger: 'blur' }],
  location: [{ max: 50, message: '馆藏位置长度不能超过 50 个字符', trigger: 'blur' }],
  summary: [{ max: 2000, message: '简介长度不能超过 2000 个字符', trigger: 'blur' }],
  price: [
    {
      validator: (_rule, value, callback) => {
        if (value === undefined || value === null || value === '') {
          callback()
          return
        }
        const num = Number(value)
        if (!Number.isFinite(num) || num < 0 || num > 99999999.99) {
          callback(new Error('定价范围为 0.00 - 99999999.99'))
          return
        }
        callback()
      },
      trigger: 'change',
    },
  ],
  totalStock: [
    { required: true, message: '请输入总库存', trigger: 'change' },
    {
      validator: (_rule, value, callback) => {
        const num = Number(value)
        if (!Number.isInteger(num) || num < 1 || num > 9999) {
          callback(new Error('总库存需为 1-9999 的整数'))
        } else {
          callback()
        }
      },
      trigger: 'change',
    },
  ],
}

const borrowedCountOfEditing = (): number => {
  const book = editingBook.value
  if (!book) return 0
  return Math.max(0, book.totalStock - book.availableStock)
}

async function fetchCategories(): Promise<void> {
  try {
    categories.value = await getCategories()
  } catch (err) {
    ElMessage.error(getErrorMessage(err))
  }
}

async function fetchBooks(): Promise<void> {
  loading.value = true
  try {
    const data = await adminGetBooks({
      keyword: filters.keyword.trim() || undefined,
      categoryId: filters.categoryId,
      status: filters.status,
      page: pagination.page,
      size: pagination.size,
    })
    books.value = data.records
    total.value = data.total
  } catch (err) {
    books.value = []
    total.value = 0
    ElMessage.error(getErrorMessage(err))
  } finally {
    loading.value = false
  }
}

function handleSearch(): void {
  pagination.page = 1
  void fetchBooks()
}

function handleReset(): void {
  filters.keyword = ''
  filters.categoryId = undefined
  filters.status = undefined
  pagination.page = 1
  void fetchBooks()
}

function handlePageChange(page: number): void {
  pagination.page = page
  void fetchBooks()
}

function handleSizeChange(size: number): void {
  pagination.size = size
  pagination.page = 1
  void fetchBooks()
}

function resetForm(): void {
  form.isbn = ''
  form.title = ''
  form.author = ''
  form.publisher = ''
  form.publishDate = ''
  form.categoryId = undefined
  form.coverUrl = ''
  form.price = undefined
  form.location = ''
  form.summary = ''
  form.totalStock = 1
}

function openCreate(): void {
  dialogMode.value = 'create'
  editingBook.value = null
  resetForm()
  dialogVisible.value = true
  void nextTick(() => formRef.value?.clearValidate())
}

function openEdit(row: BookVO): void {
  dialogMode.value = 'edit'
  editingBook.value = row
  form.isbn = row.isbn
  form.title = row.title
  form.author = row.author ?? ''
  form.publisher = row.publisher ?? ''
  form.publishDate = row.publishDate ?? ''
  form.categoryId = row.categoryId
  form.coverUrl = row.coverUrl ?? ''
  form.price = row.price ?? undefined
  form.location = row.location ?? ''
  form.summary = row.summary ?? ''
  form.totalStock = row.totalStock
  dialogVisible.value = true
  void nextTick(() => formRef.value?.clearValidate())
}

function generateIsbn(): void {
  // 978-7 开头 + 时间戳后 9 位，生成 13 位纯数字 ISBN
  form.isbn = `9787${String(Date.now()).slice(-9)}`
  void nextTick(() => formRef.value?.clearValidate('isbn'))
}

function chooseCoverFile(): void {
  coverInputRef.value?.click()
}

async function handleCoverFileChange(event: Event): Promise<void> {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  input.value = ''
  if (!file || coverUploading.value) return
  if (!COVER_TYPES.includes(file.type)) {
    ElMessage.error('仅支持 jpg / png / webp 格式的封面图片')
    return
  }
  if (file.size > COVER_MAX_BYTES) {
    ElMessage.error('封面图片大小不能超过 2MB')
    return
  }
  coverUploading.value = true
  try {
    const { url } = await uploadBookCover(file)
    form.coverUrl = url
    formRef.value?.clearValidate('coverUrl')
    ElMessage.success('封面上传成功')
  } catch (err) {
    ElMessage.error(getErrorMessage(err))
  } finally {
    coverUploading.value = false
  }
}

async function handleSubmit(): Promise<void> {
  if (!formRef.value) return
  const valid = await formRef.value.validate().catch(() => false)
  if (!valid) return
  if (form.categoryId === undefined || form.totalStock === undefined) return

  submitting.value = true
  try {
    const payload: BookSavePayload = {
      isbn: form.isbn.trim(),
      title: form.title.trim(),
      author: form.author.trim(),
      publisher: form.publisher.trim(),
      publishDate: form.publishDate || undefined,
      categoryId: form.categoryId,
      coverUrl: form.coverUrl.trim(),
      price: form.price ?? undefined,
      location: form.location.trim(),
      summary: form.summary.trim(),
      totalStock: form.totalStock,
    }
    if (dialogMode.value === 'edit' && editingBook.value) {
      await updateBook(editingBook.value.id, payload)
      ElMessage.success('图书信息已更新')
    } else {
      await createBook(payload)
      ElMessage.success('图书新增成功')
    }
    dialogVisible.value = false
    await fetchBooks()
  } catch (err) {
    ElMessage.error(getErrorMessage(err))
  } finally {
    submitting.value = false
  }
}

async function handleToggleStatus(row: BookVO): Promise<void> {
  const nextStatus: 0 | 1 = row.status === 1 ? 0 : 1
  const actionText = nextStatus === 0 ? '下架' : '上架'
  const message =
    nextStatus === 0
      ? `确认下架《${row.title}》吗？下架后读者将无法检索和借阅该书（含电子书），已有借阅记录不受影响。`
      : `确认上架《${row.title}》吗？上架后读者即可检索和借阅该书（含电子书）。`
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
    await updateBookStatus(row.id, nextStatus)
    ElMessage.success(`《${row.title}》已${actionText}`)
    await fetchBooks()
  } catch (err) {
    ElMessage.error(getErrorMessage(err))
  } finally {
    actionId.value = null
  }
}

async function handleDelete(row: BookVO): Promise<void> {
  try {
    await ElMessageBox.confirm(
      `确认删除《${row.title}》吗？删除后不可恢复；若该书存在借阅记录将无法删除，建议改为下架。`,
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
    await deleteBook(row.id)
    ElMessage.success('图书已删除')
    if (books.value.length === 1 && pagination.page > 1) {
      pagination.page -= 1
    }
    await fetchBooks()
  } catch (err) {
    ElMessage.error(getErrorMessage(err))
  } finally {
    actionId.value = null
  }
}

onMounted(() => {
  void fetchCategories()
  void fetchBooks()
})
</script>

<template>
  <div>
    <div class="mb-6 flex flex-wrap items-end justify-between gap-4 border-b border-line/70 pb-6">
      <div>
        <p class="eyebrow">Admin · 馆藏维护</p>
        <h2 class="mt-2 font-display text-3xl font-semibold tracking-wide text-ink">图书管理</h2>
        <p class="mt-2 text-sm text-muted">维护馆藏图书信息，支持新增、编辑、封面上传、上下架与删除</p>
      </div>
      <el-button type="primary" class="!rounded-full" @click="openCreate">
        <Plus :size="16" class="mr-1" />
        新增图书
      </el-button>
    </div>

    <div class="rounded-[20px] border border-line bg-card p-4 shadow-soft md:p-5">
      <!-- 筛选 -->
      <div class="mb-4 flex flex-wrap items-center gap-3">
        <el-input
          v-model="filters.keyword"
          placeholder="搜索书名、作者或 ISBN"
          clearable
          maxlength="100"
          class="!w-60"
          :prefix-icon="Search"
          @keyup.enter="handleSearch"
          @clear="handleSearch"
        />
        <el-select v-model="filters.categoryId" placeholder="全部分类" clearable class="!w-40" @change="handleSearch">
          <el-option v-for="cat in categories" :key="cat.id" :label="cat.name" :value="cat.id" />
        </el-select>
        <el-select v-model="filters.status" placeholder="全部状态" clearable class="!w-32" @change="handleSearch">
          <el-option label="上架" :value="1" />
          <el-option label="下架" :value="0" />
        </el-select>
        <el-button type="primary" @click="handleSearch">
          <Search :size="15" class="mr-1" />
          查询
        </el-button>
        <el-button @click="handleReset">
          <RotateCcw :size="15" class="mr-1" />
          重置
        </el-button>
      </div>

      <el-table v-loading="loading" :data="books" stripe row-key="id" class="w-full">
        <el-table-column label="图书" min-width="230">
          <template #default="{ row }">
            <div class="flex items-center gap-3">
              <div class="h-12 w-9 shrink-0 overflow-hidden rounded-md shadow-sm">
                <BookCover :title="row.title" :cover-url="row.coverUrl" size="sm" />
              </div>
              <div class="min-w-0">
                <p class="truncate font-medium text-ink" :title="row.title">{{ row.title }}</p>
                <p class="truncate text-xs text-muted/70">{{ row.author || '佚名' }}</p>
              </div>
            </div>
          </template>
        </el-table-column>
        <el-table-column prop="isbn" label="ISBN" min-width="140" show-overflow-tooltip />
        <el-table-column prop="categoryName" label="分类" width="110" />
        <el-table-column label="电子书" width="88" align="center">
          <template #default="{ row }">
            <el-tag v-if="row.hasEbook" type="warning" effect="light" round size="small">电子书</el-tag>
            <span v-else class="text-muted/60">—</span>
          </template>
        </el-table-column>
        <el-table-column prop="publisher" label="出版社" min-width="140" show-overflow-tooltip>
          <template #default="{ row }">{{ row.publisher || '—' }}</template>
        </el-table-column>
        <el-table-column label="定价" width="100" align="right">
          <template #default="{ row }">
            {{ row.price === null || row.price === undefined ? '—' : formatMoney(row.price) }}
          </template>
        </el-table-column>
        <el-table-column label="库存（可借/总）" width="130" align="center">
          <template #default="{ row }">
            <span :class="row.availableStock > 0 ? 'text-ink/85' : 'font-medium text-clay-ink'">
              {{ row.availableStock }}
            </span>
            <span class="text-muted/70"> / {{ row.totalStock }}</span>
          </template>
        </el-table-column>
        <el-table-column label="状态" width="86" align="center">
          <template #default="{ row }">
            <el-tag :type="row.status === 1 ? 'success' : 'info'" effect="light" round size="small">
              {{ row.status === 1 ? '上架' : '下架' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="200" fixed="right">
          <template #default="{ row }">
            <div class="flex items-center gap-1">
              <el-button link type="primary" size="small" :disabled="actionId !== null" @click="openEdit(row as BookVO)">
                <Pencil :size="13" class="mr-0.5" />
                编辑
              </el-button>
              <el-button
                link
                :type="row.status === 1 ? 'warning' : 'success'"
                size="small"
                :loading="actionId === row.id"
                :disabled="actionId !== null && actionId !== row.id"
                @click="handleToggleStatus(row as BookVO)"
              >
                {{ row.status === 1 ? '下架' : '上架' }}
              </el-button>
              <el-button
                link
                type="danger"
                size="small"
                :disabled="actionId !== null"
                @click="handleDelete(row as BookVO)"
              >
                <Trash2 :size="13" class="mr-0.5" />
                删除
              </el-button>
            </div>
          </template>
        </el-table-column>

        <template #empty>
          <el-empty description="暂无图书数据" :image-size="90" />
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

    <!-- 新增 / 编辑弹窗 -->
    <el-dialog
      v-model="dialogVisible"
      :title="dialogMode === 'edit' ? '编辑图书' : '新增图书'"
      width="680px"
      top="6vh"
      :close-on-click-modal="false"
      destroy-on-close
    >
      <el-alert
        v-if="dialogMode === 'edit' && editingBook"
        type="info"
        :closable="false"
        show-icon
        class="mb-4"
      >
        <template #title>
          当前在借 {{ borrowedCountOfEditing() }} 册，可借库存 {{ editingBook.availableStock }} 册；总库存不能小于在借数量，保存后可借库存将由系统重新计算。
        </template>
      </el-alert>

      <el-form ref="formRef" :model="form" :rules="rules" label-position="top" @submit.prevent>
        <div class="grid gap-x-4 sm:grid-cols-2">
          <el-form-item label="ISBN" prop="isbn">
            <div class="flex w-full gap-2">
              <el-input v-model="form.isbn" maxlength="20" placeholder="如 9787000000001" />
              <el-button class="!px-3" title="生成 13 位数字 ISBN" @click="generateIsbn">
                <WandSparkles :size="14" class="mr-1" />
                自动生成
              </el-button>
            </div>
          </el-form-item>
          <el-form-item label="书名" prop="title">
            <el-input v-model="form.title" maxlength="200" placeholder="请输入书名" />
          </el-form-item>
          <el-form-item label="作者" prop="author">
            <el-input v-model="form.author" maxlength="100" placeholder="选填" />
          </el-form-item>
          <el-form-item label="出版社" prop="publisher">
            <el-input v-model="form.publisher" maxlength="100" placeholder="选填" />
          </el-form-item>
          <el-form-item label="分类" prop="categoryId">
            <el-select v-model="form.categoryId" placeholder="请选择分类" class="w-full">
              <el-option v-for="cat in categories" :key="cat.id" :label="cat.name" :value="cat.id" />
            </el-select>
          </el-form-item>
          <el-form-item label="出版日期" prop="publishDate">
            <el-date-picker
              v-model="form.publishDate"
              type="date"
              value-format="YYYY-MM-DD"
              format="YYYY-MM-DD"
              placeholder="选择出版日期"
              class="!w-full"
            />
          </el-form-item>
          <el-form-item label="定价（元）" prop="price">
            <el-input-number
              v-model="form.price"
              :min="0"
              :max="99999999.99"
              :precision="2"
              :step="1"
              controls-position="right"
              class="!w-full"
              placeholder="选填"
            />
          </el-form-item>
          <el-form-item label="总库存（册）" prop="totalStock">
            <el-input-number
              v-model="form.totalStock"
              :min="1"
              :max="9999"
              :precision="0"
              :step="1"
              controls-position="right"
              class="!w-full"
            />
          </el-form-item>
          <el-form-item label="馆藏位置" prop="location">
            <el-input v-model="form.location" maxlength="50" placeholder="如 A区-1排-01架" />
          </el-form-item>
        </div>

        <el-form-item label="封面（选填）" prop="coverUrl">
          <div class="flex w-full flex-wrap items-start gap-4">
            <div
              class="h-[104px] w-[78px] shrink-0 overflow-hidden rounded-[10px] border border-line bg-paper-2/50 shadow-soft"
            >
              <BookCover :title="form.title || '未命名'" :cover-url="form.coverUrl || null" size="sm" />
            </div>
            <div class="min-w-[220px] flex-1 space-y-2">
              <el-input
                v-model="form.coverUrl"
                maxlength="255"
                clearable
                placeholder="上传封面，或直接粘贴图片地址 https://..."
              />
              <div class="flex flex-wrap items-center gap-2">
                <input
                  ref="coverInputRef"
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  class="hidden"
                  @change="handleCoverFileChange"
                />
                <el-button size="small" :loading="coverUploading" @click="chooseCoverFile">
                  <Upload :size="14" class="mr-1" />
                  {{ coverUploading ? '上传中…' : '上传封面' }}
                </el-button>
                <el-button v-if="form.coverUrl" size="small" @click="form.coverUrl = ''">
                  移除封面
                </el-button>
                <span class="text-xs text-muted">jpg / png / webp，不超过 2MB；未上传时显示占位书封</span>
              </div>
            </div>
          </div>
        </el-form-item>

        <el-form-item label="内容简介" prop="summary">
          <el-input
            v-model="form.summary"
            type="textarea"
            :rows="3"
            maxlength="2000"
            show-word-limit
            placeholder="请输入内容简介"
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
