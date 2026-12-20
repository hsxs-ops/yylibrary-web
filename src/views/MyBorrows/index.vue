<script setup lang="ts">
import { onMounted, reactive, ref } from 'vue'
import { RefreshCw } from '@lucide/vue'
import { getMyBorrows, renewBorrow, returnBorrow } from '@/api/borrows'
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
const pagination = reactive({ page: 1, size: 10 })

async function fetchBorrows(): Promise<void> {
  loading.value = true
  try {
    const data = await getMyBorrows({
      status: statusFilter.value || undefined,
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

function handleStatusChange(): void {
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

function canRenew(row: BorrowRecordVO): boolean {
  return row.status === 'BORROWED' && row.renewCount === 0 && row.overdueDays === 0
}

function canReturn(row: BorrowRecordVO): boolean {
  return row.status === 'BORROWED' || row.status === 'OVERDUE'
}

async function handleRenew(row: BorrowRecordVO): Promise<void> {
  try {
    await ElMessageBox.confirm(
      `确认续借《${row.bookTitle}》吗？续借后应还日期将延长 14 天，每条借阅记录仅可续借一次。`,
      '续借确认',
      { type: 'info', confirmButtonText: '确认续借', cancelButtonText: '取消' },
    )
  } catch {
    return
  }

  actionId.value = row.id
  try {
    const updated = await renewBorrow(row.id)
    ElMessage.success(`续借成功，新的应还日期：${updated.dueDate}`)
    await fetchBorrows()
  } catch (err) {
    ElMessage.error(getErrorMessage(err))
  } finally {
    actionId.value = null
  }
}

async function handleReturn(row: BorrowRecordVO): Promise<void> {
  const overdueTip =
    row.status === 'OVERDUE'
      ? `该图书已逾期 ${row.overdueDays} 天，预计需缴纳罚金 ${formatMoney(estimateOverdueFine(row.overdueDays))}（以归还时结算为准）。`
      : ''
  try {
    await ElMessageBox.confirm(
      `${overdueTip}确认归还《${row.bookTitle}》吗？归还后库存将自动恢复，操作不可撤销。`,
      '归还确认',
      { type: 'warning', confirmButtonText: '确认归还', cancelButtonText: '取消' },
    )
  } catch {
    return
  }

  actionId.value = row.id
  try {
    const updated = await returnBorrow(row.id)
    const fineTip = Number(updated.fine) > 0 ? `，本次应缴罚金 ${formatMoney(updated.fine)}` : ''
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
        <p class="eyebrow">My Borrowing · 借阅档案</p>
        <h2 class="mt-2 font-display text-3xl font-semibold tracking-wide text-ink">我的借阅</h2>
        <p class="mt-2 text-sm text-muted">查看借阅记录，办理续借与归还（借期 30 天，可续借 1 次）</p>
      </div>
      <el-button :loading="loading" class="!rounded-full" @click="fetchBorrows">
        <RefreshCw v-if="!loading" :size="15" class="mr-1" />
        刷新
      </el-button>
    </div>

    <div class="rounded-[20px] border border-line bg-card p-4 shadow-soft md:p-5">
      <div class="mb-4 flex flex-wrap items-center justify-between gap-3">
        <el-radio-group v-model="statusFilter" @change="handleStatusChange">
          <el-radio-button value="">全部</el-radio-button>
          <el-radio-button v-for="opt in BORROW_STATUS_OPTIONS" :key="opt.value" :value="opt.value">
            {{ opt.label }}
          </el-radio-button>
        </el-radio-group>
        <span class="text-sm text-muted">共 {{ total }} 条记录</span>
      </div>

      <el-table v-loading="loading" :data="records" stripe class="w-full" row-key="id">
        <el-table-column prop="bookTitle" label="书名" min-width="160" show-overflow-tooltip>
          <template #default="{ row }">
            <router-link :to="`/books/${row.bookId}`" class="font-medium text-ink transition-colors hover:text-brand-700">
              {{ row.bookTitle }}
            </router-link>
          </template>
        </el-table-column>
        <el-table-column prop="bookIsbn" label="ISBN" min-width="140" show-overflow-tooltip />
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
        <el-table-column prop="renewCount" label="续借次数" width="90" align="center" />
        <el-table-column label="罚金 / 预估" min-width="140">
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
        <el-table-column label="操作" width="140" fixed="right">
          <template #default="{ row }">
            <div class="flex items-center gap-1">
              <el-button
                v-if="canRenew(row as BorrowRecordVO)"
                link
                type="primary"
                size="small"
                :loading="actionId === row.id"
                :disabled="actionId !== null && actionId !== row.id"
                @click="handleRenew(row as BorrowRecordVO)"
              >
                续借
              </el-button>
              <el-button
                v-if="canReturn(row as BorrowRecordVO)"
                link
                type="danger"
                size="small"
                :loading="actionId === row.id"
                :disabled="actionId !== null && actionId !== row.id"
                @click="handleReturn(row as BorrowRecordVO)"
              >
                归还
              </el-button>
              <span v-if="!canRenew(row as BorrowRecordVO) && !canReturn(row as BorrowRecordVO)" class="text-xs text-muted">—</span>
            </div>
          </template>
        </el-table-column>

        <template #empty>
          <el-empty description="暂无借阅记录" :image-size="90">
            <el-button type="primary" @click="$router.push('/books')">去借书</el-button>
          </el-empty>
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
