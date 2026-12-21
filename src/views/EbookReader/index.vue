<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import {
  ArrowLeft,
  BookX,
  ChevronLeft,
  ChevronRight,
  ListTree,
  RotateCcw,
  X,
} from '@lucide/vue'
import { getEbook, getEbookChapter } from '@/api/ebooks'
import { getErrorMessage, RequestError } from '@/utils/request'
import { readStorage, writeStorage } from '@/stores/persistence'
import type { EbookChapter, EbookDetail } from '@/types/ebook'

type ReaderTheme = 'paper' | 'sepia' | 'night'
type FontAction = 'decrease' | 'increase'

interface ThemeOption {
  value: ReaderTheme
  label: string
  /** 主题底色色点，便于在分段按钮中快速辨认 */
  swatch: string
}

const FONT_MIN = 14
const FONT_MAX = 28
const FONT_DEFAULT = 18
const FONT_STEP = 2
const THEME_DEFAULT: ReaderTheme = 'paper'

const THEME_OPTIONS: ThemeOption[] = [
  { value: 'paper', label: '纸白', swatch: '#fffdf8' },
  { value: 'sepia', label: '米黄', swatch: '#f3e4c8' },
  { value: 'night', label: '夜间', swatch: '#1b2226' },
]

const route = useRoute()
const router = useRouter()

const bookId = computed(() => {
  const raw = route.params.bookId
  const value = Number(Array.isArray(raw) ? raw[0] : raw)
  return Number.isInteger(value) && value > 0 ? value : null
})

const detail = ref<EbookDetail | null>(null)
const loading = ref(false)
const errorMessage = ref('')

const chapter = ref<EbookChapter | null>(null)
const chapterLoading = ref(false)
const chapterError = ref('')
const currentIndex = ref(0)

const fontSize = ref(FONT_DEFAULT)
const theme = ref<ReaderTheme>(THEME_DEFAULT)
const tocOpen = ref(false)

const tocNavRef = ref<HTMLElement | null>(null)

const chapters = computed(() => detail.value?.chapters ?? [])
const totalChapters = computed(() => chapters.value.length)
const hasPrev = computed(() => typeof chapter.value?.prevIndex === 'number')
const hasNext = computed(() => typeof chapter.value?.nextIndex === 'number')
const chapterPosition = computed(() =>
  totalChapters.value > 0 ? `第 ${currentIndex.value + 1} / ${totalChapters.value} 章` : '在线阅读',
)

/* ------------------------------ 本地偏好（按书隔离） ------------------------------ */

function fontStorageKey(id: number): string {
  return `ebook-reader:${id}:font`
}

function themeStorageKey(id: number): string {
  return `ebook-reader:${id}:theme`
}

function chapterStorageKey(id: number): string {
  return `ebook-reader:${id}:chapter`
}

function clampFont(value: number): number {
  if (!Number.isFinite(value)) return FONT_DEFAULT
  return Math.min(FONT_MAX, Math.max(FONT_MIN, Math.round(value)))
}

function restorePreferences(id: number): void {
  fontSize.value = clampFont(readStorage<number>(fontStorageKey(id), FONT_DEFAULT))
  const savedTheme = readStorage<ReaderTheme>(themeStorageKey(id), THEME_DEFAULT)
  theme.value = THEME_OPTIONS.some((option) => option.value === savedTheme)
    ? savedTheme
    : THEME_DEFAULT
}

function adjustFont(action: FontAction): void {
  const delta = action === 'increase' ? FONT_STEP : -FONT_STEP
  fontSize.value = clampFont(fontSize.value + delta)
  const id = bookId.value
  if (id) writeStorage(fontStorageKey(id), fontSize.value)
}

function setTheme(value: ReaderTheme): void {
  theme.value = value
  const id = bookId.value
  if (id) writeStorage(themeStorageKey(id), value)
}

function readSavedChapter(id: number): number | null {
  const saved = readStorage<number | null>(chapterStorageKey(id), null)
  return typeof saved === 'number' && Number.isInteger(saved) && saved >= 0 ? saved : null
}

function saveLastChapter(id: number, index: number): void {
  writeStorage(chapterStorageKey(id), index)
}

/* ------------------------------ 章节与 query 同步 ------------------------------ */

