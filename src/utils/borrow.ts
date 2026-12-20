import type { BorrowStatus } from '@/types/borrow'

/** 逾期罚金单价（元 / 天） */
export const OVERDUE_FINE_PER_DAY = 0.5

export const BORROW_STATUS_OPTIONS: Array<{ value: BorrowStatus; label: string }> = [
  { value: 'BORROWED', label: '在借' },
  { value: 'OVERDUE', label: '逾期' },
  { value: 'RETURNED', label: '已归还' },
]

export function borrowStatusLabel(status: BorrowStatus): string {
  if (status === 'OVERDUE') return '逾期'
  if (status === 'RETURNED') return '已归还'
  return '在借'
}

/** 状态标签颜色：在借蓝 / 逾期红 / 已归还绿 */
export function borrowStatusTagType(status: BorrowStatus): 'primary' | 'danger' | 'success' {
  if (status === 'OVERDUE') return 'danger'
  if (status === 'RETURNED') return 'success'
  return 'primary'
}

/** 逾期预估罚金 = overdueDays × 0.5（仅用于展示，以归还时结算为准） */
export function estimateOverdueFine(overdueDays: number): number {
  const days = Number.isFinite(overdueDays) && overdueDays > 0 ? overdueDays : 0
  return Number((days * OVERDUE_FINE_PER_DAY).toFixed(2))
}

export function formatMoney(amount: number | null | undefined): string {
  const value = Number(amount ?? 0)
  return `¥${(Number.isFinite(value) ? value : 0).toFixed(2)}`
}
