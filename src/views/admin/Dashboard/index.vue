<script setup lang="ts">
import { computed, onMounted, ref, type Component } from 'vue'
import {
  BookCheck,
  BookOpen,
  Flame,
  Layers,
  Library,
  RefreshCw,
  Tags,
  TriangleAlert,
  Users,
} from '@lucide/vue'
import { getCategoryStats, getHotBooks, getStatsOverview } from '@/api/stats'
import { getErrorMessage } from '@/utils/request'
import type { CategoryStatsVO, HotBookVO, StatsOverviewVO } from '@/types/admin'

interface MetricCard {
  label: string
  value: number
  hint: string
  icon: Component
  iconClass: string
}

const overview = ref<StatsOverviewVO | null>(null)
const categoryStats = ref<CategoryStatsVO[]>([])
const hotBooks = ref<HotBookVO[]>([])
const loading = ref(false)

const metricCards = computed<MetricCard[]>(() => {
  const data = overview.value
  return [
    {
      label: '图书种数',
      value: data?.bookTitleCount ?? 0,
      hint: '含上架与下架',
      icon: Library,
      iconClass: 'bg-brand-50 text-brand-700',
    },
    {
      label: '总册数',
      value: data?.totalStock ?? 0,
      hint: '馆藏总库存',
      icon: Layers,
      iconClass: 'bg-[#eee8db] text-[#7a6a4f]',
    },
    {
      label: '可借册数',
      value: data?.availableStock ?? 0,
      hint: '当前可借库存',
      icon: BookOpen,
      iconClass: 'bg-brand-100 text-brand-700',
    },
    {
      label: '读者数',
      value: data?.readerCount ?? 0,
      hint: '注册读者（含禁用）',
      icon: Users,
      iconClass: 'bg-[#e9e4da] text-muted',
    },
    {
      label: '在借数',
      value: data?.borrowingCount ?? 0,
      hint: '未归还记录（含逾期）',
      icon: BookCheck,
      iconClass: 'bg-gold-soft text-[#8a6b24]',
    },
    {
      label: '逾期数',
      value: data?.overdueCount ?? 0,
      hint: '已到期未归还',
      icon: TriangleAlert,
      iconClass: 'bg-clay-soft text-clay-ink',
    },
  ]
})

const totalStock = computed(() => overview.value?.totalStock ?? 0)

const maxBorrowCount = computed(() => {
  const max = hotBooks.value.reduce((acc, item) => Math.max(acc, item.borrowCount), 0)
  return max > 0 ? max : 1
})

const progressColors = ['#2a5d4a', '#3c7660', '#6f9c84', '#c7a24a', '#c4703f', '#8a8f86', '#4a5d52', '#b08b3e', '#9c6b4f', '#6b7167']

function categoryPercent(stock: number): number {
  if (totalStock.value <= 0) return 0
  return Math.min(100, Math.round((stock / totalStock.value) * 1000) / 10)
}

function hotBarWidth(count: number): string {
  return `${Math.max(4, Math.round((count / maxBorrowCount.value) * 100))}%`
}

async function fetchAll(): Promise<void> {
  loading.value = true
  try {
    const [overviewData, categoryData, hotData] = await Promise.all([
      getStatsOverview(),
      getCategoryStats(),
      getHotBooks(),
    ])
    overview.value = overviewData
    categoryStats.value = categoryData
    hotBooks.value = hotData
  } catch (err) {
    ElMessage.error(getErrorMessage(err))
  } finally {
    loading.value = false
  }
}

onMounted(() => {
  void fetchAll()
})
</script>

