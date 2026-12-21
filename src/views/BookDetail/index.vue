<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ArrowLeft, BookOpen, BookOpenText, BookX, MapPin } from '@lucide/vue'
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
      class="mb-5 inline-flex items-center gap-1.5 text-sm text-muted transition-colors hover:text-brand-700"
      @click="router.push('/books')"
    >
      <ArrowLeft :size="16" />
      返回图书列表
    </button>

    <div v-loading="loading" class="min-h-[360px]">
      <!-- 错误 / 不存在 / 已下架 -->
      <div v-if="errorMessage && !loading" class="card flex flex-col items-center justify-center py-16 text-center">
        <div class="flex h-16 w-16 items-center justify-center rounded-[18px] bg-clay-soft text-clay-ink">
          <BookX :size="32" />
        </div>
        <h2 class="mt-4 font-display text-xl font-semibold text-ink">无法查看该图书</h2>
        <p class="mt-2 max-w-md text-sm text-muted">{{ errorMessage }}</p>
        <div class="mt-6 flex gap-3">
          <el-button @click="fetchBook">重新加载</el-button>
          <el-button type="primary" @click="router.push('/books')">返回图书列表</el-button>
        </div>
      </div>

      <!-- 图书详情 -->
      <div
        v-else-if="book"
        class="overflow-hidden rounded-[24px] border border-line bg-card shadow-soft"
      >
        <div class="grid gap-0 md:grid-cols-[300px_1fr] lg:grid-cols-[330px_1fr]">
          <!-- 封面与库存 -->
          <div class="bg-[#efe8db]/65 px-8 py-9 md:px-7">
            <div
              class="mx-auto aspect-[3/4] w-full max-w-[236px] overflow-hidden rounded-[10px] shadow-[0_20px_40px_-18px_rgba(31,42,36,.5)]"
            >
              <BookCover :title="book.title" :cover-url="book.coverUrl" size="lg" />
            </div>

            <div class="mx-auto mt-6 max-w-[236px] space-y-2.5 rounded-2xl border border-line/80 bg-card/80 p-4 text-sm">
              <div class="flex items-center justify-between">
                <span class="text-muted">可借库存</span>
                <span
                  class="font-display font-semibold"
                  :class="book.availableStock > 0 ? 'text-brand-700' : 'text-clay-ink'"
                >
                  {{ book.availableStock }} 册
                </span>
              </div>
              <div class="flex items-center justify-between">
                <span class="text-muted">馆藏总量</span>
                <span class="font-medium text-ink">{{ book.totalStock }} 册</span>
              </div>
              <div class="h-px bg-line/70"></div>
              <p class="flex items-center gap-1.5 text-xs text-muted">
                <MapPin :size="13" class="text-brand-600" />
                {{ book.location || '馆藏位置待补充' }}
              </p>
            </div>
          </div>

          <!-- 信息 -->
          <div class="flex flex-col p-6 md:p-8 lg:p-9">
            <div class="flex flex-wrap items-center gap-2">
              <span
                class="inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-medium"
                :class="book.status === 1 ? 'bg-brand-50 text-brand-700' : 'bg-paper-2 text-muted'"
              >
                {{ book.status === 1 ? '上架可借' : '已下架' }}
              </span>
              <span class="badge-soft">{{ book.categoryName }}</span>
              <span
                v-if="book.hasEbook"
                class="inline-flex items-center gap-1 rounded-full bg-gold-soft px-2.5 py-0.5 text-[11px] font-medium text-[#8a6b24]"
              >
                <BookOpenText :size="12" />
                支持电子书
              </span>
              <span
                v-if="book.availableStock <= 0"
                class="inline-flex items-center rounded-full bg-clay-soft px-2.5 py-0.5 text-[11px] font-medium text-clay-ink"
              >
                库存不足
              </span>
            </div>

            <h1 class="mt-4 font-display text-3xl font-semibold leading-[1.4] tracking-wide text-ink md:text-[34px]">
              {{ book.title }}
            </h1>

            <p class="mt-3 text-sm text-muted">
              {{ book.author || '佚名' }}
              <span class="mx-2 text-line">/</span>
              {{ book.publisher || '出版社未知' }}
              <template v-if="book.publishDate">
                <span class="mx-2 text-line">/</span>
                {{ book.publishDate }}
              </template>
            </p>

            <dl
              class="mt-7 grid gap-x-6 gap-y-3.5 rounded-2xl border border-line/70 bg-paper-2/35 p-5 text-[13px] sm:grid-cols-2"
            >
              <div class="flex gap-2">
                <dt class="w-[4.5rem] shrink-0 text-muted">ISBN</dt>
                <dd class="font-mono text-ink/90">{{ book.isbn }}</dd>
              </div>
              <div class="flex gap-2">
                <dt class="w-[4.5rem] shrink-0 text-muted">分类</dt>
                <dd class="text-ink/90">{{ book.categoryName }}</dd>
              </div>
              <div class="flex gap-2">
                <dt class="w-[4.5rem] shrink-0 text-muted">出版社</dt>
                <dd class="text-ink/90">{{ book.publisher || '—' }}</dd>
              </div>
              <div class="flex gap-2">
                <dt class="w-[4.5rem] shrink-0 text-muted">出版日期</dt>
                <dd class="text-ink/90">{{ book.publishDate || '—' }}</dd>
              </div>
              <div class="flex gap-2">
                <dt class="w-[4.5rem] shrink-0 text-muted">定价</dt>
                <dd class="font-display text-base font-semibold text-clay-ink">{{ priceText }}</dd>
              </div>
              <div class="flex gap-2">
                <dt class="w-[4.5rem] shrink-0 text-muted">馆藏位置</dt>
                <dd class="inline-flex items-center gap-1 text-ink/90">
                  <MapPin :size="13" class="text-brand-600" />
                  {{ book.location || '—' }}
                </dd>
              </div>
            </dl>

            <!-- 电子书在线阅读入口 -->
            <div
              v-if="book.hasEbook"
              class="mt-7 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-brand-100 bg-brand-50/70 p-4"
            >
              <div class="flex items-center gap-3">
                <span
                  class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-600 text-white"
                >
                  <BookOpenText :size="19" />
                </span>
                <div>
                  <p class="font-display text-sm font-semibold text-ink">本书支持在线阅读</p>
                  <p class="mt-0.5 text-xs text-muted">无需借阅，打开即可逐章阅读</p>
                </div>
              </div>
              <RouterLink :to="`/ebooks/${book.id}`" class="btn-primary">
                <BookOpenText :size="15" />
                在线阅读
              </RouterLink>
            </div>

            <div class="mt-7 flex flex-wrap items-center gap-3">
              <el-button
                type="primary"
                size="large"
                class="!rounded-full !px-7"
                :loading="borrowing"
                :disabled="!canBorrow"
                @click="handleBorrow"
              >
                <BookOpen v-if="!borrowing" :size="18" class="mr-1.5" />
                {{ borrowButtonText }}
              </el-button>
              <span v-if="canBorrow && !userStore.isLoggedIn" class="text-[13px] text-muted">
                点击借阅将跳转登录，登录后自动返回本页
              </span>
              <span v-else-if="canBorrow" class="text-[13px] text-muted">
                借期 30 天，可续借 1 次（延长 14 天）
              </span>
              <span v-else-if="book.status !== 1" class="text-[13px] text-muted">该书已下架，暂不可借阅</span>
              <span v-else class="text-[13px] text-clay-ink">当前无可借库存，请稍后再来</span>
            </div>

            <div class="mt-8 border-t border-line/70 pt-6">
              <h2 class="font-display text-lg font-semibold tracking-wide text-ink">内容简介</h2>
              <p class="mt-3 whitespace-pre-line text-sm leading-8 text-muted">
                {{ book.summary || '暂无简介' }}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
