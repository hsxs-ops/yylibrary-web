<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ArrowLeft, BookOpen, BookX, MapPin } from '@lucide/vue'
import BookCover from '@/components/common/BookCover.vue'
import { getBook } from '@/api/books'
import { borrowBook } from '@/api/borrows'
import { useUserStore } from '@/stores/user'
import { getErrorMessage } from '@/utils/request'
import type { BookVO } from '@/types/book'

const route = useRoute()
const router = useRouter()
const userStore = useUserStore()

const book = ref<BookVO | null>(null)
const loading = ref(false)
const borrowing = ref(false)
const errorMessage = ref('')

const bookId = computed(() => {
  const raw = route.params.id
  const value = Number(Array.isArray(raw) ? raw[0] : raw)
  return Number.isInteger(value) && value > 0 ? value : null
})

const canBorrow = computed(
  () => Boolean(book.value) && book.value!.status === 1 && book.value!.availableStock > 0,
)

const borrowButtonText = computed(() => {
  if (!book.value) return '借阅本书'
  if (book.value.status !== 1) return '图书已下架'
  if (book.value.availableStock <= 0) return '已借完'
  return '借阅本书'
})

const priceText = computed(() => {
  const price = book.value?.price
  return price === null || price === undefined ? '—' : `¥${Number(price).toFixed(2)}`
})

async function fetchBook(): Promise<void> {
  if (!bookId.value) {
    book.value = null
    errorMessage.value = '图书不存在或已下架'
    return
  }
  loading.value = true
  errorMessage.value = ''
  try {
    book.value = await getBook(bookId.value)
  } catch (err) {
    book.value = null
    errorMessage.value = getErrorMessage(err)
  } finally {
    loading.value = false
  }
}

async function handleBorrow(): Promise<void> {
  if (!book.value) return
  if (!canBorrow.value) return

  if (!userStore.isLoggedIn) {
    ElMessage.warning('请先登录后再借阅')
    await router.push({ path: '/login', query: { redirect: route.fullPath } })
    return
  }

  borrowing.value = true
  try {
    const record = await borrowBook(book.value.id)
    ElMessage.success(`借阅成功，应还日期：${record.dueDate}`)
    await fetchBook()
  } catch (err) {
    ElMessage.error(getErrorMessage(err))
  } finally {
    borrowing.value = false
  }
}

watch(
  () => route.params.id,
  () => {
    void fetchBook()
  },
  { immediate: true },
)
</script>

