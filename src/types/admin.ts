import type { PageQuery } from './common'

export interface StatsOverviewVO {
  bookTitleCount: number
  totalStock: number
  availableStock: number
  readerCount: number
  borrowingCount: number
  overdueCount: number
}

export interface CategoryStatsVO {
  categoryId: number
  categoryName: string
  bookCount: number
  totalStock: number
}

export interface HotBookVO {
  bookId: number
  title: string
  author: string | null
  borrowCount: number
}

export interface UserQuery extends PageQuery {
  keyword?: string
}

export interface ResetPasswordPayload {
  newPassword: string
}

export interface StatusPayload {
  status: 0 | 1
}