function parseChapterQuery(): number | null {
  const raw = route.query.chapter
  if (raw === undefined || raw === null) return null
  const value = Number(Array.isArray(raw) ? raw[0] : raw)
  return Number.isInteger(value) && value >= 0 ? value : null
}

function syncChapterQuery(index: number): void {
  if (route.query.chapter === String(index)) return
  void router.replace({ path: route.path, query: { ...route.query, chapter: String(index) } })
}

function describeEbookError(err: unknown, fallback: string): string {
  if (err instanceof RequestError) {
    if (err.code === 1022) return '电子书不存在或已下架'
    if (err.code === 1023) return '电子书内容暂不可用，请稍后再试'
  }
  const message = getErrorMessage(err)
  return message && message !== '请求失败，请稍后重试' ? message : fallback
}

function scrollToTop(): void {
  if (typeof window !== 'undefined') window.scrollTo({ top: 0, behavior: 'auto' })
}

/** 桌面端目录：让当前高亮章节始终留在可视区域内 */
function scrollActiveTocIntoView(): void {
  const nav = tocNavRef.value
  if (!nav) return
  const active = nav.querySelector<HTMLElement>('[data-active="true"]')
  if (!active) return
  const top = active.offsetTop
  const bottom = top + active.offsetHeight
  if (top < nav.scrollTop) {
    nav.scrollTop = Math.max(0, top - 12)
  } else if (bottom > nav.scrollTop + nav.clientHeight) {
    nav.scrollTop = bottom - nav.clientHeight + 12
  }
}

/* ------------------------------ 数据加载 ------------------------------ */

let chapterRequestSeq = 0

async function openChapter(index: number, options: { scroll?: boolean } = {}): Promise<void> {
  const data = detail.value
  const id = bookId.value
  if (!data || !id) return
  if (index < 0 || index >= data.chapters.length) return

  currentIndex.value = index
  saveLastChapter(id, index)
  syncChapterQuery(index)
  void nextTick(scrollActiveTocIntoView)

  const seq = ++chapterRequestSeq
  chapterLoading.value = true
  chapterError.value = ''
  if (chapter.value?.index !== index) chapter.value = null
  try {
    const result = await getEbookChapter(id, index)
    if (seq !== chapterRequestSeq) return
    chapter.value = result
    if (options.scroll !== false) scrollToTop()
  } catch (err) {
    if (seq !== chapterRequestSeq) return
    chapter.value = null
    chapterError.value = describeEbookError(err, '本章内容加载失败，请稍后再试')
  } finally {
    if (seq === chapterRequestSeq) chapterLoading.value = false
  }
}

async function loadBook(): Promise<void> {
  const id = bookId.value
  errorMessage.value = ''
  chapterError.value = ''
  detail.value = null
  chapter.value = null
  chapterLoading.value = false
  chapterRequestSeq += 1
  if (!id) {
    loading.value = false
    errorMessage.value = '电子书不存在或已下架'
    return
  }

  restorePreferences(id)
  loading.value = true
  try {
    const data = await getEbook(id)
    detail.value = data
    if (data.chapters.length === 0) {
      currentIndex.value = 0
      chapterError.value = '电子书内容暂不可用，请稍后再试'
      return
    }

    // 初始章节优先级：URL ?chapter= > 上次阅读记录 > 第一章
    const fromQuery = parseChapterQuery()
    let initial = 0
    if (fromQuery !== null && fromQuery < data.chapters.length) {
      initial = fromQuery
    } else {
      const saved = readSavedChapter(id)
      if (saved !== null && saved < data.chapters.length) initial = saved
    }
    currentIndex.value = initial
    await openChapter(initial, { scroll: false })
  } catch (err) {
    detail.value = null
    chapter.value = null
    errorMessage.value = describeEbookError(err, '电子书加载失败，请稍后再试')
  } finally {
    loading.value = false
  }
}

function selectChapter(index: number): void {
  tocOpen.value = false
  if (index === currentIndex.value && chapterLoading.value) return
  if (index === currentIndex.value && chapter.value && !chapterError.value) return
  void openChapter(index)
}

function goPrev(): void {
  const prev = chapter.value?.prevIndex
  if (typeof prev !== 'number' || chapterLoading.value) return
  void openChapter(prev)
}

function goNext(): void {
  const next = chapter.value?.nextIndex
  if (typeof next !== 'number' || chapterLoading.value) return
  void openChapter(next)
}

