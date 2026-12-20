/**
 * Cloudflare Turnstile 加载与渲染封装。
 * - 脚本全局单例加载（只加载一次，并发调用共享同一个 Promise）；
 * - site key 读取 `VITE_CLOUDFLARE_TURNSTILE_SITE_KEY`，为空时不加载脚本、不渲染。
 */
import { ref } from 'vue'

export interface TurnstileRenderOptions {
  sitekey: string
  theme?: 'light' | 'dark' | 'auto'
  callback?: (token: string) => void
  'expired-callback'?: () => void
  'error-callback'?: () => void
  [key: string]: unknown
}

export interface TurnstileApi {
  render: (container: HTMLElement | string, options: TurnstileRenderOptions) => string
  reset: (widgetId?: string) => void
  remove: (widgetId?: string) => void
}

declare global {
  interface Window {
    turnstile?: TurnstileApi
    __turnstileOnLoad?: () => void
  }
}

const TURNSTILE_SCRIPT_ID = 'cf-turnstile-script'
const TURNSTILE_SCRIPT_SRC = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit'

let loadPromise: Promise<TurnstileApi> | null = null

/** 读取 Turnstile site key（未配置返回空串） */
export function getTurnstileSiteKey(): string {
  return (import.meta.env.VITE_CLOUDFLARE_TURNSTILE_SITE_KEY ?? '').trim()
}

/** 动态加载 Turnstile 脚本（单例），返回 window.turnstile */
export function loadTurnstile(): Promise<TurnstileApi> {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return Promise.reject(new Error('Turnstile 仅支持在浏览器环境加载'))
  }
  if (window.turnstile) return Promise.resolve(window.turnstile)
  if (loadPromise) return loadPromise

  loadPromise = new Promise<TurnstileApi>((resolve, reject) => {
    const finish = (): void => {
      if (window.turnstile) {
        window.clearTimeout(timer)
        resolve(window.turnstile)
      }
    }

    const timer = window.setTimeout(() => {
      loadPromise = null
      reject(new Error('Turnstile 脚本加载超时'))
    }, 15000)

    // 脚本 onload 回调（全局函数名）
    window.__turnstileOnLoad = finish

    const existing = document.getElementById(TURNSTILE_SCRIPT_ID) as HTMLScriptElement | null
    if (existing) {
      existing.addEventListener('load', finish)
      return
    }

    const script = document.createElement('script')
    script.id = TURNSTILE_SCRIPT_ID
    script.src = `${TURNSTILE_SCRIPT_SRC}&onload=__turnstileOnLoad`
    script.async = true
    script.defer = true
    script.addEventListener('load', finish)
    script.addEventListener('error', () => {
      window.clearTimeout(timer)
      loadPromise = null
      script.remove()
      reject(new Error('Turnstile 脚本加载失败'))
    })
    document.head.appendChild(script)
  })

  return loadPromise
}

export interface UseTurnstileOptions {
  theme?: 'light' | 'dark' | 'auto'
  onToken?: (token: string) => void
  onExpired?: () => void
  onError?: () => void
}

/**
 * Turnstile 组件逻辑：render / reset / destroy。
 * site key 为空时 enabled 为 false，所有方法为空操作且不会加载脚本。
 */
export function useTurnstile(options: UseTurnstileOptions = {}) {
  const siteKey = getTurnstileSiteKey()
  const enabled = siteKey.length > 0
  const loading = ref(false)
  const loadError = ref<string | null>(null)

  let widgetId: string | null = null
  let container: HTMLElement | null = null
  let disposed = false

  async function render(el: HTMLElement): Promise<void> {
    if (!enabled || disposed) return
    container = el
    loading.value = true
    loadError.value = null
    try {
      const turnstile = await loadTurnstile()
      if (disposed) return
      if (widgetId) {
        turnstile.remove(widgetId)
        widgetId = null
      }
      el.innerHTML = ''
      widgetId = turnstile.render(el, {
        sitekey: siteKey,
        theme: options.theme ?? 'auto',
        callback: (token: string) => options.onToken?.(token),
        'expired-callback': () => options.onExpired?.(),
        'error-callback': () => options.onError?.(),
      })
    } catch (err) {
      loadError.value = err instanceof Error ? err.message : 'Turnstile 加载失败'
      options.onError?.()
    } finally {
      loading.value = false
    }
  }

  /** 重置验证：已有实例则调用 turnstile.reset，否则用原容器重新渲染 */
  async function reset(): Promise<void> {
    if (!enabled || disposed) return
    if (window.turnstile && widgetId) {
      window.turnstile.reset(widgetId)
      return
    }
    if (container) {
      await render(container)
    }
  }

  /** 移除组件实例（组件卸载时调用） */
  function destroy(): void {
    disposed = true
    if (window.turnstile && widgetId) {
      try {
        window.turnstile.remove(widgetId)
      } catch {
        // 忽略移除异常
      }
    }
    widgetId = null
    container = null
  }

  return {
    siteKey,
    enabled,
    loading,
    loadError,
    render,
    reset,
    destroy,
  }
}