<template>
  <div>
    <div class="mb-6 flex flex-wrap items-end justify-between gap-4 border-b border-line/70 pb-6">
      <div>
        <p class="eyebrow">Overview · 运营</p>
        <h2 class="mt-2 font-display text-3xl font-semibold tracking-wide text-ink">数据看板</h2>
        <p class="mt-2 text-sm text-muted">馆藏、读者与借阅数据一览</p>
      </div>
      <el-button :loading="loading" class="!rounded-full" @click="fetchAll">
        <RefreshCw v-if="!loading" :size="15" class="mr-1" />
        刷新数据
      </el-button>
    </div>

    <div v-loading="loading" class="min-h-[360px] space-y-5">
      <!-- 6 个指标卡片 -->
      <div class="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-6">
        <div
          v-for="card in metricCards"
          :key="card.label"
          class="rounded-[20px] border border-line bg-card p-5 shadow-soft transition-all duration-300 hover:-translate-y-0.5 hover:shadow-lift"
        >
          <div class="flex items-center justify-between">
            <span class="text-[13px] text-muted">{{ card.label }}</span>
            <span class="flex h-9 w-9 items-center justify-center rounded-xl" :class="card.iconClass">
              <component :is="card.icon" :size="18" :stroke-width="1.8" />
            </span>
          </div>
          <p class="mt-2.5 font-display text-[30px] font-semibold leading-none text-ink">{{ card.value }}</p>
          <p class="mt-2 truncate text-[11px] text-muted/70">{{ card.hint }}</p>
        </div>
      </div>

      <div class="grid gap-5 lg:grid-cols-2">
        <!-- 分类分布 -->
        <section class="card">
          <div class="mb-5 flex items-center gap-2">
            <span class="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-50 text-brand-700">
              <Tags :size="18" />
            </span>
            <div>
              <h3 class="font-display text-base font-semibold text-ink">分类分布</h3>
              <p class="text-xs text-muted">各分类图书种数与库存占比（总册数 {{ totalStock }} 册）</p>
            </div>
          </div>

          <div v-if="categoryStats.length > 0" class="space-y-4">
            <div v-for="(cat, index) in categoryStats" :key="cat.categoryId">
              <div class="mb-1.5 flex items-center justify-between text-sm">
                <span class="font-medium text-ink/85">{{ cat.categoryName }}</span>
                <span class="text-muted">
                  {{ cat.bookCount }} 种 / {{ cat.totalStock }} 册
                  <span class="ml-1.5 text-xs text-muted/70">{{ categoryPercent(cat.totalStock) }}%</span>
                </span>
              </div>
              <el-progress
                :percentage="categoryPercent(cat.totalStock)"
                :stroke-width="10"
                :show-text="false"
                :color="progressColors[index % progressColors.length]"
              />
            </div>
          </div>
          <el-empty v-else description="暂无分类数据" :image-size="80" />
        </section>

        <!-- 热门排行 -->
        <section class="card">
          <div class="mb-5 flex items-center gap-2">
            <span class="flex h-9 w-9 items-center justify-center rounded-xl bg-gold-soft text-[#8a6b24]">
              <Flame :size="18" />
            </span>
            <div>
              <h3 class="font-display text-base font-semibold text-ink">热门借阅排行 TOP 10</h3>
              <p class="text-xs text-muted">按历史借阅次数排序</p>
            </div>
          </div>

          <div v-if="hotBooks.length > 0" class="space-y-3">
            <div
              v-for="(item, index) in hotBooks"
              :key="item.bookId"
              class="flex items-center gap-3"
            >
              <span
                class="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg font-display text-xs font-semibold"
                :class="
                  index < 3
                    ? 'bg-brand-700 text-paper'
                    : 'bg-paper-2 text-muted'
                "
              >
                {{ index + 1 }}
              </span>
              <div class="min-w-0 flex-1">
                <div class="flex items-baseline justify-between gap-2">
                  <span class="truncate text-sm font-medium text-ink/90" :title="item.title">
                    {{ item.title }}
                  </span>
                  <span class="shrink-0 text-xs font-semibold text-brand-700">{{ item.borrowCount }} 次</span>
                </div>
                <div class="mt-1 flex items-center gap-2">
                  <div class="h-2 flex-1 overflow-hidden rounded-full bg-paper-2">
                    <div
                      class="h-full rounded-full bg-gradient-to-r from-brand-700 to-brand-400 transition-all"
                      :style="{ width: hotBarWidth(item.borrowCount) }"
                    ></div>
                  </div>
                  <span class="w-16 shrink-0 truncate text-right text-xs text-muted/70">
                    {{ item.author || '佚名' }}
                  </span>
                </div>
              </div>
            </div>
          </div>
          <el-empty v-else description="暂无借阅排行数据" :image-size="80" />
        </section>
      </div>
    </div>
  </div>
</template>