function handleKeydown(event: KeyboardEvent): void {
  if (event.key === 'Escape' && tocOpen.value) tocOpen.value = false
}

watch(
  () => route.params.bookId,
  () => {
    tocOpen.value = false
    void loadBook()
  },
  { immediate: true },
)

watch(
  () => route.query.chapter,
  () => {
    const data = detail.value
    if (!data) return
    const index = parseChapterQuery()
    if (index === null || index === currentIndex.value) return
    if (index >= data.chapters.length) return
    void openChapter(index)
  },
)

onMounted(() => {
  window.addEventListener('keydown', handleKeydown)
})

onBeforeUnmount(() => {
  window.removeEventListener('keydown', handleKeydown)
  chapterRequestSeq += 1
})
</script>

<template>
  <div
    class="reader-shell flex min-h-screen flex-col"
    :data-theme="theme"
    :style="{ '--reader-font-size': `${fontSize}px` }"
  >
    <!-- 顶部工具栏 -->
    <header class="reader-bar sticky top-0 z-40 border-b backdrop-blur-xl">
      <div
        class="mx-auto flex w-full max-w-[1320px] flex-col gap-2 px-3 py-2 md:h-[60px] md:flex-row md:items-center md:gap-3 md:px-6 lg:px-8"
      >
        <div class="flex min-w-0 items-center gap-1.5 md:flex-1 md:gap-2">
          <RouterLink
            to="/ebooks"
            class="reader-icon-btn shrink-0"
            aria-label="返回电子书房"
            title="返回电子书房"
          >
            <ArrowLeft :size="18" />
            <span class="hidden text-[13px] font-medium sm:inline">电子书房</span>
          </RouterLink>
          <span class="hidden h-5 w-px shrink-0 bg-[var(--r-line)] md:block"></span>
          <div class="min-w-0 flex-1">
            <p class="truncate font-display text-[15px] font-semibold leading-tight tracking-wide">
              {{ detail?.title ?? '在线阅读' }}
            </p>
            <p class="mt-1 text-[11px] leading-none text-[var(--r-muted)]">{{ chapterPosition }}</p>
          </div>
          <button
            type="button"
            class="reader-icon-btn shrink-0 md:hidden"
            :aria-expanded="tocOpen"
            aria-controls="reader-mobile-toc"
            @click="tocOpen = true"
          >
            <ListTree :size="16" />
            <span class="text-[12px] font-medium">目录</span>
          </button>
        </div>

        <div class="flex items-center justify-between gap-2 md:justify-end md:gap-3">
          <!-- 字号 -->
          <div
            class="flex items-center gap-1 rounded-full border border-[var(--r-line)] bg-[var(--r-sheet)] px-1 py-0.5"
            role="group"
            aria-label="字号调整"
          >
            <button
              type="button"
              class="reader-ctrl-btn font-display text-[15px]"
              :disabled="fontSize <= FONT_MIN"
              aria-label="减小字号"
              title="减小字号"
              @click="adjustFont('decrease')"
            >
              A-
            </button>
            <span class="w-7 text-center text-[11px] tabular-nums text-[var(--r-muted)]">
              {{ fontSize }}
            </span>
            <button
              type="button"
              class="reader-ctrl-btn font-display text-[15px] font-semibold"
              :disabled="fontSize >= FONT_MAX"
              aria-label="增大字号"
              title="增大字号"
              @click="adjustFont('increase')"
            >
              A+
            </button>
          </div>

          <!-- 主题 -->
          <div
            class="flex items-center gap-0.5 rounded-full border border-[var(--r-line)] bg-[var(--r-sheet)] p-0.5"
            role="group"
            aria-label="阅读主题"
          >
            <button
              v-for="option in THEME_OPTIONS"
              :key="option.value"
              type="button"
              class="reader-theme-btn"
              :class="{ 'is-active': theme === option.value }"
              :aria-pressed="theme === option.value"
              :title="`${option.label}主题`"
              @click="setTheme(option.value)"
            >
              <span
                class="h-2.5 w-2.5 rounded-full border border-black/10"
                :style="{ backgroundColor: option.swatch }"
              ></span>
              {{ option.label }}
            </button>
          </div>
        </div>
      </div>
    </header>

    <div
      class="mx-auto flex w-full max-w-[1320px] flex-1 items-start gap-8 px-4 sm:px-6 lg:px-8"
    >
      <!-- 桌面端目录 -->
      <aside class="hidden w-[264px] shrink-0 md:block">
        <div class="sticky top-[60px] flex max-h-[calc(100vh-60px)] flex-col">
          <div class="flex items-center gap-2 px-3 pb-2 pt-6">
            <ListTree :size="14" class="text-[var(--r-muted)]" />
            <p class="text-[11px] font-semibold uppercase tracking-[0.22em] text-[var(--r-muted)]">
              目录{{ totalChapters ? ` · 共 ${totalChapters} 章` : '' }}
            </p>
          </div>
          <nav
            ref="tocNavRef"
            class="relative min-h-0 flex-1 overflow-y-auto px-1.5 pb-8"
            aria-label="章节目录"
          >
            <button
              v-for="item in chapters"
              :key="item.index"
              type="button"
              class="toc-item"
              :class="{ 'is-active': item.index === currentIndex }"
              :data-active="item.index === currentIndex ? 'true' : undefined"
              :aria-current="item.index === currentIndex ? 'true' : undefined"
              @click="selectChapter(item.index)"
            >
              <span class="toc-no">{{ item.index + 1 }}</span>
              <span class="line-clamp-2">{{ item.title }}</span>
            </button>
            <p v-if="chapters.length === 0" class="px-3 py-6 text-xs text-[var(--r-muted)]">
              {{ loading ? '目录加载中…' : '暂无章节目录' }}
            </p>
          </nav>
        </div>
      </aside>

      <!-- 正文 -->
      <main class="min-w-0 flex-1 pb-16 pt-5 md:pb-24 md:pt-8">
        <!-- 详情加载骨架 -->
        <div
          v-if="loading"
          class="reader-sheet mx-auto max-w-[46rem] animate-pulse rounded-[20px] border px-6 py-10 sm:px-12 sm:py-14"
          aria-busy="true"
          aria-label="电子书加载中"
        >
          <div class="h-7 w-3/5 rounded bg-[var(--r-line)]"></div>
          <div class="mt-3 h-3 w-1/4 rounded bg-[var(--r-line)]/70"></div>
          <div class="mt-10 space-y-3.5">
            <div
              v-for="n in 12"
              :key="n"
              class="h-4 rounded bg-[var(--r-line)]/70"
              :class="n === 12 ? 'w-3/5' : n % 4 === 0 ? 'w-11/12' : 'w-full'"
            ></div>
          </div>
        </div>

        <!-- 全书级错误（1022 / 网络等） -->
        <div
          v-else-if="errorMessage"
          class="reader-sheet mx-auto flex max-w-[46rem] flex-col items-center rounded-[20px] border px-6 py-16 text-center sm:px-10"
        >
          <span class="flex h-16 w-16 items-center justify-center rounded-[18px] bg-clay-soft text-clay-ink">
            <BookX :size="30" />
          </span>
          <h1 class="mt-4 font-display text-xl font-semibold">无法打开这本书</h1>
          <p class="mt-2 max-w-md text-sm text-[var(--r-muted)]">{{ errorMessage }}</p>
          <div class="mt-6 flex flex-wrap justify-center gap-3">
            <button type="button" class="btn-secondary !px-5 !py-2.5" @click="loadBook">
              <RotateCcw :size="15" />
              重新加载
            </button>
            <RouterLink to="/ebooks" class="btn-primary !px-5 !py-2.5">
              <ArrowLeft :size="15" />
              返回电子书房
            </RouterLink>
          </div>
        </div>

        <template v-else-if="detail">
          <!-- 章节级错误（1023 / 网络等） -->
          <div
            v-if="chapterError"
            class="reader-sheet mx-auto flex max-w-[46rem] flex-col items-center rounded-[20px] border px-6 py-16 text-center sm:px-10"
          >
            <span class="flex h-14 w-14 items-center justify-center rounded-[16px] bg-clay-soft text-clay-ink">
              <BookX :size="26" />
            </span>
            <h2 class="mt-4 font-display text-lg font-semibold">本章暂时无法阅读</h2>
            <p class="mt-2 max-w-md text-sm text-[var(--r-muted)]">{{ chapterError }}</p>
            <div class="mt-5 flex flex-wrap justify-center gap-3">
              <button
                type="button"
                class="btn-primary !px-5"
                :disabled="chapterLoading"
                @click="openChapter(currentIndex)"
              >
                <RotateCcw :size="15" />
                重新加载本章
              </button>
            </div>
            <button
              v-if="chapters.length > 0"
              type="button"
              class="mt-3 text-xs text-[var(--r-muted)] underline-offset-4 hover:underline"
              @click="selectChapter(0)"
            >
              回到第一章
            </button>
          </div>

          <!-- 章节加载骨架 -->
          <div
            v-else-if="!chapter"
            class="reader-sheet mx-auto max-w-[46rem] animate-pulse rounded-[20px] border px-6 py-10 sm:px-12 sm:py-14"
            aria-busy="true"
            aria-label="章节加载中"
          >
            <div class="h-7 w-1/2 rounded bg-[var(--r-line)]"></div>
            <div class="mt-3 h-3 w-1/4 rounded bg-[var(--r-line)]/70"></div>
            <div class="mt-10 space-y-3.5">
              <div
                v-for="n in 10"
                :key="n"
                class="h-4 rounded bg-[var(--r-line)]/70"
                :class="n === 10 ? 'w-2/3' : 'w-full'"
              ></div>
            </div>
          </div>

          <!-- 章节正文 -->
          <template v-else>
            <article
              class="reader-sheet mx-auto max-w-[46rem] rounded-[20px] border px-5 py-8 sm:px-10 sm:py-12 md:px-14 md:py-14"
            >
              <header class="mb-8 border-b border-[var(--r-line)] pb-6 sm:mb-10 sm:pb-7">
                <p class="text-[11px] font-semibold uppercase tracking-[0.24em] text-[var(--r-muted)]">
                  第 {{ chapter.index + 1 }} 章 · 共 {{ chapter.chapterCount }} 章
                </p>
                <h1
                  class="mt-3 font-display text-2xl font-semibold leading-[1.45] tracking-wide sm:text-[28px]"
                >
                  {{ chapter.title }}
                </h1>
              </header>
              <!-- 正文 HTML 已由服务端按白名单清洗（去掉脚本/样式/图片与全部标签属性），可安全渲染 -->
              <!-- eslint-disable vue/no-v-html -->
              <div
                class="reader-content"
                :class="{ 'is-en': detail.language === 'en' }"
                v-html="chapter.contentHtml"
              ></div>
              <!-- eslint-enable vue/no-v-html -->
            </article>

            <nav
              class="mx-auto mt-7 flex max-w-[46rem] items-center justify-between gap-3"
              aria-label="章节翻页"
            >
              <button
                type="button"
                class="reader-nav-btn"
                :disabled="!hasPrev || chapterLoading"
                @click="goPrev"
              >
                <ChevronLeft :size="16" />
                上一章
              </button>
              <span class="hidden text-[11px] tracking-wide text-[var(--r-muted)] sm:inline">
                第 {{ chapter.index + 1 }} / {{ chapter.chapterCount }} 章
              </span>
              <button
                type="button"
                class="reader-nav-btn"
                :disabled="!hasNext || chapterLoading"
                @click="goNext"
              >
                下一章
                <ChevronRight :size="16" />
              </button>
            </nav>
          </template>
        </template>
      </main>
    </div>

    <!-- 移动端目录抽屉 -->
    <div
      v-if="tocOpen"
      id="reader-mobile-toc"
      class="fixed inset-0 z-50 md:hidden"
      role="dialog"
      aria-modal="true"
      aria-label="章节目录"
    >
      <div class="absolute inset-0 bg-black/45" @click="tocOpen = false"></div>
      <div
        class="reader-drawer absolute inset-y-0 left-0 flex w-[84vw] max-w-[320px] flex-col border-r shadow-2xl"
      >
        <div class="flex items-center justify-between border-b border-[var(--r-line)] px-4 py-3">
          <div class="flex items-center gap-2">
            <ListTree :size="15" class="text-[var(--r-muted)]" />
            <p class="text-[12px] font-semibold uppercase tracking-[0.2em] text-[var(--r-muted)]">
              目录{{ totalChapters ? ` · 共 ${totalChapters} 章` : '' }}
            </p>
          </div>
          <button type="button" class="reader-icon-btn" aria-label="关闭目录" @click="tocOpen = false">
            <X :size="18" />
          </button>
        </div>
        <nav class="flex-1 overflow-y-auto px-2 py-3" aria-label="章节目录">
          <button
            v-for="item in chapters"
            :key="item.index"
            type="button"
            class="toc-item"
            :class="{ 'is-active': item.index === currentIndex }"
            :aria-current="item.index === currentIndex ? 'true' : undefined"
            @click="selectChapter(item.index)"
          >
            <span class="toc-no">{{ item.index + 1 }}</span>
            <span class="line-clamp-2">{{ item.title }}</span>
          </button>
          <p v-if="chapters.length === 0" class="px-3 py-6 text-xs text-[var(--r-muted)]">
            暂无章节目录
          </p>
        </nav>
      </div>
    </div>
  </div>
