import { requestData } from '@/utils/request'

export interface HealthStatus {
  status: string
}

/** 骨架期唯一业务接口：GET /api/health（公开，无需 token） */
export function getHealth(): Promise<HealthStatus> {
  return requestData<HealthStatus>({
    url: '/api/health',
    method: 'get',
    requireAuth: false,
  })
}
