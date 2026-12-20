import { requestData } from '@/utils/request'
import type { CategoryVO } from '@/types/book'

/** 全部分类（按 sort ASC, id ASC）：GET /api/categories */
export function getCategories(): Promise<CategoryVO[]> {
  return requestData<CategoryVO[]>({
    url: '/api/categories',
    method: 'get',
    requireAuth: false,
  })
}