</template>

<style scoped>
/* ============ 主题变量：纸白 / 米黄 / 夜间 ============ */
.reader-shell {
  --r-bg: #f6f2e9;
  --r-bar: rgba(246, 242, 233, 0.88);
  --r-sheet: #fffdf8;
  --r-text: #1f2a24;
  --r-muted: #6b7167;
  --r-line: #e4dbcb;
  --r-accent: #2a5d4a;
  --r-accent-soft: #eef4f0;
  --r-shadow: 0 1px 2px rgba(31, 42, 36, 0.04), 0 18px 40px -24px rgba(31, 42, 36, 0.22);
  background-color: var(--r-bg);
  color: var(--r-text);
  transition:
    background-color 0.25s ease,
    color 0.25s ease;
}

.reader-shell[data-theme='sepia'] {
  --r-bg: #ede2c8;
  --r-bar: rgba(237, 226, 200, 0.9);
  --r-sheet: #f8efdc;
  --r-text: #3b3123;
  --r-muted: #7c6a51;
  --r-line: #dbcba8;
  --r-accent: #8a5a2b;
  --r-accent-soft: #efdfc2;
  --r-shadow: 0 1px 2px rgba(59, 49, 35, 0.05), 0 18px 40px -24px rgba(59, 49, 35, 0.3);
}

