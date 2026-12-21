import type { PageQuery } from './common'

export interface CategoryVO {
  id: number
  name: string
  sort: number
  remark: string | null
  createTime: string
}

export interface BookVO {
  id: number
  isbn: string
  title: string
  author: string | null
  publisher: string | null
  publishDate: string | null
  categoryId: number
  categoryName: string
  coverUrl: string | null
  price: number | null
  location: string | null
  summary: string | null
  totalStock: number
  availableStock: number
  status: 0 | 1
  /** 是否关联已上架的电子书（后端派生字段） */
  hasEbook: boolean
  createTime: string
}

/** 新增 / 编辑图书请求体（对应后端 BookSaveDTO，不含 status / availableStock） */
export interface BookSavePayload {
  isbn: string
  title: string
  author?: string
  publisher?: string
  publishDate?: string
  categoryId: number
  coverUrl?: string
  price?: number
  location?: string
  summary?: string
  totalStock: number
}

export interface BookQuery extends PageQuery {
  keyword?: string
  categoryId?: number
}

export interface AdminBookQuery extends BookQuery {
  status?: 0 | 1
}

/** 新增 / 编辑分类请求体（对应后端 CategorySaveDTO） */
export interface CategorySavePayload {
  name: string
  sort?: number
  remark?: string
}
