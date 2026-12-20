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

/** 用户资料占位接口（登录/鉴权实现后补齐字段） */
export interface UserProfile {
  id: number | string
  username: string
  nickname?: string
  avatar?: string
  email?: string
}
