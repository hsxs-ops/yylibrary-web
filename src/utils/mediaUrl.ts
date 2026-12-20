/**
 * 拼接 Cloudflare R2 公开访问 URL。
 * - key 为空返回空串；
 * - key 已是 http(s):// 绝对地址时直接返回；
 * - 否则拼接 VITE_R2_PUBLIC_URL（去掉尾部斜杠）与 key（去掉首部斜杠）。
 */
export function resolvePublicUrl(key?: string | null): string {
  if (!key) return ''
  const trimmed = key.trim()
  if (!trimmed) return ''
  if (/^https?:\/\//i.test(trimmed)) return trimmed

  const base = (import.meta.env.VITE_R2_PUBLIC_URL ?? '').trim().replace(/\/+$/, '')
  const normalizedKey = trimmed.replace(/^\/+/, '')
  if (!base) return normalizedKey
  return `${base}/${normalizedKey}`
}