.reader-shell[data-theme='night'] {
  --r-bg: #12171a;
  --r-bar: rgba(18, 23, 26, 0.9);
  --r-sheet: #1b2226;
  --r-text: #d9d7cf;
  --r-muted: #98a39e;
  --r-line: #2d3a3f;
  --r-accent: #9cbbaa;
  --r-accent-soft: #24352f;
  --r-shadow: 0 1px 2px rgba(0, 0, 0, 0.3), 0 18px 40px -24px rgba(0, 0, 0, 0.65);
}

.reader-bar {
  background-color: var(--r-bar);
  border-color: var(--r-line);
}

.reader-sheet {
  background-color: var(--r-sheet);
  border-color: var(--r-line);
  box-shadow: var(--r-shadow);
  transition:
    background-color 0.25s ease,
    border-color 0.25s ease;
}

.reader-drawer {
  background-color: var(--r-bg);
  color: var(--r-text);
  border-color: var(--r-line);
}

/* ============ 工具栏按钮 ============ */
.reader-icon-btn {
  display: inline-flex;
  height: 2.25rem;
  flex-shrink: 0;
  align-items: center;
  gap: 0.375rem;
  border-radius: 0.75rem;
  border: 1px solid var(--r-line);
  background-color: var(--r-sheet);
  padding: 0 0.625rem;
  color: var(--r-text);
  transition:
    border-color 0.2s ease,
    color 0.2s ease,
    background-color 0.2s ease;
}

