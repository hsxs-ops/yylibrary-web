import { requestData } from '@/utils/request'
import type { EbookChapter, EbookDetail, EbookQuery, EbookSummary } from '@/types/ebook'

/** 公开电子书列表（仅上架）：GET /api/ebooks */
export function getEbooks(params: EbookQuery): Promise<EbookSummary[]> {
  return requestData<EbookSummary[]>({
    url: '/api/ebooks',
    method: 'get',
    params,
    requireAuth: false,
  })
}

/** 电子书详情（含章节目录）：GET /api/ebooks/{bookId} */
export function getEbook(bookId: number): Promise<EbookDetail> {
  return requestData<EbookDetail>({
    url: `/api/ebooks/${bookId}`,
    method: 'get',
    requireAuth: false,
  })
}

/** 电子书单章正文（index 从 0 开始）：GET /api/ebooks/{bookId}/chapters/{index} */
export function getEbookChapter(bookId: number, index: number): Promise<EbookChapter> {
  return requestData<EbookChapter>({
    url: `/api/ebooks/${bookId}/chapters/${index}`,
    method: 'get',
    requireAuth: false,
  })
}
