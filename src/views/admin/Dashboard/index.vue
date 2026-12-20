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
      iconClass: 'bg-blue-50 text-blue-600',
    },
    {
      label: '总册数',
      value: data?.totalStock ?? 0,
      hint: '馆藏总库存',
      icon: Layers,
      iconClass: 'bg-indigo-50 text-indigo-600',
    },
    {
      label: '可借册数',
      value: data?.availableStock ?? 0,
      hint: '当前可借库存',
      icon: BookOpen,
      iconClass: 'bg-emerald-50 text-emerald-600',
    },
    {
      label: '读者数',
      value: data?.readerCount ?? 0,
      hint: '注册读者（含禁用）',
      icon: Users,
      iconClass: 'bg-sky-50 text-sky-600',
    },
    {
      label: '在借数',
      value: data?.borrowingCount ?? 0,
      hint: '未归还记录（含逾期）',
      icon: BookCheck,
      iconClass: 'bg-amber-50 text-amber-600',
    },
    {
      label: '逾期数',
      value: data?.overdueCount ?? 0,
      hint: '已到期未归还',
      icon: TriangleAlert,
      iconClass: 'bg-rose-50 text-rose-600',
    },
  ]
})

const totalStock = computed(() => overview.value?.totalStock ?? 0)

const maxBorrowCount = computed(() => {
  const max = hotBooks.value.reduce((acc, item) => Math.max(acc, item.borrowCount), 0)
  return max > 0 ? max : 1
})

const progressColors = ['#2563eb', '#0ea5e9', '#14b8a6', '#6366f1', '#f59e0b', '#ec4899', '#8b5cf6', '#22c55e', '#ef4444', '#64748b']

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
    <div class="page-header">
      <div>
        <h2 class="page-title">数据看板</h2>
        <p class="page-subtitle">馆藏、读者与借阅数据一览</p>
      </div>
      <el-button :loading="loading" @click="fetchAll">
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
          class="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition-shadow hover:shadow-md"
        >
          <div class="flex items-center justify-between">
            <span class="text-sm text-slate-500">{{ card.label }}</span>
            <span class="flex h-9 w-9 items-center justify-center rounded-xl" :class="card.iconClass">
              <component :is="card.icon" :size="18" />
            </span>
          </div>
          <p class="mt-2 text-2xl font-bold text-slate-900">{{ card.value }}</p>
          <p class="mt-1 truncate text-xs text-slate-400">{{ card.hint }}</p>
        </div>
      </div>

      <div class="grid gap-5 lg:grid-cols-2">
        <!-- 分类分布 -->
        <section class="card">
          <div class="mb-5 flex items-center gap-2">
            <span class="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
              <Tags :size="18" />
            </span>
            <div>
              <h3 class="text-base font-semibold text-slate-900">分类分布</h3>
              <p class="text-xs text-slate-500">各分类图书种数与库存占比（总册数 {{ totalStock }} 册）</p>
            </div>
          </div>

          <div v-if="categoryStats.length > 0" class="space-y-4">
            <div v-for="(cat, index) in categoryStats" :key="cat.categoryId">
              <div class="mb-1.5 flex items-center justify-between text-sm">
                <span class="font-medium text-slate-700">{{ cat.categoryName }}</span>
                <span class="text-slate-500">
                  {{ cat.bookCount }} 种 / {{ cat.totalStock }} 册
                  <span class="ml-1.5 text-xs text-slate-400">{{ categoryPercent(cat.totalStock) }}%</span>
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
            <span class="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
              <Flame :size="18" />
            </span>
            <div>
              <h3 class="text-base font-semibold text-slate-900">热门借阅排行 TOP 10</h3>
              <p class="text-xs text-slate-500">按历史借阅次数排序</p>
            </div>
          </div>

          <div v-if="hotBooks.length > 0" class="space-y-3">
            <div
              v-for="(item, index) in hotBooks"
              :key="item.bookId"
              class="flex items-center gap-3"
            >
              <span
                class="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-xs font-bold"
                :class="
                  index < 3
                    ? 'bg-gradient-to-br from-amber-400 to-orange-500 text-white'
                    : 'bg-slate-100 text-slate-500'
                "
              >
                {{ index + 1 }}
              </span>
              <div class="min-w-0 flex-1">
                <div class="flex items-baseline justify-between gap-2">
                  <span class="truncate text-sm font-medium text-slate-800" :title="item.title">
                    {{ item.title }}
                  </span>
                  <span class="shrink-0 text-xs font-semibold text-blue-600">{{ item.borrowCount }} 次</span>
                </div>
                <div class="mt-1 flex items-center gap-2">
                  <div class="h-2 flex-1 overflow-hidden rounded-full bg-slate-100">
                    <div
                      class="h-full rounded-full bg-gradient-to-r from-blue-500 to-indigo-500 transition-all"
                      :style="{ width: hotBarWidth(item.borrowCount) }"
                    ></div>
                  </div>
                  <span class="w-16 shrink-0 truncate text-right text-xs text-slate-400">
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
