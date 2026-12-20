<script setup lang="ts">
import { onMounted, reactive, ref } from 'vue'
import { RefreshCw, RotateCcw, Search } from '@lucide/vue'
import { adminGetBorrows, adminReturnBorrow } from '@/api/admin'
import { getErrorMessage } from '@/utils/request'
import {
  BORROW_STATUS_OPTIONS,
  borrowStatusLabel,
  borrowStatusTagType,
  estimateOverdueFine,
  formatDatePart,
  formatMoney,
  formatTimePart,
} from '@/utils/borrow'
import type { BorrowRecordVO, BorrowStatus } from '@/types/borrow'

const records = ref<BorrowRecordVO[]>([])
const total = ref(0)
const loading = ref(false)
const actionId = ref<number | null>(null)

const statusFilter = ref<'' | BorrowStatus>('')
const keyword = ref('')
const pagination = reactive({ page: 1, size: 10 })

async function fetchBorrows(): Promise<void> {
  loading.value = true
  try {
    const data = await adminGetBorrows({
      status: statusFilter.value || undefined,
      keyword: keyword.value.trim() || undefined,
      page: pagination.page,
      size: pagination.size,
    })
    records.value = data.records
    total.value = data.total
  } catch (err) {
    records.value = []
    total.value = 0
    ElMessage.error(getErrorMessage(err))
  } finally {
    loading.value = false
  }
}

function handleSearch(): void {
  pagination.page = 1
  void fetchBorrows()
}

function handleReset(): void {
  statusFilter.value = ''
  keyword.value = ''
  pagination.page = 1
  void fetchBorrows()
}

function handlePageChange(page: number): void {
  pagination.page = page
  void fetchBorrows()
}

function handleSizeChange(size: number): void {
  pagination.size = size
  pagination.page = 1
  void fetchBorrows()
}

function canReturn(row: BorrowRecordVO): boolean {
  return row.status === 'BORROWED' || row.status === 'OVERDUE'
}

async function handleReturn(row: BorrowRecordVO): Promise<void> {
  const overdueTip =
    row.status === 'OVERDUE'
      ? `该记录已逾期 ${row.overdueDays} 天，预计需收取罚金 ${formatMoney(estimateOverdueFine(row.overdueDays))}（以归还时结算为准）。`
      : ''
  try {
    await ElMessageBox.confirm(
      `${overdueTip}确认为读者「${row.username}」代办归还《${row.bookTitle}》吗？归还后库存将自动恢复。`,
      '代办归还确认',
      { type: 'warning', confirmButtonText: '确认归还', cancelButtonText: '取消' },
    )
  } catch {
    return
  }

  actionId.value = row.id
  try {
    const updated = await adminReturnBorrow(row.id)
    const fineTip = Number(updated.fine) > 0 ? `，应缴罚金 ${formatMoney(updated.fine)}` : ''
    ElMessage.success(`《${updated.bookTitle}》归还成功${fineTip}`)
    await fetchBorrows()
  } catch (err) {
    ElMessage.error(getErrorMessage(err))
  } finally {
    actionId.value = null
  }
}

onMounted(() => {
  void fetchBorrows()
})
</script>

