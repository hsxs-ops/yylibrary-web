import { requestData } from '@/utils/request'
import type { CategoryStatsVO, HotBookVO, StatsOverviewVO } from '@/types/admin'

/** 数据总览：GET /api/admin/stats/overview */
export function getStatsOverview(): Promise<StatsOverviewVO> {
  return requestData<StatsOverviewVO>({
    url: '/api/admin/stats/overview',
    method: 'get',
  })
}

/** 分类分布：GET /api/admin/stats/category */
export function getCategoryStats(): Promise<CategoryStatsVO[]> {
  return requestData<CategoryStatsVO[]>({
    url: '/api/admin/stats/category',
    method: 'get',
  })
}

/** 热门排行（前 10）：GET /api/admin/stats/hot */
export function getHotBooks(): Promise<HotBookVO[]> {
  return requestData<HotBookVO[]>({
    url: '/api/admin/stats/hot',
    method: 'get',
  })
}