.reader-icon-btn:hover {
  border-color: var(--r-accent);
  color: var(--r-accent);
}

.reader-ctrl-btn {
  display: inline-flex;
  height: 1.75rem;
  min-width: 2rem;
  align-items: center;
  justify-content: center;
  border-radius: 9999px;
  padding: 0 0.375rem;
  color: var(--r-text);
  line-height: 1;
  transition:
    background-color 0.2s ease,
    color 0.2s ease;
}

.reader-ctrl-btn:hover:not(:disabled) {
  background-color: var(--r-accent-soft);
  color: var(--r-accent);
}

.reader-ctrl-btn:disabled {
  cursor: not-allowed;
  opacity: 0.35;
}

.reader-theme-btn {
  display: inline-flex;
  height: 1.75rem;
  align-items: center;
  gap: 0.3rem;
  white-space: nowrap;
  border-radius: 9999px;
  padding: 0 0.5rem;
  font-size: 11px;
  color: var(--r-muted);
  transition:
    background-color 0.2s ease,
    color 0.2s ease;
}

.reader-theme-btn:hover {
  color: var(--r-text);
}

.reader-theme-btn.is-active {
  background-color: var(--r-accent-soft);
  font-weight: 600;
  color: var(--r-accent);
}

/* ============ 目录 ============ */
.toc-item {
  display: flex;
  width: 100%;
  align-items: flex-start;
  gap: 0.5rem;
  border-radius: 0.75rem;
  padding: 0.6rem 0.7rem;
  text-align: left;
  font-size: 13px;
  line-height: 1.45rem;
  color: var(--r-muted);
  transition:
    background-color 0.2s ease,
    color 0.2s ease;
}