<template>
  <div>
    <div class="mb-6 flex flex-wrap items-end justify-between gap-4 border-b border-line/70 pb-6">
      <div>
        <p class="eyebrow">Admin · 借阅流水</p>
        <h2 class="mt-2 font-display text-3xl font-semibold tracking-wide text-ink">借阅管理</h2>
        <p class="mt-2 text-sm text-muted">查看全部借阅记录，支持按状态、书名、读者或 ISBN 检索及代办归还</p>
      </div>
      <el-button :loading="loading" class="!rounded-full" @click="fetchBorrows">
        <RefreshCw v-if="!loading" :size="15" class="mr-1" />
        刷新
      </el-button>
    </div>

    <div class="rounded-[20px] border border-line bg-card p-4 shadow-soft md:p-5">
      <div class="mb-4 flex flex-wrap items-center justify-between gap-3">
        <el-radio-group v-model="statusFilter" @change="handleSearch">
          <el-radio-button value="">全部</el-radio-button>
          <el-radio-button v-for="opt in BORROW_STATUS_OPTIONS" :key="opt.value" :value="opt.value">
            {{ opt.label }}
          </el-radio-button>
        </el-radio-group>

        <div class="flex flex-wrap items-center gap-2">
          <el-input
            v-model="keyword"
            placeholder="书名 / 用户名 / ISBN"
            clearable
            maxlength="100"
            class="!w-56"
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
        </div>
      </div>

      <el-table v-loading="loading" :data="records" stripe row-key="id" class="w-full">
        <el-table-column prop="username" label="借阅人" width="90" show-overflow-tooltip />
        <el-table-column prop="bookTitle" label="书名" min-width="150" show-overflow-tooltip>
          <template #default="{ row }">
            <span class="font-medium text-ink">{{ row.bookTitle }}</span>
          </template>
        </el-table-column>
        <el-table-column prop="bookIsbn" label="ISBN" min-width="130" show-overflow-tooltip />
        <el-table-column label="借出时间" min-width="112" class-name="whitespace-nowrap">
          <template #default="{ row }">
            <div class="leading-snug">
              <div class="text-ink/85">{{ formatDatePart(row.borrowDate) }}</div>
              <div v-if="formatTimePart(row.borrowDate)" class="text-[11px] text-muted">
                {{ formatTimePart(row.borrowDate) }}
              </div>
            </div>
          </template>
        </el-table-column>
        <el-table-column label="应还时间" min-width="112" class-name="whitespace-nowrap">
          <template #default="{ row }">
            <div class="leading-snug">
              <div class="text-ink/85">{{ formatDatePart(row.dueDate) }}</div>
              <div v-if="formatTimePart(row.dueDate)" class="text-[11px] text-muted">
                {{ formatTimePart(row.dueDate) }}
              </div>
            </div>
          </template>
        </el-table-column>
        <el-table-column label="归还时间" min-width="112" class-name="whitespace-nowrap">
          <template #default="{ row }">
            <div v-if="row.returnDate" class="leading-snug">
              <div class="text-ink/85">{{ formatDatePart(row.returnDate) }}</div>
              <div v-if="formatTimePart(row.returnDate)" class="text-[11px] text-muted">
                {{ formatTimePart(row.returnDate) }}
              </div>
            </div>
            <span v-else class="text-muted">—</span>
          </template>
        </el-table-column>
        <el-table-column label="状态" width="80" align="center">
          <template #default="{ row }">
            <el-tag :type="borrowStatusTagType(row.status)" effect="light" round size="small">
              {{ borrowStatusLabel(row.status) }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="renewCount" label="续借" width="70" align="center" />
        <el-table-column label="罚金 / 预估" min-width="130">
          <template #default="{ row }">
            <template v-if="row.status === 'OVERDUE'">
              <div class="font-medium text-clay-ink">
                预估 {{ formatMoney(estimateOverdueFine(row.overdueDays)) }}
              </div>
              <div class="mt-0.5 text-xs text-muted">
                逾期 {{ row.overdueDays }} 天，以归还时结算为准
              </div>
            </template>
            <template v-else-if="row.status === 'RETURNED'">
              <span :class="Number(row.fine) > 0 ? 'font-medium text-clay-ink' : 'text-muted'">
                {{ formatMoney(row.fine) }}
              </span>
              <span v-if="Number(row.fine) > 0" class="ml-1 text-xs text-muted">
                逾期 {{ row.overdueDays }} 天
              </span>
            </template>
            <span v-else class="text-muted">—</span>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="100" fixed="right">
          <template #default="{ row }">
            <el-button
              v-if="canReturn(row as BorrowRecordVO)"
              link
              type="primary"
              size="small"
              :loading="actionId === row.id"
              :disabled="actionId !== null && actionId !== row.id"
              @click="handleReturn(row as BorrowRecordVO)"
            >
              代办归还
            </el-button>
            <span v-else class="text-xs text-muted">—</span>
          </template>
        </el-table-column>

        <template #empty>
          <el-empty description="暂无借阅记录" :image-size="90" />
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
  </div>
</template>
