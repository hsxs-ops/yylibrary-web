import { requestData } from '@/utils/request'
import type { PageResult } from '@/types/common'
import type { BookQuery, BookVO } from '@/types/book'

/** 公开图书列表（仅上架）：GET /api/books */
export function getBooks(query: BookQuery): Promise<PageResult<BookVO>> {
  return requestData<PageResult<BookVO>>({
    url: '/api/books',
    method: 'get',
    params: query,
    requireAuth: false,
  })
}

/** 公开图书详情：GET /api/books/{id} */
export function getBook(id: number): Promise<BookVO> {
  return requestData<BookVO>({
    url: `/api/books/${id}`,
    method: 'get',
    requireAuth: false,
  })
}