.toc-item:hover {
  background-color: var(--r-accent-soft);
  color: var(--r-text);
}

.toc-item.is-active {
  background-color: var(--r-accent-soft);
  font-weight: 600;
  color: var(--r-accent);
}

.toc-no {
  width: 1.5rem;
  flex-shrink: 0;
  text-align: right;
  font-family: var(--font-display);
  font-size: 11px;
  line-height: 1.45rem;
  font-variant-numeric: tabular-nums;
  opacity: 0.65;
}

/* ============ 翻页按钮 ============ */
.reader-nav-btn {
  display: inline-flex;
  height: 2.5rem;
  align-items: center;
  justify-content: center;
  gap: 0.375rem;
  border-radius: 9999px;
  border: 1px solid var(--r-line);
  background-color: var(--r-sheet);
  padding: 0 1.1rem;
  font-size: 0.8125rem;
  font-weight: 500;
  color: var(--r-text);
  transition:
    border-color 0.2s ease,
    color 0.2s ease,
    background-color 0.2s ease;
}

.reader-nav-btn:hover:not(:disabled) {
  border-color: var(--r-accent);
  background-color: var(--r-accent-soft);
  color: var(--r-accent);
}

.reader-nav-btn:disabled {
  cursor: not-allowed;
  opacity: 0.4;
}

/* ============ 正文排版（v-html 内容需用 :deep 穿透） ============ */
.reader-content {
  font-family: var(--font-display);
  font-size: var(--reader-font-size, 18px);
  line-height: 1.95;
  letter-spacing: 0.01em;
  color: var(--r-text);
  overflow-wrap: break-word;
  word-break: break-word;
}

.reader-content :deep(p) {
  margin: 0 0 1.05em;
  text-indent: 2em;
}

.reader-content.is-en :deep(p) {
  text-indent: 1.6em;
}

.reader-content :deep(p:last-child) {
  margin-bottom: 0;
}

.reader-content :deep(h1),
.reader-content :deep(h2),
.reader-content :deep(h3),
.reader-content :deep(h4),
.reader-content :deep(h5),
.reader-content :deep(h6) {
  margin: 1.6em 0 0.7em;
  font-family: var(--font-display);
  font-weight: 600;
  line-height: 1.45;
  letter-spacing: 0.04em;
  text-indent: 0;
  color: var(--r-text);
}

.reader-content :deep(h1) {
  font-size: 1.5em;
}

.reader-content :deep(h2) {
  font-size: 1.32em;
}

.reader-content :deep(h3) {
  font-size: 1.18em;
}

.reader-content :deep(h4),
.reader-content :deep(h5),
.reader-content :deep(h6) {
  font-size: 1.05em;
}

.reader-content :deep(blockquote) {
  margin: 1.4em 0;
  padding: 0.15em 0 0.15em 1.1em;
  border-left: 3px solid var(--r-accent);
  font-style: italic;
  color: var(--r-muted);
}

.reader-content :deep(blockquote p) {
  margin-bottom: 0.55em;
  text-indent: 0;
}

.reader-content :deep(blockquote p:last-child) {
  margin-bottom: 0;
}

.reader-content :deep(em) {
  font-style: italic;
}

.reader-content :deep(strong) {
  font-weight: 600;
  color: var(--r-text);
}

.reader-content :deep(br) {
  line-height: 1.95;
}

.reader-content :deep(hr) {
  width: 42%;
  margin: 2.2em auto;
  border: 0;
  border-top: 1px solid var(--r-line);
}
</style>
