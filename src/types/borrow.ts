import type { PageQuery } from './common'

export type BorrowStatus = 'BORROWED' | 'RETURNED' | 'OVERDUE'

export interface BorrowRecordVO {
  id: number
  userId: number
  username: string
  bookId: number
  bookTitle: string
  bookIsbn: string
  borrowDate: string
  dueDate: string
  returnDate: string | null
  status: BorrowStatus
  renewCount: number
  fine: number
  overdueDays: number
}

export interface BorrowQuery extends PageQuery {
  status?: BorrowStatus
}

export interface AdminBorrowQuery extends BorrowQuery {
  keyword?: string
}
