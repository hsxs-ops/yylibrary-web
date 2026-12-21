<script setup lang="ts">
import { onMounted, reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import { BookOpen, BookOpenText, RotateCcw, Search } from '@lucide/vue'
import BookCover from '@/components/common/BookCover.vue'
import { getBooks } from '@/api/books'
import { getCategories } from '@/api/categories'
import { getErrorMessage } from '@/utils/request'
import type { BookVO, CategoryVO } from '@/types/book'

const router = useRouter()

const categories = ref<CategoryVO[]>([])
const books = ref<BookVO[]>([])
const total = ref(0)
const loading = ref(false)

const query = reactive<{
  keyword: string
  categoryId: number | undefined
  page: number
  size: number
}>({
  keyword: '',
  categoryId: undefined,
  page: 1,
  size: 10,
})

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
    const data = await getBooks({
      keyword: query.keyword.trim() || undefined,
      categoryId: query.categoryId,
      page: query.page,
      size: query.size,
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
  query.page = 1
  void fetchBooks()
}

function handleReset(): void {
  query.keyword = ''
  query.categoryId = undefined
  query.page = 1
  void fetchBooks()
}

function handlePageChange(page: number): void {
  query.page = page
  void fetchBooks()
}

function handleSizeChange(size: number): void {
  query.size = size
  query.page = 1
  void fetchBooks()
}

function goDetail(id: number): void {
  void router.push(`/books/${id}`)
}

onMounted(() => {
  void fetchCategories()
  void fetchBooks()
})
</script>

<template>
  <div>
    <!-- 页头 -->
    <div class="mb-6 flex flex-wrap items-end justify-between gap-4 border-b border-line/70 pb-6">
      <div>
        <p class="eyebrow">Collection · 馆藏</p>
        <h2 class="mt-2 font-display text-3xl font-semibold tracking-wide text-ink">馆藏图书</h2>
        <p class="mt-2 text-sm text-muted">共找到 {{ total }} 本图书，挑一本喜欢的开始阅读吧</p>
      </div>
      <div class="flex items-center gap-4">
        <RouterLink to="/ebooks" class="btn-secondary">
          <BookOpenText :size="15" />
          电子书房
        </RouterLink>
        <div class="hidden text-right sm:block">
          <p class="font-display text-3xl font-semibold text-brand-700">{{ total }}</p>
          <p class="mt-1 text-[11px] tracking-[0.14em] text-muted">本馆藏</p>
        </div>
      </div>
    </div>

    <!-- 搜索与筛选 -->
    <div class="mb-7 rounded-[20px] border border-line bg-card p-4 shadow-soft md:p-5">
      <div class="filter-bar">
        <div class="relative min-w-[220px] flex-1">
          <el-input
            v-model="query.keyword"
            placeholder="搜索书名、作者或 ISBN"
            clearable
            maxlength="100"
            size="large"
            :prefix-icon="Search"
            @keyup.enter="handleSearch"
            @clear="handleSearch"
          />
        </div>
        <el-select
          v-model="query.categoryId"
          placeholder="全部分类"
          clearable
          size="large"
          class="!w-44"
          @change="handleSearch"
        >
          <el-option v-for="cat in categories" :key="cat.id" :label="cat.name" :value="cat.id" />
        </el-select>
        <el-button type="primary" size="large" @click="handleSearch">
          <Search :size="16" class="mr-1" />
          搜索
        </el-button>
        <el-button size="large" @click="handleReset">
          <RotateCcw :size="16" class="mr-1" />
          重置
        </el-button>
      </div>
    </div>

    <!-- 图书列表 -->
    <div v-loading="loading" class="min-h-[320px]">
      <div v-if="books.length > 0" class="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
        <article
          v-for="book in books"
          :key="book.id"
          class="group flex cursor-pointer flex-col overflow-hidden rounded-[20px] border border-line bg-card shadow-soft transition-all duration-300 hover:-translate-y-1 hover:border-brand-200 hover:shadow-lift"
          @click="goDetail(book.id)"
        >
          <div class="relative bg-[#efe8db]/70 px-4 pb-3 pt-4">
            <div
              class="mx-auto aspect-[3/4] w-[82%] overflow-hidden rounded-[8px] shadow-[0_12px_26px_-14px_rgba(31,42,36,.55)] transition-transform duration-300 group-hover:-translate-y-1"
            >
              <BookCover :title="book.title" :cover-url="book.coverUrl" size="md" />
            </div>
            <span
              class="absolute left-3 top-3 rounded-full border px-2.5 py-0.5 text-[11px] font-medium shadow-sm backdrop-blur"
              :class="
                book.availableStock > 0
                  ? 'border-brand-100 bg-card/95 text-brand-700'
                  : 'border-clay bg-clay text-white'
              "
            >
              {{ book.availableStock > 0 ? `可借 ${book.availableStock}` : '已借完' }}
            </span>
            <span
              v-if="book.hasEbook"
              class="absolute right-3 top-3 inline-flex items-center rounded-full border border-gold/40 bg-gold-soft/95 px-2.5 py-0.5 text-[11px] font-medium text-[#8a6b24] shadow-sm backdrop-blur"
            >
              电子书
            </span>
          </div>

          <div class="flex flex-1 flex-col p-4">
            <span class="badge-soft self-start">{{ book.categoryName }}</span>
            <h3
              class="mt-2.5 line-clamp-2 font-display text-[15px] font-semibold leading-6 text-ink transition-colors group-hover:text-brand-700"
              :title="book.title"
            >
              {{ book.title }}
            </h3>
            <p class="mt-1 truncate text-xs text-muted">{{ book.author || '佚名' }}</p>
            <p class="mt-0.5 truncate text-[11px] text-muted/70">{{ book.publisher || '出版社未知' }}</p>
            <div class="mt-3 flex items-center justify-between border-t border-line/70 pt-2.5 text-[11px]">
              <span class="text-muted">
                库存 <span class="font-medium text-ink">{{ book.availableStock }}</span> / {{ book.totalStock }}
              </span>
              <span
                class="inline-flex items-center gap-1 font-medium text-brand-700 opacity-0 transition-opacity duration-200 group-hover:opacity-100"
              >
                <BookOpen :size="13" />
                查看
              </span>
            </div>
          </div>
        </article>
      </div>

      <div v-else-if="!loading" class="card flex flex-col items-center justify-center py-16">
        <el-empty description="没有找到符合条件的图书" :image-size="100">
          <el-button @click="handleReset">清空筛选条件</el-button>
        </el-empty>
      </div>
    </div>

    <div v-if="total > 0" class="pagination-bar">
      <el-pagination
        background
        layout="total, sizes, prev, pager, next, jumper"
        :total="total"
        :current-page="query.page"
        :page-size="query.size"
        :page-sizes="[10, 20, 50]"
        @current-change="handlePageChange"
        @size-change="handleSizeChange"
      />
    </div>
  </div>
</template>
