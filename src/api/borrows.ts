import { requestData } from '@/utils/request'
import type { PageResult } from '@/types/common'
import type { BorrowQuery, BorrowRecordVO } from '@/types/borrow'

/** 借书：POST /api/borrows */
export function borrowBook(bookId: number): Promise<BorrowRecordVO> {
  return requestData<BorrowRecordVO>({
    url: '/api/borrows',
    method: 'post',
    data: { bookId },
  })
}

/** 我的借阅列表：GET /api/borrows/my */
export function getMyBorrows(query: BorrowQuery): Promise<PageResult<BorrowRecordVO>> {
  return requestData<PageResult<BorrowRecordVO>>({
    url: '/api/borrows/my',
    method: 'get',
    params: query,
  })
}

/** 续借：PUT /api/borrows/{id}/renew */
export function renewBorrow(id: number): Promise<BorrowRecordVO> {
  return requestData<BorrowRecordVO>({
    url: `/api/borrows/${id}/renew`,
    method: 'put',
  })
}

/** 归还：PUT /api/borrows/{id}/return */
export function returnBorrow(id: number): Promise<BorrowRecordVO> {
  return requestData<BorrowRecordVO>({
    url: `/api/borrows/${id}/return`,
    method: 'put',
  })
}
