<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { BookOpenText, ListTree, RotateCcw, Search, TriangleAlert } from '@lucide/vue'
import BookCover from '@/components/common/BookCover.vue'
import { getEbooks } from '@/api/ebooks'
import { getErrorMessage } from '@/utils/request'
import type { EbookLanguage, EbookSummary } from '@/types/ebook'

type LanguageTab = 'all' | EbookLanguage

interface LanguageOption {
  value: LanguageTab
  label: string
}

const LANGUAGE_TABS: LanguageOption[] = [
  { value: 'all', label: '全部' },
  { value: 'zh', label: '中文' },
  { value: 'en', label: '英文' },
]

const keyword = ref('')
const language = ref<LanguageTab>('all')
const ebooks = ref<EbookSummary[]>([])
const loading = ref(false)
const errorMessage = ref('')

const hasFilter = computed(() => keyword.value.trim() !== '' || language.value !== 'all')

let requestSeq = 0

function languageLabel(value: EbookLanguage): string {
  return value === 'en' ? 'English' : '中文'
}

async function fetchEbooks(): Promise<void> {
  const seq = ++requestSeq
  loading.value = true
  errorMessage.value = ''
  try {
    const data = await getEbooks({
      keyword: keyword.value.trim() || undefined,
      language: language.value === 'all' ? undefined : language.value,
    })
    if (seq !== requestSeq) return
    ebooks.value = data
  } catch (err) {
    if (seq !== requestSeq) return
    ebooks.value = []
    errorMessage.value = getErrorMessage(err)
  } finally {
    if (seq === requestSeq) loading.value = false
  }
}

function handleSearch(): void {
  void fetchEbooks()
}

function handleLanguageChange(value: LanguageTab): void {
  if (language.value === value) return
  language.value = value
  void fetchEbooks()
}

function handleReset(): void {
  keyword.value = ''
  language.value = 'all'
  void fetchEbooks()
}

onMounted(() => {
  void fetchEbooks()
})
</script>

