export interface ApiResponse<T> {
  code: number
  message: string
  data: T
}

export interface PageResult<T> {
  records: T[]
  total: number
  current: number
  size: number
  pages: number
}

export interface PageQuery {
  page: number
  size: number
}

export type UserRole = 'READER' | 'LIBRARIAN'

/** 用户资料（字段与后端 UserVO 对齐） */
export interface UserProfile {
  id: number
  username: string
  realName: string | null
  phone: string | null
  email: string | null
  role: UserRole
  status: 0 | 1
  createTime: string
}
