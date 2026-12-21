/** 电子书语言：zh 中文 / en 英文 */
export type EbookLanguage = 'zh' | 'en'

/** 电子书摘要（对应后端 EbookSummaryVO） */
export interface EbookSummary {
  bookId: number
  ebookCode: string
  title: string
  author: string | null
  categoryId: number
  categoryName: string
  language: EbookLanguage
  genre: string | null
  chapterCount: number
  charCount: number
  fileSize: number | null
  coverUrl: string | null
  summary: string | null
  epubUrl: string | null
  status: 0 | 1
}

/** 电子书详情（对应后端 EbookDetailVO）：摘要 + 章节目录 */
export interface EbookDetail extends EbookSummary {
  chapters: { index: number; title: string }[]
}

/** 电子书单章正文（对应后端 EbookChapterVO） */
export interface EbookChapter {
  bookId: number
  bookTitle: string
  index: number
  title: string
  contentHtml: string
  prevIndex: number | null
  nextIndex: number | null
  chapterCount: number
}

/** 电子书列表查询参数 */
export interface EbookQuery {
  keyword?: string
  language?: EbookLanguage
}
