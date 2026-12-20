/**
 * localStorage 读写封装：统一前缀、JSON 序列化、异常容错。
 * 在 SSR / 无 window 环境下安全降级（读返回 fallback，写/删为空操作）。
 */
const STORAGE_PREFIX = 'feh:'

function getStorage(): Storage | null {
  if (typeof window === 'undefined') return null
  try {
    return window.localStorage
  } catch {
    // 隐私模式或禁用存储时访问 localStorage 可能抛错
    return null
  }
}

function toFullKey(key: string): string {
  return `${STORAGE_PREFIX}${key}`
}

export function readStorage<T>(key: string, fallback: T): T {
  const storage = getStorage()
  if (!storage) return fallback
  try {
    const raw = storage.getItem(toFullKey(key))
    if (raw === null) return fallback
    return JSON.parse(raw) as T
  } catch {
    return fallback
  }
}

export function writeStorage(key: string, value: unknown): void {
  const storage = getStorage()
  if (!storage) return
  try {
    storage.setItem(toFullKey(key), JSON.stringify(value))
  } catch {
    // 存储空间不足或序列化失败时静默忽略
  }
}

export function removeStorage(key: string): void {
  const storage = getStorage()
  if (!storage) return
  try {
    storage.removeItem(toFullKey(key))
  } catch {
    // 忽略
  }
}

export { STORAGE_PREFIX }
