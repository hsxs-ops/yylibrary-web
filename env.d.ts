/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** 后端根地址，例如 https://libraryapi.20261020.xyz */
  readonly VITE_API_BASE_URL?: string
  /** Cloudflare Turnstile site key，留空表示不启用 */
  readonly VITE_CLOUDFLARE_TURNSTILE_SITE_KEY?: string
  /** Cloudflare R2 公开访问域名 */
  readonly VITE_R2_PUBLIC_URL?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