<template>
  <div class="mx-auto max-w-5xl">
    <button
      type="button"
      class="mb-4 inline-flex items-center gap-1.5 text-sm text-slate-500 transition-colors hover:text-blue-600"
      @click="router.push('/books')"
    >
      <ArrowLeft :size="16" />
      返回图书列表
    </button>

    <div v-loading="loading" class="min-h-[360px]">
      <!-- 错误 / 不存在 / 已下架 -->
      <div v-if="errorMessage && !loading" class="card flex flex-col items-center justify-center py-16 text-center">
        <div class="flex h-16 w-16 items-center justify-center rounded-2xl bg-rose-50 text-rose-500">
          <BookX :size="32" />
        </div>
        <h2 class="mt-4 text-lg font-semibold text-slate-900">无法查看该图书</h2>
        <p class="mt-2 max-w-md text-sm text-slate-500">{{ errorMessage }}</p>
        <div class="mt-6 flex gap-3">
          <el-button @click="fetchBook">重新加载</el-button>
          <el-button type="primary" @click="router.push('/books')">返回图书列表</el-button>
        </div>
      </div>

      <!-- 图书详情 -->
      <div v-else-if="book" class="card !p-6 md:!p-8">
        <div class="grid gap-8 md:grid-cols-[260px_1fr]">
          <!-- 封面 -->
          <div>
            <div class="mx-auto aspect-[3/4] w-full max-w-[240px] overflow-hidden rounded-2xl shadow-lg md:max-w-none">
              <BookCover :title="book.title" :cover-url="book.coverUrl" size="lg" />
            </div>
            <div class="mt-4 rounded-xl bg-slate-50 p-4 text-sm">
              <div class="flex items-center justify-between">
                <span class="text-slate-500">可借库存</span>
                <span class="font-semibold" :class="book.availableStock > 0 ? 'text-emerald-600' : 'text-rose-600'">
                  {{ book.availableStock }} 册
                </span>
              </div>
              <div class="mt-2 flex items-center justify-between">
                <span class="text-slate-500">馆藏总量</span>
                <span class="font-medium text-slate-800">{{ book.totalStock }} 册</span>
              </div>
            </div>
          </div>

          <!-- 信息 -->
          <div class="flex flex-col">
            <div class="flex flex-wrap items-center gap-2">
              <el-tag :type="book.status === 1 ? 'success' : 'info'" effect="light" round>
                {{ book.status === 1 ? '上架在售' : '已下架' }}
              </el-tag>
              <el-tag type="primary" effect="plain" round>{{ book.categoryName }}</el-tag>
              <el-tag v-if="book.availableStock <= 0" type="danger" effect="light" round>库存不足</el-tag>
            </div>

            <h1 class="mt-3 text-2xl font-bold leading-snug text-slate-900 md:text-3xl">{{ book.title }}</h1>
            <p class="mt-2 text-sm text-slate-600">
              {{ book.author || '佚名' }}
              <span class="mx-1.5 text-slate-300">|</span>
              {{ book.publisher || '出版社未知' }}
              <span v-if="book.publishDate" class="mx-1.5 text-slate-300">|</span>
              <span v-if="book.publishDate">{{ book.publishDate }}</span>
            </p>

            <dl class="mt-6 grid gap-x-6 gap-y-3 rounded-xl border border-slate-100 bg-slate-50/60 p-4 text-sm sm:grid-cols-2">
              <div class="flex gap-2">
                <dt class="w-20 shrink-0 text-slate-500">ISBN</dt>
                <dd class="font-mono text-slate-800">{{ book.isbn }}</dd>
              </div>
              <div class="flex gap-2">
                <dt class="w-20 shrink-0 text-slate-500">分类</dt>
                <dd class="text-slate-800">{{ book.categoryName }}</dd>
              </div>
              <div class="flex gap-2">
                <dt class="w-20 shrink-0 text-slate-500">出版社</dt>
                <dd class="text-slate-800">{{ book.publisher || '—' }}</dd>
              </div>
              <div class="flex gap-2">
                <dt class="w-20 shrink-0 text-slate-500">出版日期</dt>
                <dd class="text-slate-800">{{ book.publishDate || '—' }}</dd>
              </div>
              <div class="flex gap-2">
                <dt class="w-20 shrink-0 text-slate-500">定价</dt>
                <dd class="font-semibold text-slate-900">{{ priceText }}</dd>
              </div>
              <div class="flex gap-2">
                <dt class="w-20 shrink-0 text-slate-500">馆藏位置</dt>
                <dd class="inline-flex items-center gap-1 text-slate-800">
                  <MapPin :size="14" class="text-slate-400" />
                  {{ book.location || '—' }}
                </dd>
              </div>
            </dl>

            <div class="mt-6 flex flex-wrap items-center gap-3">
              <el-button
                type="primary"
                size="large"
                :loading="borrowing"
                :disabled="!canBorrow"
                @click="handleBorrow"
              >
                <BookOpen v-if="!borrowing" :size="18" class="mr-1.5" />
                {{ borrowButtonText }}
              </el-button>
              <span v-if="canBorrow && !userStore.isLoggedIn" class="text-sm text-slate-500">
                点击借阅将跳转登录，登录后自动返回本页
              </span>
              <span v-else-if="canBorrow" class="text-sm text-slate-500">
                借期 30 天，可续借 1 次（延长 14 天）
              </span>
              <span v-else-if="book.status !== 1" class="text-sm text-slate-500">该书已下架，暂不可借阅</span>
              <span v-else class="text-sm text-rose-500">当前无可借库存，请稍后再来</span>
            </div>

            <div class="mt-7 border-t border-slate-100 pt-5">
              <h2 class="mb-2 text-base font-semibold text-slate-900">内容简介</h2>
              <p class="whitespace-pre-line text-sm leading-7 text-slate-600">
                {{ book.summary || '暂无简介' }}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