<template>
  <div>
    <!-- 页头 -->
    <div class="mb-6 flex flex-wrap items-end justify-between gap-4 border-b border-line/70 pb-6">
      <div>
        <p class="eyebrow">Ebooks · 电子书房</p>
        <h2 class="mt-2 font-display text-3xl font-semibold tracking-wide text-ink">电子书房</h2>
        <p class="mt-2 text-sm text-muted">无需借阅，打开浏览器即可逐章阅读中外经典名著</p>
      </div>
      <div class="hidden text-right sm:block">
        <p class="font-display text-3xl font-semibold text-brand-700">{{ ebooks.length }}</p>
        <p class="mt-1 text-[11px] tracking-[0.14em] text-muted">本电子书</p>
      </div>
    </div>

    <!-- 语言筛选与搜索 -->
    <div class="mb-7 rounded-[20px] border border-line bg-card p-4 shadow-soft md:p-5">
      <div class="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div
          class="inline-flex w-fit items-center gap-1 rounded-full border border-line bg-paper-2/50 p-1"
          role="tablist"
          aria-label="按语言筛选电子书"
        >
          <button
            v-for="tab in LANGUAGE_TABS"
            :key="tab.value"
            type="button"
            role="tab"
            :aria-selected="language === tab.value"
            class="rounded-full px-4 py-1.5 text-[13px] font-medium transition-all duration-200"
            :class="
              language === tab.value
                ? 'bg-brand-600 text-white shadow-[0_8px_18px_-12px_rgba(32,73,58,.8)]'
                : 'text-muted hover:bg-brand-50 hover:text-brand-800'
            "
            @click="handleLanguageChange(tab.value)"
          >
            {{ tab.label }}
          </button>
        </div>

        <div class="flex flex-1 flex-wrap items-center gap-2.5 lg:max-w-md lg:justify-end">
          <div class="min-w-[200px] flex-1">
            <el-input
              v-model="keyword"
              placeholder="搜索书名、作者或体裁"
              clearable
              maxlength="100"
              size="large"
              :prefix-icon="Search"
              @keyup.enter="handleSearch"
              @clear="handleSearch"
            />
          </div>
          <el-button type="primary" size="large" @click="handleSearch">
            <Search :size="16" class="mr-1" />
            搜索
          </el-button>
        </div>
      </div>
    </div>

    <!-- 加载骨架 -->
    <div
      v-if="loading"
      class="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
      aria-busy="true"
      aria-label="电子书加载中"
    >
      <div
        v-for="n in 8"
        :key="n"
        class="animate-pulse overflow-hidden rounded-[20px] border border-line bg-card shadow-soft"
      >
        <div class="bg-[#efe8db]/70 px-5 pb-4 pt-5">
          <div class="mx-auto aspect-[3/4] w-[58%] max-w-[150px] rounded-[8px] bg-line/60"></div>
        </div>
        <div class="space-y-2.5 p-4">
          <div class="h-5 w-16 rounded-full bg-line/60"></div>
          <div class="h-5 w-4/5 rounded bg-line/60"></div>
          <div class="h-3 w-1/3 rounded bg-line/50"></div>
          <div class="h-3 w-full rounded bg-line/40"></div>
          <div class="h-9 w-full rounded-full bg-line/40"></div>
        </div>
      </div>
    </div>

    <!-- 错误态 -->
    <div
      v-else-if="errorMessage"
      class="card flex flex-col items-center justify-center py-16 text-center"
    >
      <div class="flex h-16 w-16 items-center justify-center rounded-[18px] bg-clay-soft text-clay-ink">
        <TriangleAlert :size="30" />
      </div>
      <h3 class="mt-4 font-display text-xl font-semibold text-ink">电子书暂时无法加载</h3>
      <p class="mt-2 max-w-md text-sm text-muted">{{ errorMessage }}</p>
      <div class="mt-6 flex flex-wrap justify-center gap-3">
        <el-button v-if="hasFilter" @click="handleReset">清空筛选</el-button>
        <el-button type="primary" @click="fetchEbooks">
          <RotateCcw :size="15" class="mr-1" />
          重新加载
        </el-button>
      </div>
    </div>

    <!-- 列表 -->
    <template v-else>
      <div
        v-if="ebooks.length > 0"
        class="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
      >
        <article
          v-for="ebook in ebooks"
          :key="ebook.bookId"
          class="group flex flex-col overflow-hidden rounded-[20px] border border-line bg-card shadow-soft transition-all duration-300 hover:-translate-y-1 hover:border-brand-200 hover:shadow-lift"
        >
          <div class="relative bg-[#efe8db]/70 px-5 pb-4 pt-5">
            <div
              class="mx-auto aspect-[3/4] w-[58%] max-w-[150px] overflow-hidden rounded-[8px] shadow-[0_12px_26px_-14px_rgba(31,42,36,.55)] transition-transform duration-300 group-hover:-translate-y-1"
            >
              <BookCover :title="ebook.title" :cover-url="ebook.coverUrl" size="md" />
            </div>
            <span
              class="absolute left-3 top-3 inline-flex items-center rounded-full border border-brand-100 bg-card/95 px-2.5 py-0.5 text-[11px] font-medium text-brand-700 shadow-sm backdrop-blur"
            >
              {{ languageLabel(ebook.language) }}
            </span>
          </div>

          <div class="flex flex-1 flex-col p-4">
            <span class="badge-soft self-start">{{ ebook.genre || ebook.categoryName }}</span>
            <h3
              class="mt-2.5 line-clamp-2 font-display text-[16px] font-semibold leading-6 text-ink transition-colors group-hover:text-brand-700"
              :title="ebook.title"
            >
              <RouterLink :to="`/ebooks/${ebook.bookId}`">{{ ebook.title }}</RouterLink>
            </h3>
            <p class="mt-1 truncate text-xs text-muted">{{ ebook.author || '佚名' }}</p>
            <p v-if="ebook.summary" class="mt-2 line-clamp-2 text-xs leading-5 text-muted/80">
              {{ ebook.summary }}
            </p>

            <div
              class="mt-auto flex items-center justify-between gap-2 border-t border-line/70 pt-3 text-[11px] text-muted"
            >
              <span class="inline-flex items-center gap-1">
                <ListTree :size="13" />
                共 {{ ebook.chapterCount }} 章
              </span>
              <RouterLink :to="`/ebooks/${ebook.bookId}`" class="btn-primary !px-3 !py-1.5 !text-xs">
                <BookOpenText :size="14" />
                在线阅读
              </RouterLink>
            </div>
          </div>
        </article>
      </div>

      <div v-else class="card flex flex-col items-center justify-center py-16">
        <el-empty
          :description="hasFilter ? '没有找到符合条件的电子书' : '电子书正在整理中，敬请期待'"
          :image-size="100"
        >
          <el-button v-if="hasFilter" @click="handleReset">清空筛选条件</el-button>
        </el-empty>
      </div>
    </template>
  </div>
</template>
