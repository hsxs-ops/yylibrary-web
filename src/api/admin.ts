import { requestData } from '@/utils/request'
import type { PageResult } from '@/types/common'
import type {
  AdminBookQuery,
  BookSavePayload,
  BookVO,
  CategorySavePayload,
  CategoryVO,
} from '@/types/book'
import type { AdminBorrowQuery, BorrowRecordVO } from '@/types/borrow'
import type { ResetPasswordPayload, StatusPayload, UserQuery } from '@/types/admin'
import type { UserVO } from '@/types/auth'

/* ------------------------------ 图书管理 ------------------------------ */

/** 管理端图书分页（含下架）：GET /api/admin/books */
export function adminGetBooks(query: AdminBookQuery): Promise<PageResult<BookVO>> {
  return requestData<PageResult<BookVO>>({
    url: '/api/admin/books',
    method: 'get',
    params: query,
  })
}

/** 新增图书：POST /api/admin/books */
export function createBook(payload: BookSavePayload): Promise<BookVO> {
  return requestData<BookVO>({
    url: '/api/admin/books',
    method: 'post',
    data: payload,
  })
}

/** 编辑图书：PUT /api/admin/books/{id} */
export function updateBook(id: number, payload: BookSavePayload): Promise<BookVO> {
  return requestData<BookVO>({
    url: `/api/admin/books/${id}`,
    method: 'put',
    data: payload,
  })
}

/** 删除图书：DELETE /api/admin/books/{id} */
export function deleteBook(id: number): Promise<null> {
  return requestData<null>({
    url: `/api/admin/books/${id}`,
    method: 'delete',
  })
}

/** 上下架：PUT /api/admin/books/{id}/status */
export function updateBookStatus(id: number, status: 0 | 1): Promise<BookVO> {
  const payload: StatusPayload = { status }
  return requestData<BookVO>({
    url: `/api/admin/books/${id}/status`,
    method: 'put',
    data: payload,
  })
}

/** 上传图书封面（multipart/form-data，字段 file，jpg/png/webp ≤ 2MB）：POST /api/admin/uploads/cover */
export function uploadBookCover(file: File): Promise<{ url: string }> {
  const formData = new FormData()
  formData.append('file', file)
  return requestData<{ url: string }>({
    url: '/api/admin/uploads/cover',
    method: 'post',
    data: formData,
    headers: { 'Content-Type': 'multipart/form-data' },
  })
}

/* ------------------------------ 分类管理 ------------------------------ */

/** 新增分类：POST /api/admin/categories */
export function createCategory(payload: CategorySavePayload): Promise<CategoryVO> {
  return requestData<CategoryVO>({
    url: '/api/admin/categories',
    method: 'post',
    data: payload,
  })
}

/** 编辑分类：PUT /api/admin/categories/{id} */
export function updateCategory(id: number, payload: CategorySavePayload): Promise<CategoryVO> {
  return requestData<CategoryVO>({
    url: `/api/admin/categories/${id}`,
    method: 'put',
    data: payload,
  })
}

/** 删除分类：DELETE /api/admin/categories/{id} */
export function deleteCategory(id: number): Promise<null> {
  return requestData<null>({
    url: `/api/admin/categories/${id}`,
    method: 'delete',
  })
}

/* ------------------------------ 借阅管理 ------------------------------ */

/** 管理端借阅分页：GET /api/admin/borrows */
export function adminGetBorrows(query: AdminBorrowQuery): Promise<PageResult<BorrowRecordVO>> {
  return requestData<PageResult<BorrowRecordVO>>({
    url: '/api/admin/borrows',
    method: 'get',
    params: query,
  })
}

/** 代办归还：PUT /api/admin/borrows/{id}/return */
export function adminReturnBorrow(id: number): Promise<BorrowRecordVO> {
  return requestData<BorrowRecordVO>({
    url: `/api/admin/borrows/${id}/return`,
    method: 'put',
  })
}

/* ------------------------------ 读者管理 ------------------------------ */

/** 读者分页（仅 READER）：GET /api/admin/users */
export function adminGetUsers(query: UserQuery): Promise<PageResult<UserVO>> {
  return requestData<PageResult<UserVO>>({
    url: '/api/admin/users',
    method: 'get',
    params: query,
  })
}

/** 启用 / 禁用读者：PUT /api/admin/users/{id}/status */
export function updateUserStatus(id: number, status: 0 | 1): Promise<UserVO> {
  const payload: StatusPayload = { status }
  return requestData<UserVO>({
    url: `/api/admin/users/${id}/status`,
    method: 'put',
    data: payload,
  })
}

/** 重置读者密码：PUT /api/admin/users/{id}/password */
export function resetUserPassword(id: number, newPassword: string): Promise<null> {
  const payload: ResetPasswordPayload = { newPassword }
  return requestData<null>({
    url: `/api/admin/users/${id}/password`,
    method: 'put',
    data: payload,
  })
}
