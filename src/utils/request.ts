/**
 * 统一 HTTP 请求模块（全项目唯一允许 `import axios` 的文件）。
 *
 * 约定：
 * - 后端统一响应结构为 `{ code, message, data }`，`code === 0` 表示成功。
 * - 响应拦截器校验响应结构；成功时返回整个响应体 `body`（而非 AxiosResponse）。
 * - `request<T>(config)` 返回整个 `ApiResponse<T>`（此时 code 必为 0）。
 * - `requestData<T>(config)` 直接返回解包后的 `data: T`。
 * - HTTP 非 2xx、响应结构不符、`code !== 0` 统一抛出 `RequestError`。
 * - 自定义配置 `requireAuth?: boolean` 默认 true；公开接口传 `false`。
 * - 需鉴权的请求收到 401（HTTP 401 或业务 code === 401）时清空会话并跳转 `/login?redirect=<当前路径>`。
 */
import axios, { type AxiosError, type AxiosRequestConfig, type AxiosResponse } from 'axios'
import { useUserStore, TOKEN_STORAGE_KEY } from '@/stores/user'
import { readStorage, removeStorage } from '@/stores/persistence'
import type { ApiResponse } from '@/types/common'

declare module 'axios' {
  export interface AxiosRequestConfig {
    /** 该请求是否需要鉴权（默认 true）。公开接口传 false。 */
    requireAuth?: boolean
  }
}

/** 请求错误：统一封装网络错误、HTTP 错误与业务错误 */
export class RequestError extends Error {
  /** HTTP 状态码；网络错误 / 无响应时为 0 */
  readonly status: number
  /** 业务码；网络错误时为 0 */
  readonly code: number
  /** 原始响应体（若存在） */
  readonly payload: unknown

  constructor(
    message: string,
    options: { status?: number; code?: number; payload?: unknown } = {},
  ) {
    super(message)
    this.name = 'RequestError'
    this.status = options.status ?? 0
    this.code = options.code ?? 0
    this.payload = options.payload
    Object.setPrototypeOf(this, RequestError.prototype)
  }
}

function isApiResponse(body: unknown): body is ApiResponse<unknown> {
  if (typeof body !== 'object' || body === null) return false
  const candidate = body as Record<string, unknown>
  return (
    typeof candidate.code === 'number' &&
    typeof candidate.message === 'string' &&
    'data' in candidate
  )
}

function extractMessage(body: unknown): string | null {
  if (typeof body === 'object' && body !== null && 'message' in body) {
    const message = (body as { message: unknown }).message
    if (typeof message === 'string' && message.trim()) return message
  }
  return null
}

function getStoredToken(): string {
  try {
    return useUserStore().token
  } catch {
    // Pinia 尚未激活（例如极早期调用）时降级读取本地存储
    return readStorage<string>(TOKEN_STORAGE_KEY, '')
  }
}

function isUnauthorized(status: number, code: number): boolean {
  return status === 401 || code === 401
}

let redirecting = false

async function handleUnauthorized(): Promise<void> {
  if (redirecting) return
  redirecting = true
  try {
    try {
      useUserStore().clearSession()
    } catch {
      removeStorage(TOKEN_STORAGE_KEY)
    }
    if (typeof window === 'undefined') return
    const currentPath = `${window.location.pathname}${window.location.search}${window.location.hash}`
    if (window.location.pathname === '/login') return
    try {
      // 动态导入避免 request <-> router 循环依赖
      const { default: router } = await import('@/router')
      const current = router.currentRoute.value
      if (current.path === '/login') return
      // vue-router 会负责对 query 值进行 URL 编码
      await router.replace({ path: '/login', query: { redirect: current.fullPath || currentPath } })
    } catch {
      // router 尚未就绪时降级为整页跳转
      window.location.assign(`/login?redirect=${encodeURIComponent(currentPath)}`)
    }
  } finally {
    redirecting = false
  }
}

const baseURL = (import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080').replace(/\/+$/, '')

export const service = axios.create({
  baseURL,
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
  },
})

// 请求拦截器：按需注入 Authorization: Bearer <token>
service.interceptors.request.use((config) => {
  if (config.requireAuth !== false) {
    const token = getStoredToken()
    if (token) {
      config.headers.set('Authorization', `Bearer ${token}`)
    }
  }
  return config
})

// 响应拦截器：校验统一响应结构并返回响应体 body
service.interceptors.response.use(
  (response: AxiosResponse) => {
    const body: unknown = response.data
    if (!isApiResponse(body)) {
      throw new RequestError('响应结构不符合约定（缺少 code / message / data）', {
        status: response.status,
        code: response.status,
        payload: body,
      })
    }
    if (body.code !== 0) {
      if (isUnauthorized(response.status, body.code) && response.config.requireAuth !== false) {
        void handleUnauthorized()
      }
      throw new RequestError(body.message || '请求失败', {
        status: response.status,
        code: body.code,
        payload: body,
      })
    }
    return body as unknown as AxiosResponse
  },
  (error: unknown) => {
    if (error instanceof RequestError) {
      return Promise.reject(error)
    }
    const axiosError = error as AxiosError<unknown>
    const response = axiosError.response

    if (response) {
      const { status } = response
      const payload: unknown = response.data
      let code = status
      let message = `请求失败（HTTP ${status}）`
      if (isApiResponse(payload)) {
        code = payload.code
        message = payload.message || message
      } else {
        message = extractMessage(payload) ?? message
      }
      if (isUnauthorized(status, code) && response.config.requireAuth !== false) {
        void handleUnauthorized()
      }
      return Promise.reject(new RequestError(message, { status, code, payload }))
    }

    // 无响应：网络异常 / 超时 / 取消
    let message = '网络异常，请检查网络连接或后端服务是否可用'
    if (axios.isCancel(error)) {
      message = '请求已取消'
    } else if (axiosError.code === 'ECONNABORTED' || axiosError.code === 'ETIMEDOUT') {
      message = '请求超时，请稍后重试'
    }
    return Promise.reject(new RequestError(message, { status: 0, code: 0, payload: undefined }))
  },
)

/** 返回完整统一响应体 `ApiResponse<T>`（code 必为 0） */
export function request<T>(config: AxiosRequestConfig): Promise<ApiResponse<T>> {
  return service.request<ApiResponse<T>, ApiResponse<T>>(config)
}

/** 直接返回解包后的业务数据 `data: T` */
export async function requestData<T>(config: AxiosRequestConfig): Promise<T> {
  const body = await request<T>(config)
  return body.data
}

/** 从任意异常中提取可展示的中文错误信息 */
export function getErrorMessage(err: unknown): string {
  if (err instanceof RequestError) {
    return err.message || '请求失败，请稍后重试'
  }
  if (err instanceof Error) {
    return err.message || '请求失败，请稍后重试'
  }
  return '请求失败，请稍后重试'
}
